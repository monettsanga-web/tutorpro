/**
 * Conversion-event tracking guard (Vercel Web Analytics, owner approval
 * 2026-12, supersedes draft PR #10).
 *
 * WHY THIS EXISTS
 * ---------------
 * The international brief asks for conversion tracking: registration, account
 * creation, student registration, free-trial booking, contact inquiries and
 * completed enrolment. Those events are worth nothing if a later refactor
 * silently deletes one, and they are dangerous if someone "improves" them by
 * attaching personal data - every property must stay a count, a flag or a
 * channel name. This guard checks both directions:
 *
 *   1. the package and the <Analytics /> component are wired in
 *   2. each conversion point still fires its event
 *   3. no event property carries an email, a name, a message body or a
 *      password
 *
 * Events fire client-side through @vercel/analytics; on the static contact
 * page they go through the platform-injected window.va queue, guarded so a
 * missing script can never break the thank-you message.
 *
 * Run: node scripts/test-analytics-events.mjs
 */

import { readFileSync } from 'node:fs'

let pass = 0
let fail = 0
const ok = (condition, message) => {
  if (condition) { pass += 1; console.log(`  ok  ${message}`) } else { fail += 1; console.error(`FAIL  ${message}`) }
}
const read = (path) => readFileSync(path, 'utf8')

const pkg = JSON.parse(read('package.json'))
const main = read('src/main.jsx')
const profiles = read('src/cloudProfiles.js')
const dashboards = read('src/Dashboards.jsx')
const chat = read('src/SupportChatWidget.jsx')
const contact = read('public/contact.html')

console.log('--- Vercel Web Analytics conversion events ---')

ok(Boolean(pkg.dependencies?.['@vercel/analytics']), 'package.json depends on @vercel/analytics')
ok(main.includes("import { Analytics } from '@vercel/analytics/react'") && main.includes('<Analytics />'),
  'main.jsx renders the Analytics component, so pageviews and the event queue exist')

ok(profiles.includes("track('parent_account_created'"), 'a created parent account fires parent_account_created')
ok(profiles.includes("track('student_registered'"), 'registration also fires student_registered (the child record is created with it)')
ok(dashboards.includes("track('lesson_booked'"), 'a successful booking fires lesson_booked')
ok(dashboards.includes("track('free_trial_booked'"), 'a first-lesson trial booking fires free_trial_booked')
ok(dashboards.includes("track('enrollment_completed'"), 'a settled payment fires enrollment_completed')
ok(chat.includes("track('contact_inquiry'"), 'a support chat message that reaches the inbox fires contact_inquiry')
ok(/window\.va\('event', \{ name: 'contact_inquiry'/.test(contact), 'the static contact form fires contact_inquiry through the platform queue')

/* --- no personal data in event properties --- */
const prompt = read('src/TrialPrompt.jsx')

ok(prompt.includes("track('trial_prompt_cta'"), 'the visitor prompt records which route a visitor chose')

const eventLines = [
  ...profiles.split('\n').filter((line) => /track\(/.test(line)),
  ...prompt.split('\n').filter((line) => /track\(/.test(line)),
  ...dashboards.split('\n').filter((line) => /track\(/.test(line)),
  ...chat.split('\n').filter((line) => /track\(/.test(line)),
  ...contact.split('\n').filter((line) => /va\('event'/.test(line)),
]
ok(eventLines.length >= 7, `found the event call sites to inspect (${eventLines.length})`)
const leaking = eventLines.filter((line) => /email|password|parentName|childName|learner\.name|message\b|draft\b/i.test(line))
ok(leaking.length === 0,
  `no event property carries personal data${leaking.length ? `:\n      ${leaking.join('\n      ')}` : ''}`)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
