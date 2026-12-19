/**
 * ONE SITE, NOT A NETWORK OF COUNTRY SITES.
 *
 * WHY THIS EXISTS
 * ---------------
 * The site grew eleven per-country landing pages (Korea, Italy, Poland,
 * Turkey, Germany, France, Spain, Portugal, Netherlands, Greece, China) plus
 * two foreign-language sub-sites, /kr/ and /tw/. The owner's verdict:
 *
 *   "can you remove site based from different countries, i think it's affect
 *    the website traffic, i want visitor only visit and see the
 *    www.tutorpro.site only."
 *
 * Search Console agreed with the instinct. The country pages were splitting
 * one site's authority across a dozen near-identical URLs: Italy and Turkey
 * picked up a couple of impressions each at position 1 and 9.5, Poland sat at
 * 55, /tw/ at 87, and none of them converted. Ten thin pages that all say
 * "one-to-one English for kids, free first class" teach Google that the site
 * repeats itself, and every link that would have gone to the homepage went to
 * a country page instead.
 *
 * WHAT WAS REMOVED
 *   - public/kr/ (4 Korean pages) and public/tw/ (3 Traditional Chinese pages)
 *   - the ten English country pages, by retiring their generator entries
 *   - their hreflang alternates, footer links, sitemap entries and the
 *     country index that listed them on the main classes page
 *
 * WHAT WAS DELIBERATELY KEPT
 *   - /cn/ and public/online-english-classes-china.html. These are not a
 *     traffic splitter, they are an ACCESS page: the browser classroom can be
 *     unreachable from mainland China, so that page carries the VooV /
 *     Tencent Meeting fallback and the RMB QR payment route. Chinese families
 *     having a way in is a standing owner mandate. Removing it would lock them
 *     out of the site entirely, which is not what "one site" meant.
 *
 * EVERY RETIRED URL STILL RESOLVES
 * --------------------------------
 * Google has indexed some of these and other sites link to them, so each one
 * 301s to /online-english-classes-for-kids instead of 404ing. A 404 on a URL
 * that already has links is the one way to lose the traffic this change is
 * meant to recover.
 *
 * Run: node scripts/test-one-site.mjs   (after npm run build)
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const read = (path) => readFileSync(join(root, path), 'utf8')

let pass = 0
let fail = 0
const ok = (condition, message) => {
  if (condition) { pass += 1; console.log(`  ok  ${message}`) } else { fail += 1; console.error(`FAIL  ${message}`) }
}

/* The ten English country pages that were retired. China is NOT in this list
   and must never be added to it - see the header. */
const COUNTRIES = ['korea', 'italy', 'poland', 'turkey', 'germany', 'france', 'spain', 'portugal', 'netherlands', 'greece']
const RETIRED_PAGES = COUNTRIES.map((country) => `/online-english-classes-${country}.html`)
const RETIRED_SECTIONS = ['/kr/', '/tw/']
const SURVIVOR = '/online-english-classes-for-kids'

/* ------------------------------------------------------------------ */
/* 1. The files are actually gone                                      */
/* ------------------------------------------------------------------ */
for (const section of ['kr', 'tw']) {
  ok(!existsSync(join(root, 'public', section)), `public/${section}/ no longer exists`)
}
for (const page of RETIRED_PAGES) {
  ok(!existsSync(join(root, 'public', page.slice(1))), `public${page} no longer exists`)
}

/* ------------------------------------------------------------------ */
/* 2. Nothing in the build still generates or links to them            */
/* ------------------------------------------------------------------ */
const pkg = JSON.parse(read('package.json'))
ok(!/build-korea-pages|build-taiwan-pages/.test(pkg.scripts.build), 'npm run build no longer builds the Korean or Taiwanese sections')
for (const script of ['scripts/build-korea-pages.mjs', 'scripts/build-taiwan-pages.mjs']) {
  ok(!existsSync(join(root, script)), `${script} is deleted, so the pages cannot come back on the next build`)
}

const generator = read('scripts/build-country-pages.mjs')
const slugs = [...generator.matchAll(/slug: '([^']+)'/g)].map((m) => m[1])
ok(slugs.length === 1 && slugs[0] === 'online-english-classes-china',
  `the country generator emits exactly one page, the China access page (found: ${slugs.join(', ') || 'none'})`)

/* Every HTML page that ships, plus the two sources that write the homepage. */
function walkHtml(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walkHtml(full))
    else if (entry.endsWith('.html')) out.push(full)
  }
  return out
}
const built = walkHtml(join(root, 'public')).map((full) => relative(root, full))
const sources = ['index.html', 'src/App.jsx', 'scripts/prerender-home.mjs']

ok(built.length > 20, `there are built pages to check (${built.length} found)`)

const linkErrors = []
for (const file of [...built, ...sources]) {
  const html = read(file)
  for (const page of RETIRED_PAGES) {
    /* A bare mention in a comment is not a link; an href is. */
    if (html.includes(`href="${page}"`)) linkErrors.push(`${file} links to ${page}`)
  }
  for (const section of RETIRED_SECTIONS) {
    if (html.includes(`href="${section}`)) linkErrors.push(`${file} links to ${section}`)
  }
}
ok(linkErrors.length === 0, `no shipped page or homepage source links to a retired country URL${linkErrors.length ? `:\n      ${linkErrors.join('\n      ')}` : ''}`)

/* The homepage specifically: it carried the hreflang alternates and the
   footer links, which is how Google found the sections in the first place. */
const index = read('index.html')
ok(!/hreflang="(ko|zh-Hant-TW)"/.test(index), 'the homepage declares no hreflang for a language section that no longer exists')
ok(/hreflang="zh-Hans"/.test(index) && /hreflang="x-default"/.test(index), 'the homepage still declares the Chinese alternate and an x-default')

const app = read('src/App.jsx')
ok(!app.includes('href="/kr/"') && !app.includes('href="/tw/"'), 'the footer no longer advertises the Korean or Taiwanese sections')

/* ------------------------------------------------------------------ */
/* 3. The sitemap stopped advertising them                             */
/* ------------------------------------------------------------------ */
if (existsSync(join(root, 'public', 'sitemap.xml'))) {
  const sitemap = read('public/sitemap.xml')
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  ok(urls.length > 20, `the sitemap still lists the real site (${urls.length} URLs)`)
  const stale = urls.filter((url) => url.includes('/kr/') || url.includes('/tw/') || RETIRED_PAGES.some((page) => url.endsWith(page)))
  ok(stale.length === 0, `the sitemap advertises no retired country URL${stale.length ? `:\n      ${stale.join('\n      ')}` : ''}`)
  ok(urls.some((url) => url.endsWith('/cn/')), 'and it still advertises the Chinese access section')
} else {
  ok(false, 'public/sitemap.xml is missing - run npm run build first')
}

/* ------------------------------------------------------------------ */
/* 4. Every retired URL 301s somewhere real                            */
/* ------------------------------------------------------------------ */
const vercel = JSON.parse(read('vercel.json'))
const redirects = vercel.redirects || []
const target = (source) => redirects.find((rule) => rule.source === source && !rule.has)

for (const section of ['/kr', '/tw']) {
  const rule = target(section)
  ok(Boolean(rule) && rule.permanent === true && rule.destination === SURVIVOR,
    `${section} 301s to ${SURVIVOR} rather than 404ing`)
  /* The trailing-slash form is the one that actually matters: it is what the
     old sitemap and hreflang tags advertised, so it is what Google indexed.
     A ":path*" rule does NOT match it - the empty segment is not matched -
     and shipping without this rule left /kr/ and /tw/ returning 404 while
     every deeper page redirected correctly. */
  const slash = target(`${section}/`)
  ok(Boolean(slash) && slash.permanent === true && slash.destination === SURVIVOR,
    `${section}/ (the trailing-slash form that was indexed) 301s to ${SURVIVOR} too`)
  const deep = target(`${section}/:path*`)
  ok(Boolean(deep) && deep.permanent === true && deep.destination === SURVIVOR,
    `every page inside ${section}/ 301s to ${SURVIVOR} as well`)
}
for (const page of RETIRED_PAGES) {
  const rule = target(page)
  ok(Boolean(rule) && rule.permanent === true && rule.destination === SURVIVOR,
    `${page} 301s to ${SURVIVOR}`)
}
ok(!redirects.some((rule) => rule.destination === '/kr/' || rule.destination === '/tw/'),
  'no redirect still points INTO a deleted section')

/* The redirect target has to be a page that exists, or the 301 just moves
   the 404 one hop down the chain. */
ok(existsSync(join(root, 'public', 'online-english-classes-for-kids.html')),
  `${SURVIVOR} is a real page, so the retired URLs land somewhere`)

/* ------------------------------------------------------------------ */
/* 5. China access survived, and is not orphaned                       */
/* ------------------------------------------------------------------ */
ok(existsSync(join(root, 'public', 'cn', 'index.html')), 'public/cn/index.html still exists')
ok(existsSync(join(root, 'public', 'online-english-classes-china.html')), 'the China access page still exists')

const cn = read('public/cn/index.html')
ok(!cn.includes('/tw/') && !cn.includes('/kr/'), 'the Chinese section no longer declares alternates for deleted sections')

const inbound = built.filter((file) => read(file).includes('href="/online-english-classes-china.html"'))
ok(inbound.length > 0, `the China page is still linked from a live page, so it is not orphaned (${inbound.join(', ') || 'nothing links to it'})`)
ok(app.includes('href="/cn/"'), 'the footer still links to the Chinese access section')

/* ------------------------------------------------------------------ */
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
