'use client'

import { ViewTransition, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, Brain, Browsers, Check, CircleNotch, Clock, Cloud, DeviceMobile,
  PenNib, Question, ShoppingBagOpen, WarningCircle, WhatsappLogo,
} from '@phosphor-icons/react'
import { getAttribution, track } from '@/lib/analytics'
import { CONTACT_MORPH, MORPH_CLASS } from '@/lib/morph'
import { serviceSlug } from '@/lib/service-slugs'
import type { Locale } from '@/i18n/config'
import { givenName } from '@/lib/given-name'
import CountryPicker, { COUNTRY_CODES, countryHere } from './CountryPicker'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'
import ContactBackdrop from './ContactBackdrop'
import ProjectStage from './ProjectStage'
import { STARTERS, withStarter } from './starters'

export interface ContactService {
  id: string
  name: string
  name_ar?: string | null
  idx: string | null
  category: string | null
  tech_pills: string[] | null
}

interface ContactPageProps {
  services: ContactService[]
  contactEmail?: string
  whatsapp?: string
  locale?: Locale
  /** The admin's motion setting, as on the home page. */
  motionMode?: FieldMotionMode
}

const ICONS = { ai: Brain, 'full-stack': Browsers, mobile: DeviceMobile, ecommerce: ShoppingBagOpen, cloud: Cloud, design: PenNib } as const

const COPY = {
  en: {
    title: 'Start a project.', lead: 'Four short questions. We reply within 24 hours.',
    q1: "What's your name?", namePh: 'Your full name',
    q2: 'How can we reach you?', email: 'Email', phone: 'Phone', optional: 'Optional',
    phoneHelp: 'The same number works for WhatsApp.',
    q3: 'What do you need?', q3Help: 'Pick everything that applies.', notSure: 'Not sure yet', notSureHelp: "Tell us the goal and we'll suggest the path.",
    q4: 'Tell us about your idea', q4Help: 'A few lines is enough. What are you building, and for whom?', q4Ph: 'We want to build…',
    errName: 'Please add your name.', errEmail: 'Enter a valid email, like name@company.com.', errPhone: 'Use digits only, or leave it empty.',
    errSvc: 'Pick at least one option, or choose "Not sure yet".', errMsg: 'Add a line or two about your idea.',
    send: 'Send your brief', sending: 'Sending…', progress: (n: number) => `${n} of 4 done`,
    failed: 'We could not send it. Please try again, or reach us directly:',
    summary: 'Your brief', sName: 'Name', sReply: 'Reply to', sPhone: 'Phone', sNeeds: 'Needs', sIdea: 'Idea', empty: 'Not added yet',
    reply: 'We reply within 24 hours', talkLead: 'Prefer to talk?', talk: 'WhatsApp us',
    doneTitle: (n: string) => (n ? `Thank you, ${n}. Your brief is in.` : 'Thank you. Your brief is in.'),
    doneBy: (day: string, time: string) => `We will reply before ${day} at ${time}.`, doneTo: 'Look for it at', doneWa: 'Continue on WhatsApp', doneWork: 'See our work', again: 'Send another brief',
    waText: (n: string, needs: string) => `Hi Nous, I'm ${n}. I just sent you a brief about: ${needs}.`,
    country: 'Country code', search: 'Search country', noCountry: 'No match', countryResults: 'Results',
  },
  ar: {
    title: 'ابدأ مشروعك.', lead: 'أربعة أسئلة خفيفة، ونرد عليك خلال 24 ساعة.',
    q1: 'بمن نتشرّف؟', namePh: 'اسمك الكامل',
    q2: 'وأين نجدك؟', email: 'البريد الإلكتروني', phone: 'رقم الهاتف', optional: 'اختياري',
    phoneHelp: 'رقم واحد يكفي، للاتصال والواتساب.',
    q3: 'كيف نخدمك؟', q3Help: 'اختر كل ما ينطبق.', notSure: 'لم أقرر بعد', notSureHelp: 'قل لنا هدفك، ونقترح الطريق.',
    q4: 'احكِ لنا فكرتك', q4Help: 'بضعة أسطر تكفي: ماذا تريد أن تبني، ولمن؟', q4Ph: 'نريد أن نبني…',
    errName: 'أضف اسمك من فضلك.', errEmail: 'أدخل بريداً صحيحاً، مثل name@company.com.', errPhone: 'استخدم أرقاماً فقط، أو اترك الحقل فارغاً.',
    errSvc: 'اختر خياراً واحداً على الأقل، أو «لم أقرر بعد».', errMsg: 'أضف سطراً أو سطرين عن فكرتك.',
    send: 'أرسل طلبك', sending: 'جارٍ الإرسال…', progress: (n: number) => `${n} من 4`,
    failed: 'لم يصلنا طلبك. جرّب مرة أخرى، أو كلّمنا مباشرة:',
    summary: 'موجزك', sName: 'الاسم', sReply: 'نرد على', sPhone: 'الهاتف', sNeeds: 'الاحتياج', sIdea: 'الفكرة', empty: 'بانتظارك',
    reply: 'نرد خلال 24 ساعة', talkLead: 'تحب الكلام أكثر؟', talk: 'راسلنا عبر واتساب',
    doneTitle: (n: string) => (n ? `وصلتنا فكرتك، شكراً ${n}.` : 'وصلتنا فكرتك، شكراً لك.'),
    doneBy: (day: string, time: string) => `سنرد عليك قبل ${day} الساعة ${time}.`, doneTo: 'على بريدك', doneWa: 'أكمل عبر واتساب', doneWork: 'شاهد أعمالنا', again: 'أرسل طلباً آخر',
    waText: (n: string, needs: string) => `مرحباً نوس، أنا ${n}. أرسلت لكم طلبي للتو، وأحتاج إلى: ${needs}.`,
    country: 'رمز الدولة', search: 'ابحث عن دولة', noCountry: 'لا توجد نتائج', countryResults: 'النتائج',
  },
} as const

// Plain Arabic names for the form; the homepage uses more poetic ones.
const PLAIN_AR: Record<keyof typeof ICONS, string> = {
  ai: 'الذكاء الاصطناعي', 'full-stack': 'المواقع والمنصات', mobile: 'تطبيقات الجوال',
  ecommerce: 'المتاجر الإلكترونية', cloud: 'البنية السحابية', design: 'التصميم والهوية',
}

const DRAFT_KEY = 'nous-contact-draft'
/** The "Not sure yet" choice, saved the same way in both languages. */
const NOT_SURE = 'not-sure'
/** Wide screens show the signature in the brief panel; narrow ones under the name field. */
const WIDE_QUERY = '(min-width: 901px)'
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const readWide = () => window.matchMedia(WIDE_QUERY).matches
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function ContactPage({ services, contactEmail = 'we@nous.qa', whatsapp = '+97477484004', locale = 'en', motionMode = 'standard' }: ContactPageProps) {
  const isAr = locale === 'ar'
  const copy = COPY[locale]
  const Forward = isAr ? ArrowLeft : ArrowRight
  const waHref = `https://wa.me/${whatsapp.replace(/\D/g, '')}`

  const [name, setName] = useState('')
  const wide = useSyncExternalStore(subscribeWide, readWide, () => true)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [countryIso, setCountryIso] = useState('QA')
  const [message, setMessage] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [tried, setTried] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'error' | 'done'>('idle')
  /** When the reply is due: a day from the moment it was sent. */
  const [due, setDue] = useState<Date | null>(null)
  /** The service under the pointer or the keyboard's focus, which the project brings to the front. */
  const [aimed, setAimed] = useState<string | null>(null)
  const restored = useRef(false)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)

  // Choices are kept as service ids, so a draft reads the same in either language.
  const serviceLabel = (service: ContactService) => {
    if (!isAr) return service.name
    const slug = serviceSlug(service.name) as keyof typeof ICONS | undefined
    return (slug && PLAIN_AR[slug]) || service.name_ar || service.name
  }
  const labelOf = (key: string) => {
    if (key === NOT_SURE) return copy.notSure
    const service = services.find(item => item.id === key)
    return service ? serviceLabel(service) : ''
  }
  const pickedLabels = picked.map(labelOf).filter(Boolean)

  const countryCode = COUNTRY_CODES.find(item => item.iso === countryIso)?.code ?? '+974'
  const hasName = name.trim().length > 0
  const hasEmail = EMAIL_RE.test(email.trim())
  const phoneDigits = phone.replace(/[\s\-()]/g, '')
  const hasPhone = phoneDigits.length === 0 || /^\d{5,15}$/.test(phoneDigits)
  const hasSvc = picked.length > 0
  const hasMsg = message.trim().length > 0
  const doneCount = [hasName, hasEmail, hasSvc, hasMsg].filter(Boolean).length
  const show = (field: string) => tried || Boolean(touched[field])
  const errors = {
    name: show('name') && !hasName ? copy.errName : '',
    email: show('email') && !hasEmail ? copy.errEmail : '',
    phone: show('phone') && !hasPhone ? copy.errPhone : '',
    svc: tried && !hasSvc ? copy.errSvc : '',
    msg: show('msg') && !hasMsg ? copy.errMsg : '',
  }

  // Restore a saved draft.
  // Deferred to a microtask so the first render matches the server HTML.
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null')
        if (draft) {
          setName(draft.name ?? ''); setEmail(draft.email ?? ''); setPhone(draft.phone ?? '')
          setMessage(draft.message ?? ''); setPicked(Array.isArray(draft.picked) ? toKeys(draft.picked, services) : [])
          if (draft.phone && draft.countryIso) setCountryIso(draft.countryIso)
        }
        // No number yet: the country is still ours to guess.
        if (!draft?.phone) setCountryIso(countryHere() ?? 'QA')
      } catch { /* storage blocked: start empty */ }
      restored.current = true
    })
  }, [services])

  // Keep a draft for the visit so a refresh never loses what was typed.
  useEffect(() => {
    if (!restored.current || status === 'done') return
    const timer = setTimeout(() => {
      try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, email, phone, countryIso, message, picked })) } catch { /* ignore */ }
    }, 300)
    return () => clearTimeout(timer)
  }, [name, email, phone, countryIso, message, picked, status])

  // Each field is reported once, the first time it is filled in validly.
  const tracked = useRef(new Set<string>())
  useEffect(() => {
    const t = tracked.current
    const once = (key: string, fire: () => void) => { if (!t.has(key)) { t.add(key); fire() } }
    if (name.length > 0 || email.length > 0) once('start', () => track('contact_form_started'))
    if (hasName) once('name', () => track('contact_form_step', { field: 'name' }))
    if (hasEmail) once('email', () => track('contact_form_step', { field: 'email' }))
    if (phoneDigits.length > 0 && hasPhone) once('phone', () => track('contact_form_step', { field: 'phone' }))
    if (hasSvc) once('services', () => track('contact_form_step', { field: 'services' }))
    if (hasMsg) once('message', () => track('contact_form_step', { field: 'message' }))
  }, [name, email, phoneDigits, hasName, hasEmail, hasPhone, hasSvc, hasMsg])

  // Grow the idea box with its text.
  useEffect(() => {
    const box = messageRef.current
    if (!box) return
    box.style.height = 'auto'
    box.style.height = `${Math.min(box.scrollHeight, 420)}px`
  }, [message])

  useEffect(() => { if (status === 'done') doneRef.current?.focus() }, [status])

  const toggle = useCallback((value: string) => {
    setPicked(current => {
      if (value === NOT_SURE) return current.includes(value) ? [] : [value]
      const rest = current.filter(item => item !== NOT_SURE)
      return rest.includes(value) ? rest.filter(item => item !== value) : [...rest, value]
    })
  }, [])

  const addStarter = (label: string) => {
    setMessage(current => withStarter(current, label))
    requestAnimationFrame(() => {
      const box = messageRef.current
      if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length) }
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (status === 'sending') return
    setTried(true)
    const firstInvalid = !hasName ? 'cp-name' : !hasEmail ? 'cp-email' : !hasPhone ? 'cp-phone' : !hasSvc ? 'cp-services' : !hasMsg ? 'cp-message' : null
    if (firstInvalid) {
      track('contact_form_error', { field: firstInvalid.replace('cp-', '') })
      const target = document.getElementById(firstInvalid)
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      ;(target?.matches('input, textarea') ? target : target?.querySelector('button'))?.focus({ preventScroll: true })
      return
    }
    setStatus('sending')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phoneDigits ? `${countryCode} ${phone.trim()}` : undefined,
          services: pickedLabels,
          message: message.trim(),
          attribution: getAttribution() ?? undefined,
        }),
      })
      if (!res.ok) throw new Error('Submit failed')
      track('contact_form_submitted', { services: pickedLabels })
      try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
      setDue(dayFromNow())
      setAimed(null)
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const reset = () => {
    setMessage(''); setPicked([]); setTouched({}); setTried(false); setAimed(null); setStatus('idle')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const blur = (field: string) => () => setTouched(current => ({ ...current, [field]: true }))
  const firstName = givenName(name)
  const slugOf = (key: string) => (key === NOT_SURE ? NOT_SURE : serviceSlug(services.find(item => item.id === key)?.name) ?? '')
  const slugs = picked.map(slugOf)
  /** For anything that names a service: pointing at it brings its object forward. A tap does not hold it there. */
  const aim = (key: string) => ({
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setAimed(key) },
    onPointerLeave: () => setAimed(null),
    onFocus: (e: React.FocusEvent) => { if (e.target.matches(':focus-visible')) setAimed(key) },
    onBlur: () => setAimed(null),
  })
  const stage = (className: string, sent = false) => (
    <ProjectStage className={className} rtl={isAr} calm={motionMode !== 'standard'} name={name.trim()} slugs={slugs} reachable={hasEmail} idea={message} focus={aimed && picked.includes(aimed) ? slugOf(aimed) : null} sent={sent} />
  )
  const idea = message.trim().replace(/\s+/g, ' ')
  const summary = (
    <dl className="n-sum">
      {([
        [copy.sName, name.trim()],
        [copy.sReply, hasEmail ? email.trim() : ''],
        [copy.sNeeds, picked.length ? picked.map((key, i) => <span key={key} className="n-sum__need" {...aim(key)}>{labelOf(key)}{i < picked.length - 1 && (isAr ? '، ' : ', ')}</span>) : ''],
        [copy.sIdea, idea.length > 90 ? `${idea.slice(0, 90).trimEnd()}…` : idea],
      ] as [string, React.ReactNode][]).map(([term, value]) => (
        <div key={term} data-empty={!value || undefined}><dt>{term}</dt><dd><bdi>{value || copy.empty}</bdi></dd></div>
      ))}
    </dl>
  )

  if (status === 'done') {
    const format = (options: Intl.DateTimeFormatOptions) => (due ? new Intl.DateTimeFormat(isAr ? 'ar-QA-u-nu-latn' : 'en-US', options).format(due) : '')
    const waText = encodeURIComponent(copy.waText(name.trim(), pickedLabels.join(isAr ? '، ' : ', ')))
    return (
      <>
      <ContactBackdrop share={1} sent mode={motionMode} />
      <section className="n-container n-page-hero n-form-page" lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
        <div className="n-form-done" data-dust="quiet">
          <div className="n-form-done__head" role="status">
            <h1 ref={doneRef} tabIndex={-1} className="n-h1">{copy.doneTitle(firstName)}</h1>
            <p className="n-form-done__due">{copy.doneBy(format({ weekday: 'long' }), format({ hour: 'numeric', minute: '2-digit' }))}</p>
            <p className="n-help">{copy.doneTo} <bdi>{email.trim()}</bdi></p>
          </div>
          {stage('n-form-done__stage', true)}
          <div className="n-form-done__rest">
            <div className="n-form-done__actions">
              <a href={`${waHref}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="n-btn n-btn--primary"><WhatsappLogo size={18} aria-hidden="true" />{copy.doneWa}</a>
              <Link href={isAr ? '/ar#works' : '/#works'} className="n-btn n-btn--secondary">{copy.doneWork}</Link>
            </div>
            <div className="n-form-done__brief">
              <h2 className="n-h3">{copy.summary}</h2>
              {summary}
            </div>
            <button type="button" className="n-link" onClick={reset}>{copy.again}</button>
          </div>
        </div>
        <FormStyles />
      </section>
      </>
    )
  }

  const sending = status === 'sending'
  const sendButton = (
    <button type="submit" className="n-btn n-btn--primary n-form__send" disabled={sending} aria-busy={sending}>
      {sending ? <CircleNotch className="n-spin" size={18} aria-hidden="true" /> : null}
      {sending ? copy.sending : copy.send}
      {!sending && <Forward size={18} aria-hidden="true" />}
    </button>
  )

  return (
    <>
    <ContactBackdrop share={doneCount / 4} mode={motionMode} />
    <section className="n-container n-page-hero n-form-page" lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
      <header className="n-form-head">
        <h1 className="n-h1">{copy.title}</h1>
        <p className="n-lead">{copy.lead}</p>
        <div className="n-form-progress" aria-hidden="true"><span style={{ transform: `scaleX(${doneCount / 4})` }} /></div>
      </header>

      <div className="n-form-grid">
        <form className="n-card n-form" onSubmit={submit} noValidate>
          <Step n={1} done={hasName} title={copy.q1} htmlFor="cp-name">
            <input id="cp-name" className="n-input" value={name} onChange={e => setName(e.target.value)} onBlur={blur('name')}
              placeholder={copy.namePh} autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'cp-name-err' : undefined} />
            <FieldError id="cp-name-err" text={errors.name} />
          </Step>

          <Step n={2} done={hasEmail && hasPhone} title={copy.q2}>
            <div className="n-form__pair">
              <div className="n-field">
                <label htmlFor="cp-email" className="n-label">{copy.email}</label>
                <input id="cp-email" type="email" dir="ltr" className="n-input" value={email} onChange={e => setEmail(e.target.value)} onBlur={blur('email')}
                  placeholder="name@company.com" autoComplete="email" inputMode="email" required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'cp-email-err' : undefined} />
                <FieldError id="cp-email-err" text={errors.email} />
              </div>
              <div className="n-field">
                <label htmlFor="cp-phone" className="n-label">{copy.phone} <span className="n-small">({copy.optional})</span></label>
                <div className="n-phone" dir="ltr">
                  <CountryPicker value={countryIso} onChange={setCountryIso} labels={{ button: copy.country, search: copy.search, empty: copy.noCountry, results: copy.countryResults }} />
                  <input id="cp-phone" type="tel" className="n-input" value={phone} onChange={e => setPhone(e.target.value)} onBlur={blur('phone')}
                    autoComplete="tel-national" inputMode="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'cp-phone-err' : 'cp-phone-help'} />
                </div>
                {errors.phone ? <FieldError id="cp-phone-err" text={errors.phone} /> : <p id="cp-phone-help" className="n-help">{copy.phoneHelp}</p>}
              </div>
            </div>
          </Step>

          <Step n={3} done={hasSvc} title={copy.q3} help={copy.q3Help}>
            <div id="cp-services" className="n-svc-pick" role="group" aria-label={copy.q3} aria-describedby={errors.svc ? 'cp-svc-err' : undefined}>
              {services.map(service => {
                const label = serviceLabel(service)
                const on = picked.includes(service.id)
                const Icon = ICONS[serviceSlug(service.name) as keyof typeof ICONS] ?? Brain
                return (
                  <button key={service.id} type="button" className="n-svc-pick__item" aria-pressed={on} onClick={() => toggle(service.id)} {...aim(service.id)}>
                    <Icon size={22} aria-hidden="true" />
                    <span>{label}</span>
                    <span className="n-svc-pick__tick" aria-hidden="true">{on && <Check size={12} weight="bold" />}</span>
                  </button>
                )
              })}
              <button type="button" className="n-svc-pick__item n-svc-pick__item--wide" aria-pressed={picked.includes(NOT_SURE)} onClick={() => toggle(NOT_SURE)} {...aim(NOT_SURE)}>
                <Question size={22} aria-hidden="true" />
                <span>{copy.notSure}<small>{copy.notSureHelp}</small></span>
                <span className="n-svc-pick__tick" aria-hidden="true">{picked.includes(NOT_SURE) && <Check size={12} weight="bold" />}</span>
              </button>
            </div>
            <FieldError id="cp-svc-err" text={errors.svc} />
            {/* Phones: the project stands under the choices, so each one is seen landing. */}
            {!wide && stage('n-form__stage')}
          </Step>

          <Step n={4} done={hasMsg} title={copy.q4} help={copy.q4Help} htmlFor="cp-message">
            <div className="n-chips n-starters">
              {STARTERS[locale].map(starter => (
                <button key={starter} type="button" className="n-chip n-starter" onClick={() => addStarter(starter)}>{starter}</button>
              ))}
            </div>
            <textarea id="cp-message" ref={messageRef} className="n-input n-textarea" rows={4} maxLength={2000} value={message}
              onChange={e => setMessage(e.target.value)} onBlur={blur('msg')} placeholder={copy.q4Ph}
              aria-invalid={Boolean(errors.msg)} aria-describedby={errors.msg ? 'cp-msg-err' : undefined} />
            <FieldError id="cp-msg-err" text={errors.msg} />
          </Step>

          <div className="n-form__foot">
            {status === 'error' && (
              <p className="n-form__fail" role="alert">
                <WarningCircle size={18} aria-hidden="true" />
                <span>{copy.failed} <a href={`mailto:${contactEmail}`}>{contactEmail}</a> · <a href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp</a></span>
              </p>
            )}
            <div className="n-form__send-row">{sendButton}<span className="n-small n-form__reply"><Clock size={16} aria-hidden="true" />{copy.reply}</span></div>
            {/* Phones have no side panel, so the WhatsApp way out sits here. */}
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="n-wa n-form__wa"><WhatsappLogo size={18} aria-hidden="true" /><span>{copy.talkLead} <span className="n-wa__cta">{copy.talk}</span></span></a>
          </div>

          <div className="n-form-bar">
            <span className="n-small">{copy.progress(doneCount)}</span>
            {sendButton}
          </div>
        </form>

        {/* P2: the home page's contact panel lands here, its glyphs carried on by the brief's field. */}
        <ViewTransition name={CONTACT_MORPH} share={MORPH_CLASS} default="none">
        <aside className="n-card n-brief" data-dust="quiet" aria-label={copy.summary}>
          {wide && stage('n-brief__stage')}
          <h2 className="n-h3">{copy.summary}</h2>
          {summary}
          <div className="n-brief__wa"><a href={waHref} target="_blank" rel="noopener noreferrer" className="n-wa"><WhatsappLogo size={18} aria-hidden="true" /><span>{copy.talkLead} <span className="n-wa__cta">{copy.talk}</span></span></a></div>
        </aside>
        </ViewTransition>
      </div>
      <FormStyles />
    </section>
    </>
  )
}

const dayFromNow = () => new Date(Date.now() + 24 * 60 * 60 * 1000)

/**
 * Draft choices to service ids. Older drafts saved the visible labels, in
 * whichever language the form was in; those are matched back to their service
 * so switching language never mixes the two.
 */
function toKeys(saved: unknown[], services: ContactService[]) {
  const notSure = new Set<string>([NOT_SURE, COPY.en.notSure, COPY.ar.notSure])
  const keys = saved.flatMap(item => {
    if (typeof item !== 'string') return []
    if (notSure.has(item)) return [NOT_SURE]
    const service = services.find(s => s.id === item || s.name === item || s.name_ar === item
      || PLAIN_AR[serviceSlug(s.name) as keyof typeof ICONS] === item)
    return service ? [service.id] : []
  })
  return [...new Set(keys)]
}

function Step({ n, done, title, help, htmlFor, children }: { n: number; done: boolean; title: string; help?: string; htmlFor?: string; children: React.ReactNode }) {
  const Heading = htmlFor ? 'label' : 'h2'
  return (
    <div className={`n-step${done ? ' is-done' : ''}`}>
      <span className="n-step__dot" aria-hidden="true">{done ? <Check size={14} weight="bold" /> : n}</span>
      <div className="n-step__body">
        <Heading className="n-step__title" {...(htmlFor ? { htmlFor } : {})}>{title}</Heading>
        {help && <p className="n-help">{help}</p>}
        {children}
      </div>
    </div>
  )
}

function FieldError({ id, text }: { id: string; text: string }) {
  if (!text) return null
  return <p id={id} className="n-error"><WarningCircle size={16} aria-hidden="true" />{text}</p>
}

function FormStyles() {
  return (
    <style>{`
      .n-form-page { padding-bottom: var(--n-section); }
      .n-form-head { display: grid; gap: 14px; margin-bottom: 40px; }
      .n-form-progress { height: 4px; margin-top: 12px; border-radius: 999px; background: var(--n-line); overflow: hidden; max-width: 420px; }
      .n-form-progress span { display: block; height: 100%; background: var(--n-action); transform-origin: left center; transition: transform var(--motion-ui) var(--ease-out); }
      [dir="rtl"] .n-form-progress span { transform-origin: right center; }

      .n-form-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 24px; align-items: start; }
      .n-form { padding: 8px 32px 32px; }
      .n-step { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 18px; padding: 28px 0; }
      .n-step + .n-step { border-top: 1px solid var(--n-line); }
      .n-step__dot {
        width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
        border: 1px solid var(--n-line-strong); font-size: 14px; font-weight: 500; color: var(--n-muted);
        transition: background-color var(--motion-ui) ease, color var(--motion-ui) ease, border-color var(--motion-ui) ease;
      }
      .n-step.is-done .n-step__dot { background: var(--n-action); border-color: var(--n-action); color: var(--n-on-action); }
      .n-step__body { display: grid; gap: 12px; min-width: 0; }
      .n-step__title { display: block; margin: 0; padding-top: 3px; font-family: var(--font-display); font-size: 22px; font-weight: 500; line-height: 1.25; letter-spacing: -.015em; color: var(--n-ink); }
      [dir="rtl"] .n-step__title { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.5; }

      .n-field { display: grid; gap: 8px; align-content: start; min-width: 0; }
      .n-label { font-size: 15px; font-weight: 500; color: var(--n-ink); }
      .n-help { margin: 0; font-size: 14px; line-height: 1.5; color: var(--n-muted); }
      .n-input {
        width: 100%; min-height: 52px; padding: 0 16px; border-radius: var(--n-r-sm);
        border: 1px solid var(--n-line-strong); background: var(--n-field); color: var(--n-ink);
        font: inherit; font-size: 16px; outline: none;
        transition: border-color var(--motion-ui) ease, box-shadow var(--motion-ui) ease;
      }
      .n-input::placeholder { color: var(--n-muted); }
      .n-input:focus { border-color: var(--n-mark); box-shadow: 0 0 0 3px rgb(var(--n-tone) / .14); }
      .n-input[aria-invalid="true"] { border-color: var(--n-error); }
      .n-input[aria-invalid="true"]:focus { box-shadow: 0 0 0 3px rgba(180, 35, 24, .14); }
      .n-textarea { min-height: 132px; padding: 14px 16px; line-height: 1.6; resize: none; }
      .n-error { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 14px; font-weight: 500; color: var(--n-error); }
      .n-error svg { flex: 0 0 auto; }

      .n-form__pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .n-phone { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; }
      .n-cc { position: relative; }
      .n-cc__btn {
        display: inline-flex; align-items: center; gap: 6px; height: 52px; padding: 0 12px;
        border-radius: var(--n-r-sm); border: 1px solid var(--n-line-strong); background: var(--n-field); color: var(--n-ink); font-size: 15px; cursor: pointer;
      }
      .n-cc__btn[aria-expanded="true"] { border-color: var(--n-mark); }
      .n-cc__pop {
        position: absolute; top: calc(100% + 6px); left: 0; z-index: 20; width: 280px;
        background: var(--n-field); border: 1px solid var(--n-line); border-radius: var(--n-r-md); box-shadow: var(--n-shadow); overflow: hidden;
      }
      .n-cc__search { display: flex; align-items: center; gap: 8px; padding: 0 14px; border-bottom: 1px solid var(--n-line); color: var(--n-muted); }
      .n-cc__search:focus-within { background: rgb(var(--n-tone) / .04); }
      .n-cc__search input:focus-visible { outline: none; }
      .n-cc__search input { flex: 1; height: 46px; border: 0; outline: none; background: transparent; font: inherit; font-size: 15px; color: var(--n-ink); }
      .n-cc__list { list-style: none; margin: 0; padding: 6px; max-height: 260px; overflow-y: auto; overscroll-behavior: contain; }
      .n-cc__list button { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 10px; border-radius: var(--n-r-sm); color: var(--n-ink); font-size: 14px; text-align: left; cursor: pointer; }
      .n-cc__list button:hover, .n-cc__list button:focus-visible { background: rgb(var(--n-tone) / .07); }
      .n-cc__list button[aria-current="true"] { background: rgb(var(--n-tone) / .1); font-weight: 500; }
      .n-cc__name { flex: 1; }
      .n-cc__code { color: var(--n-muted); }
      .n-cc__empty { padding: 12px; font-size: 14px; color: var(--n-muted); }

      .n-svc-pick { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .n-svc-pick__item {
        display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px;
        min-height: 60px; padding: 12px 14px; border-radius: var(--n-r-sm);
        border: 1px solid var(--n-line-strong); background: var(--n-field); color: var(--n-ink);
        font-size: 15px; font-weight: 500; line-height: 1.3; text-align: start; cursor: pointer;
        transition: border-color var(--motion-ui) ease, background-color var(--motion-ui) ease, transform var(--motion-fast) var(--ease-out);
      }
      .n-svc-pick__item:active { transform: scale(.98); }
      .n-svc-pick__item > svg { color: var(--n-accent); }
      .n-svc-pick__item small { display: block; margin-top: 2px; font-size: 13px; font-weight: 400; color: var(--n-muted); }
      .n-svc-pick__item--wide { grid-column: 1 / -1; }
      .n-svc-pick__tick { width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--n-line-strong); display: grid; place-items: center; color: var(--n-on-action); }
      .n-svc-pick__item[aria-pressed="true"] { border-color: var(--n-mark); background: rgb(163 230 53 / .08); }
      [data-theme="light"] .n-svc-pick__item[aria-pressed="true"] { background: var(--n-tint); }
      .n-svc-pick__item[aria-pressed="true"] > svg { color: var(--n-mark); }
      .n-svc-pick__item[aria-pressed="true"] .n-svc-pick__tick { background: var(--n-action); border-color: var(--n-action); }
      @media (hover: hover) and (pointer: fine) { .n-svc-pick__item:hover { border-color: var(--n-mark); } }

      .n-starters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .n-starter { min-height: 40px; padding: 8px 12px; white-space: normal; text-align: start; line-height: 1.35; cursor: pointer; border: 1px solid transparent; transition: border-color var(--motion-ui) ease; }
      @media (hover: hover) and (pointer: fine) { .n-starter:hover { border-color: var(--n-mark); color: var(--n-ink); } }

      .n-form__foot { display: grid; gap: 16px; padding: 28px 0 0 50px; border-top: 1px solid var(--n-line); }
      [dir="rtl"] .n-form__foot { padding: 28px 50px 0 0; }
      .n-form__send-row { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
      .n-form__send { min-height: 52px; padding: 0 26px; }
      .n-form__send[disabled] { opacity: .8; cursor: progress; }
      .n-form__reply { display: inline-flex; align-items: center; gap: 6px; }
      .n-form__fail { display: flex; gap: 8px; margin: 0; padding: 14px 16px; border-radius: var(--n-r-sm); background: var(--n-error-bg); color: var(--n-error-ink); font-size: 15px; line-height: 1.5; }
      .n-form__fail svg { flex: 0 0 auto; margin-top: 2px; }
      .n-form__fail a { font-weight: 500; text-decoration: underline; }
      .n-spin { animation: spin-cw .9s linear infinite; }
      .n-form-bar { display: none; }

      /* The project's panel lets the page's light through; the form's own stays solid for reading. */
      .n-brief { position: sticky; top: 88px; display: grid; gap: 14px; padding: 0 28px 24px; overflow: hidden; background: color-mix(in srgb, var(--n-card) 46%, transparent); }
      .n-brief__stage { margin-inline: -28px; height: clamp(220px, calc(100dvh - 420px), 470px); }
      .n-sum { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; margin: 0; }
      .n-sum > div { min-width: 0; }
      .n-sum dt { font-size: 13px; color: var(--n-body); }
      .n-sum dd { margin: 2px 0 0; font-size: 15px; font-weight: 500; line-height: 1.45; color: var(--n-ink); overflow-wrap: anywhere; }
      .n-sum [data-empty] dd { font-weight: 400; color: var(--n-body); }
      .n-form__stage { height: 290px; margin-top: 4px; border-radius: var(--n-r-sm); background: rgb(var(--n-tone) / .05); }
      @media (hover: hover) and (pointer: fine) { .n-sum__need:hover { text-decoration: underline; text-decoration-color: var(--n-action); text-decoration-thickness: 2px; text-underline-offset: 4px; } }
      .n-brief__wa { padding-top: 16px; border-top: 1px solid var(--n-line); }
      /* WhatsApp: the quick way out, underlined in the brand's lime. */
      .n-wa {
        display: inline-flex; align-items: center; gap: 8px; width: fit-content;
        font-size: 15px; font-weight: 500; color: var(--n-ink);
      }
      .n-wa__cta {
        text-decoration: underline; text-decoration-color: var(--n-action); text-decoration-thickness: 2px; text-underline-offset: 6px;
        transition: text-decoration-thickness var(--motion-ui) ease;
      }
      .n-wa svg { color: var(--n-mark); }
      @media (hover: hover) and (pointer: fine) { .n-wa:hover .n-wa__cta { text-decoration-thickness: 4px; } }
      .n-form__wa { display: none; }

      /* Sent: the words on one side, the project itself on the other. */
      .n-form-done { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); grid-template-rows: 1fr auto auto 1fr; column-gap: 40px; row-gap: 28px; }
      .n-form-done__head { grid-area: 2 / 1; display: grid; gap: 14px; justify-items: start; }
      .n-form-done__head h1 { font-size: clamp(36px, 4.2vw, 60px); text-wrap: balance; overflow-wrap: anywhere; }
      [dir="rtl"] .n-form-done__head h1 { line-height: 1.34; }
      .n-form-done__head h1:focus { outline: none; }
      .n-form-done__due { margin: 6px 0 0; font-size: clamp(18px, 1.5vw, 21px); font-weight: 500; line-height: 1.5; color: var(--n-ink); }
      .n-form-done__head .n-help { font-size: 16px; color: var(--n-body); overflow-wrap: anywhere; }
      .n-form-done__stage { grid-area: 1 / 2 / -1 / 2; height: clamp(400px, calc(100dvh - 190px), 660px); }
      .n-form-done__rest { grid-area: 3 / 1; display: grid; gap: 28px; justify-items: start; }
      .n-form-done__actions { display: flex; flex-wrap: wrap; gap: 12px; }
      .n-form-done__brief { display: grid; gap: 14px; width: 100%; max-width: 480px; padding-top: 22px; border-top: 1px solid var(--n-line); }

      @media (max-width: 1180px) { .n-form__pair { grid-template-columns: 1fr; } }
      @media (max-width: 900px) {
        .n-form-grid { grid-template-columns: 1fr; }
        .n-form-done { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; row-gap: 16px; }
        .n-form-done > * { grid-area: auto; }
        .n-form-done__stage { height: min(96vw, 440px); }
        .n-brief { position: static; order: -1; display: none; }
        .n-form__wa { display: inline-flex; }
        .n-form { padding: 4px 20px 24px; }
      }
      @media (max-width: 640px) {
        .n-form-page { padding-bottom: 96px; }
        .n-step { grid-template-columns: 1fr; gap: 0; padding: 24px 0; }
        .n-step__dot { display: none; }
        .n-form__pair { grid-template-columns: 1fr; }
        /* Small tiles, three to a row, so the project under them stays close while choosing. */
        .n-svc-pick { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .n-svc-pick__item:not(.n-svc-pick__item--wide) {
          position: relative; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; justify-items: center; align-content: start; gap: 8px;
          min-height: 98px; padding: 16px 4px 10px; font-size: 12.5px; line-height: 1.3; text-align: center;
        }
        .n-svc-pick__item:not(.n-svc-pick__item--wide) > svg { width: 26px; height: 26px; }
        .n-svc-pick__item:not(.n-svc-pick__item--wide) .n-svc-pick__tick { position: absolute; top: 6px; inset-inline-end: 6px; width: 18px; height: 18px; opacity: 0; transform: scale(.5); transition: opacity var(--motion-ui) ease, transform var(--motion-ui) var(--ease-out); }
        .n-svc-pick__item[aria-pressed="true"] .n-svc-pick__tick { opacity: 1; transform: none; }
        .n-svc-pick__item--wide { min-height: 56px; padding: 10px 14px; }
        .n-form__foot { padding: 24px 0 0; }
        [dir="rtl"] .n-form__foot { padding: 24px 0 0; }
        .n-form__send-row .n-form__send { display: none; }
        .n-form-bar {
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          position: fixed; inset-inline: 0; bottom: 0; z-index: 30; padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
          background: color-mix(in srgb, var(--n-page) 96%, transparent); border-top: 1px solid var(--n-line); backdrop-filter: blur(12px);
        }
        .n-form-bar .n-form__send { flex: 0 0 auto; }
      }
      @media (max-width: 374px) { .n-svc-pick { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    `}</style>
  )
}
