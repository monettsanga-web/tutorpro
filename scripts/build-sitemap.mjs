/**
 * Generate sitemap.xml with real <lastmod> dates.
 *
 * WHY THIS EXISTS
 * ---------------
 * The sitemap was hand-written and carried no <lastmod> at all. Google uses
 * that date to decide whether a page is worth re-crawling; without it there is
 * no signal that anything changed, so re-crawls are deprioritised. On a new
 * domain with a small crawl budget that matters.
 *
 * WHY IT IS GENERATED RATHER THAN EDITED
 * --------------------------------------
 * A hand-maintained sitemap drifts: pages get added and forgotten, deleted
 * pages linger as soft 404s, and dates go stale the moment anyone edits a
 * file. This reads the built output instead, so the sitemap can only ever
 * describe pages that genuinely exist.
 *
 * HONESTY RULE
 * ------------
 * <lastmod> must reflect when the page's CONTENT actually changed. Stamping
 * every URL with today's date on every build is a well-known way to get a
 * sitemap ignored, because Google learns the dates are meaningless.
 *
 * The first version of this used file mtime and produced exactly that failure:
 * all 23 URLs came out as today, because `npm ci` and fresh checkouts rewrite
 * every file's timestamp. mtime records when the machine last touched a file,
 * not when a human last changed its content.
 *
 * So the date comes from git: the last commit that actually modified the file.
 * mtime is only a fallback for files git does not know about yet.
 *
 * Run: node scripts/build-sitemap.mjs   (wired into npm run build)
 */

import { readdirSync, statSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const publicDir = join(repo, 'public')

const ORIGIN = 'https://www.tutorpro.site'

/**
 * Crawl priority and expected update frequency per page.
 *
 * These are hints, not commands: Google has said it largely ignores priority.
 * They are kept because they cost nothing and other crawlers still read them.
 */
const RULES = [
  { match: /^index\.html$/, loc: '/', changefreq: 'weekly', priority: '1.0' },
  { match: /^pricing\.html$/, changefreq: 'monthly', priority: '0.9' },
  // Core conversion and programme pages: the ones a parent searches by name.
  { match: /^(free-trial|how-it-works|faq|teachers)\.html$/, changefreq: 'monthly', priority: '0.9' },
  { match: /^(primary|secondary)-english\.html$/, changefreq: 'monthly', priority: '0.9' },
  // Curriculum and skill pages: high-intent queries with their own landing page.
  { match: /^(cambridge|oxford)-english\.html$/, changefreq: 'monthly', priority: '0.9' },
  { match: /^english-(reading|speaking|grammar|vocabulary)\.html$/, changefreq: 'monthly', priority: '0.8' },
  { match: /^blog\/$/, changefreq: 'weekly', priority: '0.8' },
  { match: /^blog\//, changefreq: 'monthly', priority: '0.7' },
  { match: /^english-for-/, changefreq: 'monthly', priority: '0.9' },
  { match: /^cn\/$/, changefreq: 'monthly', priority: '0.8' },
  { match: /^english-tutor-/, changefreq: 'monthly', priority: '0.7' },
  { match: /^(free-english-class|online-english-for-filipino-families|is-tutorpro-legitimate)\.html$/, changefreq: 'monthly', priority: '0.8' },
  { match: /^(about|contact)\.html$/, changefreq: 'monthly', priority: '0.8' },
  { match: /^online-english-alternatives\.html$/, changefreq: 'monthly', priority: '0.7' },
  { match: /^refund-policy\.html$/, changefreq: 'monthly', priority: '0.7' },
  { match: /^(terms|privacy-policy)\.html$/, changefreq: 'yearly', priority: '0.5' },
]

/** Pages that must never be advertised to search engines. */
const EXCLUDE = [
  /^google[0-9a-f]+\.html$/i,   // Search Console verification file
  /^naver[0-9a-f]+\.html$/i,    // Naver Webmaster Tools verification file
  /^404\.html$/,
  /^index\.html$/,              // handled explicitly as '/'
]

/**
 * Pages served without the .html extension.
 *
 * vercel.json redirects the file name to the clean address and rewrites
 * the clean address back to the file, so the file still exists on disk.
 * The sitemap has to name the address Google should keep - listing the
 * .html here would submit a URL that 301s, which is the quickest way to
 * get a sitemap distrusted.
 */
const CLEAN_URLS = new Map([
  ['online-english-classes-for-kids.html', '/online-english-classes-for-kids'],
])

function rulesFor(name) {
  const rule = RULES.find((entry) => entry.match.test(name))
  return {
    changefreq: rule?.changefreq || 'monthly',
    priority: rule?.priority || '0.6',
  }
}

/** YYYY-MM-DD, which is what the sitemap spec calls for. */
function isoDate(value) {
  return new Date(value).toISOString().slice(0, 10)
}

/**
 * The date of the last commit that touched this file.
 *
 * Returns null when git cannot answer, which happens for a brand-new file or
 * a deployment that builds from a tarball rather than a clone. The caller
 * falls back to mtime in that case.
 */
function gitDate(absolutePath) {
  try {
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%cs', '--', relative(repo, absolutePath)],
      { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null
  } catch {
    return null
  }
}

/** Prefer real edit history; fall back to the filesystem only if needed. */
function lastModified(absolutePath) {
  return gitDate(absolutePath) || isoDate(statSync(absolutePath).mtimeMs)
}

function collect() {
  const pages = []

  // Root-level HTML pages.
  for (const file of readdirSync(publicDir)) {
    if (!file.endsWith('.html')) continue
    if (EXCLUDE.some((pattern) => pattern.test(file))) continue
    const full = join(publicDir, file)
    pages.push({ path: CLEAN_URLS.get(file) || `/${file}`, name: file, lastmod: lastModified(full) })
  }

  // The homepage is built by Vite, so its source is the template plus App.jsx.
  // Use whichever changed most recently; that is when the page really changed.
  const homeSources = [
    join(repo, 'index.html'),
    join(repo, 'src', 'App.jsx'),
  ].filter(existsSync)
  if (homeSources.length) {
    // Newest of the homepage's sources: whichever changed last is when the
    // rendered page actually changed.
    const dates = homeSources.map(lastModified).sort()
    pages.push({ path: '/', name: 'index.html', lastmod: dates[dates.length - 1] })
  }

  // Sub-directories whose HTML files are real, indexable pages. Every page
  // inside them is included, not just the index, because a page missing from
  // the sitemap is a page Google has to find by luck.
  //
  // 'cn' is the Simplified Chinese ACCESS section for families in mainland
  // China, kept because the browser classroom can be unreachable there. The
  // Korean ('kr') and Traditional Chinese ('tw') sections were removed on the
  // owner's instruction that visitors should only ever see
  // www.tutorpro.site; their URLs now 301 to a live page (vercel.json).
  //
  // 'blog' is included here too: the articles are a real section, not a
  // language variant, but the same per-file walk is exactly what they need.
  for (const dir of ['cn', 'blog']) {
    const dirPath = join(publicDir, dir)
    if (!existsSync(dirPath)) continue
    for (const file of readdirSync(dirPath)) {
      if (!file.endsWith('.html')) continue
      // EXCLUDE drops index.html because the ROOT index is emitted as '/'.
      // A language index is a real, separate page, so it is kept and given
      // the directory URL below.
      if (file !== 'index.html' && EXCLUDE.some((pattern) => pattern.test(file))) continue
      const full = join(dirPath, file)
      // index.html represents the directory itself, so it keeps the tidy
      // trailing-slash URL that the canonical tag also uses.
      const path = file === 'index.html' ? `/${dir}/` : `/${dir}/${file}`
      pages.push({ path, name: `${dir}/${file}`, lastmod: lastModified(full) })
    }
  }

  return pages.sort((a, b) => {
    const pa = Number(rulesFor(a.name).priority)
    const pb = Number(rulesFor(b.name).priority)
    return pb - pa || a.path.localeCompare(b.path)
  })
}

function build() {
  const pages = collect()
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ]

  for (const page of pages) {
    const { changefreq, priority } = rulesFor(page.name)
    lines.push('  <url>')
    lines.push(`    <loc>${ORIGIN}${page.path}</loc>`)
    lines.push(`    <lastmod>${page.lastmod}</lastmod>`)
    lines.push(`    <changefreq>${changefreq}</changefreq>`)
    lines.push(`    <priority>${priority}</priority>`)
    lines.push('  </url>')
  }

  lines.push('</urlset>')
  lines.push('')

  const xml = lines.join('\n')
  const target = join(publicDir, 'sitemap.xml')

  // Only rewrite when something actually changed, so untouched pages keep
  // their existing dates instead of being restamped on every build.
  if (existsSync(target) && readFileSync(target, 'utf8') === xml) {
    console.log(`[sitemap] unchanged (${pages.length} URLs).`)
    return
  }

  writeFileSync(target, xml)
  console.log(`[sitemap] wrote ${pages.length} URLs with lastmod dates.`)
}

build()
