'use client'

import type { JSX } from 'react'
import { BlogStatusBadge } from './BlogStatusBadge'
import { formatBlogDate, formatBlogDateTime } from './blog-helpers'
import type { BlogPostView } from './blog-types'

interface BlogPostDetailProps {
  post: BlogPostView | null
  onPublish: (id: string) => void
  onArchive: (id: string) => void
  onSchedule: (id: string, scheduledFor: string) => void
  onDelete: (id: string) => void
}

export function BlogPostDetail({ post, onPublish, onArchive, onSchedule, onDelete }: BlogPostDetailProps): JSX.Element {
  if (!post) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-blog-post-detail">Select a post to view details</div>
  }
  return (
    <div className="flex flex-col gap-4 rounded-md border border-stone-200 bg-white p-5" data-testid="blog-post-detail" data-post-id={post.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-mono text-stone-500">{post.slug}</span>
          <h2 className="text-lg font-semibold text-stone-900">{post.title}</h2>
          <span className="text-xs text-stone-500">{post.categoryLabel} · {post.authorName}{post.authorRole !== undefined ? ` · ${post.authorRole}` : ''}</span>
        </div>
        <BlogStatusBadge status={post.status} {...(post.scheduledFor !== undefined ? { scheduledFor: post.scheduledFor } : {})} />
      </div>
      <p className="text-sm text-stone-700">{post.excerpt}</p>
      <div className="rounded-md bg-stone-50 p-3 text-xs text-stone-600 whitespace-pre-wrap" data-testid="blog-post-body">{post.body ?? ''}</div>
      <div className="grid grid-cols-2 gap-3 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Reading time:</span> {post.readingTimeMinutes} min</div>
        <div><span className="font-semibold text-stone-800">Views:</span> {post.viewCount.toLocaleString('en-US')}</div>
        <div><span className="font-semibold text-stone-800">Comments:</span> {post.commentCount}</div>
        <div><span className="font-semibold text-stone-800">Related SKUs:</span> {post.relatedSkus.length}</div>
        <div><span className="font-semibold text-stone-800">Published:</span> {formatBlogDate(post.publishedAt)}</div>
        <div><span className="font-semibold text-stone-800">Scheduled:</span> {formatBlogDateTime(post.scheduledFor)}</div>
        <div><span className="font-semibold text-stone-800">Created:</span> {formatBlogDateTime(post.createdAt)}</div>
        <div><span className="font-semibold text-stone-800">Updated:</span> {formatBlogDateTime(post.updatedAt)}</div>
      </div>
      {post.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <span key={t} className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-700">#{t}</span>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {post.status !== 'published' ? <button type="button" onClick={() => onPublish(post.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-publish-post">Publish</button> : null}
        {post.status !== 'archived' ? <button type="button" onClick={() => onArchive(post.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-archive-post">Archive</button> : null}
        <button type="button" onClick={() => onSchedule(post.id, '2099-06-30T12:00:00.000Z')} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-schedule-post">Schedule for 2099</button>
        <button type="button" onClick={() => onDelete(post.id)} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100" data-testid="btn-delete-post">Delete</button>
      </div>
    </div>
  )
}
