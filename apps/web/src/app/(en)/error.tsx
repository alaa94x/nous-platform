'use client'

import Link from 'next/link'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error('[app-error]', error)
  }, [error])

  return (
    <main className="n-page n-status" id="main-content">
      <div className="n-status__box">
        <h1 className="n-h1">Something went wrong on our side.</h1>
        <p className="n-status__ar" lang="ar" dir="rtl">تعثّرنا نحن، لا أنت.</p>
        <p className="n-body">
          Try again in a moment. If it keeps happening, email <a className="n-link" href="mailto:we@nous.qa">we@nous.qa</a> and we will sort it out.
        </p>
        <div className="n-status__actions">
          <button type="button" onClick={reset} className="n-btn n-btn--primary">Try again</button>
          <Link href="/" className="n-btn n-btn--secondary">Back to home</Link>
        </div>
      </div>
    </main>
  )
}
