/**
 * Takes the still pictures of the mind and the services' scenes, for visitors who get no
 * moving world. Run from apps/web, with the site running, after changing a scene:
 *   node scripts/shoot-stills.mjs [http://localhost:3002] [design]
 * It opens the real page in a Chrome of its own and photographs the canvas
 * alone, on nothing, once per language and theme.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://localhost:3002'
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
/** Only this one, when named. */
const ONLY = process.argv[3]
const OUT = 'public/world/stills'
const MARKS = ['chat', 'laptop', 'phone', 'shop', 'cloud', 'design']
const wait = ms => new Promise(r => setTimeout(r, ms))

/** A Chrome of its own for each set: two pages in one leave the hidden one asleep. */
async function open() {
  const dir = mkdtempSync(join(tmpdir(), 'nous-stills-'))
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--force-prefers-no-reduced-motion', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const close = async () => { chrome.kill(); await wait(400); try { rmSync(dir, { recursive: true, force: true }) } catch { /* Chrome may still hold it */ } }
  running.add(close)
  const address = await new Promise(r => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]) }) })
  const ws = new WebSocket(address)
  await new Promise(r => { ws.onopen = r })
  let id = 0
  const pending = new Map(), workers = new Map()
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
    else if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'worker') workers.set(m.sessionId, m.params.sessionId)
  }
  const send = (method, params = {}, sessionId) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })) })
  return { send, workers, close: () => { running.delete(close); return close() } }
}
const running = new Set()
const stop = async code => { await Promise.all([...running].map(close => close())); process.exit(code) }
setTimeout(() => { console.error('Took too long'); stop(1) }, 100_000)

async function shoot(theme, rtl) {
  const { send, workers, close } = await open()
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' })
  const { result: { sessionId: s } } = await send('Target.attachToTarget', { targetId, flatten: true })
  const run = async code => {
    const { result } = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }, s)
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description)
    return result.result.value
  }
  await send('Page.enable', {}, s)
  await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, s)
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1.75, mobile: false }, s)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('nous-theme', '${theme}')` }, s)
  await send('Page.navigate', { url: `${BASE}${rtl ? '/ar' : ''}/preview/home` }, s)
  for (let i = 0; i < 100 && !(workers.get(s) && await run(`return document.readyState === 'complete' && !!document.querySelector('.w-world canvas')`)); i++) await wait(200)
  await run(`const c = document.querySelector('#capabilities'); scrollTo({ top: c.getBoundingClientRect().top + scrollY + innerHeight * .4, behavior: 'instant' })`)
  // Every scene has to be there, and the symbols (the engine's only points) stay out.
  await wait(9000)
  await send('Runtime.evaluate', { expression: `{ const p = WebGL2RenderingContext.prototype, d = p.drawArrays; p.drawArrays = function (mode, ...a) { if (mode) d.call(this, mode, ...a) } }` }, workers.get(s))
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }, s)
  for (const [i, mark] of ['brain', ...MARKS].entries()) {
    if (ONLY && mark !== ONLY) continue
    const clip = await run(`
      if (${i}) document.querySelectorAll('#capabilities .w-svc__rail button')[${i - 1}].click()
      else scrollTo({ top: document.querySelector('#about').getBoundingClientRect().top + scrollY + innerHeight * .4, behavior: 'instant' })
      await new Promise(r => setTimeout(r, 2200))
      const f = document.querySelector('${i ? '#capabilities' : '#about'} .w-figure').getBoundingClientRect()
      const style = document.head.appendChild(document.createElement('style'))
      style.textContent = 'html, body, body * { background: none !important; } body * { visibility: hidden !important; } .w-world, .w-world * { visibility: visible !important; }'
      window.undo = () => style.remove()
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      const width = f.width + 52, height = width * 1.12
      return { x: f.x - 26 + scrollX, y: f.y + f.height / 2 - height / 2 + 10 + scrollY, width, height, scale: 1 }`)
    const { result } = await send('Page.captureScreenshot', { format: 'webp', quality: 80, clip }, s)
    await run('undo()')
    writeFileSync(`${OUT}/${mark}-${theme}${rtl ? '-ar' : ''}.webp`, Buffer.from(result.data, 'base64'))
  }
  await close()
}

mkdirSync(OUT, { recursive: true })
try {
  for (const theme of ['dark', 'light']) await Promise.all([shoot(theme, false), shoot(theme, true)])
  await stop(0)
} catch (e) { console.error(e); await stop(1) }
