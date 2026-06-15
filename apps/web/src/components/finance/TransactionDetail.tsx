'use client'
import { Button } from '@/components/ui/button'
import { financeClient } from './finance-client-store'
import { TransactionStatusBadge } from './FinanceStatusBadge'
import { captureTransaction, failTransaction, settleTransaction, voidTransaction } from '@/lib/finance/finance-service'
import { formatTimestamp } from './finance-ui-helpers'

export function TransactionDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const t = financeClient.store.transactions.get(id)
  if (!t) return null
  return (
    <aside data-testid="txn-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{t.transactionNumber}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="txn-detail-close">Close</Button>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Type</dt><dd>{t.type}</dd>
        <dt>Status</dt><dd><TransactionStatusBadge status={t.status} /></dd>
        <dt>Amount</dt><dd>{t.amount.amount.toFixed(2)} {t.amount.currency}</dd>
        <dt>Fee</dt><dd>{t.fee.amount.toFixed(2)} {t.fee.currency}</dd>
        <dt>Net</dt><dd>{t.net.amount.toFixed(2)} {t.net.currency}</dd>
        <dt>Customer</dt><dd>{t.customerId}</dd>
        <dt>Processor</dt><dd>{t.processor}</dd>
        <dt>Payment</dt><dd>{t.paymentMethod.brand?.toUpperCase() ?? t.paymentMethod.type} ····{t.paymentMethod.last4 ?? ''}</dd>
        <dt>Risk score</dt><dd>{t.riskScore}</dd>
        <dt>Description</dt><dd>{t.description}</dd>
        <dt>Created</dt><dd>{formatTimestamp(t.createdAt)}</dd>
        <dt>Captured</dt><dd>{formatTimestamp(t.capturedAt)}</dd>
        <dt>Settled</dt><dd>{formatTimestamp(t.settledAt)}</dd>
        {t.failureReason && <><dt>Failure</dt><dd data-testid="txn-failure">{t.failureReason}</dd></>}
      </dl>
      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {t.status === 'pending' && <Button data-testid="txn-authorize" onClick={() => {}} disabled>Authorize (manual)</Button>}
        {t.status === 'authorized' && <Button data-testid="txn-capture" onClick={() => captureTransaction(financeClient.store, id)}>Capture</Button>}
        {t.status === 'captured' && <Button data-testid="txn-settle" onClick={() => settleTransaction(financeClient.store, id)}>Settle</Button>}
        {t.status === 'pending' && <Button variant="danger" data-testid="txn-fail" onClick={() => failTransaction(financeClient.store, id, 'manual fail')}>Fail</Button>}
        {t.status === 'pending' && <Button variant="secondary" data-testid="txn-void" onClick={() => voidTransaction(financeClient.store, id)}>Void</Button>}
      </div>
    </aside>
  )
}
