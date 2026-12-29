import { useEffect, useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { SiFacebook } from 'react-icons/si'
import { Loader2 } from 'lucide-react'
import { enabledSocialProviders, startSocialSignIn } from './socialAuth.js'
import { currentVisitorLocale, isChineseVisitor, subscribeToVisitorLocale } from './visitorLocale.js'

/**
 * "Continue with Google / Facebook" — the easy registration route.
 *
 * WHAT IT PROMISES A PARENT
 * -------------------------
 * No password to invent and remember, and the only things the site receives
 * are a name and an email address. That sentence is on the component itself,
 * because a parent deciding whether to hand over a Google account deserves to
 * know the scope before they click, not in a privacy policy afterwards.
 *
 * WHEN IT RENDERS NOTHING
 * -----------------------
 * - the provider is not enabled in Supabase yet (checked at runtime, so the
 *   buttons appear the moment the owner pastes the keys in, and disappear if
 *   a provider is ever switched off)
 * - the lookup failed, or cloud auth is unavailable
 * - the visitor is in mainland China, where Google and Facebook are both
 *   blocked. Those families keep the existing guidance to register with QQ,
 *   163, 126, Outlook or Yahoo; showing them a button that cannot work would
 *   be worse than showing them nothing.
 *
 * In every one of those cases the email-and-password form below is untouched
 * and remains the primary route. This component can only ever add a way in.
 */

const ICONS = { google: FcGoogle, facebook: SiFacebook }

export default function SocialSignIn({ mode = 'register' }) {
  const [providers, setProviders] = useState([])
  const [busy, setBusy] = useState('')
  const [failed, setFailed] = useState('')
  const [visitorLocale, setVisitorLocale] = useState(currentVisitorLocale)

  useEffect(() => subscribeToVisitorLocale(setVisitorLocale), [])

  useEffect(() => {
    let cancelled = false
    enabledSocialProviders().then((list) => { if (!cancelled) setProviders(list) })
    return () => { cancelled = true }
  }, [])

  const chineseVisitor = isChineseVisitor(visitorLocale)
  if (chineseVisitor || providers.length === 0) return null

  const go = async (provider) => {
    setBusy(provider)
    setFailed('')
    try {
      await startSocialSignIn(provider)
      // Success means the browser is on its way to Google or Facebook, so the
      // spinner stays until this page is replaced.
    } catch (error) {
      setBusy('')
      setFailed(error.message || 'That sign-in method did not work. Please register with your email instead.')
    }
  }

  return (
    <div className="social-signin">
      <div className="social-signin__buttons">
        {providers.map(({ id, label, short }) => {
          const Icon = ICONS[id]
          return (
            <button
              type="button"
              key={id}
              className={`social-signin__button social-signin__button--${id}`}
              disabled={Boolean(busy)}
              onClick={() => go(id)}
            >
              {busy === id
                ? <Loader2 size={17} className="social-signin__spinner" aria-hidden="true" />
                : <Icon size={17} aria-hidden="true" />}
              <span>{busy === id ? `Opening ${short}…` : label}</span>
            </button>
          )
        })}
      </div>
      <p className="social-signin__scope">
        No password to remember. We only receive your name and email address.
      </p>
      {failed && <p className="social-signin__error" role="alert">{failed}</p>}
      <div className="social-signin__divider">
        <span>{mode === 'login' ? 'or log in with email' : 'or register with email'}</span>
      </div>
    </div>
  )
}
