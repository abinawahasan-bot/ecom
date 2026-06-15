import { buildStaticPageSeed } from './pages-test-fixtures'
import type { StaticPage } from '@/lib/pages'

export interface PagesSeed { pages: StaticPage[] }

export function buildPagesSeed(): PagesSeed { return { pages: buildStaticPageSeed() } }

export const pagesSampleSeed: PagesSeed = buildPagesSeed()
