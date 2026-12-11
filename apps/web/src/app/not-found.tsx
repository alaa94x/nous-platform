import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="n-page n-status" id="main-content">
      <div className="n-status__box">
        <span className="n-status__code" aria-hidden="true">404</span>
        <h1 className="n-h1">This page took a different path.</h1>
        <p className="n-status__ar" lang="ar" dir="rtl">هذه الصفحة سلكت طريقاً آخر.</p>
        <p className="n-body">The link may be old, or the page has moved. Everything else is right where you left it.</p>
        <div className="n-status__actions">
          <Link href="/" className="n-btn n-btn--primary">Back to home</Link>
          <Link href="/ar" className="n-btn n-btn--secondary" lang="ar" dir="rtl">العودة إلى الرئيسية</Link>
        </div>
      </div>
    </main>
  )
}
