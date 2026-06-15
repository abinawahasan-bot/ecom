'use client'
import { Button } from '@/components/ui/button'
import { reportsClient } from './reports-client-store'
import { ReportStatusBadge, RunStatusBadge } from './ReportStatusBadge'
import { formatTimestamp, formatDuration, formatBytes, reportCategoryLabels } from './reports-ui-helpers'
import { archiveReport, cancelRun, completeRun, deleteReport, runReport, scheduleReport, transitionRun } from '@/lib/reports/reports-service'

export function ReportDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const r = reportsClient.store.reports.get(id)
  if (!r) return null
  const runs = Array.from(reportsClient.store.runs.values()).filter((x) => x.reportId === id).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  return (
    <aside data-testid="report-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', display: 'grid', gap: 12 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{r.name}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="report-detail-close">Close</Button>
      </header>
      <p data-testid="report-description">{r.description}</p>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Category</dt><dd>{reportCategoryLabels[r.category]}</dd>
        <dt>Status</dt><dd><ReportStatusBadge status={r.status} /></dd>
        <dt>Metrics</dt><dd>{r.metrics.join(', ')}</dd>
        <dt>Dimensions</dt><dd>{r.dimensions.join(', ')}</dd>
        <dt>Grouping</dt><dd>{r.grouping}</dd>
        <dt>Formats</dt><dd>{r.formats.join(', ')}</dd>
        <dt>Schedule</dt><dd>{r.schedule ? `${r.schedule.frequency} at ${r.schedule.hourOfDay}:00 ${r.schedule.timezone}` : 'Not scheduled'}</dd>
        <dt>Created by</dt><dd>{r.createdBy}</dd>
        <dt>Updated</dt><dd>{formatTimestamp(r.updatedAt)}</dd>
        <dt>Tags</dt><dd>{r.tags.length === 0 ? '—' : r.tags.join(', ')}</dd>
      </dl>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button data-testid="report-run" onClick={() => runReport(reportsClient.store, id, r.formats[0] ?? 'csv')}>Run now</Button>
        {!r.schedule && <Button variant="secondary" data-testid="report-schedule" onClick={() => scheduleReport(reportsClient.store, id, { frequency: 'daily', hourOfDay: 9, timezone: 'UTC' })}>Schedule</Button>}
        {r.status !== 'archived' && <Button variant="secondary" data-testid="report-archive" onClick={() => archiveReport(reportsClient.store, id)}>Archive</Button>}
        <Button variant="danger" data-testid="report-delete" onClick={() => { deleteReport(reportsClient.store, id); onClose() }}>Delete</Button>
      </div>
      <h3>Runs ({runs.length})</h3>
      <ul data-testid="report-detail-runs">
        {runs.map((run) => (
          <li key={run.id} style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>
            <RunStatusBadge status={run.status} /> · {run.format.toUpperCase()} · {formatTimestamp(run.startedAt)} · {formatDuration(run.durationMs)} · {run.rowCount} rows · {formatBytes(run.bytes)}
            {run.status === 'queued' && <Button variant="secondary" data-testid="run-start" onClick={() => transitionRun(reportsClient.store, run.id, 'running')}>Start</Button>}
            {run.status === 'running' && <Button variant="secondary" data-testid="run-complete" onClick={() => completeRun(reportsClient.store, run.id, 100, 1024)}>Complete</Button>}
            {(run.status === 'queued' || run.status === 'running') && <Button variant="danger" data-testid="run-cancel" onClick={() => cancelRun(reportsClient.store, run.id)}>Cancel</Button>}
          </li>
        ))}
      </ul>
    </aside>
  )
}
