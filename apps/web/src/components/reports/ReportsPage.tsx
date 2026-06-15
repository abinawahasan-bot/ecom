'use client'
import { useState } from 'react'
import { ReportList } from './ReportList'
import { ReportDetail } from './ReportDetail'
import { ReportRunList } from './ReportRunList'
import { getReportsStatsView, reportsClient } from './reports-client-store'
import { formatBytes, formatDuration } from './reports-ui-helpers'

type Tab = 'definitions' | 'runs'

export function ReportsPage() {
  const [tab, setTab] = useState<Tab>('definitions')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const stats = getReportsStatsView(reportsClient)
  return (
    <section data-testid="reports-page" style={{ display: 'grid', gap: 16 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h1>Reports</h1>
      </header>
      <div data-testid="reports-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Summary label="Total reports" value={String(stats.totalReports)} />
        <Summary label="Scheduled" value={String(stats.scheduled)} />
        <Summary label="Total runs" value={String(stats.totalRuns)} />
        <Summary label="Avg run time" value={formatDuration(stats.averageRunMs)} />
      </div>
      <div data-testid="reports-stats-detail" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, fontSize: 13, color: '#6b7280' }}>
        <div>Failed runs: {stats.failedRuns}</div>
        <div>Recent (24h): {stats.recentRuns}</div>
        <div>Bytes generated: {formatBytes(stats.totalBytesGenerated)}</div>
      </div>
      <nav style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e5e7eb' }}>
        <button data-testid="reports-tab-definitions" data-active={tab === 'definitions'} onClick={() => setTab('definitions')} style={tabBtn(tab === 'definitions')}>Definitions</button>
        <button data-testid="reports-tab-runs" data-active={tab === 'runs'} onClick={() => setTab('runs')} style={tabBtn(tab === 'runs')}>Runs</button>
      </nav>
      {tab === 'definitions' && (
        <>
          <ReportList onSelect={setSelectedId} />
          {selectedId && <ReportDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'runs' && <ReportRunList onSelect={setSelectedId} />}
    </section>
  )
}

function tabBtn(active: boolean): React.CSSProperties {
  return { padding: '8px 16px', border: 'none', background: 'transparent', borderBottom: active ? '2px solid #1e40af' : '2px solid transparent', color: active ? '#1e40af' : '#374151', fontWeight: active ? 600 : 400, cursor: 'pointer' }
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div data-testid={`reports-summary-${label.toLowerCase().replace(' ', '-')}`} style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
    </div>
  )
}
