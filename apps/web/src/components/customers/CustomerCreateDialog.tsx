'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { customerCreateSchema } from './customers-ui-helpers'

export function CustomerCreateDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (input: { email: string; firstName: string; lastName: string }) => void }) {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState<string | null>(null)
  if (!open) return null
  const submit = () => {
    const r = customerCreateSchema.safeParse({ email, firstName, lastName })
    if (!r.success) { setError(r.error.issues[0]?.message ?? 'Invalid input'); return }
    onSubmit({ email, firstName, lastName })
    setEmail(''); setFirstName(''); setLastName(''); setError(null)
  }
  return (
    <div data-testid="customer-create-dialog" role="dialog" aria-label="Create customer" style={{ border: '1px solid #ccc', padding: 16, borderRadius: 8 }}>
      <h3>Create customer</h3>
      <div style={{ display: 'grid', gap: 8 }}>
        <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
        <Input placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} aria-label="First name" />
        <Input placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} aria-label="Last name" />
        {error && <span data-testid="customer-create-error" role="alert">{error}</span>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} data-testid="customer-create-submit">Create</Button>
        </div>
      </div>
    </div>
  )
}
