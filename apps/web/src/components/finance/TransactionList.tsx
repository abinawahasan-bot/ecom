'use client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { financeClient, listTransactionViews } from './finance-client-store'
import { TransactionStatusBadge } from './FinanceStatusBadge'
import { formatTimestamp } from './finance-ui-helpers'
import { captureTransaction, createTransaction, failTransaction, settleTransaction, voidTransaction } from '@/lib/finance/finance-service'
import type { CreateTransactionInput } from '@/lib/finance/finance-types'

export function TransactionList({ onSelect }: { onSelect: (id: string) => void }) {
  const s = financeClient.getState()
  const items = listTransactionViews(financeClient)
  return (
    <div data-testid="txn-list-wrapper" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Input data-testid="txn-search" placeholder="Search transactions…" value={s.query} onChange={(e) => s.setQuery(e.target.value)} />
        <select data-testid="txn-status-filter" value={s.statusFilter} onChange={(e) => s.setStatusFilter(e.target.value)} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}>
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="authorized">Authorized</option>
          <option value="captured">Captured</option>
          <option value="settled">Settled</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <Button data-testid="txn-create" onClick={() => s.openCreateTransaction()}>New transaction</Button>
      </div>
      <table data-testid="txn-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={th}>Number</th>
            <th style={th}>Type</th>
            <th style={th}>Status</th>
            <th style={th}>Amount</th>
            <th style={th}>Customer</th>
            <th style={th}>Payment</th>
            <th style={th}>Risk</th>
            <th style={th}>Created</th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} data-testid="txn-row" onClick={() => onSelect(t.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{t.transactionNumber}</td>
              <td style={td}>{t.type}</td>
              <td style={td}><TransactionStatusBadge status={t.status as 'pending'} /></td>
              <td style={td}>{t.amountText}</td>
              <td style={td}>{t.customerId}</td>
              <td style={td}>{t.paymentMethodDetail}</td>
              <td style={td}>{t.riskScore}</td>
              <td style={td}>{formatTimestamp(t.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.isCreateTransactionOpen && <CreateTransactionDialog onClose={s.closeCreateTransaction} />}
    </div>
  )
}

function CreateTransactionDialog({ onClose }: { onClose: () => void }) {
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const input: CreateTransactionInput = {
      type: 'sale',
      amount: { amount: Number(fd.get('amount')), currency: 'USD', amountInBaseCurrency: Number(fd.get('amount')), exchangeRate: 1 },
      customerId: String(fd.get('customerId')),
      paymentMethod: { type: 'card', brand: 'visa', last4: '1234' },
      processor: 'stripe',
      description: String(fd.get('description')),
    }
    try { createTransaction(financeClient.store, input); onClose() } catch { /* */ }
  }
  return (
    <div data-testid="txn-create-dialog" role="dialog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <form onSubmit={submit} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 400, display: 'grid', gap: 8 }}>
        <h3>New transaction</h3>
        <Input data-testid="txn-create-amount" name="amount" type="number" defaultValue="100" required />
        <Input data-testid="txn-create-customer" name="customerId" placeholder="Customer ID" required />
        <Input data-testid="txn-create-description" name="description" placeholder="Description" required />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button type="button" variant="secondary" onClick={onClose} data-testid="txn-create-cancel">Cancel</Button>
          <Button type="submit" data-testid="txn-create-submit">Create</Button>
        </div>
      </form>
    </div>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }

void captureTransaction; void settleTransaction; void failTransaction; void voidTransaction
