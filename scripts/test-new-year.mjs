// Guards the New Year theme: it switches off on its own, it respects reduced
// motion, the welcome card can always be closed, it is on every visitor page,
// and it is rebuilt into the pages on every build.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'

let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`${cond ? '  ok ' : 'FAIL '} ${label}`) }
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

const js = read('public/assets/new-year.js')
function require_css() { return read('public/assets/pages.css') }
const pkg = JSON.parse(read('package.json'))
const idx = read('index.html')

console.log('\nNew Year theme\n')

ok(/Date\.parse\('2027-01-11T00:00:00\+08:00'\)/.test(js), 'ends at the start of 11 January 2027 Manila time (so 10 January is the last full day)')
ok(/if \(!\(Date\.now\(\) < END\)\) return;/.test(js), 'returns before doing anything once the end date has passed')
ok(/prefers-reduced-motion: reduce/.test(js), 'checks the visitor\'s reduce-motion setting')
ok(/if \(reduceMotion\) \{ still\(\); return; \}/.test(js), 'reduce-motion visitors get a still sky, not an animation')
ok(/Escape/.test(js) && /data-tpny-close/.test(js) && /e\.target === backdrop/.test(js),
  'the welcome card closes with its button, the Escape key or a tap outside it')
ok(/aria-modal="true"/.test(js) && /aria-labelledby="tpny-title"/.test(js), 'the welcome card is announced as a dialog')
ok(/pointer-events:none/.test(js), 'the fireworks layer never blocks reading or taps')
ok(/tpny-canvas\{[^}]*z-index:9990/.test(js) && !/tpny-canvas\{[^}]*z-index:-1/.test(js), 'the fireworks sit above the page, not behind solid sections where they would be invisible')
ok(/html\.tpny-on header\.site-header/.test(js) && /@media \(max-width:640px\)/.test(js), 'the header takes the night-sky look, and the card becomes a bottom sheet on phones')
ok(/html\.tpny-on body\{background:/.test(js) && /content:"2027"/.test(js), 'the page background itself carries the New Year look (festive gradient, confetti, 2027 watermark)')
ok(/small \? \(intro \? 0\.8 : 0\.5\) : 1/.test(js) && /TRAIL = small \? 0\.38/.test(js) && /rockets\.length > \(intro \? 1 : 0\)/.test(js) && /INTRO_MS = 3200/.test(js),
  'phone fireworks open with a ~3s livelier show, then settle; one rocket at a time after that');
ok(/function confetti\(\)/.test(js) && /confetti\(\);\s*\n\s*var first/.test(js) && /if \(reduceMotion\) return;\s*\n\s*var c = document/.test(js),
  'a confetti burst fires when the welcome card opens, and never for reduced-motion visitors');
ok(/nav a,html\.tpny-on header\.site-header nav button[^}]*color:#241046/.test(js), 'the phone drawer keeps dark link text (not the bar\'s light text)')
ok(/tpny-canvas\{opacity/.test(js) || /max-width:640px\)\{\.tpny-canvas/.test(js), 'the fireworks layer is calmer on phones')
ok(/tp-bar__actions a\[href\^="mailto:"\]/.test(require_css()), 'the visitor bar drops Messenger and email on phones so it stays one row')
ok(/openLightSections/.test(js) && !/html\.tpny-on main>section[^}]*transparent/.test(js), 'only LIGHT sections go transparent; dark sections (trial block, contact hero) keep their own background')
ok(/btn--quiet[^}]*color:#241046/.test(js), 'the light header Log In pill keeps dark text')
ok(/min-height:48px/.test(js), 'phone buttons are at least 48px tall (thumb-sized)')
ok(!/🎆/.test(js), 'the card uses an SVG icon, not an emoji that may render as a box')
ok(/Welcome 2027!/.test(js), 'the card says Welcome 2027')
ok(/href="\/free-english-class\.html"/.test(js) && !/href="#/.test(js), 'the card links to a real page (the free trial page)')
ok(!/free trial[^.]*(guarantee|guaranteed|results|cards? (is )?required)/i.test(js), 'the card makes no guarantee or false claim')
ok(/MAX_PARTICLES = 420/.test(js) && /visibilitychange/.test(js), 'animation is capped and pauses while the tab is hidden')

// The date gate behaves: before the end date it runs, after it does nothing.
function runAt(ms) {
  const sandbox = {
    Date: { now: () => ms, parse: Date.parse },
    window: { matchMedia: () => ({ matches: false }) },
    document: { readyState: 'complete', createElement: () => ({ style: {}, setAttribute() {} }), head: { appendChild() {} }, body: { insertBefore() {}, appendChild() {}, firstChild: null }, addEventListener() {} },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, console,
  }
  sandbox.window.__tpNewYear = undefined
  vm.createContext(sandbox)
  // The stub has no canvas or DOM layout, so later drawing steps may throw.
  // What matters here is whether the theme switched itself on, which is set first.
  try { vm.runInContext(js, sandbox) } catch (e) { /* stub limits only */ }
  return { ran: sandbox.window.__tpNewYear === true }
}
const jan10 = Date.parse('2027-01-10T23:59:00+08:00')
const jan11 = Date.parse('2027-01-11T00:00:00+08:00')
ok(runAt(Date.parse('2026-12-31T20:00:00+08:00')).ran === true, 'runs on New Year\'s Eve (Manila)')
ok(runAt(jan10).ran === true, 'still runs at 23:59 on 10 January')
ok(runAt(jan11).ran !== true, 'does nothing from 11 January onward')

ok(idx.includes('<script src="/assets/new-year.js"></script>'), 'the React homepage loads the theme')
ok(pkg.scripts.build.includes('node scripts/new-year-theme.mjs && vite build'), 'npm run build adds the theme to every page before vite build')
ok(pkg.scripts['build:edgeone'].includes('node scripts/new-year-theme.mjs && vite build'), 'the edgeone build does too')
ok(/test:newyear/.test(pkg.scripts.test), 'the guard runs in npm test')

const pages = []
const walk = (d) => { for (const n of readdirSync(new URL(`../public/${d}`, import.meta.url))) {
  const rel = d ? `${d}/${n}` : n
  if (statSync(new URL(`../public/${rel}`, import.meta.url)).isDirectory()) walk(rel); else if (n.endsWith('.html')) pages.push(rel) } }
walk('')
const withHead = pages.filter((p) => read(`public/${p}`).includes('</head>'))
const missing = withHead.filter((p) => !read(`public/${p}`).includes('/assets/new-year.js'))
ok(missing.length === 0, `every public page with a <head> loads the theme (${withHead.length - missing.length}/${withHead.length})${missing.length ? ' missing: ' + missing.join(', ') : ''}`)

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
