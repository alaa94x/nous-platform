import { Badge } from './ui'

/** Shows "Arabic missing" when any of the given Arabic fields is empty,
 *  so content that falls back to English on /ar is easy to spot. */
export function ArabicGap({ fields }: { fields: (string | null | undefined)[] }) {
  const missing = fields.filter(f => !f || !String(f).trim()).length
  if (!missing) return null
  return <Badge tone="warn">{missing === fields.length ? 'Arabic missing' : `Arabic ${fields.length - missing}/${fields.length}`}</Badge>
}
