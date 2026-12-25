import type { ShapeName } from '../stations'
import type { BuildScene } from './stage'

/** The services with a scene of their own. The rest still stand as single solids (shapes.ts). */
export const SCENES: Partial<Record<ShapeName, () => Promise<BuildScene>>> = {
  chat: () => import('./ai').then(m => m.default),
  laptop: () => import('./platforms').then(m => m.default),
  phone: () => import('./mobile').then(m => m.default),
  shop: () => import('./commerce').then(m => m.default),
  cloud: () => import('./cloud').then(m => m.default),
  design: () => import('./design').then(m => m.default),
}
