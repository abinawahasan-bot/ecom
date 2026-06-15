'use client'
import { useState } from 'react'
import { TransactionList } from './TransactionList'
import { TransactionDetail } from './TransactionDetail'
import { InvoiceList } from './InvoiceList'
import { PayoutList } from './PayoutList'
import { TaxRateList } from './TaxRateList'
import { getFinanceStatsView, financeClient } from './finance-client-store'
import { formatBytes } from '@/components/reports/reports-ui-helpers'

type Tab = 'transactions' | 'invoices' | 'payouts' | 'tax-rates'

export function FinancePage() {
  const [tab, setTab] = useState<Tab>('transactions')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const stats = getFinanceStatsView(financeClient)
  return (
    <section data-testid="finance-page" style={{ display: 'grid', gap: 16 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h1>Finance</h1>
      </header>
      <div data-testid="finance-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Summary label="Revenue" value={stats.totalRevenue.toFixed(2)} />
        <Summary label="Net revenue" value={stats.netRevenue.toFixed(2)} />
        <Summary label="Outstanding" value={stats.invoiceTotalOutstanding.toFixed(2)} />
        <Summary label="Success rate" value={`${stats.successRate}%`} />
      </div>
      <div data-testid="finance-stats-detail" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, fontSize: 13, color: '#6b7280' }}>
        <div>Total transactions: {stats.totalTransactions}</div>
        <div>Overdue: {stats.invoiceTotalOverdue.toFixed(2)}</div>
        <div>Payouts pending: {stats.payoutTotalPending.toFixed(2)}</div>
      </div>
      <nav style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e5e7eb' }}>
        <button data-testid="finance-tab-transactions" data-active={tab === 'transactions'} onClick={() => setTab('transactions')} style={tabBtn(tab === 'transactions')}>Transactions</button>
        <button data-testid="finance-tab-invoices" data-active={tab === 'invoices'} onClick={() => setTab('invoices')} style={tabBtn(tab === 'invoices')}>Invoices</button>
        <button data-testid="finance-tab-payouts" data-active={tab === 'payouts'} onClick={() => setTab('payouts')} style={tabBtn(tab === 'payouts')}>Payouts</button>
        <button data-testid="finance-tab-tax-rates" data-active={tab === 'tax-rates'} onClick={() => setTab('tax-rates')} style={tabBtn(tab === 'tax-rates')}>Tax rates</button>
      </nav>
      {tab === 'transactions' && (
        <>
          <TransactionList onSelect={setSelectedId} />
          {selectedId && <TransactionDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'invoices' && <InvoiceList onSelect={setSelectedId} />}
      {tab === 'payouts' && <PayoutList onSelect={setSelectedId} />}
      {tab === 'tax-rates' && <TaxRateList onSelect={setSelectedId} />}
    </section>
  )
}

function tabBtn(active: boolean): React.CSSProperties {
  return { padding: '8px 16px', border: 'none', background: 'transparent', borderBottom: active ? '2px solid #1e40af' : '2px solid transparent', color: active ? '#1e40af' : '#374151', fontWeight: active ? 600 : 400, cursor: 'pointer' }
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div data-testid={`finance-summary-${label.toLowerCase().replace(' ', '-')}`} style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
    </div>
  )
}
void formatBytes
