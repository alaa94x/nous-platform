'use client'

import { ViewTransition, useSyncExternalStore, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MORPH_CLASS, armMorph, morphStore, projectMorph } from '@/lib/morph'

/** A project's card: its picture grows into the hero of its case study. */
export default function StoryLink({ href, slug, image, alt, label, children }: {
  href: string
  slug: string
  image: string
  alt: string
  label: string
  children: ReactNode
}) {
  const source = useSyncExternalStore(morphStore.subscribe, morphStore.get, morphStore.server)
  return (
    <Link href={href} className="w-sto__card" aria-label={label} onPointerDown={() => armMorph('story')} onFocus={() => armMorph('story')}>
      <span className="w-sto__shot">
        <ViewTransition name={source === 'story' ? projectMorph(slug) : undefined} share={MORPH_CLASS} default="none">
          <Image src={image} alt={alt} fill sizes="(max-width: 860px) 40vw, 260px" />
        </ViewTransition>
      </span>
      {children}
    </Link>
  )
}
