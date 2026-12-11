/** The wordmark is always written in capitals, with no trailing dot, whatever the admin setting says. */
export function brandName(siteName?: string | null) {
  const clean = (siteName ?? '').trim().replace(/\.+$/, '')
  return (clean || 'NOUS').toUpperCase()
}
