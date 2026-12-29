/**
 * Social sign-in — Google first, Facebook once Meta approves the app.
 *
 * WHY THIS IS A SEPARATE MODULE
 * -----------------------------
 * Owner approval, 2026-12: offer "sign up with Facebook and Gmail" for easy
 * registration. Three things make this more than a button:
 *
 * 1. THE BUTTONS MUST NOT EXIST UNTIL THE PROVIDER DOES.
 *    Supabase refuses an OAuth sign-in for a provider that is not enabled in
 *    the project, so a button shown too early is a button that fails in front
 *    of a parent. The provider list is therefore read at runtime from
 *    Supabase's own `/auth/v1/settings`, which reports exactly which external
 *    providers are switched on. Nothing to deploy when the owner pastes the
 *    Google keys in: the button appears by itself. If the lookup fails for any
 *    reason the answer is "no providers", never "assume they are there".
 *
 * 2. EMAIL AND PASSWORD STAY THE PRIMARY ROUTE.
 *    Google and Facebook are both blocked in mainland China, and this site
 *    deliberately serves Chinese families (see the China page and the VooV
 *    fallback). So for a Chinese visitor the buttons are not shown at all, the
 *    existing guidance about using QQ/163/126/Outlook/Yahoo stays exactly as
 *    it is, and nothing here can ever become the only way in.
 *
 * 3. NO NEW SERVERLESS FUNCTION.
 *    The project deploys exactly 12 Vercel functions, which is the Hobby plan
 *    limit — a 13th makes the deployment fail. Supabase hosts the OAuth
 *    callback itself, and the profile row an OAuth login still needs is
 *    written by the EXISTING /api/auth/register route in a new verified mode
 *    (see that file). test-social-signup asserts the function count.
 *
 * The redirect flow also means no Facebook SDK and no third-party cookie is
 * loaded on any page until a parent actually clicks, which is the right
 * posture for the European families this site targets.
 */

import { track } from '@vercel/analytics'

export const SOCIAL_PROVIDERS = [
  { id: 'google', label: 'Continue with Google', short: 'Google' },
  { id: 'facebook', label: 'Continue with Facebook', short: 'Facebook' },
]

/* Set the moment a parent clicks, read when the site comes back from the
   provider. Without it every page load would go looking for a social session
   that does not exist. */
const PENDING_KEY = 'tutorpro-social-pending'

/* Cached per page load: the answer cannot change while a parent is filling in
   a form, and the modal is opened and closed repeatedly. */
let cachedProviders = null

/**
 * The owner can switch the whole feature off with VITE_SOCIAL_SIGNUP=off
 * without touching Supabase — useful if a provider misbehaves and the buttons
 * need to disappear before the keys are revoked.
 */
export function socialSignInAllowed() {
  const flag = String((typeof import.meta !== 'undefined' && import.meta.env?.VITE_SOCIAL_SIGNUP) || '').toLowerCase()
  return flag !== 'off' && flag !== 'false' && flag !== '0'
}

/** Providers this Supabase project actually has enabled, in button order. */
export async function enabledSocialProviders() {
  if (!socialSignInAllowed()) return []
  if (cachedProviders) return cachedProviders
  try {
    const { supabase, supabaseUrl, supabaseKey, isSupabaseConfigured } = await import('./supabaseClient.js')
    if (!isSupabaseConfigured || !supabase) return []
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
    })
    if (!response.ok) return []
    const settings = await response.json()
    const external = settings && typeof settings.external === 'object' ? settings.external : {}
    cachedProviders = SOCIAL_PROVIDERS.filter((provider) => external[provider.id] === true)
  } catch {
    /* Offline, blocked, or a project that has not been configured yet: the
       honest answer is that no social route is available, and the email form
       is still right there. */
    cachedProviders = []
  }
  return cachedProviders
}

export function markSocialPending(provider) {
  try { window.localStorage.setItem(PENDING_KEY, provider) } catch { /* private browsing: the return leg falls back to the session check */ }
}

export function readSocialPending() {
  try { return window.localStorage.getItem(PENDING_KEY) || '' } catch { return '' }
}

export function clearSocialPending() {
  try { window.localStorage.removeItem(PENDING_KEY) } catch { /* nothing to clear */ }
}

/**
 * Send the parent to their provider. Supabase handles the callback and brings
 * them back to `redirectTo` with a session; App.jsx finishes the job.
 */
export async function startSocialSignIn(provider) {
  const known = SOCIAL_PROVIDERS.some((candidate) => candidate.id === provider)
  if (!known) throw new Error('That sign-in method is not available.')
  const { supabase } = await import('./supabaseClient.js')
  if (!supabase) throw new Error('Cloud sign-in is not available right now. Please use your email and password.')

  markSocialPending(provider)
  track('social_signin_started', { provider })

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      /* Back to the homepage, which is where the boot effect picks the
         session up. This URL has to be in Supabase's Redirect URLs list. */
      redirectTo: `${window.location.origin}/`,
      /* Google only: let a parent choose WHICH Google account, because a
         family tablet is often signed into somebody else's. */
      queryParams: provider === 'google' ? { access_type: 'offline', prompt: 'select_account' } : undefined,
    },
  })

  if (error) {
    clearSocialPending()
    const message = String(error.message || '')
    if (/provider.*not enabled|invalid provider|unsupported provider/i.test(message)) {
      cachedProviders = null
      throw new Error('That sign-in method is not switched on yet. Please register with your email instead.')
    }
    throw new Error('We could not open that sign-in page. Please register with your email instead.')
  }
}
