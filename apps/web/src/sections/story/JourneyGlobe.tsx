'use client'

import { useEffect, useRef } from 'react'
import { mountScene, wantsStill } from '@/components/scene/mountScene'

type Globe = ReturnType<typeof import('./globeScene').createGlobe>

/**
 * The globe behind the story's card. `stop` is where the journey stands: 0 is
 * Amman, then one per chapter. Decorative: the list and the card say it all.
 */
export default function JourneyGlobe({ stop, rtl, onVisible }: { stop: number; rtl: boolean; onVisible: (visible: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const globe = useRef<Globe | null>(null)
  const stopRef = useRef(stop)
  const seen = useRef(onVisible)

  useEffect(() => { seen.current = onVisible }, [onVisible])
  useEffect(() => { stopRef.current = stop; globe.current?.go(stop) }, [stop])

  useEffect(() => {
    const host = ref.current
    const stage = host?.parentElement
    if (!host || !stage) return
    const still = wantsStill(host)
    const unmount = mountScene({
      host,
      still,
      create: async canvas => (await import('./globeScene')).createGlobe(canvas, { rtl, still }),
      onScene: (scene) => { globe.current = scene; scene?.go(stopRef.current, true); if (still) scene?.frame(0) },
      onVisible: v => seen.current(v),
    })
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || still) return
      const box = stage.getBoundingClientRect()
      globe.current?.point(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1)
    }
    const leave = () => globe.current?.point(0, 0)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerleave', leave)
    return () => {
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerleave', leave)
      unmount()
    }
  }, [rtl])

  return <div ref={ref} className="n-pix__globe" aria-hidden="true" />
}
