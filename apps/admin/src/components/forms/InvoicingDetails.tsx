'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bank, PencilSimple, Plus } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { friendlyError } from '@/lib/db-errors'
import { Badge, Button, Card, Drawer, Field, useUI } from '@/components/ui'
import '@/app/dashboard/clients/[id]/profile.css'
import '@/app/dashboard/clients/projects/[id]/project.css'

type Company = { id?: string; legal_name: string; display_name: string; email: string; phone: string; tax_number: string; registration_number: string; line1: string; city: string; country: string }
type Account = { id?: string; account_name: string; bank_name: string; iban: string; swift_code: string; currency: string; is_default: boolean; active: boolean }

const EMPTY_COMPANY: Company = { legal_name: '', display_name: 'Nous', email: '', phone: '', tax_number: '', registration_number: '', line1: '', city: 'Doha', country: 'Qatar' }
const EMPTY_ACCOUNT: Account = { account_name: '', bank_name: '', iban: '', swift_code: '', currency: 'QAR', is_default: false, active: true }
const orNull = (v: string) => v.trim() || null

/** Company identity and bank accounts printed on quotes and invoices. */
export function InvoicingDetails() {
  const { toast, confirm } = useUI()
  const [company, setCompany] = useState<Company>(EMPTY_COMPANY)
  const [saved, setSaved] = useState<Company>(EMPTY_COMPANY)
  const [address, setAddress] = useState<Record<string, string>>({})
  const [accounts, setAccounts] = useState<Account[]>([])
  const [edit, setEdit] = useState<Account | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data: issuer } = await supabase.from('issuer_profiles')
      .select('id,legal_name,display_name,email,phone,tax_number,registration_number,address')
      .eq('active', true).order('is_default', { ascending: false }).limit(1).maybeSingle()
    if (!issuer) return
    const addr = (issuer.address ?? {}) as Record<string, string>
    const c: Company = {
      id: issuer.id, legal_name: issuer.legal_name ?? '', display_name: issuer.display_name ?? '', email: issuer.email ?? '', phone: issuer.phone ?? '',
      tax_number: issuer.tax_number ?? '', registration_number: issuer.registration_number ?? '', line1: addr.line1 ?? '', city: addr.city ?? '', country: addr.country ?? '',
    }
    setCompany(c); setSaved(c); setAddress(addr)
    const { data } = await supabase.from('payment_accounts').select('id,account_name,bank_name,iban,swift_code,currency,is_default,active').eq('issuer_profile_id', issuer.id).order('is_default', { ascending: false }).order('created_at')
    setAccounts((data ?? []).map(a => ({ ...a, iban: a.iban ?? '', swift_code: a.swift_code ?? '' })) as Account[])
  }, [])

  useEffect(() => { void load() }, [load])

  const set = (k: keyof Company) => (v: string) => setCompany(x => ({ ...x, [k]: v }))
  const dirty = JSON.stringify(company) !== JSON.stringify(saved)

  const saveCompany = async () => {
    if (!company.legal_name.trim() || !company.display_name.trim()) return toast('Legal name and display name are required.', 'error')
    setBusy(true)
    const row = {
      legal_name: company.legal_name.trim(), display_name: company.display_name.trim(), email: orNull(company.email), phone: orNull(company.phone),
      tax_number: orNull(company.tax_number), registration_number: orNull(company.registration_number),
      address: { ...address, line1: company.line1.trim(), city: company.city.trim(), country: company.country.trim() },
    }
    const res = company.id
      ? await supabase.from('issuer_profiles').update(row).eq('id', company.id)
      : await supabase.from('issuer_profiles').insert({ ...row, is_default: true })
    setBusy(false)
    if (res.error) return toast(friendlyError(res.error), 'error')
    toast('Company details saved. New quotes and invoices will use them.'); void load()
  }

  const saveAccount = async () => {
    if (!edit || !company.id) return
    if (!edit.account_name.trim() || !edit.bank_name.trim()) return toast('Account name and bank are required.', 'error')
    const currency = edit.currency.trim().toUpperCase()
    if (currency.length !== 3) return toast('Currency must be a 3-letter code, like QAR.', 'error')
    setBusy(true)
    // Only one default per currency: clear the old one first.
    if (edit.is_default) await supabase.from('payment_accounts').update({ is_default: false }).eq('issuer_profile_id', company.id).eq('currency', currency).neq('id', edit.id ?? '00000000-0000-0000-0000-000000000000')
    const row = { account_name: edit.account_name.trim(), bank_name: edit.bank_name.trim(), iban: orNull(edit.iban), swift_code: orNull(edit.swift_code), currency, is_default: edit.is_default, active: edit.active }
    const res = edit.id
      ? await supabase.from('payment_accounts').update(row).eq('id', edit.id)
      : await supabase.from('payment_accounts').insert({ ...row, issuer_profile_id: company.id })
    setBusy(false)
    if (res.error) return toast(friendlyError(res.error), 'error')
    setEdit(null); toast('Bank account saved'); void load()
  }

  const toggleActive = async (a: Account) => {
    if (a.active && !(await confirm({ title: `Hide "${a.account_name}"?`, text: 'Invoices already sent keep it. New documents can no longer pick it.', confirm: 'Hide' }))) return
    const { error } = await supabase.from('payment_accounts').update({ active: !a.active, ...(a.active ? { is_default: false } : {}) }).eq('id', a.id!)
    if (error) return toast(friendlyError(error), 'error')
    void load()
  }

  return (
    <>
      <Card title="Company on quotes and invoices" action={<Button size="sm" variant="primary" disabled={!dirty || busy} onClick={() => void saveCompany()}>Save</Button>}>
        <div className="inv-grid">
          <Field label="Legal company name" value={company.legal_name} onChange={set('legal_name')} />
          <Field label="Display name" value={company.display_name} onChange={set('display_name')} />
          <Field label="Email" type="email" value={company.email} onChange={set('email')} />
          <Field label="Phone" value={company.phone} onChange={set('phone')} />
          <Field label="Tax number" value={company.tax_number} onChange={set('tax_number')} />
          <Field label="Commercial registration" value={company.registration_number} onChange={set('registration_number')} />
          <Field label="Address" value={company.line1} onChange={set('line1')} placeholder="Building, street, zone" />
          <Field label="City" value={company.city} onChange={set('city')} />
          <Field label="Country" value={company.country} onChange={set('country')} />
        </div>
      </Card>

      <Card title="Bank accounts" action={company.id ? <Button size="sm" onClick={() => setEdit({ ...EMPTY_ACCOUNT, is_default: accounts.length === 0 })}><Plus size={16} />Add account</Button> : undefined}>
        {!company.id ? <p className="pf-none">Save your company details first.</p>
          : accounts.length === 0 ? <p className="pf-none">No bank account yet. Add one so clients know where to pay.</p> : (
          <ul className="pj-ms">
            {accounts.map(a => (
              <li key={a.id} className={a.active ? undefined : 'pj-void'}>
                <button type="button" className="pj-ms__main" onClick={() => setEdit(a)}>
                  <strong><Bank size={16} style={{ verticalAlign: -2, marginRight: 6 }} />{a.account_name}</strong>
                  <small>{a.bank_name}, {a.currency}{a.iban ? ` · ${a.iban}` : ''}</small>
                </button>
                {a.is_default && <Badge tone="ok">Default</Badge>}
                <Button size="sm" variant="ghost" onClick={() => void toggleActive(a)}>{a.active ? 'Hide' : 'Show'}</Button>
                <Button size="sm" variant="ghost" icon aria-label={`Edit ${a.account_name}`} onClick={() => setEdit(a)}><PencilSimple size={16} /></Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Drawer open={!!edit} title={edit?.id ? 'Edit bank account' : 'Add bank account'} onClose={() => setEdit(null)}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" disabled={busy} onClick={() => void saveAccount()}>Save</Button></>}>
        {edit && <>
          <Field label="Account name" value={edit.account_name} onChange={v => setEdit(x => x && ({ ...x, account_name: v }))} placeholder="As registered with the bank" />
          <Field label="Bank" value={edit.bank_name} onChange={v => setEdit(x => x && ({ ...x, bank_name: v }))} />
          <Field label="IBAN" value={edit.iban} onChange={v => setEdit(x => x && ({ ...x, iban: v }))} />
          <Field label="SWIFT code" value={edit.swift_code} onChange={v => setEdit(x => x && ({ ...x, swift_code: v }))} />
          <Field label="Currency" value={edit.currency} onChange={v => setEdit(x => x && ({ ...x, currency: v }))} help="3 letters, like QAR or USD." />
          <label className="pj-check"><input type="checkbox" checked={edit.is_default} onChange={e => setEdit(x => x && ({ ...x, is_default: e.target.checked }))} /> Use by default for this currency</label>
        </>}
      </Drawer>

      <style>{`
        .inv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        @media (max-width: 620px) { .inv-grid { grid-template-columns: 1fr; } }
      `}</style>
    </>
  )
}
