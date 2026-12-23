import Link from 'next/link'

export const metadata = {
  title: 'Offline',
  robots: { index: false },
}

export default function OfflinePage() {
  return (
    <main className="n-page n-status" id="main-content">
      <div className="n-status__box">
        <h1 className="n-h1">You are offline.</h1>
        <p className="n-status__ar" lang="ar" dir="rtl">انقطع الخيط: أنت غير متصل بالإنترنت.</p>
        <p className="n-body">Check your connection. We will be right here when you are back.</p>
        <div className="n-status__actions">
          <Link href="/" className="n-btn n-btn--primary">Try again</Link>
        </div>
      </div>
    </main>
  )
}
