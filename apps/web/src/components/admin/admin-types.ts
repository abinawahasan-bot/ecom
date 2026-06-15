export type AdminRole = 'super_admin' | 'admin' | 'manager' | 'staff' | 'customer'

export interface AdminNavItem {
  id: string
  label: string
  href: string
  icon: string
  allowedRoles: AdminRole[]
  badge?: string
  children?: AdminNavItem[]
}

export interface AdminNotification {
  id: string
  type: 'info' | 'warning' | 'success' | 'danger'
  title: string
  body: string
  href: string
  read: boolean
  createdAt: string
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: AdminRole
  avatarUrl: string
}
