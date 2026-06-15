'use client'
import { Button } from '@/components/ui/button'
import { financeClient, listPayoutViews } from './finance-client-store'
import { PayoutStatusBadge } from './FinanceStatusBadge'
import { formatDate } from './finance-ui-helpers'
import { transitionPayout } from '@/lib/finance/finance-service'

export function PayoutList({ onSelect }: { onSelect: (id: string) => void }) {
  const s = financeClient.getState()
  const items = listPayoutViews(financeClient)
  return (
    <div data-testid="payout-list-wrapper" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button data-testid="payout-create" onClick={() => s.openCreatePayout()}>New payout</Button>
      </div>
      <table data-testid="payout-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={th}>Number</th>
            <th style={th}>Status</th>
            <th style={th}>Amount</th>
            <th style={th}>Method</th>
            <th style={th}>Bank</th>
            <th style={th}>Period</th>
            <th style={th}>Arrival</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} data-testid="payout-row" onClick={() => onSelect(p.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{p.payoutNumber}</td>
              <td style={td}><PayoutStatusBadge status={p.status as 'pending'} /></td>
              <td style={td}>{p.amountText}</td>
              <td style={td}>{p.method}</td>
              <td style={td}>{p.bankName} ····{p.accountLast4}</td>
              <td style={td}>{formatDate(p.periodStart)} – {formatDate(p.periodEnd)}</td>
              <td style={td}>{formatDate(p.arrivalDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.isCreatePayoutOpen && (
        <div data-testid="payout-create-dialog" role="dialog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <form onSubmit={(e) => { e.preventDefault(); s.closeCreatePayout() }} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 400, display: 'grid', gap: 8 }}>
            <h3>New payout</h3>
            <p style={{ fontSize: 12, color: '#6b7280' }}>Payouts are created via API; this dialog closes for demo.</p>
            <Button type="button" onClick={s.closeCreatePayout} data-testid="payout-create-close">Close</Button>
          </form>
        </div>
      )}
    </div>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
void transitionPayout
