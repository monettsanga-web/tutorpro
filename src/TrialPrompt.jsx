import { useRef, useState } from 'react'
import { track } from '@vercel/analytics'
import { SiFacebook, SiKakaotalk, SiWechat, SiWhatsapp } from 'react-icons/si'
import { ArrowRight, Check, Copy, Mail } from 'lucide-react'

/**
 * The visitor prompt — register, or contact us, and book the free trial.
 *
 * WHY THIS EXISTS
 * ---------------
 * Owner, 2026-12: visitors need a prompt to register and to contact us to
 * book a free trial class.
 *
 * The homepage already has plenty of buttons, but they split into two camps
 * that never meet: "Sign up" up top, and the contact channels far down past
 * the reviews and the pricing table. A parent who is not ready to hand over
 * an email address has no visible way to ask a human first — and a parent who
 * is ready has to scroll to find out that the first class is free and needs
 * no card. This strip puts both routes in one line, directly under the hero,
 * where the decision is actually being made.
 *
 * DESIGN DECISIONS
 * ----------------
 * - **Inline, not floating.** The site already has fixed elements at the
 *   bottom of the viewport: the PWA install card, the guest action pill on
 *   phones, the China student prompt, the Messenger button when signed in.
 *   A fourth overlay would cover one of them or be covered by it. A strip in
 *   the document flow needs no dismissal, hides nothing, and still reads as a
 *   prompt because it is the first thing after the headline.
 * - **No heading element.** The homepage is guarded on exactly one H1 and a
 *   required set of H2s; a promotional strip has no business adding to the
 *   document outline, so it is a paragraph with emphasis.
 * - **WeChat and KakaoTalk copy, they do not link.** Neither has a dependable
 *   web deep link, and a link that opens nothing is worse than an extra tap.
 *   Same rule the welcome card and ContactChannels follow.
 * - **Every tap is measured.** `trial_prompt_cta` records which route a
 *   visitor chose, so the owner can see whether the prompt sends people to
 *   the form or to a chat. The property is the channel name only — never an
 *   email, a name or a message body.
 */

const WHATSAPP = 'https://wa.me/639625284849'
const MESSENGER = 'https://m.me/526047974195321'
const EMAIL = 'sejongenglish@yahoo.com'
const WECHAT_ID = 't_cora'
const KAKAO_ID = 'tutorpro_english'

export default function TrialPrompt({ onRegister }) {
  const [copied, setCopied] = useState('')
  const timerRef = useRef(0)

  const note = (action) => track('trial_prompt_cta', { action })

  const copy = async (value, action) => {
    note(action)
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // Refused on insecure origins and in some in-app browsers: prompting is
      // the fallback that still gets the ID into the parent's hands.
      window.prompt('Copy this and add us:', value)
      return
    }
    setCopied(action)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(''), 2400)
  }

  return (
    <section className="trial-prompt" aria-label="Book your free trial class">
      <p className="trial-prompt__lead">
        <strong>Free first trial class — no card needed.</strong> Register on the website, or contact us and we
        will book it with you.
      </p>
      <div className="trial-prompt__actions">
        <button type="button" className="trial-prompt__cta" onClick={() => { note('register'); onRegister('Visitor trial prompt') }}>
          Register free <ArrowRight size={15} />
        </button>
        <a
          className="trial-prompt__channel"
          href={WHATSAPP}
          target="_blank"
          rel="noreferrer"
          onClick={() => note('whatsapp')}
        >
          <SiWhatsapp size={15} /> WhatsApp
        </a>
        <a
          className="trial-prompt__channel"
          href={MESSENGER}
          target="_blank"
          rel="noreferrer"
          onClick={() => note('messenger')}
        >
          <SiFacebook size={15} /> Messenger
        </a>
        <a
          className="trial-prompt__channel"
          href={`mailto:${EMAIL}`}
          onClick={() => note('mail')}
        >
          <Mail size={15} /> {EMAIL}
        </a>
        <button
          type="button"
          className={`trial-prompt__channel ${copied === 'wechat' ? 'is-copied' : ''}`}
          onClick={() => copy(WECHAT_ID, 'wechat')}
          aria-label={`Copy our WeChat ID, ${WECHAT_ID}`}
        >
          {copied === 'wechat'
            ? <><Check size={15} /> Copied {WECHAT_ID}</>
            : <><SiWechat size={15} /> WeChat {WECHAT_ID} <Copy size={12} /></>}
        </button>
        <button
          type="button"
          className={`trial-prompt__channel ${copied === 'kakao' ? 'is-copied' : ''}`}
          onClick={() => copy(KAKAO_ID, 'kakao')}
          aria-label={`Copy our KakaoTalk ID, ${KAKAO_ID}`}
        >
          {copied === 'kakao'
            ? <><Check size={15} /> Copied {KAKAO_ID}</>
            : <><SiKakaotalk size={15} /> KakaoTalk {KAKAO_ID} <Copy size={12} /></>}
        </button>
      </div>
    </section>
  )
}
