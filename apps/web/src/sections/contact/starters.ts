import type { Locale } from '@/i18n/config'

/** Openings for someone who has the idea but not the sentence; used wherever the idea is asked for. */
export const STARTERS: Record<Locale, readonly string[]> = {
  en: ['We want to build a new…', 'Our current product needs…', 'We would like AI to help with…', 'Our team spends too long on…'],
  ar: ['نريد أن نبني…', 'منتجنا الحالي يحتاج إلى…', 'نريد أن يساعدنا الذكاء الاصطناعي في…', 'فريقنا يقضي وقتاً طويلاً في…'],
}

/** The text with an opening added, on its own line if something is already written. */
export function withStarter(text: string, starter: string) {
  const opening = `${starter.replace(/…$/, '')} `
  return text.trim() ? `${text.trimEnd()}\n${opening}` : opening
}
