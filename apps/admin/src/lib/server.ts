import 'server-only'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

/** Supabase client acting as the signed-in admin, so row-level security applies. */
export async function getUserClient(): Promise<SupabaseClient> {
  const store = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
          try { list.forEach(({ name, value, options }) => store.set(name, value, options)) } catch { /* read-only in some contexts */ }
        },
      },
    },
  )
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

/** Returns a client for the signed-in admin, or throws 401/403. */
export async function requireUser(permission?: string) {
  const db = await getUserClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) throw new HttpError(401, 'Please sign in again.')
  if (permission) {
    const { data } = await db.rpc('current_user_has_permission', { required_permission: permission })
    if (!data) throw new HttpError(403, 'Your account cannot do this.')
  }
  return { db, user }
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status })
  const message = error instanceof Error ? error.message : 'Something went wrong.'
  console.error('[api]', error)
  return NextResponse.json({ error: message }, { status: 500 })
}

/** Public address of the admin, for links in Telegram and email. */
export const ADMIN_URL = (process.env.ADMIN_URL ?? process.env.NEXT_PUBLIC_ADMIN_URL ?? '').replace(/\/$/, '')
