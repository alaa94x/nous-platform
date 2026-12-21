/**
 * Shared names for page transitions. Two <ViewTransition> boundaries with the
 * same name, one leaving and one arriving, morph into each other: the picture
 * of a project on the home page grows into the hero of its case study, the
 * contact panel into the brief. Every boundary carries the `n-morph` class,
 * which globals.css times; `default="none"` keeps them still when there is no
 * partner on the other page.
 */
export const projectMorph = (slug: string) => `project-${slug}`
export const CONTACT_MORPH = 'contact-panel'
export const MORPH_CLASS = 'n-morph'

/** The case-study slug in an internal link such as /ar/work/stitched, if any. */
export const workSlugOf = (href: string | null | undefined) => href?.match(/\/work\/([^/?#]+)/)?.[1] ?? null
