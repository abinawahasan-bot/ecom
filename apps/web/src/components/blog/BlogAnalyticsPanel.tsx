'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BlogAnalyticsView } from './blog-types'

interface BlogAnalyticsPanelProps {
  analytics: BlogAnalyticsView
}

export function BlogAnalyticsPanel({ analytics }: BlogAnalyticsPanelProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4" data-testid="blog-analytics-panel">
      <div className="rounded-md border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-stone-900">Blog Analytics</h2>
          <ToneBadge label={analytics.tone === 'success' ? 'Healthy' : analytics.tone === 'warning' ? 'Attention' : 'OK'} tone={analytics.tone} />
        </div>
        <p className="mt-1 text-sm text-stone-600" data-testid="blog-analytics-summary">{analytics.summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total posts" value={analytics.totalPosts.toLocaleString('en-US')} />
        <Metric label="Published" value={analytics.publishedPosts.toLocaleString('en-US')} tone="success" />
        <Metric label="Scheduled" value={analytics.scheduledPosts.toLocaleString('en-US')} tone="info" />
        <Metric label="Drafts" value={analytics.draftPosts.toLocaleString('en-US')} tone="warning" />
        <Metric label="Archived" value={analytics.archivedPosts.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Categories" value={analytics.totalCategories.toLocaleString('en-US')} />
        <Metric label="Comments" value={analytics.totalComments.toLocaleString('en-US')} />
        <Metric label="Pending" value={analytics.pendingComments.toLocaleString('en-US')} tone="warning" />
        <Metric label="Approved" value={analytics.approvedComments.toLocaleString('en-US')} tone="success" />
        <Metric label="Spam" value={analytics.spamComments.toLocaleString('en-US')} tone="danger" />
        <Metric label="Total views" value={analytics.totalViews.toLocaleString('en-US')} tone="info" />
        <Metric label="Reading minutes" value={analytics.totalReadingMinutes.toLocaleString('en-US')} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Most viewed</h3>
          {analytics.mostViewedPost !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="most-viewed-post">
              <span className="text-sm font-medium text-stone-900">{analytics.mostViewedPost.title}</span>
              <span className="text-xs text-stone-500">{analytics.mostViewedPost.categoryLabel} · {analytics.mostViewedPost.viewCount.toLocaleString('en-US')} views</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No published posts yet</p>}
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Most commented</h3>
          {analytics.mostCommentedPost !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="most-commented-post">
              <span className="text-sm font-medium text-stone-900">{analytics.mostCommentedPost.title}</span>
              <span className="text-xs text-stone-500">{analytics.mostCommentedPost.categoryLabel} · {analytics.mostCommentedPost.commentCount} comments</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No comments yet</p>}
        </div>
      </div>
      <div className="rounded-md border border-stone-200 bg-white p-4">
        <h3 className="mb-2 text-sm font-semibold text-stone-800">Posts by category</h3>
        <ul className="divide-y divide-stone-200" data-testid="blog-posts-by-category">
          {analytics.postsByCategory.map((row) => (
            <li key={row.code} className="flex items-center justify-between py-1.5 text-sm">
              <span className="text-stone-700">{row.label}</span>
              <span className="font-mono text-xs text-stone-500">{row.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }): JSX.Element {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-3">
      <span className="text-[10px] uppercase tracking-wide text-stone-500">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-lg font-semibold text-stone-900">{value}</span>
        {tone !== undefined ? <ToneBadge label="" tone={tone} /> : null}
      </div>
    </div>
  )
}
