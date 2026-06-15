'use client'
import { badgeTone, reportStatusToneMap, reportRunStatusToneMap } from './reports-ui-helpers'
import type { ReportRunStatus, ReportStatus } from '@/lib/reports/reports-types'

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return <span data-testid="report-status-badge" data-tone={reportStatusToneMap[status]} style={badgeTone(reportStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
}

export function RunStatusBadge({ status }: { status: ReportRunStatus }) {
  return <span data-testid="run-status-badge" data-tone={reportRunStatusToneMap[status]} style={badgeTone(reportRunStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
}
