/**
 * The site's symbols, shared by the hero portrait, the glyph stage that
 * carries them between sections, and the contact brief's field. They tell
 * al-Khwarizmi's story: his own work (the Hindu-Arabic numerals he carried
 * west, and the algebra of al-jabr), the signs algebra and code share, and
 * the code it became.
 */
export const ALGEBRA = '٠١٢٣٤٥٦٧٨٩x²√=+−٣٧x'
export const BRIDGE = 'x=()+−<>01x='
export const CODE = '{}<>/;=01[]&|01'

export const GLYPH_SETS = [ALGEBRA, BRIDGE, CODE] as const

/** Every distinct symbol once, in a fixed order: the stage's texture atlas follows it. */
export const GLYPH_CHARS: readonly string[] = Array.from(new Set([...ALGEBRA, ...BRIDGE, ...CODE]))
export const GLYPH_INDEX: ReadonlyMap<string, number> = new Map(GLYPH_CHARS.map((ch, i) => [ch, i]))
export const CODE_GLYPHS: readonly number[] = Array.from(new Set(CODE)).map(ch => GLYPH_INDEX.get(ch)!)

/** The mono face has no Arabic digits; they are drawn in the site's Arabic face. */
export const isArabicDigit = (ch: string) => ch >= '٠' && ch <= '٩'
