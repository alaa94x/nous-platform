import { CursorClick, Eye, UsersThree } from '@phosphor-icons/react/dist/ssr'

/** The three facts of Why Nous; empty admin entries keep the built-in text. */
export function aboutFacts(isAr: boolean, factOverrides?: Array<{ title?: string; text?: string }>) {
  const builtInFacts = isAr
    ? [
        { Icon: CursorClick, value: 'صُنع ليُستخدم', label: 'التسليم سهل. الامتحان أن يُستخدم.' },
        { Icon: UsersThree, value: 'طاولة واحدة', label: 'من يرسم الخطة ينفّذها بيده' },
        { Icon: Eye, value: 'جرّب بنفسك', label: 'نسخ حيّة بين يديك، لا تقارير على مكتبك' },
      ]
    : [
        { Icon: CursorClick, value: 'Built to be used', label: 'Adoption is the goal, not delivery' },
        { Icon: UsersThree, value: 'One table', label: 'The people who plan it build it' },
        { Icon: Eye, value: 'Proof, not reports', label: 'Live previews you can click' },
      ]
  return builtInFacts.map((fact, i) => ({
    ...fact,
    value: factOverrides?.[i]?.title || fact.value,
    label: factOverrides?.[i]?.text || fact.label,
  }))
}
