/**
 * Social sign-in guard (owner approval, 2026-12: Google first, Facebook once
 * Meta approves the app).
 *
 * WHAT COULD GO WRONG, AND WHAT THIS WATCHES
 * ------------------------------------------
 * 1. A 13th serverless function. The project deploys exactly 12, which is the
 *    Vercel Hobby limit, and one more fails the deployment outright. The whole
 *    design exists to avoid that: Supabase hosts the OAuth callback and the
 *    EXISTING register route writes the profile row.
 * 2. A ghost family. An OAuth login creates an auth user and, on this project,
 *    no `profiles` row - the fault that made registrations invisible to the
 *    administrator. So the row has to be written, and read back to prove it.
 * 3. Trusting the browser. The identity must come from Supabase's answer about
 *    the caller's own access token, never from the request body, and the role
 *    written must always be 'student' - a social button is not a way in as a
 *    teacher or an administrator.
 * 4. Two accounts for one family. If the email already belongs to a password
 *    account, that must be reported, not duplicated.
 * 5. Breaking the route everybody else uses. The email-and-password path keeps
 *    every validation it had.
 * 6. A button that cannot work. Providers are read from Supabase at runtime, so
 *    nothing is shown until the owner enables it, and nothing is shown to a
 *    visitor in mainland China, where Google and Facebook are blocked. The
 *    email form stays the primary route in every case.
 *
 * Run: node scripts/test-social-signup.mjs
 */

import { readFileSync, readdirSync } from 'node:fs'

let pass = 0
let fail = 0
const ok = (condition, message) => {
  if (condition) { pass += 1; console.log(`  ok  ${message}`) } else { fail += 1; console.error(`FAIL  ${message}`) }
}
const read = (path) => readFileSync(path, 'utf8')

const route = read('api/auth/register.js')
const socialAuth = read('src/socialAuth.js')
const component = read('src/SocialSignIn.jsx')
const profiles = read('src/cloudProfiles.js')
const auth = read('src/auth.js')
const modal = read('src/AuthModal.jsx')
const app = read('src/App.jsx')

console.log('--- social sign-in: Google and Facebook registration ---')

/* --- 1. the Hobby function limit ------------------------------------ */
const apiFiles = readdirSync('api', { recursive: true })
  .filter((name) => name.endsWith('.js'))
  .filter((name) => !name.split('/').pop().startsWith('_'))
ok(apiFiles.length === 12, `still exactly 12 deployed serverless functions (found ${apiFiles.length}) - a 13th fails the Hobby deployment`)

/* --- 2. the route writes the profile row, and proves it -------------- */
ok(route.includes("=== 'social-profile'"), 'the existing register route has a social-profile mode')
ok(route.indexOf("=== 'social-profile'") < route.indexOf('password.length < 8'),
  'the social mode returns before the password validation, so it is not blocked by a rule that does not apply to it')
ok(route.includes('supabase.auth.getUser(token)'), 'the identity is verified server-side against the caller\'s own access token')
ok(!/body\.(userId|user_id|uid|role)/.test(route.slice(route.indexOf('async function writeSocialProfile'))),
  'the social mode takes no identity or role from the request body')
ok(/provider !== 'google' && provider !== 'facebook'/.test(route), 'only Google and Facebook sessions are accepted')
const socialRow = route.slice(route.indexOf('async function writeSocialProfile'))
ok(/role: 'student'/.test(socialRow) && !/role: requestedRole/.test(socialRow),
  "a social sign-in is always a family account - never a teacher or an administrator")
ok(socialRow.includes("select('*').eq('id', user.id).maybeSingle()") && socialRow.includes('created: false'),
  'an existing row is returned rather than written twice, so a refresh or a double tap is harmless')
ok(/409/.test(socialRow) && /already has a TutorPro account with a password/.test(socialRow),
  'an email that already belongs to a password account is reported, not duplicated')
ok(socialRow.includes('.upsert(row') && socialRow.indexOf('.upsert(row') < socialRow.indexOf('data: check, error: readError'),
  'the row is read back after writing, because "no error" is not "the row is there"')
ok(!/split\('@'\)\[0\]/.test(socialRow), 'no parent name is invented from the local part of an email address')
ok(socialRow.includes('children: []'), 'the family arrives with no learner, which opens the existing "Finish this student registration" view')

/* --- 3. the email-and-password route is untouched -------------------- */
ok(route.includes('Choose a password of at least 8 characters.'), 'password registration still requires 8 characters')
ok(route.includes('Complete the parent and student profile before creating the account.'),
  'password registration still requires the parent and learner details')
ok(route.includes("This route creates family accounts and teacher applications only."),
  'the role rule for the form path is unchanged')

/* --- 4. providers are discovered, never assumed ---------------------- */
ok(socialAuth.includes('/auth/v1/settings') && socialAuth.includes('external[provider.id] === true'),
  'which providers exist is read from Supabase at runtime, so the buttons appear when the owner enables them')
ok(/catch \{[\s\S]{0,320}cachedProviders = \[\]/.test(socialAuth), 'a failed lookup means "no social route", never "assume it is enabled"')
ok(socialAuth.includes("VITE_SOCIAL_SIGNUP"), 'the whole feature can be switched off without touching Supabase')
ok(socialAuth.includes("track('social_signin_started', { provider })"), 'which provider a parent chooses is measured, provider name only')

/* --- 5. China, and the primary route --------------------------------- */
ok(component.includes('if (chineseVisitor || providers.length === 0) return null'),
  'nothing is shown to a visitor in mainland China, where Google and Facebook are blocked, nor before a provider is enabled')
ok(read('src/AuthProviderPicker.jsx').includes('请不要使用 Gmail'),
  'the existing Chinese guidance to use QQ, 163, 126, Outlook or Yahoo is untouched')
ok(component.includes('We only receive your name and email address'),
  'the parent is told what is shared before they click, not afterwards in a policy')
ok(modal.includes('<SocialSignIn mode="register" />') && modal.includes('<SocialSignIn mode="login" />'),
  'the buttons are on both the registration and the login view - a social family has no password to type')
ok(modal.includes('registerStep === 1 && <SocialSignIn'),
  'they appear on step 1 only: no provider can supply the learner details step 2 asks for')
ok(modal.includes('<AuthProviderPicker') && modal.includes('auth-form--registration') && modal.includes('auth-form--login'),
  'the email-and-password form is still the primary route on both views')

/* --- 6. the return leg ------------------------------------------------ */
ok(profiles.includes('export async function bootstrapSocialCloudProfile'),
  'the session is turned into a profile row by the existing route, not a new function')
ok(profiles.includes("authorization: `Bearer ${token}`") && profiles.includes("mode: 'social-profile'"),
  'the browser sends its own session token and nothing else')
ok(/provider !== 'google' && provider !== 'facebook'\) return null/.test(auth),
  'completeSocialSignIn ignores any session that is not a social one, so password logins keep their existing boot path')
ok(auth.includes('mergeCloudAccounts([bootstrapped.account])[0]') && auth.includes('writeSessionId(account.id)'),
  'a social family is stored and signed in exactly like a registered one')
ok(app.includes('if (currentAccount || !readSocialPending()) return undefined'),
  'the boot effect only runs after a parent actually tapped a social button')
ok(app.includes("track('parent_account_created', { path: `social-${result.provider}` })") && app.includes('if (result.created)'),
  'a social registration is counted once, as a parent account created, and only when it really was created')
ok(app.includes('social-signin-alert') && app.includes('Log in with your password'),
  'a social sign-in that cannot complete tells the parent why and offers the password route')

/* --- 7. it has to be LEGIBLE on the light auth panel ------------------
   The first cut of these styles assumed a dark surface: white text on the
   cream auth panel (--cream-2) with a white-on-white border, which is a
   button that exists only in the DOM. The panel is light, so the button uses
   Google's own language - white card, visible border, dark text - and the
   icon is big enough to recognise at arm's length from a phone. */
const css = read('src/styles.css')
const buttonCss = css.slice(css.indexOf('.social-signin__button {'), css.indexOf('.social-signin__button:hover'))
ok(buttonCss.includes('background: #fff') && buttonCss.includes('color: #241046'),
  'the button is dark text on a white card, legible on the light auth panel')
ok(buttonCss.includes('border: 1px solid #c9c2d6'), 'the button border is visible against cream, not white-on-white')
ok(buttonCss.includes('min-height: 52px'), 'the button is a real tap target, not a line of text')
ok(/<Icon size=\{(\d+)/.test(component) && Number(component.match(/<Icon size=\{(\d+)/)[1]) >= 20,
  'the provider icon is at least 20px, so the G is recognisable')
ok(/\.social-signin__scope[\s\S]{0,160}color: #5d5570/.test(css), 'the scope note is dark enough to read on cream')

/* --- 8. the owner's own checklist is in the repo --------------------- */
const docs = read('docs/social-signup.md')
ok(docs.includes('losmkvvwzijipqrlelyt.supabase.co/auth/v1/callback'), 'the docs carry the exact redirect URI to paste into Google and Meta')
const fbGuide = read('docs/facebook-signup.md')
ok(fbGuide.includes('losmkvvwzijipqrlelyt.supabase.co/auth/v1/callback'),
  'the Facebook guide carries the exact redirect URI to paste into Meta')
ok(/no App Review needed/i.test(fbGuide) && /Development.*Live|Live.*mode/i.test(fbGuide),
  'the Facebook guide says no App Review is needed for email + public_profile and that going Live is the step')
ok(/does \*\*not\*\* require App Review/i.test(docs),
  'the main social sign-in doc no longer claims Facebook needs App Review')
ok(/Redirect URLs|Site URL/i.test(docs), 'the docs cover the Supabase URL configuration')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
