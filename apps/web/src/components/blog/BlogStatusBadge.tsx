'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BlogStatus } from './blog-types'
import type { BlogCommentStatus } from './blog-types'

interface BlogStatusBadgeProps {
  status: BlogStatus
  scheduledFor?: string
}

export function BlogStatusBadge({ status, scheduledFor }: BlogStatusBadgeProps): JSX.Element {
  if (status === 'published') return <ToneBadge label="Published" tone="success" testId="blog-status-published" />
  if (status === 'scheduled') return <ToneBadge label={scheduledFor !== undefined ? `Scheduled` : 'Scheduled'} tone="info" testId="blog-status-scheduled" />
  if (status === 'archived') return <ToneBadge label="Archived" tone="neutral" testId="blog-status-archived" />
  return <ToneBadge label="Draft" tone="warning" testId="blog-status-draft" />
}

interface BlogCommentStatusBadgeProps {
  status: BlogCommentStatus
}

export function BlogCommentStatusBadge({ status }: BlogCommentStatusBadgeProps): JSX.Element {
  if (status === 'approved') return <ToneBadge label="Approved" tone="success" testId="blog-comment-status-approved" />
  if (status === 'pending') return <ToneBadge label="Pending" tone="warning" testId="blog-comment-status-pending" />
  if (status === 'spam') return <ToneBadge label="Spam" tone="danger" testId="blog-comment-status-spam" />
  return <ToneBadge label="Rejected" tone="neutral" testId="blog-comment-status-rejected" />
}
