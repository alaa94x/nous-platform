'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowSquareOut, FloppyDisk } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { Badge, Button, Field, Page, SITE_URL, Skeleton, useUI } from '@/components/ui'
import './content.css'

/* Only keys the live homepage reads (apps/web/src/sections/home/HomeExperience.tsx).
   Each pair is stored as <key>_en and <key>_ar. Empty means the site uses its built-in text. */
type Pair = { key: string; label: string; help?: string; max: number; multiline?: boolean; rows?: number; en?: string; ar?: string }
type Section = { id: string; title: string; anchor: string; pairs: Pair[] }

const SECTIONS: Section[] = [
  { id: 'hero', title: 'Top of the homepage', anchor: '', pairs: [
    { key: 'hero_headline', label: 'Headline', max: 84, en: 'We make complex systems feel clear.', ar: 'نحوّل التعقيد إلى أنظمة واضحة.' },
    { key: 'hero_subtext', label: 'Line under the headline', help: 'One sentence, under 20 words.', max: 220, multiline: true, rows: 2 },
    { key: 'hero_cta_primary', label: 'Main button', max: 36, en: 'Start a project', ar: 'ابدأ مشروعك' },
    { key: 'hero_cta_secondary', label: 'WhatsApp button', max: 20, en: 'WhatsApp', ar: 'واتساب' },
  ] },
  { id: 'about', title: 'Why Nous', anchor: '#about', pairs: [
    { key: 'about_title', label: 'Title', max: 40, en: 'Why Nous', ar: 'لماذا نوس' },
    { key: 'about_body', label: 'Main paragraph', max: 380, multiline: true, rows: 4 },
    { key: 'about_note', label: 'Second paragraph', max: 300, multiline: true, rows: 3 },
  ] },
  { id: 'capabilities', title: 'What we build', anchor: '#capabilities', pairs: [
    { key: 'capabilities_title', label: 'Title', help: 'The services themselves are edited under Services.', max: 54, en: 'What we build', ar: 'ما نبنيه' },
  ] },
  { id: 'works', title: 'Selected work', anchor: '#works', pairs: [
    { key: 'works_title', label: 'Title', max: 54, en: 'Selected work', ar: 'أعمال مختارة' },
    { key: 'works_intro', label: 'Introduction', help: 'Projects are edited under Work.', max: 240, multiline: true, rows: 2 },
  ] },
  { id: 'process', title: 'How we work', anchor: '#process', pairs: [
    { key: 'process_title', label: 'Title', max: 62 },
    { key: 'process_subtitle', label: 'Introduction', max: 240, multiline: true, rows: 3 },
    { key: 'process_engagement_title', label: 'Ways of working, title', max: 48 },
    { key: 'process_engagement_intro', label: 'Ways of working, introduction', max: 220, multiline: true, rows: 2 },
  ] },
  { id: 'testimonials', title: 'Testimonials', anchor: '#testimonials', pairs: [
    { key: 'testimonials_title', label: 'Title', help: 'The quotes are edited under Testimonials.', max: 58 },
  ] },
  { id: 'faq', title: 'Questions and answers', anchor: '#faq', pairs: [
    { key: 'faq_title', label: 'Title', max: 54 },
    { key: 'faq_intro', label: 'Introduction', max: 180, multiline: true, rows: 2 },
    ...[1, 2, 3, 4, 5].flatMap(n => [
      { key: `faq_${n}_question`, label: `Question ${n}`, max: 160, multiline: true, rows: 2 },
      { key: `faq_${n}_answer`, label: `Answer ${n}`, max: 420, multiline: true, rows: 3 },
    ]),
  ] },
  { id: 'contact', title: 'Contact invitation', anchor: '#contact', pairs: [
    { key: 'contact_title', label: 'Title', max: 72 },
    { key: 'contact_support', label: 'Supporting text', max: 260, multiline: true, rows: 3 },
    { key: 'contact_response_note', label: 'Reply time note', max: 48, en: 'We reply within 24 hours', ar: 'نرد خلال ٢٤ ساعة' },
  ] },
]

const KEYS = SECTIONS.flatMap(s => s.pairs.flatMap(p => [`${p.key}_en`, `${p.key}_ar`]))

export default function ContentPage() {
  const { toast } = useUI()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [active, setActive] = useState(SECTIONS[0]!.id)

  useEffect(() => {
    supabase.from('site_settings').select('key,value').in('key', KEYS).then(({ data }) => {
      const map = Object.fromEntries((data ?? []).map(r => [r.key, r.value ?? '']))
      setValues(map); setSaved(map); setLoading(false)
    })
  }, [])

  const changed = useMemo(() => KEYS.filter(k => (values[k] ?? '') !== (saved[k] ?? '')), [values, saved])
  const missingAr = (s: Section) => s.pairs.filter(p => (values[`${p.key}_en`] ?? '').trim() && !(values[`${p.key}_ar`] ?? '').trim()).length

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!changed.length) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [changed.length])

  // Highlight the section in view in the side index.
  useEffect(() => {
    if (loading) return
    const obs = new IntersectionObserver(entries => {
      const top = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (top) setActive(top.target.id.replace('sec-', ''))
    }, { rootMargin: '-20% 0px -60% 0px' })
    SECTIONS.forEach(s => { const el = document.getElementById(`sec-${s.id}`); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [loading])

  const save = async () => {
    setSaving(true)
    const rows = changed.map(key => ({ key, value: values[key] ?? '', updated_at: new Date().toISOString() }))
    const { error } = await supabase.from('site_settings').upsert(rows)
    setSaving(false)
    if (error) return toast('Could not save. Your edits are still here, try again.', 'error')
    setSaved({ ...values })
    toast(`Saved. nous.qa shows the change within a minute.`)
  }

  const set = (k: string) => (v: string) => setValues(prev => ({ ...prev, [k]: v }))

  return (
    <Page
      title="Page text"
      subtitle="The words on the nous.qa homepage, in the order visitors see them. Leave a box empty to keep the site's built-in text."
      actions={<a className="ui-btn ui-btn--secondary ui-btn--sm" href={SITE_URL} target="_blank" rel="noreferrer"><ArrowSquareOut size={16} /> Open homepage</a>}
    >
      <div className="content">
        <nav className="content__index" aria-label="Sections">
          {SECTIONS.map(s => {
            const miss = missingAr(s)
            return (
              <a key={s.id} href={`#sec-${s.id}`} aria-current={active === s.id ? 'true' : undefined}>
                <span>{s.title}</span>
                {miss > 0 && <span className="content__miss" title={`${miss} Arabic text missing`}>AR {miss}</span>}
              </a>
            )
          })}
        </nav>

        <div className="content__body">
          {loading ? [0, 1, 2].map(i => <div key={i} className="ui-card content__sec"><Skeleton h={22} w={200} /><Skeleton h={44} /><Skeleton h={44} /></div>) :
            SECTIONS.map(s => (
              <section key={s.id} id={`sec-${s.id}`} className="ui-card content__sec">
                <header className="content__head">
                  <h2 className="ui-card__title">{s.title}</h2>
                  <div className="ui-row">
                    {missingAr(s) > 0 && <Badge tone="warn">Arabic missing</Badge>}
                    <a className="content__view" href={`${SITE_URL}/${s.anchor}`} target="_blank" rel="noreferrer">View on site <ArrowSquareOut size={14} /></a>
                  </div>
                </header>
                <div className="content__cols" aria-hidden="true"><span>English</span><span>Arabic</span></div>
                {s.pairs.map(p => (
                  <div key={p.key} className="content__pair">
                    <Field label={p.label} help={p.help} value={values[`${p.key}_en`] ?? ''} onChange={set(`${p.key}_en`)} maxChars={p.max} multiline={p.multiline} rows={p.rows} placeholder={p.en ?? 'Built-in text'} />
                    <Field label={`${p.label} (Arabic)`} value={values[`${p.key}_ar`] ?? ''} onChange={set(`${p.key}_ar`)} maxChars={p.max} multiline={p.multiline} rows={p.rows} placeholder={p.ar ?? 'النص الافتراضي'} rtl />
                  </div>
                ))}
              </section>
            ))}
        </div>
      </div>

      {changed.length > 0 && (
        <div className="savebar" role="region" aria-label="Unsaved changes">
          <span>{changed.length} unsaved change{changed.length === 1 ? '' : 's'}</span>
          <Button variant="ghost" size="sm" onClick={() => setValues({ ...saved })} disabled={saving}>Discard</Button>
          <Button variant="primary" size="sm" onClick={save} disabled={saving}><FloppyDisk size={16} /> {saving ? 'Saving…' : 'Save changes'}</Button>
        </div>
      )}
    </Page>
  )
}
