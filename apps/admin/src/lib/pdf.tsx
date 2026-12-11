import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'
import { addressLines, type Bundle } from './document-bundle'

/* Arabic names fall back to Amiri, which the website already ships. */
const AMIRI = path.join(process.cwd(), '../web/public/fonts/amiri-400-arabic.woff2')
const HAS_AMIRI = fs.existsSync(AMIRI)
if (HAS_AMIRI) Font.register({ family: 'Amiri', src: AMIRI })
Font.registerHyphenationCallback(word => [word])

const PINE = '#084734'
const INK = '#0B1F18'
const MUTED = '#4B6A5C'
const LINE = '#D5E3CF'
const TINT = '#F2F8EC'

const s = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 64, paddingHorizontal: 48, fontFamily: 'Helvetica', fontSize: 10, color: INK, lineHeight: 1.45 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 },
  brand: { fontFamily: 'Helvetica-Bold', fontSize: 22, color: PINE, letterSpacing: 2 },
  brandSub: { fontSize: 8.5, color: MUTED, marginTop: 2 },
  kind: { fontFamily: 'Helvetica-Bold', fontSize: 18, textAlign: 'right', color: INK },
  meta: { fontSize: 9, color: MUTED, textAlign: 'right', marginTop: 2 },
  metaStrong: { fontFamily: 'Helvetica-Bold', color: INK },
  parties: { flexDirection: 'row', gap: 24, marginBottom: 22 },
  party: { flex: 1, padding: 12, backgroundColor: TINT, borderRadius: 6 },
  label: { fontSize: 8, color: MUTED, marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.6 },
  partyName: { fontFamily: 'Helvetica-Bold', fontSize: 11 },
  small: { fontSize: 9, color: MUTED },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 13, marginBottom: 2 },
  subtitle: { fontSize: 10, color: MUTED, marginBottom: 14 },
  th: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 5, marginTop: 4 },
  tr: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: LINE, paddingVertical: 7 },
  cDesc: { flex: 1, paddingRight: 10 },
  cQty: { width: 40, textAlign: 'right' },
  cPrice: { width: 80, textAlign: 'right' },
  cTotal: { width: 90, textAlign: 'right' },
  thText: { fontSize: 8, color: MUTED, textTransform: 'uppercase', letterSpacing: 0.6 },
  lineTitle: { fontFamily: 'Helvetica-Bold' },
  totals: { marginTop: 12, marginLeft: 'auto', width: 230 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  due: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingVertical: 9, paddingHorizontal: 12, backgroundColor: PINE, color: '#FFFFFF', borderRadius: 6 },
  dueText: { fontFamily: 'Helvetica-Bold', fontSize: 11, color: '#FFFFFF' },
  section: { marginTop: 20 },
  sectionHead: { fontFamily: 'Helvetica-Bold', fontSize: 10.5, marginBottom: 4, color: PINE },
  pay: { marginTop: 22, padding: 12, borderWidth: 1, borderColor: LINE, borderRadius: 6 },
  payRow: { flexDirection: 'row', marginTop: 3 },
  payKey: { width: 90, color: MUTED, fontSize: 9 },
  sign: { flexDirection: 'row', gap: 40, marginTop: 44 },
  signBox: { flex: 1, borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 5, fontSize: 9, color: MUTED },
  foot: { position: 'absolute', bottom: 28, left: 48, right: 48, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: MUTED },
})

const ARABIC = /[؀-ۿ]/
function T({ children, style }: { children: React.ReactNode; style?: object | object[] }) {
  const text = typeof children === 'string' ? children : ''
  const extra = HAS_AMIRI && ARABIC.test(text) ? { fontFamily: 'Amiri' } : {}
  const list = Array.isArray(style) ? style : style ? [style] : []
  return <Text style={[...list, extra]}>{children}</Text>
}

function amount(minor: number, currency: string) {
  const v = (minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${v} ${currency}`
}
function date(d: string | null) {
  if (!d) return 'Not set'
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function DocumentPdf({ b }: { b: Bundle }) {
  const invoice = b.doc.kind === 'invoice'
  const cur = b.doc.currency
  const issuerName = b.issuer?.legal_name || b.issuer?.display_name || 'Nous'
  const customerName = b.customer.legal_name || b.customer.display_name
  const visible = b.sections.filter(x => x.is_visible && (x.content?.body ?? '').trim())
  const number = b.doc.document_number ?? 'Draft'

  return (
    <Document title={`${invoice ? 'Invoice' : 'Quotation'} ${number}`} author={issuerName} creator="Nous admin">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          <View>
            <Text style={s.brand}>NOUS</Text>
            <Text style={s.brandSub}>{issuerName}</Text>
          </View>
          <View>
            <Text style={s.kind}>{invoice ? 'INVOICE' : 'QUOTATION'}</Text>
            <Text style={s.meta}><Text style={s.metaStrong}>{number}</Text></Text>
            <Text style={s.meta}>Date: {date(b.doc.issue_date)}</Text>
            <Text style={s.meta}>{invoice ? `Due: ${date(b.doc.due_date)}` : `Valid until: ${date(b.doc.valid_until)}`}</Text>
          </View>
        </View>

        <View style={s.parties}>
          <View style={s.party}>
            <Text style={s.label}>{invoice ? 'Billed to' : 'Prepared for'}</Text>
            <T style={s.partyName}>{customerName}</T>
            {addressLines(b.customer.billing_address).map(l => <T key={l} style={s.small}>{l}</T>)}
            {b.customer.email ? <Text style={s.small}>{b.customer.email}</Text> : null}
            {b.customer.tax_number ? <Text style={s.small}>Tax no. {b.customer.tax_number}</Text> : null}
          </View>
          <View style={s.party}>
            <Text style={s.label}>From</Text>
            <T style={s.partyName}>{issuerName}</T>
            {addressLines(b.issuer?.address).map(l => <T key={l} style={s.small}>{l}</T>)}
            {b.issuer?.registration_number ? <Text style={s.small}>CR no. {b.issuer.registration_number}</Text> : null}
            {b.issuer?.email ? <Text style={s.small}>{b.issuer.email}</Text> : null}
          </View>
        </View>

        <T style={s.title}>{b.revision?.title ?? ''}</T>
        {b.revision?.subtitle ? <T style={s.subtitle}>{b.revision.subtitle}</T> : <View style={{ height: 10 }} />}

        {!invoice && visible.slice(0, 1).map(x => (
          <View key={x.id} style={{ marginBottom: 12 }}>
            {x.heading ? <Text style={s.sectionHead}>{x.heading}</Text> : null}
            <T>{x.content?.body ?? ''}</T>
          </View>
        ))}

        <View style={s.th}>
          <Text style={[s.cDesc, s.thText]}>Description</Text>
          <Text style={[s.cQty, s.thText]}>Qty</Text>
          <Text style={[s.cPrice, s.thText]}>Price</Text>
          <Text style={[s.cTotal, s.thText]}>Amount</Text>
        </View>
        {b.lines.map(l => (
          <View key={l.id} style={s.tr} wrap={false}>
            <View style={s.cDesc}>
              <T style={s.lineTitle}>{l.title}</T>
              {l.description ? <T style={s.small}>{l.description}</T> : null}
            </View>
            <Text style={s.cQty}>{l.line_type === 'informational' ? '' : String(l.quantity)}</Text>
            <Text style={s.cPrice}>{l.line_type === 'informational' ? '' : amount(l.unit_price_minor, cur)}</Text>
            <Text style={s.cTotal}>{l.line_type === 'informational' ? 'Included' : `${l.line_type === 'credit' ? '-' : ''}${amount(Math.abs(l.total_minor), cur)}`}</Text>
          </View>
        ))}

        <View style={s.totals} wrap={false}>
          <View style={s.totalRow}><Text style={s.small}>Subtotal</Text><Text>{amount(b.revision?.subtotal_minor ?? 0, cur)}</Text></View>
          {(b.revision?.tax_minor ?? 0) > 0 && <View style={s.totalRow}><Text style={s.small}>Tax</Text><Text>{amount(b.revision!.tax_minor, cur)}</Text></View>}
          {invoice && b.paid > 0 && <View style={s.totalRow}><Text style={s.small}>Paid</Text><Text>-{amount(b.paid, cur)}</Text></View>}
          <View style={s.due}>
            <Text style={s.dueText}>{invoice ? (b.paid > 0 ? 'Balance due' : 'Amount due') : 'Total'}</Text>
            <Text style={s.dueText}>{amount(invoice ? b.balance : b.revision?.total_minor ?? 0, cur)}</Text>
          </View>
        </View>

        {(invoice ? visible : visible.slice(1)).map(x => (
          <View key={x.id} style={s.section} wrap={false}>
            {x.heading ? <Text style={s.sectionHead}>{x.heading}</Text> : null}
            <T>{x.content?.body ?? ''}</T>
          </View>
        ))}

        {invoice && b.account && (
          <View style={s.pay} wrap={false}>
            <Text style={s.sectionHead}>Payment details</Text>
            <View style={s.payRow}><Text style={s.payKey}>Bank</Text><Text>{b.account.bank_name ?? ''}</Text></View>
            <View style={s.payRow}><Text style={s.payKey}>Account name</Text><T>{b.account.account_name}</T></View>
            {b.account.iban ? <View style={s.payRow}><Text style={s.payKey}>IBAN</Text><Text>{b.account.iban}</Text></View> : null}
            {b.account.swift_code ? <View style={s.payRow}><Text style={s.payKey}>SWIFT</Text><Text>{b.account.swift_code}</Text></View> : null}
            <View style={s.payRow}><Text style={s.payKey}>Reference</Text><Text>{number}</Text></View>
          </View>
        )}

        {!invoice && (
          <View style={s.sign} wrap={false}>
            <Text style={s.signBox}>For {issuerName}</Text>
            <T style={s.signBox}>{`For ${customerName}`}</T>
          </View>
        )}

        <View style={s.foot} fixed>
          <Text>{issuerName}{b.issuer?.email ? `  |  ${b.issuer.email}` : ''}{b.issuer?.phone ? `  |  ${b.issuer.phone}` : ''}</Text>
          <Text render={({ pageNumber, totalPages }) => `${number}  |  ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}

export async function renderPdf(b: Bundle): Promise<Buffer> {
  return renderToBuffer(<DocumentPdf b={b} />)
}
