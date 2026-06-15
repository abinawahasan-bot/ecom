'use client'

import type { JSX } from 'react'
import type { BlogPostView } from './blog-types'
import { BlogStatusBadge } from './BlogStatusBadge'
import { formatBlogDate, formatBlogDateTime } from './blog-helpers'

interface BlogPostCardProps {
  post: BlogPostView
  selected: boolean
  onClick: (id: string) => void
}

export function BlogPostCard({ post, selected, onClick }: BlogPostCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onClick(post.id)}
      data-selected={selected}
      data-post-id={post.id}
      className={`flex w-full flex-col gap-2 rounded-md border px-4 py-3 text-left transition-colors ${selected ? 'border-stone-900 bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-400'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono text-stone-500">{post.slug}</span>
        <BlogStatusBadge status={post.status} {...(post.scheduledFor !== undefined ? { scheduledFor: post.scheduledFor } : {})} />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-stone-900">{post.title}</span>
        <span className="text-xs text-stone-500">{post.categoryLabel} · {post.authorName}</span>
      </div>
      <p className="text-xs text-stone-600 line-clamp-2">{post.excerpt}</p>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
        <span>{post.viewCount.toLocaleString('en-US')} views</span>
        <span aria-hidden>·</span>
        <span>{post.commentCount} comments</span>
        <span aria-hidden>·</span>
        <span>{post.readingTimeMinutes} min read</span>
        <span aria-hidden>·</span>
        <span>Published: {formatBlogDate(post.publishedAt)}</span>
        {post.scheduledFor !== undefined ? <span className="text-sky-700">Scheduled: {formatBlogDateTime(post.scheduledFor)}</span> : null}
      </div>
      {post.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {post.tags.slice(0, 4).map((t) => (
            <span key={t} className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600">#{t}</span>
          ))}
          {post.tags.length > 4 ? <span className="text-[10px] text-stone-500">+{post.tags.length - 4}</span> : null}
        </div>
      ) : null}
    </button>
  )
}
