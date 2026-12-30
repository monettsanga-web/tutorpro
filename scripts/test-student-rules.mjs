// Guards the student "Class rules" tab: wired into the dashboard, every claim
// matches the public policy, and nothing from the old draft slipped back in.
import { readFileSync } from 'node:fs'

let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`${cond ? '  ok ' : 'FAIL '} ${label}`) }
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

const rules = read('src/StudentRules.jsx')
const dash = read('src/Dashboards.jsx')
const faq = read('public/faq.html')

console.log('\nstudent class rules\n')

ok(dash.includes("'rules', 'curriculum'") && dash.includes("STUDENT_SECTIONS = ['overview', 'book', 'lessons', 'rules'"),
  'the rules tab is a student section')
ok(/id: 'rules', label: 'Class rules'/.test(dash), 'the rules tab appears in the student navigation')
ok(dash.includes("{active === 'rules' && <StudentRulesPanel />}"), 'the rules tab renders the panel')
ok(dash.includes("import { StudentRulesPanel } from './StudentRules.jsx'"), 'the panel is imported into the dashboard')

ok(/12 hours before/.test(rules) && /12 hours/.test(faq), 'the 12-hour cancellation rule matches the public FAQ')
ok(/14 days/.test(rules) && /14 days/.test(faq), 'the 14-day refund window matches the public FAQ')

// Claims the owner's draft made that are not true of the product.
ok(!/adult|business english/i.test(rules), 'no adult or Business English content (children and teens only)')
ok(!/certified/i.test(rules), 'no "certified teacher" claim unless the teacher qualifications are verified')
ok(!/official cambridge/i.test(rules), 'no official-Cambridge claim (we prepare for Cambridge exams, we are not a centre)')
ok(!/lose the session|forfeit|forfeited/i.test(rules), 'no "lose the session" penalty (not a published policy)')
ok(!/customer service team is in charge/i.test(rules), 'no "only customer service books" rule (families book themselves)')
ok(!/\bAUB\b/i.test(rules), 'no AUB QR payment claim (AUB is for China visitors only)')
ok(!/problem on our side|at no cost/i.test(rules), 'no unpublished reschedule promise')

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
