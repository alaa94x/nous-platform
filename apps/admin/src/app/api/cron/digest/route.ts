import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase'
import { loadDocuments, money } from '@/lib/balances'
import { ADMIN_URL } from '@/lib/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const qaDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })
const nice = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/**
 * Morning summary for we@nous.qa. Run once a day (08:00 Doha) with the cron secret.
 * Also marks late invoices overdue and rolls retainer reminders forward.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const db = await getAdminClient()
  const refreshed = await db.rpc('refresh_billing_state')

  const today = qaDay(new Date())
  const week = qaDay(new Date(Date.now() + 7 * 86400000))
  const endOfToday = new Date(`${today}T23:59:59+03:00`).toISOString()

  const [docs, customers, reminders, milestones] = await Promise.all([
    loadDocuments(db),
    db.from('customers').select('id,display_name'),
    db.from('reminders').select('title,due_at,document_id,client_project_id').in('status', ['scheduled', 'snoozed']).lte('due_at', endOfToday).order('due_at'),
    db.from('project_milestones').select('title,amount_minor,due_date,client_project_id,client_projects(name,currency,status)').in('status', ['upcoming', 'ready']).is('invoice_document_id', null).lte('due_date', today),
  ])
  const name = new Map((customers.data ?? []).map(c => [c.id, c.display_name as string]))
  const link = (path: string) => ADMIN_URL ? `${ADMIN_URL}${path}` : ''

  const late = docs.filter(d => d.late)
  const dueSoon = docs.filter(d => !d.late && d.balance > 0 && d.due_date && d.due_date <= week)
  const quotes = docs.filter(d => d.kind === 'quotation' && ['sent', 'viewed'].includes(d.status))
  const ready = ((milestones.data ?? []) as unknown as { title: string; amount_minor: number; due_date: string; client_project_id: string; client_projects: { name: string; currency: string; status: string } | null }[])
    .filter(m => m.client_projects && ['planned', 'active'].includes(m.client_projects.status))

  type Item = { text: string; href: string }
  const sections: [string, Item[]][] = [
    ['Late payments', late.map(d => ({ text: `${d.document_number} · ${name.get(d.customer_id) ?? ''} · ${money(d.balance, d.currency)} (due ${nice(d.due_date ?? '')})`, href: `/dashboard/documents/${d.id}` }))],
    ['Ready to invoice', ready.map(m => ({ text: `${m.title} · ${m.client_projects!.name} · ${money(Number(m.amount_minor), m.client_projects!.currency)}`, href: `/dashboard/clients/projects/${m.client_project_id}` }))],
    ['Your reminders today', (reminders.data ?? []).map(r => ({ text: r.title as string, href: r.document_id ? `/dashboard/documents/${r.document_id}` : r.client_project_id ? `/dashboard/clients/projects/${r.client_project_id}` : '/dashboard/clients?tab=reminders' }))],
    ['Due this week', dueSoon.map(d => ({ text: `${d.document_number} · ${name.get(d.customer_id) ?? ''} · ${money(d.balance, d.currency)} on ${nice(d.due_date!)}`, href: `/dashboard/documents/${d.id}` }))],
    ['Quotes waiting for an answer', quotes.map(d => ({ text: `${d.document_number} · ${name.get(d.customer_id) ?? ''} · ${money(d.total, d.currency)}`, href: `/dashboard/documents/${d.id}` }))],
  ]
  const filled = sections.filter(([, items]) => items.length)
  const always = request.nextUrl.searchParams.get('always') === '1'
  if (!filled.length && !always) return NextResponse.json({ sent: false, reason: 'Nothing to report', overdueMarked: refreshed.data ?? 0 })

  const owed = docs.reduce((s, d) => s + d.balance, 0)
  const lateTotal = late.reduce((s, d) => s + d.balance, 0)
  const summary = filled.length
    ? `${money(owed)} owed to you${lateTotal ? `, ${money(lateTotal)} of it late` : ''}.`
    : 'Nothing needs you today.'

  const html = `<div style="font-family:Arial,sans-serif;color:#0B1F18;max-width:600px;line-height:1.55">
<p style="font-size:17px;margin:0 0 16px"><strong>Good morning.</strong> ${esc(summary)}</p>
${filled.map(([title, items]) => `<h3 style="font-size:15px;margin:20px 0 6px;color:${title === 'Late payments' ? '#B42318' : '#084734'}">${esc(title)} (${items.length})</h3>
<ul style="margin:0;padding-left:18px">${items.slice(0, 12).map(i => `<li style="margin:4px 0">${link(i.href) ? `<a href="${link(i.href)}" style="color:#0B1F18">${esc(i.text)}</a>` : esc(i.text)}</li>`).join('')}</ul>`).join('')}
${link('/dashboard') ? `<p style="margin-top:24px"><a href="${link('/dashboard')}" style="background:#084734;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Open Today</a></p>` : ''}
</div>`
  const text = [summary, ...filled.map(([t, items]) => `\n${t}\n${items.map(i => `- ${i.text}${link(i.href) ? ` ${link(i.href)}` : ''}`).join('\n')}`)].join('\n')

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ sent: false, reason: 'RESEND_API_KEY is not set', text })
  const { Resend } = await import('resend')
  const to = process.env.NOTIFY_EMAIL ?? 'we@nous.qa'
  const res = await new Resend(apiKey).emails.send({
    from: process.env.DIGEST_FROM ?? process.env.INVOICE_FROM ?? 'Nous Admin <we@nous.qa>',
    to: [to],
    subject: lateTotal ? `Today: ${money(lateTotal)} late, ${filled.reduce((s, [, i]) => s + i.length, 0)} things to do` : `Today: ${filled.reduce((s, [, i]) => s + i.length, 0)} things to do`,
    html, text,
  })
  if (res.error) return NextResponse.json({ sent: false, error: res.error.message }, { status: 502 })
  return NextResponse.json({ sent: true, to, sections: filled.map(([t, i]) => [t, i.length]), overdueMarked: refreshed.data ?? 0 })
}
