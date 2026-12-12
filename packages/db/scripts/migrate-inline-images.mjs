/**
 * Move embedded (base64 `data:`) project images into Supabase Storage.
 *
 * A data URL in projects.image_url is copied into the HTML of every page that
 * shows the project (about 190 KB each, five times on the homepage work
 * wheel), and search engines cannot index it as an image. This uploads each
 * one to the `project-images` bucket the admin already uses and replaces the
 * column with the public URL.
 *
 * Usage:
 *   node packages/db/scripts/migrate-inline-images.mjs           # dry run: list what would move
 *   node packages/db/scripts/migrate-inline-images.mjs --apply   # upload and update the rows
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from
 * apps/web/.env.local (or process.env).
 */

import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dir, '../../../')
const BUCKET = 'project-images'
const APPLY = process.argv.includes('--apply')

function loadEnv() {
  try {
    const raw = readFileSync(resolve(ROOT, 'apps/web/.env.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const [k, ...rest] = line.split('=')
      if (k && rest.length && !k.startsWith('#') && !process.env[k.trim()]) {
        process.env[k.trim()] = rest.join('=').trim()
      }
    }
  } catch { /* env already in process.env */ }
}

loadEnv()

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!URL_BASE || !KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const auth = { apikey: KEY, Authorization: `Bearer ${KEY}` }
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' }

async function main() {
  const res = await fetch(`${URL_BASE}/rest/v1/projects?select=id,name,slug,image_url&image_url=like.data:*`, { headers: auth })
  if (!res.ok) throw new Error(`projects: ${res.status} ${await res.text()}`)
  const rows = await res.json()

  if (rows.length === 0) {
    console.log('No embedded project images found. Nothing to do.')
    return
  }

  for (const row of rows) {
    const match = /^data:(image\/[a-z+]+);base64,(.+)$/s.exec(row.image_url)
    if (!match) {
      console.warn(`- ${row.name}: data URL is not a base64 image, skipped`)
      continue
    }
    const [, mime, base64] = match
    const bytes = Buffer.from(base64, 'base64')
    const path = `${row.slug || row.id}-${Date.now()}.${EXT[mime] ?? 'bin'}`
    console.log(`- ${row.name}: ${mime}, ${(bytes.length / 1024).toFixed(0)} KB -> ${BUCKET}/${path}`)
    if (!APPLY) continue

    const up = await fetch(`${URL_BASE}/storage/v1/object/${BUCKET}/${path}`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': mime, 'Cache-Control': '31536000', 'x-upsert': 'false' },
      body: bytes,
    })
    if (!up.ok) throw new Error(`upload ${path}: ${up.status} ${await up.text()}`)

    const publicUrl = `${URL_BASE}/storage/v1/object/public/${BUCKET}/${path}`
    const patch = await fetch(`${URL_BASE}/rest/v1/projects?id=eq.${row.id}`, {
      method: 'PATCH',
      headers: { ...auth, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ image_url: publicUrl }),
    })
    if (!patch.ok) throw new Error(`update ${row.name}: ${patch.status} ${await patch.text()}`)
    console.log(`  updated -> ${publicUrl}`)
  }

  if (!APPLY) console.log('\nDry run. Run again with --apply to upload and update these rows.')
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
