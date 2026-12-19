import { useEffect, useRef, useState } from 'react'
import { track } from '@vercel/analytics'
import { Download, FileUp, Headphones, Languages, MessageCircle, Paperclip, RotateCcw, Send, ShieldCheck, X } from 'lucide-react'
import { getCurrentAccount } from './auth.js'
import {
  clearSavedSupportThread,
  createSupportConversation,
  downloadSupportAttachment,
  fetchSupportThread,
  notifyAdminOfSupportMessage,
  readSavedSupportThread,
  sendParentSupportMessage,
  uploadParentSupportAttachment,
} from './supportChat.js'
import { translateSupportText } from './supportTranslation.js'
import { currentVisitorLocale, isChineseVisitor, subscribeToVisitorLocale } from './visitorLocale.js'
import { SUPPORT_TOPICS, composeEscalationMessage, getSupportAnswer } from './supportKnowledge.js'
import { SUPPORT_CHAT_OPEN_EVENT } from './supportChatEvents.js'

function accountEmail(account) {
  const candidate = account?.email || account?.loginId || ''
  return candidate.includes('@') ? candidate : ''
}

/*
 * `docked` is the dashboard form of this widget: the same support
 * conversation, but as the small panel in the bottom-right corner that a
 * person's name opens — the shape every other chat on this site now uses.
 * It replaced a full page of chat embedded in the middle of the dashboard,
 * which you had to scroll past your own lesson list to reach.
 */
export default function SupportChatWidget({ embedded = false, docked = false, onClose, autoStartForAccount = false, audience = 'parent', openOnWebsiteEvent = false }) {
  const [account, setAccount] = useState(getCurrentAccount)
  const [locale, setLocale] = useState(currentVisitorLocale)
  const [open, setOpen] = useState(embedded || docked)
  const [credentials, setCredentials] = useState(readSavedSupportThread)
  const [thread, setThread] = useState(null)
  const [form, setForm] = useState(() => ({
    parentName: account?.parentName || '',
    email: accountEmail(account),
    message: '',
  }))
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState(null)
  const [translations, setTranslations] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiAnswer, setAiAnswer] = useState(() => getSupportAnswer('booking'))
  const messagesRef = useRef(null)
  const attachmentInputRef = useRef(null)
  const creatingRef = useRef(false)
  const supportLanguage = (locale.country || '').toUpperCase() === 'PH' ? 'en' : (locale.language || 'en')
  const chinese = isChineseVisitor({ language: supportLanguage, country: locale.country })
  const supportRoleLabel = audience === 'teacher' ? (chinese ? '教师客服' : 'Teachers Support') : (chinese ? '家长客服' : 'Parent Support')
  const supportStorageKey = account?.id ? `${audience}:${account.id}` : ''

  useEffect(() => {
    if (!openOnWebsiteEvent) return undefined

    const handleWebsiteOpen = (event) => {
      const message = String(event.detail?.message || '').trim()
      if (message) {
        if (credentials) setDraft(message)
        else setForm((current) => ({ ...current, message }))
      }
      setOpen(true)
    }

    window.addEventListener(SUPPORT_CHAT_OPEN_EVENT, handleWebsiteOpen)
    return () => window.removeEventListener(SUPPORT_CHAT_OPEN_EVENT, handleWebsiteOpen)
  }, [credentials, openOnWebsiteEvent])

  useEffect(() => {
    const refreshAccount = () => {
      const latest = getCurrentAccount()
      setAccount(latest)
      setForm((current) => ({
        ...current,
        parentName: current.parentName || latest?.parentName || '',
        email: current.email || accountEmail(latest),
      }))
    }
    window.addEventListener('storage', refreshAccount)
    window.addEventListener('tutorpro:data-change', refreshAccount)
    const unsubscribeLocale = subscribeToVisitorLocale(setLocale)
    return () => {
      window.removeEventListener('storage', refreshAccount)
      window.removeEventListener('tutorpro:data-change', refreshAccount)
      unsubscribeLocale()
    }
  }, [])

  useEffect(() => {
    if (!supportStorageKey) return undefined
    setCredentials(readSavedSupportThread(supportStorageKey))
    return undefined
  }, [supportStorageKey])

  useEffect(() => {
    /* The floating launcher must not sit on top of the panel that is
       already open, whether that panel is embedded or docked. */
    if (!embedded && !docked) return undefined
    document.body.classList.add('support-embedded-open')
    return () => document.body.classList.remove('support-embedded-open')
  }, [embedded, docked])

  useEffect(() => {
    if (!open || !credentials) return undefined
    let active = true
    const refresh = async () => {
      try {
        const next = await fetchSupportThread(credentials)
        if (active) {
          setThread(next)
          setError('')
        }
      } catch (refreshError) {
        if (active) setError(refreshError.message)
      }
    }
    refresh()
    const interval = window.setInterval(refresh, 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [open, credentials])

  useEffect(() => {
    const element = messagesRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [thread?.messages?.length, open])

  useEffect(() => {
    if (!thread?.messages?.length || !supportLanguage || supportLanguage === 'en') return undefined
    let active = true
    thread.messages.filter((message) => message.sender === 'admin' && !translations[message.id]).forEach(async (message) => {
      const translated = await translateSupportText(message.body, supportLanguage)
      if (active && translated) setTranslations((current) => ({ ...current, [message.id]: translated }))
    })
    return () => { active = false }
  }, [supportLanguage, thread?.messages, translations])

  useEffect(() => {
    if (!open || !embedded || !autoStartForAccount || credentials || !account || account.role === 'admin' || creatingRef.current) return undefined
    let cancelled = false
    const start = async () => {
      const saved = readSavedSupportThread(supportStorageKey)
      if (saved) {
        setCredentials(saved)
        return
      }
      const email = accountEmail(account) || (account.id ? `${account.id}@tutorpro.local` : '')
      if (!email) return
      creatingRef.current = true
      setLoading(true)
      setError('')
      try {
        const displayName = account.parentName || account.fullName || account.displayName || 'TutorPro Online English user'
        const nextCredentials = await createSupportConversation({
          parentName: displayName,
          email,
          language: supportLanguage || 'en',
          message: audience === 'teacher'
            ? `${displayName} opened a teacher website support chat.`
            : `${displayName} opened a family website support chat.`,
          accountMode: true,
          storageKey: supportStorageKey,
        })
        if (cancelled) return
        setCredentials(nextCredentials)
        setThread(await fetchSupportThread(nextCredentials))
      } catch (createError) {
        if (!cancelled) setError(createError.message)
      } finally {
        creatingRef.current = false
        if (!cancelled) setLoading(false)
      }
    }
    start()
    return () => { cancelled = true }
  }, [account, audience, autoStartForAccount, credentials, embedded, open, supportLanguage, supportStorageKey])

  if (account?.role === 'admin') return null

  const beginConversation = async (event) => {
    event.preventDefault()
    if (creatingRef.current) return
    if (form.parentName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(form.email.trim()) || !form.message.trim()) {
      setError(chinese ? '请填写姓名、有效邮箱和您的问题。' : 'Add your name, a valid email and your question.')
      return
    }
    const saved = readSavedSupportThread(supportStorageKey)
    if (saved) {
      setCredentials(saved)
      setThread(await fetchSupportThread(saved))
      return
    }
    creatingRef.current = true
    setLoading(true)
    setError('')
    try {
      const nextCredentials = await createSupportConversation({
        parentName: form.parentName.trim(),
        email: form.email.trim(),
        language: supportLanguage || 'en',
        message: form.message.trim(),
        accountMode: Boolean(account?.id),
        storageKey: supportStorageKey,
      })
      setCredentials(nextCredentials)
      const firstMessage = form.message.trim()
      setForm((current) => ({ ...current, message: '' }))
      setThread(await fetchSupportThread(nextCredentials))
      // Email the administrator. Deliberately after the conversation is saved,
      // and deliberately not awaited into the error path: a failed alert must
      // never look like a failed message.
      void notifyAdminOfSupportMessage(nextCredentials, firstMessage)
    } catch (createError) {
      setError(createError.message)
    } finally {
      creatingRef.current = false
      setLoading(false)
    }
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    const message = draft.trim()
    if ((!message && !attachment) || !credentials) return
    setLoading(true)
    setError('')
    try {
      if (attachment) await uploadParentSupportAttachment(credentials, attachment, message)
      else await sendParentSupportMessage(credentials, message)
      /* Conversion event (Vercel Web Analytics, owner approval 2026-12): a
         message that reached the support inbox is an inquiry. Channel only,
         never the message body. */
      track('contact_inquiry', { channel: 'chat' })
      setDraft('')
      setAttachment(null)
      if (attachmentInputRef.current) attachmentInputRef.current.value = ''
      setThread(await fetchSupportThread(credentials))
      void notifyAdminOfSupportMessage(credentials, message)
    } catch (sendError) {
      setError(sendError.message)
    } finally {
      setLoading(false)
    }
  }

  const chooseAttachment = (event) => {
    const file = event.target.files?.[0] || null
    if (file && file.size > (3 * 1024 * 1024)) {
      setError(chinese ? '附件大小不能超过 3 MB。' : 'Keep chat attachments under 3 MB.')
      event.target.value = ''
      return
    }
    setAttachment(file)
    setError('')
  }

  const startAgain = async () => {
    if (credentials?.accountMode) {
      setError('')
      setDraft('')
      setAttachment(null)
      setTranslations({})
      setThread(await fetchSupportThread(credentials).catch(() => thread))
      return
    }
    clearSavedSupportThread(supportStorageKey)
    setCredentials(null)
    setThread(null)
    setError('')
    setDraft('')
    setAttachment(null)
    setTranslations({})
  }

  const submitOnEnter = (event, submitHandler) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitHandler(event)
    }
  }

  const askAssistant = (topicOrQuestion = aiQuestion) => {
    const answer = getSupportAnswer(topicOrQuestion)
    setAiAnswer(answer)
    return answer
  }

  const useAssistantAnswer = () => {
    const answer = aiAnswer || askAssistant()
    const message = composeEscalationMessage(answer, aiQuestion)
    if (credentials) setDraft(message)
    else setForm((current) => ({ ...current, message }))
  }

  return (
    <div className={`support-widget ${embedded ? 'support-widget--embedded' : ''} ${docked ? 'support-widget--docked' : ''} ${open ? 'support-widget--open' : ''}`}>
      {!embedded && !open && <button className="support-launcher" onClick={() => setOpen(true)} aria-label={chinese ? '联系 TutorPro 管理员' : 'Chat with TutorPro Online English support'}><span><MessageCircle size={23} /></span><div><strong>{chinese ? '联系管理员' : 'Need help?'}</strong><small>{chinese ? '中文家长咨询' : 'Chat with us'}</small></div><i /></button>}

      {open && <section className="support-panel" role="dialog" aria-label={chinese ? '家长客服聊天' : 'Parent support chat'}>
        <header><span><Headphones size={21} /></span><div><strong>{supportRoleLabel}</strong><small>{chinese ? '给管理员留言，我们会尽快回复' : 'Message the administrator'}</small></div>{(!embedded || onClose) && <button onClick={() => (onClose ? onClose() : setOpen(false))} aria-label="Close chat"><X size={18} /></button>}</header>

        {!credentials && autoStartForAccount && account ? <div className="support-loading">{loading ? (chinese ? '正在打开对话…' : 'Opening your support chat…') : (error || (chinese ? '无法自动打开对话。' : 'Unable to open chat automatically.'))}</div> : !credentials ? <form className="support-start" onSubmit={beginConversation}>
          <div className="support-language-note"><Languages size={15} /><span>{chinese ? '您可以使用中文留言。管理员的回复会保存在这里。' : 'Write in English or Chinese. Replies stay in this private conversation.'}</span></div>
          {account?.role === 'student' && <div className="support-identified"><ShieldCheck size={14} /> {chinese ? '已识别为注册家长账户' : 'Registered family account identified'}</div>}
          {account?.role === 'teacher' && <div className="support-identified"><ShieldCheck size={14} /> {chinese ? '已识别为教师账户' : 'Registered teacher account identified'}</div>}
          <label><span>{chinese ? '家长姓名' : 'Parent name'}</span><input value={form.parentName} onChange={(event) => setForm((current) => ({ ...current, parentName: event.target.value }))} placeholder={chinese ? '请输入您的姓名' : 'Your name'} maxLength="100" /></label>
          <label><span>{chinese ? '联系邮箱' : 'Contact email'}</span><input type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder={chinese ? 'QQ、163、Outlook 或其他邮箱' : 'you@example.com'} maxLength="180" /></label>
          <label><span>{chinese ? '您的问题' : 'How can we help?'}</span><textarea value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} onKeyDown={(event) => submitOnEnter(event, beginConversation)} placeholder={chinese ? '请告诉我们您想咨询的问题…' : 'Tell us your question…'} maxLength="1000" /></label>
          {error && <div className="support-error">{error}</div>}
          <button type="submit" disabled={loading}>{loading ? (chinese ? '正在发送…' : 'Sending…') : (chinese ? '开始咨询' : 'Start conversation')} <Send size={16} /></button>
          {/*
            * The AI assistant sits BELOW the message box and starts collapsed.
            * It used to come first and was always expanded, which pushed the
            * actual message box and Send button to 1,336px and 1,480px inside
            * a 672px window — you had to scroll past the whole assistant to
            * say anything. Measured, not guessed.
            */}
          <details className="support-ai-card support-ai-card--collapsed">
            <summary><strong>{chinese ? 'AI 客服助手 · 立即获得答案' : 'AI Support Assistant · get an instant answer'}</strong></summary>
            <div className="support-ai-card__body">
              <small>{chinese ? '选择问题类型，或输入您的问题。需要人工帮助时可发送给管理员。' : 'Choose a topic or type your question. If you still need help, send it to admin.'}</small>
              <div className="support-ai-topics">{SUPPORT_TOPICS.map((topic) => <button type="button" key={topic.id} onClick={() => { setAiQuestion(topic.label); askAssistant(topic.id) }}>{topic.label}</button>)}</div>
              <div className="support-ai-question"><input value={aiQuestion} onChange={(event) => setAiQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); askAssistant() } }} placeholder={chinese ? '输入问题…' : 'Ask about booking, payment, classroom…'} /><button type="button" onClick={() => askAssistant()}>Ask</button></div>
              {aiAnswer && <div className="support-ai-answer"><b>{aiAnswer.title}</b><p>{aiAnswer.body}</p><small>{aiAnswer.escalate}</small><button type="button" onClick={useAssistantAnswer}>{chinese ? '发送给管理员' : 'Send this to admin'}</button></div>}
            </div>
          </details>
          <p><ShieldCheck size={13} /> {chinese ? '此对话仅对您和 TutorPro 管理员可见。' : 'Private between you and the TutorPro administrator.'}</p>
        </form> : <div className="support-thread">
          <div className="support-thread-meta"><span className={`support-thread-status support-thread-status--${thread?.status || 'open'}`}>{thread?.status === 'closed' ? (chinese ? '已结束' : 'Closed') : (chinese ? '客服对话' : 'Support conversation')}</span><button onClick={startAgain}><RotateCcw size={13} /> {credentials?.accountMode ? (chinese ? '刷新' : 'Refresh') : (chinese ? '新对话' : 'New')}</button></div>
          <details className="support-ai-thread-helper"><summary>{chinese ? 'AI 快速帮助' : 'AI quick help'}</summary><div className="support-ai-topics">{SUPPORT_TOPICS.slice(0, 5).map((topic) => <button type="button" key={topic.id} onClick={() => { const answer = askAssistant(topic.id); setDraft(composeEscalationMessage(answer, topic.label)) }}>{topic.label}</button>)}</div></details>
          <div className="support-messages" ref={messagesRef}>{thread?.messages?.length ? thread.messages.map((message) => <div className={`support-message support-message--${message.sender}`} key={message.id}><small>{message.sender === 'admin' ? (chinese ? 'TutorPro 管理员' : 'TutorPro Admin') : (chinese ? '您' : 'You')}</small><p>{message.body}</p>{translations[message.id] && <p className="support-translation"><Languages size={12} /> {translations[message.id]}</p>}{message.attachment && <button className="support-attachment" onClick={() => downloadSupportAttachment(message.attachment).catch((downloadError) => setError(downloadError.message))}><Paperclip size={13} /><span>{message.attachment.name}</span><Download size={13} /></button>}<time>{new Date(message.createdAt).toLocaleTimeString(supportLanguage || 'en', { hour: 'numeric', minute: '2-digit' })}</time></div>) : <div className="support-loading">{chinese ? '正在加载对话…' : 'Loading conversation…'}</div>}</div>
          {error && <div className="support-error">{error}</div>}
          <form className="support-reply" onSubmit={sendMessage}>{attachment && <div className="support-selected-file"><Paperclip size={13} /><span>{attachment.name}</span><button type="button" onClick={() => { setAttachment(null); if (attachmentInputRef.current) attachmentInputRef.current.value = '' }}><X size={13} /></button></div>}<label className="support-file-button" title={chinese ? '上传文件' : 'Upload file'}><FileUp size={17} /><input ref={attachmentInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,.jpg,.jpeg,.png,.webp,.pdf,.txt" onChange={chooseAttachment} /></label><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => submitOnEnter(event, sendMessage)} placeholder={thread?.status === 'closed' ? (chinese ? '发送消息将重新开启对话' : 'A new message will reopen this conversation') : (chinese ? '输入消息…' : 'Write a message…')} maxLength="1000" /><button type="submit" disabled={loading || (!draft.trim() && !attachment)} aria-label="Send message"><Send size={17} /></button></form>
        </div>}
      </section>}
    </div>
  )
}
