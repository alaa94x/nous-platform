// Everything the new home design adds, reached only through a dynamic import in
// HomeExperience, so the current design never loads any of it.
import type { ReactNode } from 'react'
import { STATION_CSS } from './Station'

export { default as World } from '@/components/world/World'
export { default as WorldAbout } from './WorldAbout'
export { default as WorldServices } from './WorldServices'
export { default as WorldStory } from './WorldStory'
export { default as WithoutWorld } from './WithoutWorld'
export const WorldStyles = () => <style>{STATION_CSS}</style>
/** Holds the hero in place while the visitor goes into it. */
export const WorldGate = ({ children }: { children: ReactNode }) => <div className="w-gate">{children}</div>
