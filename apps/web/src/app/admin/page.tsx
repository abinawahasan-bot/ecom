import type { Metadata } from 'next'
import { AdminPageClient } from './admin-page-client'

export const metadata: Metadata = {
  title: 'Admin — MERIDIAN',
  description: 'Meridian admin console.',
}

export default function AdminRoute() {
  return <AdminPageClient />
}
