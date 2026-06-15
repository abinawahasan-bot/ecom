'use client'
import { Button } from '@/components/ui/button'
import { financeClient, listTaxRateViews } from './finance-client-store'
import { TaxTypeBadge } from './FinanceStatusBadge'
import { createTaxRate } from '@/lib/finance/finance-service'

export function TaxRateList({ onSelect }: { onSelect: (id: string) => void }) {
  const s = financeClient.getState()
  const items = listTaxRateViews(financeClient)
  return (
    <div data-testid="tax-list-wrapper" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button data-testid="tax-create" onClick={() => s.openCreateTaxRate()}>New tax rate</Button>
      </div>
      <table data-testid="tax-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={th}>Code</th>
            <th style={th}>Name</th>
            <th style={th}>Type</th>
            <th style={th}>Rate</th>
            <th style={th}>Country</th>
            <th style={th}>Region</th>
            <th style={th}>Active</th>
            <th style={th}>Inclusive</th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} data-testid="tax-row" onClick={() => onSelect(t.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{t.code}</td>
              <td style={td}>{t.name}</td>
              <td style={td}><TaxTypeBadge type={t.type as 'vat'} /></td>
              <td style={td}>{t.rate}%</td>
              <td style={td}>{t.countryCode}</td>
              <td style={td}>{t.region || '—'}</td>
              <td style={td}>{t.isActive ? '✅' : '—'}</td>
              <td style={td}>{t.isInclusive ? '✅' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.isCreateTaxRateOpen && (
        <div data-testid="tax-create-dialog" role="dialog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <form onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            try {
              createTaxRate(financeClient.store, { code: String(fd.get('code')), name: String(fd.get('name')), type: 'vat', rate: Number(fd.get('rate')), countryCode: String(fd.get('countryCode')), description: '', isActive: true, isInclusive: true })
              s.closeCreateTaxRate()
            } catch { /* */ }
          }} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 400, display: 'grid', gap: 8 }}>
            <h3>New tax rate</h3>
            <input data-testid="tax-create-code" name="code" placeholder="Code" required style={{ padding: 8 }} />
            <input data-testid="tax-create-name" name="name" placeholder="Name" required style={{ padding: 8 }} />
            <input data-testid="tax-create-rate" name="rate" type="number" step="0.01" placeholder="Rate" required style={{ padding: 8 }} />
            <input data-testid="tax-create-country" name="countryCode" placeholder="Country" required style={{ padding: 8 }} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button type="button" variant="secondary" onClick={s.closeCreateTaxRate} data-testid="tax-create-cancel">Cancel</Button>
              <Button type="submit" data-testid="tax-create-submit">Create</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
