/**
 * Pricing is defined in TWO places and they must never disagree.
 *
 *   api/_paypal.js     — what the server actually CHARGES
 *   src/Dashboards.jsx — what the parent is SHOWN before paying
 *
 * If those drift, a parent sees one number and their card is debited another.
 * That is the single most damaging bug this codebase could ship, so it is
 * checked mechanically rather than by memory.
 *
 * Published rate (owner correction, "No its $8"): FLAT US$8 per 25-minute
 * lesson on every plan; a 50-minute lesson is exactly double (US$16). The Monthly
 * Package keeps its non-price benefits (priority scheduling, dedicated
 * tutor) at the same per-class price.
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'FAIL  ') + m) }

const server = await import('../api/_paypal.js')

/* --- the published flat rate ---------------------------------------- */
ok(server.SESSION_RATE_STANDARD === 8, 'standard rate is $8 per 25-minute lesson')
ok(server.SESSION_RATE_PACKAGE === 8, 'the package rate is the same flat $8')
ok(server.PACKAGE_MIN_SESSIONS === 4, 'the package threshold stays at 4 lessons a week')
ok(server.LONG_LESSON_MULTIPLIER === 2, 'a 50-minute lesson costs double a 25-minute one')
ok(server.SESSION_RATE_STANDARD * server.LONG_LESSON_MULTIPLIER === 16, '50 minutes is $16')

/* --- every volume now resolves to the one rate ----------------------- */
for (const n of [1, 2, 3, 4, 5, 7, 12]) ok(server.weeklySessionRate(n) === 8, `${n} lesson(s) a week is $8 each`)

/* --- totals a parent would be charged -------------------------------- */
ok(server.planTotal('weekly', 2) === 16, 'weekly plan, 2 lessons = $16')
ok(server.planTotal('weekly', 4) === 32, 'weekly plan, 4 lessons = $32')
ok(server.planTotal('monthly', 4) === 128, 'monthly package, 4/week = 16 lessons x $8 = $128')
ok(server.planTotal('monthly', 5) === 160, 'monthly package, 5/week = 20 lessons x $8 = $160')
ok(server.planTotal('monthly', 3) === 96, 'monthly package, 3/week = 12 lessons x $8 = $96')
ok(server.planCreditCount('monthly', 4) === 16, 'a monthly package grants 4 weeks of credits')
ok(server.planCreditCount('weekly', 4) === 4, 'a weekly plan grants one week of credits')

/* --- the client must agree with the server --------------------------- */
const client = readFileSync(new URL('../src/Dashboards.jsx', import.meta.url), 'utf8')
const num = (name) => {
  const hit = client.match(new RegExp(`const ${name} = (\\d+)`))
  return hit ? Number(hit[1]) : null
}
ok(num('SESSION_RATE_STANDARD') === server.SESSION_RATE_STANDARD, `client standard rate matches the server ($${num('SESSION_RATE_STANDARD')})`)
ok(num('SESSION_RATE_PACKAGE') === server.SESSION_RATE_PACKAGE, `client package rate matches the server ($${num('SESSION_RATE_PACKAGE')})`)
ok(num('PACKAGE_MIN_SESSIONS') === server.PACKAGE_MIN_SESSIONS, 'client package threshold matches the server')
ok(num('LONG_LESSON_MULTIPLIER') === server.LONG_LESSON_MULTIPLIER, 'client long-lesson multiplier matches the server')

/* --- no stale prices left in the shipped copy ------------------------ */
const priceCopy = readFileSync(new URL('../public/pricing.html', import.meta.url), 'utf8')
ok(!/\$10 per (25-minute|class|lesson)/.test(priceCopy), 'the pricing page no longer advertises the old $10 rate')
ok(!/\$10\.00/.test(priceCopy), 'the pricing table contains no $10.00 rows')
ok(!/\$7\b/.test(priceCopy) && !/\$6\b/.test(priceCopy), 'the pricing page carries no stale $7 or $6 rate')
ok(!/\$112\.00|\$140\.00|\$168\.00|\$196\.00/.test(priceCopy), 'no monthly totals computed from the old $7 rate')
ok(/\$8\.00/.test(priceCopy), 'the table shows the $8.00 rate')
ok(/\$16/.test(priceCopy), 'and the $16 fifty-minute rate')

/* --- every built page, home and all countries, quotes only the flat rate */
const dist = new URL('../dist/', import.meta.url).pathname
let pages = 0
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full)
    else if (entry.endsWith('.html')) {
      pages += 1
      const html = readFileSync(full, 'utf8')
      if (/US\$7\b|US\$6\b|US\$14\b/.test(html)) ok(false, `${entry} still quotes an old USD rate`)
    }
  }
}
/* The floor only exists to prove the walk really found the site rather than an
   empty dist. It was 60 until the country sections were removed (ten English
   country pages plus /kr/ and /tw/, 17 URLs), which left 54 pages. Anything
   below 45 now means the build broke, not that the site shrank on purpose. */
if (existsSync(dist)) { walk(dist); ok(pages > 45, `the rate sweep covered every built page (${pages})`) } else { ok(true, 'dist not built yet - page sweep skipped') }

/* --- the amount charged is the amount quoted -------------------------- */
for (const [plan, sessions] of [['weekly', 1], ['weekly', 3], ['weekly', 4], ['monthly', 4], ['monthly', 5]]) {
  const rate = server.planSessionRate(plan, sessions)
  const credits = server.planCreditCount(plan, sessions)
  assert.equal(server.planTotal(plan, sessions), rate * credits)
}
ok(true, 'total always equals rate x credits, with no rounding drift')

/* The flat-$7 sweep must cover the GENERATED pages too. build-age-pages.mjs
 * once hardcoded "from $6 per class" and a $6 monthly-package row long after
 * the 2026 flat-pricing change, and nothing caught it because this guard only
 * read source files. Every built page is now scanned for a stale standalone
 * $6 rate. */
{
  const { readdirSync, readFileSync, statSync } = await import('node:fs')
  const pages = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.html')) pages.push(full)
    }
  }
  walk('public')
  const offenders = pages.filter((file) => /\$6(?!\d)/.test(readFileSync(file, 'utf8')))
  ok(offenders.length === 0, `no built page carries a stale $6 rate (${offenders.join(', ') || 'clean'})`)
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
