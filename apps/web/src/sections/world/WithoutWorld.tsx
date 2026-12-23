'use client'

import { useSyncExternalStore, type ReactNode } from 'react'

const subscribe = (changed: () => void) => {
  const watch = new MutationObserver(changed)
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-world'] })
  return () => watch.disconnect()
}
const still = () => document.documentElement.dataset['world'] === 'still'

/** Where the world stands still (less motion asked for, a weak device) a section keeps its own scene `instead`. */
export default function WithoutWorld({ instead, children }: { instead: ReactNode; children: ReactNode }) {
  return useSyncExternalStore(subscribe, still, () => false) ? instead : children
}
