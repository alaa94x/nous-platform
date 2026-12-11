import { loadBundle, fileName } from '@/lib/document-bundle'
import { renderPdf } from '@/lib/pdf'
import { errorResponse, HttpError, requireUser } from '@/lib/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { db } = await requireUser('documents.read')
    const bundle = await loadBundle(db, id)
    if (!bundle) throw new HttpError(404, 'Document not found.')
    const pdf = await renderPdf(bundle)
    const inline = new URL(request.url).searchParams.get('view') === '1'
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${fileName(bundle)}"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}
