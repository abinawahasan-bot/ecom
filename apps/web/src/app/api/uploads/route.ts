import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UPLOAD_DIR = resolve(process.cwd(), '.uploads')
const MAX_SIZE = 10 * 1024 * 1024
const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'application/zip',
])

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get('file')
    const prefix = String(form.get('prefix') ?? 'uploads')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file missing' }, { status: 400 })
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'file too large' }, { status: 413 })
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: 'type not allowed' }, { status: 415 })
    }
    await mkdir(UPLOAD_DIR, { recursive: true })
    const ext = file.name.split('.').pop() ?? 'bin'
    const key = `${prefix}/${Date.now()}_${randomBytes(4).toString('hex')}.${ext}`
    const path = join(UPLOAD_DIR, key)
    await mkdir(resolve(UPLOAD_DIR, prefix), { recursive: true })
    const buf = Buffer.from(await file.arrayBuffer())
    await writeFile(path, buf)
    return NextResponse.json({
      key,
      url: `/uploads/${key}`,
      size: buf.length,
      contentType: file.type,
      uploadedAt: new Date().toISOString(),
    })
  } catch (e) {
    return NextResponse.json({ error: 'upload failed', detail: (e as Error).message }, { status: 500 })
  }
}
