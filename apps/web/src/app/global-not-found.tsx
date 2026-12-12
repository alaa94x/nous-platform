// 404 for URLs that match no route. With two root layouts ((en) and (ar))
// there is no single layout to wrap a 404, so this page brings its own
// document. The page body is the same bilingual 404 used inside each layout.
import './globals.css'
import type { Metadata } from 'next'
import NotFound from './(en)/not-found'

export const metadata: Metadata = {
  metadataBase: new URL('https://nous.qa'),
  title: 'Page not found | Nous',
  robots: { index: false, follow: true },
}

export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr">
      <body>
        <NotFound />
      </body>
    </html>
  )
}
