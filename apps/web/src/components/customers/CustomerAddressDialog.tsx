'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { customerAddressSchema } from './customers-ui-helpers'

export function CustomerAddressDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (address: { label: string; fullName: string; line1: string; line2?: string; city: string; postalCode: string; country: string; isDefault: boolean }) => void }) {
  const [form, setForm] = useState({ label: 'Home', fullName: '', line1: '', line2: '', city: '', postalCode: '', country: 'US', isDefault: true })
  const [error, setError] = useState<string | null>(null)
  if (!open) return null
  const submit = () => {
    const r = customerAddressSchema.safeParse({ ...form, line2: form.line2 || undefined })
    if (!r.success) { setError(r.error.issues[0]?.message ?? 'Invalid'); return }
    onSubmit({ ...form, ...(form.line2 ? { line2: form.line2 } : {}) })
  }
  return (
    <div data-testid="customer-address-dialog" role="dialog" aria-label="Add address" style={{ border: '1px solid #ccc', padding: 16, borderRadius: 8 }}>
      <h3>Add address</h3>
      <div style={{ display: 'grid', gap: 8 }}>
        <Input placeholder="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} aria-label="Label" />
        <Input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} aria-label="Full name" />
        <Input placeholder="Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} aria-label="Line1" />
        <Input placeholder="Line 2 (optional)" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} aria-label="Line2" />
        <Input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} aria-label="City" />
        <Input placeholder="Postal code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} aria-label="Postal code" />
        <Input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} aria-label="Country" />
        <label><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Default</label>
        {error && <span role="alert">{error}</span>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} data-testid="customer-address-submit">Save</Button>
        </div>
      </div>
    </div>
  )
}
