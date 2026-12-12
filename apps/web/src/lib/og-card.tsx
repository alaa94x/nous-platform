// Shared 1200x630 share card (WhatsApp, LinkedIn, X, iMessage previews).
// Arabic cards need a real Arabic font: IBM Plex Sans Arabic (OFL), the
// site's own Arabic body face, ships as TTF in apps/web/assets/og because the
// image renderer cannot read WOFF2. It also carries Latin glyphs, so one
// family covers both languages.
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Locale } from '@/i18n/config'
import { visualArabicWord } from '@/lib/arabic-shape'

export const OG_SIZE = { width: 1200, height: 630 }

let fonts: Promise<Array<{ name: string; data: Buffer; weight: 400 | 700; style: 'normal' }>> | null = null

// The server may start Next from apps/web or from the repo root, so look in both.
async function readFont(file: string) {
  const dirs = [join(process.cwd(), 'assets/og'), join(process.cwd(), 'apps/web/assets/og')]
  for (const dir of dirs) {
    try { return await readFile(join(dir, file)) } catch { /* try the next location */ }
  }
  throw new Error(`OG font ${file} not found in ${dirs.join(' or ')}`)
}

function loadFonts() {
  fonts ??= Promise.all([
    readFont('IBMPlexSansArabic-Regular.ttf'),
    readFont('IBMPlexSansArabic-Bold.ttf'),
  ]).then(([regular, bold]) => [
    { name: 'Plex', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Plex', data: bold, weight: 700 as const, style: 'normal' as const },
  ])
  return fonts
}

// The image renderer has no bidi and mis-measures joined Arabic letters.
// Each word is pre-shaped and ordered by visualArabicWord, then the words
// are laid out right-to-left as boxes in a reversed, wrapping row, which
// also keeps line breaks between words.
function Line({ text, rtl, style }: { text: string; rtl: boolean; style: React.CSSProperties }) {
  if (!rtl) return <div style={{ display: 'flex', ...style }}>{text}</div>
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: '0.28em', ...style }}>
      {text.split(/\s+/).filter(Boolean).map((word, index) => <span key={index}>{visualArabicWord(word)}</span>)}
    </div>
  )
}

interface OgCardInput {
  locale: Locale
  /** Small line above the title, e.g. the client's domain. */
  eyebrow: string
  title: string
  subtitle?: string
  footer: string
}

export async function renderOgCard({ locale, eyebrow, title, subtitle, footer }: OgCardInput) {
  const isAr = locale === 'ar'
  const align = isAr ? 'flex-end' : 'flex-start'
  const titleSize = title.length > 40 ? 60 : title.length > 24 ? 72 : 88

  return new ImageResponse(
    (
      <div
        lang={locale}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: align,
          padding: '72px 88px',
          background: '#0d1410',
          backgroundImage: 'radial-gradient(circle at 85% 10%, rgba(21, 114, 87, .45) 0%, rgba(13, 20, 16, 0) 55%)',
          fontFamily: 'Plex',
          color: '#e8efe9',
          textAlign: isAr ? 'right' : 'left',
        }}
      >
        <Line text={eyebrow} rtl={isAr} style={{ fontSize: 26, color: '#9fd8b8', letterSpacing: isAr ? 0 : '0.06em' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, gap: 24, maxWidth: 1000 }}>
          <Line text={title} rtl={isAr} style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.25, letterSpacing: isAr ? 0 : '-0.03em' }} />
          {subtitle && <Line text={subtitle} rtl={isAr} style={{ fontSize: 32, lineHeight: 1.5, color: '#b9c7bf' }} />}
        </div>
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', flexDirection: isAr ? 'row-reverse' : 'row' }}>
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, letterSpacing: '0.12em', color: '#E4F5D4' }}>NOUS</div>
          <Line text={footer} rtl={isAr} style={{ fontSize: 24, color: '#9fd8b8' }} />
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  )
}
