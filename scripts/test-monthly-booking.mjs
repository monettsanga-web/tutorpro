/* Guard for the admin monthly repeat booking (owner request: "if i book a
 * student it will book all the days and time in that month").
 *
 * The behaviour must be: select a weekday+time pattern once, tick "repeat
 * weekly through a whole month", see an honest preview, and only matching
 * future dates get booked - past dates and already-booked slots are skipped
 * and reported, a hard cap applies, parents never see the control, and the
 * credit check still gates the expanded plan. */
import { readFileSync } from 'node:fs'

const failures = []
const checks = { pass: 0, fail: 0 }
const test = async (name, fn) => {
  try { await fn(); checks.pass++; console.log(`  PASS  ${name}`) }
  catch (e) { checks.fail++; failures.push(`${name} -> ${e.message}`); console.log(`  FAIL  ${name} -> ${e.message}`) }
}
const must = (cond, msg) => { if (!cond) throw new Error(msg) }

console.log('--- Monthly repeat booking ---')

/* Minimal browser shims so src modules import under plain Node. */
if (typeof globalThis.Blob === 'undefined') {
  globalThis.Blob = class { constructor(parts) { this.size = Buffer.byteLength(parts.join('')) } }
}
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
    key: (index) => [...store.keys()][index] ?? null,
    get length() { return store.size },
  }
}
if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = class { constructor() { throw new Error('sockets unused') } }
}

const { expandLessonsAcrossMonth, MONTHLY_BOOKING_CAP } = await import('../src/bookings.js')

/* 2026-12: Dec 1 is a Tuesday. Use a fixed "now" so the test never rots. */
const now = new Date('2026-11-20T09:00:00')

await test('repeats the selected weekday+time across the whole month', () => {
  /* Thu 2026-11-26 16:00 -> every Thursday in December 2026: 3, 10, 17, 24, 31 */
  const { lessons, skipped } = expandLessonsAcrossMonth([{ date: '2026-11-26', time: '16:00', duration: 25 }], '2026-12', { now })
  must(lessons.length === 5, `expected 5 Thursdays, got ${lessons.length}`)
  must(lessons.map((l) => l.date).join(',') === '2026-12-03,2026-12-10,2026-12-17,2026-12-24,2026-12-31', 'wrong dates')
  must(lessons.every((l) => l.time === '16:00' && l.duration === 25), 'time/duration drifted')
  must(skipped.length === 0, 'nothing should be skipped here')
})

await test('two selected times per weekday expand to both times on every matching date', () => {
  const { lessons } = expandLessonsAcrossMonth([
    { date: '2026-11-26', time: '16:00', duration: 25 },
    { date: '2026-11-26', time: '18:30', duration: 50 },
  ], '2026-12', { now })
  must(lessons.length === 10, `expected 10 lessons, got ${lessons.length}`)
  must(lessons.filter((l) => l.date === '2026-12-03').length === 2, 'both times must land on each Thursday')
})

await test('past dates in the chosen month are skipped with a reason', () => {
  /* "now" is Nov 20; repeat through November: Thursdays 5, 12 are past; 19 is past (today-1); 26 remains */
  const { lessons, skipped } = expandLessonsAcrossMonth([{ date: '2026-11-26', time: '16:00', duration: 25 }], '2026-11', { now })
  must(lessons.length === 1 && lessons[0].date === '2026-11-26', `only Nov 26 should remain, got ${lessons.map((l) => l.date)}`)
  must(skipped.length === 3 && skipped.every((s) => s.reason === 'date has passed'), 'past dates must be reported')
})

await test('dates that already carry a live booking are skipped, cancelled ones are not', () => {
  const existing = [
    { date: '2026-12-10', time: '16:00', status: 'confirmed' },
    { date: '2026-12-17', time: '16:00', status: 'cancelled' },
  ]
  const { lessons, skipped } = expandLessonsAcrossMonth([{ date: '2026-11-26', time: '16:00', duration: 25 }], '2026-12', { existingBookings: existing, now })
  must(!lessons.some((l) => l.date === '2026-12-10'), 'a confirmed booking must block that date')
  must(lessons.some((l) => l.date === '2026-12-17'), 'a cancelled booking must NOT block the date')
  must(skipped.some((s) => s.date === '2026-12-10' && s.reason === 'already booked'), 'skip reason missing')
})

await test('the monthly cap is enforced and over-cap dates are reported', () => {
  /* Every day of December at two times = 62 wanted lessons > cap */
  const base = []
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const date = `2026-11-${22 + weekday}` /* Nov 22-28 covers all seven weekdays */
    base.push({ date, time: '10:00', duration: 25 }, { date, time: '14:00', duration: 25 })
  }
  const { lessons, skipped } = expandLessonsAcrossMonth(base, '2026-12', { now })
  must(lessons.length === MONTHLY_BOOKING_CAP, `expected cap ${MONTHLY_BOOKING_CAP}, got ${lessons.length}`)
  must(skipped.some((s) => s.reason.includes('cap')), 'over-cap skips must say so')
})

await test('an invalid or missing month throws; an empty selection is a no-op', () => {
  let threw = false
  try { expandLessonsAcrossMonth([{ date: '2026-11-26', time: '16:00' }], 'december', { now }) } catch { threw = true }
  must(threw, 'a bad month must throw')
  const empty = expandLessonsAcrossMonth([], '2026-12', { now })
  must(empty.lessons.length === 0 && empty.skipped.length === 0, 'empty selection must stay empty')
})

/* --- UI wiring: admin-only, preview, submit, credits --- */
const dash = readFileSync('src/Dashboards.jsx', 'utf8')
await test('the repeat control exists only for admin bookings', () => {
  const uiAt = dash.indexOf('monthly-repeat-card')
  must(uiAt > -1, 'control missing')
  const gate = dash.slice(uiAt - 200, uiAt)
  must(gate.includes('{adminBooking && ('), 'control is not wrapped in an adminBooking gate')
  const panelAt = dash.lastIndexOf('function BookLessonPanel', uiAt)
  must(panelAt > -1, 'control is not inside BookLessonPanel')
})
await test('submit books the expanded plan and never books an empty month silently', () => {
  const submitAt = dash.indexOf('const useMonthlyPlan = adminBooking && monthlyRepeat && monthPlan')
  must(submitAt > -1, 'submit does not use the month plan')
  const slice = dash.slice(submitAt, submitAt + 1800)
  must(slice.includes('for (const selection of lessonsToBook)'), 'the loop must iterate the expanded plan')
  must(slice.includes('Every matching date in that month has passed or is already booked'), 'empty-plan honesty message missing')
  must(slice.includes('useCredits && lessonsToBook.length > balance'), 'credit check must gate the EXPANDED plan')
})
await test('skipped dates are reported to the admin after booking', () => {
  must(dash.includes('monthly-repeat-skipped') && dash.includes('date{skippedNotice.skipped === 1 ? \'\' : \'s\'} were skipped'), 'skipped report missing')
  must(dash.includes('const [skippedNotice, setSkippedNotice] = useState(null)'), 'skipped state missing')
})
await test('a live preview shows count, sample dates and skip reasons before booking', () => {
  must(dash.includes('monthly-repeat-preview') && dash.includes('Will book <strong>{monthPlan.lessons.length}</strong>'), 'preview missing')
  const planAt = dash.indexOf('const monthPlan = adminBooking && monthlyRepeat')
  must(planAt > -1 && dash.slice(planAt, planAt + 220).includes('expandLessonsAcrossMonth(selectedLessons, repeatMonth'), 'preview must use the same expander as submit')
})
const css = readFileSync('src/dashboard.css', 'utf8')
await test('the control is styled', () => {
  for (const cls of ['.monthly-repeat-card', '.monthly-repeat-toggle', '.monthly-repeat-preview', '.monthly-repeat-skipped']) {
    must(css.includes(cls), `missing ${cls}`)
  }
})

if (checks.fail) {
  console.log(`\nFAILURES (${checks.fail}):`)
  failures.forEach((f) => console.log(' - ' + f))
  process.exit(1)
}
console.log(`\nAll ${checks.pass} checks passed.`)
