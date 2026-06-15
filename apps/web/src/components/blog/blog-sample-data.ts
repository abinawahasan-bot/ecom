import { buildBlogSeed } from './blog-test-fixtures'
import type { BlogCategoryRecord, BlogComment, BlogPost } from '@/lib/blog'

export const blogSampleCategories: BlogCategoryRecord[] = buildBlogSeed().categories
export const blogSamplePosts: BlogPost[] = buildBlogSeed().posts
export const blogSampleComments: BlogComment[] = buildBlogSeed().comments
