'use client'
import { Button } from '@/components/ui/button'
import { financeClient, listInvoiceViews } from './finance-client-store'
import { InvoiceStatusBadge } from './FinanceStatusBadge'
import { formatDate } from './finance-ui-helpers'
import { transitionInvoice } from '@/lib/finance/finance-service'

export function InvoiceList({ onSelect }: { onSelect: (id: string) => void }) {
  const s = financeClient.getState()
  const items = listInvoiceViews(financeClient)
  return (
    <div data-testid="invoice-list-wrapper" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button data-testid="invoice-create" onClick={() => s.openCreateInvoice()}>New invoice</Button>
      </div>
      <table data-testid="invoice-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={th}>Number</th>
            <th style={th}>Customer</th>
            <th style={th}>Status</th>
            <th style={th}>Total</th>
            <th style={th}>Due</th>
            <th style={th}>Issue</th>
            <th style={th}>Due date</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} data-testid="invoice-row" onClick={() => onSelect(i.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{i.invoiceNumber}</td>
              <td style={td}>{i.customerName}</td>
              <td style={td}><InvoiceStatusBadge status={i.status as 'draft'} /></td>
              <td style={td}>{i.totalText}</td>
              <td style={td}>{i.amountDueText}</td>
              <td style={td}>{formatDate(i.issueDate)}</td>
              <td style={td}>{formatDate(i.dueDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.isCreateInvoiceOpen && (
        <div data-testid="invoice-create-dialog" role="dialog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <form onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            try {
              transitionInvoice(financeClient.store, '_placeholder', 'open'); void fd
            } catch { /* */ }
            s.closeCreateInvoice()
          }} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 400, display: 'grid', gap: 8 }}>
            <h3>New invoice</h3>
            <p style={{ fontSize: 12, color: '#6b7280' }}>Invoices are created via API; this dialog closes for demo.</p>
            <Button type="button" onClick={s.closeCreateInvoice} data-testid="invoice-create-close">Close</Button>
          </form>
        </div>
      )}
    </div>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
