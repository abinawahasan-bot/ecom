'use client'

import type { JSX } from 'react'
import { BlogCommentStatusBadge } from './BlogStatusBadge'
import { formatBlogDateTime } from './blog-helpers'
import type { BlogCommentView } from './blog-types'

interface BlogCommentDetailProps {
  comment: BlogCommentView | null
  onApprove: (id: string) => void
  onReject: (id: string) => void
  onSpam: (id: string) => void
  onHelpful: (id: string) => void
  onDelete: (id: string) => void
}

export function BlogCommentDetail({ comment, onApprove, onReject, onSpam, onHelpful, onDelete }: BlogCommentDetailProps): JSX.Element {
  if (!comment) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-blog-comment-detail">Select a comment to moderate</div>
  }
  return (
    <div className="flex flex-col gap-3 rounded-md border border-stone-200 bg-white p-5" data-testid="blog-comment-detail" data-comment-id={comment.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] text-stone-500">{comment.commentNumber}</span>
          <span className="text-sm font-semibold text-stone-900">{comment.authorName}{comment.authorEmail !== undefined ? <span className="ml-2 text-xs text-stone-500">({comment.authorEmail})</span> : null}</span>
          <span className="text-xs text-stone-500">on "{comment.postTitle}"</span>
        </div>
        <BlogCommentStatusBadge status={comment.status} />
      </div>
      <p className="rounded-md bg-stone-50 p-3 text-sm text-stone-700 whitespace-pre-wrap">{comment.body}</p>
      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Helpful:</span> {comment.helpfulCount}</div>
        <div><span className="font-semibold text-stone-800">Reports:</span> {comment.reportedCount}</div>
        <div><span className="font-semibold text-stone-800">Created:</span> {formatBlogDateTime(comment.createdAt)}</div>
        <div><span className="font-semibold text-stone-800">Updated:</span> {formatBlogDateTime(comment.updatedAt)}</div>
        {comment.moderatedBy !== undefined ? <div className="col-span-2"><span className="font-semibold text-stone-800">Moderated by:</span> {comment.moderatedBy} · {formatBlogDateTime(comment.moderatedAt)}</div> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {comment.status !== 'approved' ? <button type="button" onClick={() => onApprove(comment.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-approve-comment">Approve</button> : null}
        {comment.status !== 'rejected' ? <button type="button" onClick={() => onReject(comment.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-reject-comment">Reject</button> : null}
        {comment.status !== 'spam' ? <button type="button" onClick={() => onSpam(comment.id)} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100" data-testid="btn-spam-comment">Mark spam</button> : null}
        <button type="button" onClick={() => onHelpful(comment.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-helpful-comment">Helpful</button>
        <button type="button" onClick={() => onDelete(comment.id)} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100" data-testid="btn-delete-comment">Delete</button>
      </div>
    </div>
  )
}
