export type UploadResult = {
  key: string
  url: string
  size: number
  contentType: string
  uploadedAt: string
}

const UPLOADED_KEY = 'meridian.uploads.index.v1'
const MAX_FILE_SIZE = 10 * 1024 * 1024

const ALLOWED_TYPES = [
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
]

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
}

function readIndex(): UploadResult[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(UPLOADED_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeIndex(items: UploadResult[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(UPLOADED_KEY, JSON.stringify(items))
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

async function uploadViaApi(file: File, prefix: string): Promise<UploadResult> {
  const form = new FormData()
  form.append('file', file)
  form.append('prefix', prefix)
  const res = await fetch('/api/uploads', { method: 'POST', body: form })
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
  return (await res.json()) as UploadResult
}

export const uploadAdapter = {
  maxFileSize: MAX_FILE_SIZE,
  allowedTypes: ALLOWED_TYPES,

  async validate(file: File): Promise<{ ok: boolean; error?: string }> {
    if (file.size > MAX_FILE_SIZE) {
      return { ok: false, error: `File too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB)` }
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { ok: false, error: `Type ${file.type} not allowed` }
    }
    return { ok: true }
  },

  async upload(file: File, prefix: string = 'uploads'): Promise<UploadResult> {
    const validation = await this.validate(file)
    if (!validation.ok) throw new Error(validation.error)
    try {
      return await uploadViaApi(file, prefix)
    } catch {
      const dataUrl = await fileToDataUrl(file)
      const result: UploadResult = {
        key: `${prefix}/${makeId(file.name.replace(/\.[^.]+$/, ''))}`,
        url: dataUrl,
        size: file.size,
        contentType: file.type,
        uploadedAt: new Date().toISOString(),
      }
      const index = readIndex()
      index.push(result)
      writeIndex(index)
      return result
    }
  },

  async uploadMany(files: File[], prefix: string = 'uploads'): Promise<UploadResult[]> {
    const results: UploadResult[] = []
    for (const file of files) {
      results.push(await this.upload(file, prefix))
    }
    return results
  },

  async list(): Promise<UploadResult[]> {
    return readIndex()
  },

  async remove(key: string): Promise<void> {
    const index = readIndex()
    writeIndex(index.filter((i) => i.key !== key))
  },

  s3Endpoint(): string {
    return process.env.NEXT_PUBLIC_S3_ENDPOINT!
  },

  s3Bucket(): string {
    return process.env.NEXT_PUBLIC_S3_BUCKET ?? 'meridian-media'
  },
}
