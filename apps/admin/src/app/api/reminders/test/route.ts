import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase'
import { sendTelegramMessage } from '@/lib/telegram'
import { ADMIN_URL, errorResponse, HttpError, requireUser } from '@/lib/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Sends a test message to every connected Telegram chat. */
export async function POST() {
  try {
    await requireUser('reminders.manage')
    if (!process.env.TELEGRAM_BOT_TOKEN) throw new HttpError(500, 'TELEGRAM_BOT_TOKEN is not set on the server.')
    const admin = await getAdminClient()
    const { data } = await admin.from('notification_destinations').select('destination_id').eq('enabled', true)
    if (!data?.length) throw new HttpError(400, 'Connect a Telegram chat first.')
    for (const d of data) {
      await sendTelegramMessage(d.destination_id, `Nous reminders are working.${ADMIN_URL ? `\n${ADMIN_URL}/dashboard` : ''}`)
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
