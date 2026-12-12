/** Turns database errors into something a person can act on. */
export function friendlyError(error: { message?: string; code?: string } | null | undefined, fallback = 'Could not save. Please try again.') {
  if (!error) return ''
  const m = error.message ?? ''
  if (/column .* does not exist|relation .*project_milestones.* does not exist|function .* does not exist|Could not find the .* (column|function)/i.test(m)) {
    return 'The database needs the latest update. Run the newest migration in packages/db/migrations (022) in the Supabase SQL editor, then try again.'
  }
  if (error.code === '42501' || /permission/i.test(m)) return m.includes('permission to') ? m : 'Your account does not have permission to do this.'
  if (error.code === '23503' && /violates foreign key/i.test(m)) return 'This is still linked to other records, so it cannot be deleted.'
  return m || fallback
}

export const toMinor = (v: string) => {
  const n = parseFloat(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
export const fromMinor = (v: number | null | undefined) => (v ? String(v / 100) : '')
