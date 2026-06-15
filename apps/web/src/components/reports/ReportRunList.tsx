'use client'
import { Button } from '@/components/ui/button'
import { reportsClient } from './reports-client-store'
import { RunStatusBadge } from './ReportStatusBadge'
import { formatBytes, formatDuration, formatTimestamp } from './reports-ui-helpers'

export function ReportRunList({ onSelect }: { onSelect: (id: string) => void }) {
  const items = Array.from(reportsClient.store.runs.values()).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  return (
    <table data-testid="report-run-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Report</th>
          <th style={th}>Format</th>
          <th style={th}>Status</th>
          <th style={th}>Started</th>
          <th style={th}>Duration</th>
          <th style={th}>Rows</th>
          <th style={th}>Size</th>
        </tr>
      </thead>
      <tbody>
        {items.map((run) => {
          const r = reportsClient.store.reports.get(run.reportId)
          return (
            <tr key={run.id} data-testid="report-run-row" onClick={() => onSelect(run.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{r?.name ?? run.reportId}</td>
              <td style={td}>{run.format.toUpperCase()}</td>
              <td style={td}><RunStatusBadge status={run.status} /></td>
              <td style={td}>{formatTimestamp(run.startedAt)}</td>
              <td style={td}>{formatDuration(run.durationMs)}</td>
              <td style={td}>{run.rowCount}</td>
              <td style={td}>{formatBytes(run.bytes)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
void Button
