/**
 * Visitor-prompt guard (owner, 2026-12).
 *
 * THE RULE
 * --------
 * A website visitor - somebody who has not registered and may never come back
 * - must be told two things: the first trial class is free and needs no card,
 * and there are two ways to get it, register on the website or contact us.
 * Both routes have to be one tap away, on the pages visitors actually land on
 * from Google, not only on the homepage.
 *
 * WHAT THIS CHECKS
 * ----------------
 *   1. every generated static page carries the prompt bar, with a working
 *      registration link and the contact channels
 *   2. the copy says "register on the website" and "contact us" - a bar that
 *      only says "book now" does not tell a hesitant parent there is a human
 *      to ask first
 *   3. the bar cannot cover the page it sits on (body padding) and cannot
 *      depend on JavaScript, because the static pages ship none
 *   4. the copy lives in exactly one place: scripts/visitor-prompt.mjs,
 *      imported by every generator. Eleven hand-copied versions would drift.
 *   5. the React strip on the homepage says the same thing and is wired to the
 *      real registration modal, with WeChat/KakaoTalk copying their IDs rather
 *      than linking to a deep link that does not exist
 *
 * Run: node scripts/test-visitor-prompt.mjs
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

let pass = 0
let fail = 0
const ok = (condition, message) => {
  if (condition) { pass += 1; console.log(`  ok  ${message}`) } else { fail += 1; console.error(`FAIL  ${message}`) }
}
const read = (path) => readFileSync(path, 'utf8')

/* Pages that legitimately do not carry the bar:
   - contact.html: it IS the contact route the bar points to, so a bar there
     would send a visitor to the page they are already on
   - google…/naver… html files: search-console and naver verification tokens
   - online-english-classes-china.html and cn/: the Chinese-access pages are
     built by build-country-pages.mjs with their own zh shell, and an English
     bar over a Chinese page would undercut the one page mainland families can
     actually read
   - index.html: the homepage renders the React strip instead, so injecting
     the static bar there would show a visitor two prompts for one thing

   Everything else must have it, including the seven pages no live generator
   writes (about, privacy-policy, terms, refund-policy, let-passers,
   online-english-alternatives, 404). Those are committed static files —
   build-legal-pages.mjs claims four of them but is stale and is not part of
   `npm run build`; running it would regress them to an older shell and
   clobber contact.html. They carry the same imported snippet, and
   build-legal-pages.mjs has the injection too, so the bar survives if that
   generator is ever revived. */
const EXEMPT = /^contact\.html$|^google[0-9a-f]+\.html$|^naver[0-9a-f]+\.html$|^online-english-classes-china\.html$|^index\.html$/
const EXEMPT_DIRS = ['cn', 'assets']

const walk = (dir, base = dir) => readdirSync(dir).flatMap((name) => {
  const full = resolve(dir, name)
  if (statSync(full).isDirectory()) return EXEMPT_DIRS.includes(name) && dir === base ? [] : walk(full, base)
  return full.endsWith('.html') ? [full] : []
})

const pages = walk('public')
const targets = pages.filter((file) => !EXEMPT.test(file.split('/').pop()))
const missing = targets.filter((file) => !read(file).includes('class="tp-bar"'))

console.log('--- visitor prompt: register or contact us for the free trial ---')

ok(read('scripts/visitor-prompt.mjs').includes('export const VISITOR_PROMPT'),
  'the prompt copy lives in one shared module')
const generators = [
  'build-topic-pages', 'build-age-pages', 'build-global-pages', 'build-blog', 'build-core-pages',
  'build-subject-pages', 'build-landing-pages', 'build-pricing-page', 'build-legitimacy-page',
  'build-legal-pages', 'build-city-pages',
]
const notWired = generators.filter((g) => !read(`scripts/${g}.mjs`).includes("from './visitor-prompt.mjs'"))
ok(notWired.length === 0,
  `all ${generators.length} generators inject it${notWired.length ? ` (missing: ${notWired.join(', ')})` : ''}`)

ok(missing.length === 0,
  `every generated page carries the prompt bar (${targets.length} pages checked${missing.length ? `, missing: ${missing.slice(0, 6).map((m) => m.replace('public/', '')).join(', ')}${missing.length > 6 ? ' …' : ''}` : ''})`)
ok(targets.length >= 45, `the static site really does have that many pages (${targets.length})`)

/* --- what the bar has to say and offer ------------------------------ */
const sample = read('public/english-writing.html')
const bar = sample.slice(sample.indexOf('<aside class="tp-bar"'), sample.indexOf('</aside>', sample.indexOf('<aside class="tp-bar"')))
ok(/Free first trial class/.test(bar) && /no card needed/.test(bar), 'the bar states the trial is free and needs no card')
ok(/Register on the website/.test(bar), 'the bar tells the visitor to register on the website')
ok(/contact us and we will book it with you/.test(bar), 'the bar tells the visitor they can contact us instead')
ok(bar.includes('href="/?book=1"'), 'the registration call-to-action opens the real booking flow')
ok(bar.includes('wa.me/639625284849') && bar.includes('m.me/526047974195321'), 'WhatsApp and Messenger are one tap away')
ok(bar.includes('mailto:sejongenglish@yahoo.com'), 'the email address is one tap away')
ok(bar.includes('href="/contact.html"'), 'every channel, including WeChat and KakaoTalk, is one tap away')
ok(!/<h[1-6]/.test(bar), 'the bar adds no heading, so no page outline changes')
ok(!/<script/.test(bar), 'the bar needs no JavaScript - these pages ship none')
ok(read('scripts/visitor-prompt.mjs').includes('body { padding-bottom'), 'the page is padded so the bar never covers the last line of content')

/* --- the React strip on the homepage -------------------------------- */
const component = read('src/TrialPrompt.jsx')
const app = read('src/App.jsx')
ok(/Free first trial class — no card needed/.test(component) && /Register on the website/.test(component),
  'the homepage strip says the same thing as the static bar')
ok(component.includes('onRegister') && app.includes('<TrialPrompt onRegister={openRegistration} />'),
  'the strip is wired to the real registration modal')
ok(app.indexOf('<TrialPrompt') > app.indexOf('<Hero') && app.indexOf('<TrialPrompt') < app.indexOf('<WhyParents'),
  'the strip sits directly under the hero, not down with the footer channels')
ok(!/<h[1-6]/.test(component), 'the strip adds no heading to the homepage outline')
ok(component.includes("window.prompt('Copy this and add us:', value)"),
  'WeChat and KakaoTalk copy their IDs with a fallback, instead of linking to a deep link that does not exist')
ok(component.includes("track('trial_prompt_cta'"), 'which route a visitor chooses is measured')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
