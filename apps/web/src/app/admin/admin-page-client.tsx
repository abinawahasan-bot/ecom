'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useSession } from '@/lib/auth/use-auth'
import { AdminSidebar, AdminTopBar } from '@/components/admin/AdminLayout'
import type { AdminUser, AdminNotification } from '@/components/admin/admin-types'

export function AdminPageClient() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated, hasRole } = useSession()
  const [notifications, setNotifications] = useState<AdminNotification[]>(sampleNotifications)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login?callbackUrl=/admin')
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return <div className="flex min-h-dvh items-center justify-center bg-paper"><p className="text-sm text-ink-500">Loading...</p></div>
  }
  if (!user) return null

  const adminUser: AdminUser = {
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email,
    email: user.email,
    role: hasRole('super_admin') ? 'super_admin' : hasRole('admin') ? 'admin' : hasRole('manager') ? 'manager' : 'staff',
    avatar: null,
  }

  return (
    <div style={{ display: 'flex', minHeight: '100dvh' }}>
      <AdminSidebar user={adminUser} currentPath="/admin" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f9fafb' }}>
        <AdminTopBar
          user={adminUser}
          notifications={notifications}
          onMarkAllRead={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
          onToggleTheme={() => {}}
        />
        <main style={{ padding: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Dashboard</h1>
          <p style={{ color: '#6b7280', marginTop: 4 }}>Welcome to the admin console.</p>
          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
            {[
              { label: 'Total Orders', value: '1,284', change: '+12%' },
              { label: 'Revenue', value: '$48,290', change: '+8%' },
              { label: 'Active Users', value: '3,842', change: '+5%' },
              { label: 'Conversion Rate', value: '3.2%', change: '+0.4%' },
            ].map(stat => (
              <div key={stat.label} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
                <div style={{ fontSize: 13, color: '#6b7280' }}>{stat.label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#111827', marginTop: 4 }}>{stat.value}</div>
                <div style={{ fontSize: 13, color: '#059669', marginTop: 4 }}>{stat.change}</div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}

const sampleNotifications: AdminNotification[] = [
  { id: 'n1', title: 'New order #MR-1084', body: 'Order placed by customer@meridian.test.', read: false, createdAt: new Date().toISOString() },
  { id: 'n2', title: 'Low stock alert', body: 'Glacier Tee (XL) has only 2 units left.', read: false, createdAt: new Date().toISOString() },
  { id: 'n3', title: 'Refund processed', body: '$128.00 refund for order #MR-1072.', read: true, createdAt: new Date(Date.now() - 86400000).toISOString() },
]
