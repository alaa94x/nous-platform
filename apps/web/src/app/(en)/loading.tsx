import NousLogo from '@/components/nav/NousLogo'

export default function Loading() {
  return (
    <div className="n-page n-loader" role="status" aria-live="polite">
      <span className="n-loader__bar" aria-hidden="true" />
      <span className="n-loader__mark">
        <NousLogo width={140} height={56} mint="var(--n-mark)" dark="currentColor" />
      </span>
      <span className="n-sr">Loading. جارٍ التحميل.</span>
    </div>
  )
}
