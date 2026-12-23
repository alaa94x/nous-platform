import { createWorld, type WorldMessage, type WorldSetup } from './engine'

let world: ReturnType<typeof createWorld> | null = null

self.onmessage = (event: MessageEvent<({ type: 'setup' } & WorldSetup) | WorldMessage>) => {
  const message = event.data
  if (message.type !== 'setup') { world?.tell(message); return }
  try {
    world = createWorld(message, report => self.postMessage(report))
  } catch {
    self.postMessage({ type: 'failed' })
  }
}
