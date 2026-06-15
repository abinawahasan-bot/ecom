'use client'

import type { JSX } from 'react'
import { formatBlogDateTime } from './blog-helpers'
import { BlogCommentStatusBadge } from './BlogStatusBadge'
import type { BlogCommentView } from './blog-types'

interface BlogCommentListProps {
  comments: BlogCommentView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function BlogCommentList({ comments, selectedId, onSelect }: BlogCommentListProps): JSX.Element {
  if (comments.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-blog-comments">No blog comments</div>
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white" data-testid="blog-comment-list">
      {comments.map((c) => {
        const active = c.id === selectedId
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              data-selected={active}
              data-comment-id={c.id}
              className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors ${active ? 'bg-stone-50' : 'hover:bg-stone-50/60'}`}
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-stone-500">{c.commentNumber}</span>
                  <span className="text-sm font-medium text-stone-900">{c.authorName}</span>
                  <BlogCommentStatusBadge status={c.status} />
                </div>
                <span className="text-xs text-stone-500">on "{c.postTitle}"</span>
                <p className="text-xs text-stone-600 line-clamp-2">{c.body}</p>
              </div>
              <div className="flex flex-col items-end gap-1 text-right text-[10px] text-stone-500">
                <span>{formatBlogDateTime(c.createdAt)}</span>
                <span>{c.helpfulCount} helpful</span>
                <span>{c.reportedCount} reports</span>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
