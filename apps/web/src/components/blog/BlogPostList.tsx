'use client'

import type { JSX } from 'react'
import { BlogPostCard } from './BlogPostCard'
import type { BlogPostView } from './blog-types'

interface BlogPostListProps {
  posts: BlogPostView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function BlogPostList({ posts, selectedId, onSelect }: BlogPostListProps): JSX.Element {
  if (posts.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-blog-posts">No blog posts</div>
  }
  return (
    <div className="flex flex-col gap-2" data-testid="blog-post-list">
      {posts.map((p) => (
        <BlogPostCard key={p.id} post={p} selected={selectedId === p.id} onClick={onSelect} />
      ))}
    </div>
  )
}
