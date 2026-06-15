'use client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { reportsClient, listReportViews } from './reports-client-store'
import { ReportStatusBadge } from './ReportStatusBadge'
import { formatTimestamp, reportCategoryLabels } from './reports-ui-helpers'
import { createReport, deleteReport, transitionReport } from '@/lib/reports/reports-service'
import type { CreateReportDefinitionInput } from '@/lib/reports/reports-types'

export function ReportList({ onSelect }: { onSelect: (id: string) => void }) {
  const s = reportsClient.getState()
  const items = listReportViews(reportsClient)
  return (
    <div data-testid="report-list-wrapper" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Input data-testid="report-search" placeholder="Search reports…" value={s.query} onChange={(e) => s.setQuery(e.target.value)} />
        <select data-testid="report-status-filter" value={s.statusFilter} onChange={(e) => s.setStatusFilter(e.target.value)} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}>
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="archived">Archived</option>
        </select>
        <select data-testid="report-category-filter" value={s.categoryFilter} onChange={(e) => s.setCategoryFilter(e.target.value)} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}>
          <option value="all">All categories</option>
          {Object.entries(reportCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Button data-testid="report-create" onClick={() => s.openCreate()}>New report</Button>
      </div>
      <table data-testid="report-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={th}>Name</th>
            <th style={th}>Category</th>
            <th style={th}>Status</th>
            <th style={th}>Metrics</th>
            <th style={th}>Formats</th>
            <th style={th}>Updated</th>
            <th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} data-testid="report-row" onClick={() => onSelect(r.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{r.name}{r.scheduled ? ' ⏰' : ''}</td>
              <td style={td}>{reportCategoryLabels[r.category as keyof typeof reportCategoryLabels] ?? r.category}</td>
              <td style={td}><ReportStatusBadge status={r.status as 'draft'} /></td>
              <td style={td}>{r.metricCount}</td>
              <td style={td}>{r.formatCount}</td>
              <td style={td}>{formatTimestamp(r.updatedAt)}</td>
              <td style={td}>
                <Button variant="secondary" data-testid="report-view" onClick={(e) => { e.stopPropagation(); onSelect(r.id) }}>View</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.isCreateOpen && <CreateReportDialog onClose={s.closeCreate} />}
    </div>
  )
}

function CreateReportDialog({ onClose }: { onClose: () => void }) {
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const input: CreateReportDefinitionInput = {
      name: String(fd.get('name')),
      description: String(fd.get('description') ?? ''),
      category: String(fd.get('category')) as CreateReportDefinitionInput['category'],
      metrics: [String(fd.get('metric')) as 'revenue'],
      dimensions: [String(fd.get('dimension')) as 'date'],
      grouping: 'day',
      filters: [],
      columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }],
      schedule: null,
      recipients: [],
      formats: [String(fd.get('format')) as 'csv'],
      createdBy: 'admin',
      isPublic: false,
      tags: [],
    }
    try { createReport(reportsClient.store, input); onClose() } catch { /* */ }
  }
  return (
    <div data-testid="report-create-dialog" role="dialog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <form onSubmit={submit} style={{ background: '#fff', padding: 16, borderRadius: 8, minWidth: 400, display: 'grid', gap: 8 }}>
        <h3>New report</h3>
        <Input data-testid="report-create-name" name="name" placeholder="Report name" required />
        <Input data-testid="report-create-description" name="description" placeholder="Description" />
        <select data-testid="report-create-category" name="category" defaultValue="sales" style={{ padding: 8 }}>
          {Object.entries(reportCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select data-testid="report-create-metric" name="metric" defaultValue="revenue" style={{ padding: 8 }}>
          {['revenue', 'orders', 'units', 'customers', 'aov'].map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select data-testid="report-create-dimension" name="dimension" defaultValue="date" style={{ padding: 8 }}>
          {['date', 'product', 'customer', 'channel', 'country'].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select data-testid="report-create-format" name="format" defaultValue="csv" style={{ padding: 8 }}>
          {['csv', 'pdf', 'xlsx', 'json'].map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button type="button" variant="secondary" onClick={onClose} data-testid="report-create-cancel">Cancel</Button>
          <Button type="submit" data-testid="report-create-submit">Create</Button>
        </div>
      </form>
    </div>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }

void transitionReport; void deleteReport
