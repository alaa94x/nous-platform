/** Words that are only the start of a name or a title, and need the word after them: Abd (al-Rahman), Abu (Bakr), Dr. (Sara). */
const OPENS = new Set([
  'عبد', 'أبو', 'ابو', 'أبي', 'أم', 'ام', 'ابن', 'أمة', 'امة',
  'د', 'م', 'أ', 'دكتور', 'دكتورة', 'الدكتور', 'الدكتورة', 'مهندس', 'مهندسة', 'المهندس', 'المهندسة', 'أستاذ', 'أستاذة', 'الأستاذ', 'الأستاذة', 'شيخ', 'شيخة', 'الشيخ', 'الشيخة', 'السيد', 'السيدة',
  'abd', 'abdul', 'abdel', 'abdal', 'abdur', 'abdu', 'abu', 'abou', 'umm', 'ibn',
  'dr', 'mr', 'mrs', 'ms', 'miss', 'eng', 'prof', 'sheikh', 'sheikha', 'shaikh', 'shaikha',
  'al', 'el', 'ul', 'ur', 'ud', 'ad', 'ar', 'as',
])
/** Second halves that belong to the word before them: Nour (al-Din), Fadl (Allah). */
const CLOSES = /^(الدين|الله|الإسلام|الاسلام|الزمان|(al|el|ed|ad|ud|ul)?[-']?(din|deen|dine|islam)|allah|ullah)$/
/** Titles and halves that make no sense said alone. */
const ALONE = new Set(['عبد', 'أمة', 'امة', 'abd', 'abdul', 'abdel', 'abdal', 'abdur'])
const ARTICLE = /^(al|el|ul|ud|ad|ed)$/

/** Lower case, without a title's dot or Arabic vowel marks. */
const plain = (word: string) => word.toLowerCase().replace(/[\u064B-\u0652\u0640.]/g, '')

/**
 * What to call someone from the full name they typed. The first word is not
 * always a name: "عبد" alone means "slave", so عبد الرحمن stays whole, as do
 * Abu Bakr, نور الدين and Dr. Sara. Empty when there is nothing fit to say.
 */
export function givenName(full: string) {
  const words = full.trim().split(/\s+/).filter(Boolean)
  let end = 0
  while (end < words.length - 1 && OPENS.has(plain(words[end]!))) end++
  const next = plain(words[end + 1] ?? '')
  if (CLOSES.test(next)) end++
  else if (ARTICLE.test(next) && CLOSES.test(plain(words[end + 2] ?? ''))) end += 2
  if (end === 0 && ALONE.has(plain(words[0] ?? ''))) return ''
  return words.slice(0, end + 1).join(' ')
}
