'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { customerNoteSchema } from './customers-ui-helpers'

export function CustomerNoteDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (body: string, authorId: string, authorName: string, pinned: boolean) => void }) {
  const [body, setBody] = useState('')
  const [authorId, setAuthorId] = useState('admin')
  const [authorName, setAuthorName] = useState('Admin')
  const [pinned, setPinned] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!open) return null
  const submit = () => {
    const r = customerNoteSchema.safeParse({ body, authorId, authorName, pinned })
    if (!r.success) { setError(r.error.issues[0]?.message ?? 'Invalid'); return }
    onSubmit(body, authorId, authorName, pinned)
    setBody(''); setPinned(false); setError(null)
  }
  return (
    <div data-testid="customer-note-dialog" role="dialog" aria-label="Add note" style={{ border: '1px solid #ccc', padding: 16, borderRadius: 8 }}>
      <h3>Add note</h3>
      <div style={{ display: 'grid', gap: 8 }}>
        <Input placeholder="Note body" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Note body" />
        <Input placeholder="Author ID" value={authorId} onChange={(e) => setAuthorId(e.target.value)} aria-label="Author id" />
        <Input placeholder="Author name" value={authorName} onChange={(e) => setAuthorName(e.target.value)} aria-label="Author name" />
        <label><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pinned</label>
        {error && <span role="alert">{error}</span>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} data-testid="customer-note-submit">Save</Button>
        </div>
      </div>
    </div>
  )
}
