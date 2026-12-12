// Arabic for the share-card renderer (next/og), which has no bidi and
// measures letters by their unjoined widths. We do the two missing steps
// ourselves, for one word at a time:
//  1. shaping: swap each letter for its contextual presentation form
//     (isolated, final, initial, medial; plus lam-alef ligatures), so every
//     glyph is measured at its real width;
//  2. ordering: lay the word out right-to-left as a left-to-right string,
//     keeping Latin runs (Shopify, a domain) in their own order.
// The caller arranges words right-to-left (see Line in og-card.tsx).
// Only for images: on the page itself the browser does all of this.

// [isolated, final, initial, medial]. Right-joining letters have two forms.
const FORMS: Record<string, number[]> = {
  'ء': [0xfe80],
  'آ': [0xfe81, 0xfe82], 'أ': [0xfe83, 0xfe84], 'ؤ': [0xfe85, 0xfe86], 'إ': [0xfe87, 0xfe88],
  'ئ': [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c], 'ا': [0xfe8d, 0xfe8e], 'ب': [0xfe8f, 0xfe90, 0xfe91, 0xfe92],
  'ة': [0xfe93, 0xfe94], 'ت': [0xfe95, 0xfe96, 0xfe97, 0xfe98], 'ث': [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c],
  'ج': [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0], 'ح': [0xfea1, 0xfea2, 0xfea3, 0xfea4], 'خ': [0xfea5, 0xfea6, 0xfea7, 0xfea8],
  'د': [0xfea9, 0xfeaa], 'ذ': [0xfeab, 0xfeac], 'ر': [0xfead, 0xfeae], 'ز': [0xfeaf, 0xfeb0],
  'س': [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4], 'ش': [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8], 'ص': [0xfeb9, 0xfeba, 0xfebb, 0xfebc],
  'ض': [0xfebd, 0xfebe, 0xfebf, 0xfec0], 'ط': [0xfec1, 0xfec2, 0xfec3, 0xfec4], 'ظ': [0xfec5, 0xfec6, 0xfec7, 0xfec8],
  'ع': [0xfec9, 0xfeca, 0xfecb, 0xfecc], 'غ': [0xfecd, 0xfece, 0xfecf, 0xfed0], 'ف': [0xfed1, 0xfed2, 0xfed3, 0xfed4],
  'ق': [0xfed5, 0xfed6, 0xfed7, 0xfed8], 'ك': [0xfed9, 0xfeda, 0xfedb, 0xfedc], 'ل': [0xfedd, 0xfede, 0xfedf, 0xfee0],
  'م': [0xfee1, 0xfee2, 0xfee3, 0xfee4], 'ن': [0xfee5, 0xfee6, 0xfee7, 0xfee8], 'ه': [0xfee9, 0xfeea, 0xfeeb, 0xfeec],
  'و': [0xfeed, 0xfeee], 'ى': [0xfeef, 0xfef0], 'ي': [0xfef1, 0xfef2, 0xfef3, 0xfef4],
}

// lam + alef variants -> [isolated, final]
const LAM_ALEF: Record<string, number[]> = {
  'آ': [0xfef5, 0xfef6], 'أ': [0xfef7, 0xfef8], 'إ': [0xfef9, 0xfefa], 'ا': [0xfefb, 0xfefc],
}

const TATWEEL = 'ـ'
// Short vowels and shadda: dropped, since separate marks would not attach to
// presentation forms in the image renderer. Titles read fine without them.
const MARKS = /[ً-ٰٟ]/g
const ARABIC = /[؀-ۿ]/
const LATIN_RUN = /[A-Za-z0-9@&+/:_\-.]*[A-Za-z0-9][A-Za-z0-9@&+/:_\-.]*/g

const joins = (c: string | undefined) => c !== undefined && (c in FORMS || c === TATWEEL)
const joinsForward = (c: string | undefined) => c !== undefined && ((FORMS[c]?.length ?? 0) === 4 || c === TATWEEL)

function shape(word: string) {
  const chars = Array.from(word.replace(MARKS, ''))
  let out = ''
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    const forms = FORMS[c]
    if (!forms) { out += c; continue }
    const prevJoins = joinsForward(chars[i - 1])
    if (c === 'ل' && chars[i + 1] in LAM_ALEF) {
      out += String.fromCodePoint(LAM_ALEF[chars[i + 1]][prevJoins ? 1 : 0])
      i++
      continue
    }
    const nextJoins = forms.length === 4 && joins(chars[i + 1])
    const form = prevJoins && nextJoins ? 3 : prevJoins ? 1 : nextJoins ? 2 : 0
    out += String.fromCodePoint(forms[form] ?? forms[form === 3 ? 1 : 0])
  }
  return out
}

/** One word, shaped and in visual (left-to-right) order. Non-Arabic words pass through. */
export function visualArabicWord(word: string) {
  if (!ARABIC.test(word)) return word
  // Split into Latin runs (kept as written) and everything else (reversed).
  const runs: Array<{ latin: boolean; text: string }> = []
  let last = 0
  for (const match of word.matchAll(LATIN_RUN)) {
    if (match.index > last) runs.push({ latin: false, text: word.slice(last, match.index) })
    runs.push({ latin: true, text: match[0] })
    last = match.index + match[0].length
  }
  if (last < word.length) runs.push({ latin: false, text: word.slice(last) })
  return runs
    .reverse()
    .map(run => run.latin ? run.text : Array.from(shape(run.text)).reverse().join(''))
    .join('')
}
