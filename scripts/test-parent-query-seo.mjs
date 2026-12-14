/* Guard for the parent-search-query SEO pass (owner request, GSC-driven:
 * "best english tutor for 8 year olds online" was position 60, "51talk
 * alternative" position 6, "tutoring near me for elementary students"
 * position 1). The exact query wording must stay in the built pages'
 * titles/H1/FAQ - and the age pages must keep being generated (edit the
 * build scripts, never the built HTML). */
import { readFileSync } from 'node:fs'

const failures = []
const checks = { pass: 0, fail: 0 }
const test = (name, fn) => {
  try { fn(); checks.pass++; console.log(`  PASS  ${name}`) }
  catch (e) { checks.fail++; failures.push(`${name} -> ${e.message}`); console.log(`  FAIL  ${name} -> ${e.message}`) }
}
const must = (cond, msg) => { if (!cond) throw new Error(msg) }
const titleOf = (html) => {
  const t = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? ''
  return t.replace(/&amp;/g, '&')
}

console.log('--- Parent search query SEO ---')

test('ages 8-11 page targets "english tutor for 8 year olds online"', () => {
  const html = readFileSync('public/english-for-kids-ages-8-11.html', 'utf8')
  must(titleOf(html) === 'English Tutor for 8 Year Olds Online | Ages 8–11', `title drifted: ${titleOf(html)}`)
  must(html.includes('The best online English tutor for 8 year olds'), 'H1 lost the query wording')
  must(html.includes('What makes a good English tutor for an 8 year old online?'), 'query FAQ missing')
  must(html.split('What makes a good English tutor for an 8 year old online?').length - 1 === 2, 'visible FAQ and schema FAQ must both carry it')
})

test('ages 4-7 page targets the best-class query', () => {
  const html = readFileSync('public/english-for-kids-ages-4-7.html', 'utf8')
  must(titleOf(html) === 'Online English Tutor for Ages 4–7 | Kids Classes', `title drifted: ${titleOf(html)}`)
  must(html.includes('What is the best online English class for a 4 to 7 year old?'), 'query FAQ missing')
  must(!html.includes('from $6'), 'stale $6 pricing copy returned')
})

test('teens page keeps tutor wording', () => {
  const html = readFileSync('public/english-for-teens-ages-12-16.html', 'utf8')
  must(titleOf(html) === 'Online English Tutor for Teens 12–16 | TutorPro', `title drifted: ${titleOf(html)}`)
  must(html.includes('What is the best way to find an online English tutor for teenagers?'), 'query FAQ missing')
})

test('alternatives page leads with 51Talk alternative and stays honest', () => {
  const html = readFileSync('public/online-english-alternatives.html', 'utf8')
  must(titleOf(html) === '51Talk Alternative | Novakid & Preply Compared', `title drifted: ${titleOf(html)}`)
  must(html.includes('What makes TutorPro Online English different as a 51Talk alternative?'), 'query FAQ missing from schema')
  must(html.includes('We are not affiliated with 51Talk'), 'honesty line missing')
  must(!/better than 51Talk|cheaper than 51Talk|51Talk is (bad|worse)/i.test(html), 'a competitor claim appeared - only our own facts are allowed')
})

test('primary page targets "english tutor near me for elementary student"', () => {
  const html = readFileSync('public/primary-english.html', 'utf8')
  must(titleOf(html) === 'Primary English Tutor Online | Elementary Kids', `title drifted: ${titleOf(html)}`)
  must(html.includes('How do I find an English tutor near me for my elementary student?'), 'query FAQ missing')
})

test('the choosing-guide cross-links the age pages at their real URLs', () => {
  const post = readFileSync('public/blog/how-to-choose-online-english-class-for-kids.html', 'utf8')
  for (const href of ['href="/english-for-kids-ages-8-11.html"', 'href="/english-for-kids-ages-4-7.html"', 'href="/english-for-teens-ages-12-16.html"']) {
    must(post.includes(href), `missing ${href}`)
  }
  must(!post.includes('href="/blog/english-for-kids'), 'bogus /blog/ prefixed age links returned')
})

test('titles and descriptions stay inside Google limits', () => {
  for (const page of ['english-for-kids-ages-8-11', 'english-for-kids-ages-4-7', 'english-for-teens-ages-12-16', 'online-english-alternatives', 'primary-english']) {
    const html = readFileSync(`public/${page}.html`, 'utf8')
    must(titleOf(html).length <= 60, `${page} title ${titleOf(html).length} > 60`)
    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? ''
    must(desc.length <= 160, `${page} description ${desc.length} > 160`)
  }
})

test('age pages stay generator-owned (source of truth check)', () => {
  const gen = readFileSync('scripts/build-age-pages.mjs', 'utf8')
  must(gen.includes("title: 'English Tutor for 8 Year Olds Online | Ages 8–11',"), 'generator lost the retargeted title - was the built file hand-edited again?')
  const core = readFileSync('scripts/build-core-pages.mjs', 'utf8')
  must(core.includes("title: 'Primary English Tutor Online | Elementary Kids',"), 'core generator lost the primary title')
})

if (checks.fail) {
  console.log(`\nFAILURES (${checks.fail}):`)
  failures.forEach((f) => console.log(' - ' + f))
  process.exit(1)
}
console.log(`\nAll ${checks.pass} checks passed.`)
