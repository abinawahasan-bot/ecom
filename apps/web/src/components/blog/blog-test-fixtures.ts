import type { BlogCategory, BlogCategoryRecord, BlogComment, BlogPost, BlogStatus } from '@/lib/blog'

export function buildBlogCategory(overrides: Partial<BlogCategoryRecord> = {}): BlogCategoryRecord {
  return {
    id: 'cat_test_1',
    code: 'style_guide',
    name: 'Style Guide',
    description: 'All about modern style',
    slug: 'style-guide',
    postCount: 0,
    active: true,
    displayOrder: 1,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildBlogPost(overrides: Partial<BlogPost> = {}): BlogPost {
  return {
    id: 'post_test_1',
    slug: 'test-post',
    title: 'Test Post',
    excerpt: 'A test post excerpt',
    body: 'Lorem ipsum dolor sit amet.',
    status: 'draft',
    categoryCode: 'style_guide',
    authorName: 'Test Author',
    authorRole: 'Editor',
    authorAvatarUrl: 'https://example.com/avatar.jpg',
    tags: ['test', 'sample'],
    heroImageUrl: 'https://example.com/hero.jpg',
    heroImageAlt: 'Hero image',
    readingTimeMinutes: 2,
    viewCount: 0,
    commentCount: 0,
    relatedSkus: ['SKU-A', 'SKU-B'],
    featured: false,
    pinnedToTop: false,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildBlogComment(overrides: Partial<BlogComment> = {}): BlogComment {
  return {
    id: 'cmt_test_1',
    commentNumber: 'CMT-000001',
    postId: 'post_test_1',
    authorName: 'Test Commenter',
    authorEmail: 'a@b.co',
    body: 'A test comment body',
    status: 'pending',
    helpfulCount: 0,
    reportedCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export interface BlogSeed {
  categories: BlogCategoryRecord[]
  posts: BlogPost[]
  comments: BlogComment[]
}

export function buildBlogSeed(): BlogSeed {
  const cat1 = buildBlogCategory({ id: 'cat_sg', code: 'style_guide', name: 'Style Guide', slug: 'style-guide', postCount: 2 })
  const cat2 = buildBlogCategory({ id: 'cat_sus', code: 'sustainability', name: 'Sustainability', slug: 'sustainability', postCount: 1, displayOrder: 2 })
  const cat3 = buildBlogCategory({ id: 'cat_news', code: 'news', name: 'News', slug: 'news', postCount: 1, displayOrder: 3 })
  const post1 = buildBlogPost({
    id: 'p1', slug: 'spring-lookbook', title: 'Spring 2025 Lookbook', excerpt: 'Our picks for the season', body: 'Full body here.', categoryCode: 'lookbook', authorName: 'Anna', status: 'published', publishedAt: '2025-02-01T00:00:00.000Z', featured: true, pinnedToTop: true, tags: ['spring', 'lookbook'],
  })
  const post2 = buildBlogPost({
    id: 'p2', slug: 'recycled-fabrics', title: 'Recycled Fabrics 101', excerpt: 'How we source materials', body: 'Deep dive into materials.', categoryCode: 'sustainability', authorName: 'Ben', status: 'published', publishedAt: '2025-02-15T00:00:00.000Z', tags: ['sustainability'],
  })
  const post3 = buildBlogPost({
    id: 'p3', slug: 'upcoming-launch', title: 'Upcoming Launch Teaser', excerpt: 'Sneak peek of next collection', body: 'More soon.', categoryCode: 'news', authorName: 'Cara', status: 'scheduled', scheduledFor: '2099-01-01T00:00:00.000Z',
  })
  const post4 = buildBlogPost({
    id: 'p4', slug: 'draft-piece', title: 'Draft Piece', excerpt: 'In progress', body: 'WIP body', categoryCode: 'style_guide', authorName: 'Dan', status: 'draft',
  })
  const post5 = buildBlogPost({
    id: 'p5', slug: 'old-archive', title: 'Archived Article', excerpt: 'Past piece', body: 'Old content', categoryCode: 'news', authorName: 'Eve', status: 'archived', publishedAt: '2024-01-01T00:00:00.000Z',
  })
  const post6 = buildBlogPost({
    id: 'p6', slug: 'interview-creative-director', title: 'Interview with Creative Director', excerpt: 'Behind the scenes', body: 'Long form interview', categoryCode: 'interview', authorName: 'Fay', status: 'published', publishedAt: '2025-03-01T00:00:00.000Z',
  })
  const cmt1 = buildBlogComment({ id: 'c1', postId: 'p1', authorName: 'Reader1', body: 'Love this!', status: 'approved', helpfulCount: 5 })
  const cmt2 = buildBlogComment({ id: 'c2', postId: 'p1', authorName: 'Reader2', body: 'Pending review.', status: 'pending' })
  const cmt3 = buildBlogComment({ id: 'c3', postId: 'p2', authorName: 'Reader3', body: 'Spam comment', status: 'spam' })
  const cmt4 = buildBlogComment({ id: 'c4', postId: 'p2', authorName: 'Reader4', body: 'Approved!', status: 'approved', helpfulCount: 3 })
  const cmt5 = buildBlogComment({ id: 'c5', postId: 'p6', authorName: 'Reader5', body: 'Rejected for content.', status: 'rejected' })
  const cmt6 = buildBlogComment({ id: 'c6', postId: 'p6', authorName: 'Reader6', body: 'Great read.', status: 'pending' })
  return {
    categories: [cat1, cat2, cat3],
    posts: [post1, post2, post3, post4, post5, post6],
    comments: [cmt1, cmt2, cmt3, cmt4, cmt5, cmt6],
  }
}

export function buildBlogCategories(n: number): BlogCategoryRecord[] {
  const codes: BlogCategory[] = ['style_guide', 'sustainability', 'product_spotlight', 'behind_the_scenes', 'lookbook', 'news', 'interview']
  return Array.from({ length: n }).map((_, i) => buildBlogCategory({ id: `cat_${i}`, code: codes[i % codes.length] ?? 'style_guide', name: `Category ${i}`, slug: `category-${i}`, displayOrder: i + 1 }))
}

export function buildBlogPosts(n: number): BlogPost[] {
  const codes: BlogCategory[] = ['style_guide', 'sustainability', 'product_spotlight', 'behind_the_scenes', 'lookbook', 'news', 'interview']
  const statuses: BlogStatus[] = ['draft', 'scheduled', 'published', 'archived']
  return Array.from({ length: n }).map((_, i) =>
    buildBlogPost({
      id: `post_${i}`,
      slug: `post-${i}`,
      title: `Post ${i}`,
      excerpt: `Excerpt for post ${i}`,
      body: `Body for post ${i}`,
      categoryCode: codes[i % codes.length] ?? 'style_guide',
      status: statuses[i % statuses.length] ?? 'draft',
    }),
  )
}

export function buildBlogComments(n: number): BlogComment[] {
  const statuses: BlogCommentStatus[] = ['pending', 'approved', 'rejected', 'spam']
  return Array.from({ length: n }).map((_, i) =>
    buildBlogComment({
      id: `cmt_${i}`,
      postId: `post_${i % 3}`,
      authorName: `Author ${i}`,
      body: `Body ${i}`,
      status: statuses[i % statuses.length] ?? 'pending',
    }),
  )
}
