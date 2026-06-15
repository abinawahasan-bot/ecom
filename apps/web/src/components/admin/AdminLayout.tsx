'use client'
import Link from 'next/link'
import { useState } from 'react'
import { filterNavForRole } from './admin-nav'
import type { AdminNotification, AdminUser } from './admin-types'

export function AdminSidebar({ user, currentPath, onNavigate }: { user: AdminUser; currentPath: string; onNavigate?: (href: string) => void }) {
  const items = filterNavForRole(user.role)
  return (
    <aside data-testid="admin-sidebar" style={{ width: 240, background: '#0f172a', color: '#fff', padding: 16, display: 'flex', flexDirection: 'column', gap: 4, height: '100vh', position: 'sticky', top: 0 }}>
      <div data-testid="admin-sidebar-brand" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #1e293b', marginBottom: 12 }}>
        <span style={{ fontSize: 24 }}>⚡</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>MERIDIAN</div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>Admin Console</div>
        </div>
      </div>
      <nav data-testid="admin-sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, overflowY: 'auto' }}>
        {items.map((item) => {
          const active = currentPath === item.href || (item.href !== '/admin' && currentPath.startsWith(item.href))
          return (
            <Link
              key={item.id}
              href={item.href}
              data-testid={`admin-nav-${item.id}`}
              data-active={active}
              onClick={() => onNavigate?.(item.href)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 6,
                background: active ? '#1e40af' : 'transparent',
                color: active ? '#fff' : '#cbd5e1',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: active ? 600 : 400,
              }}
            >
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && <span style={{ marginLeft: 'auto', fontSize: 11, background: '#dc2626', padding: '1px 6px', borderRadius: 10 }}>{item.badge}</span>}
            </Link>
          )
        })}
      </nav>
      <div data-testid="admin-sidebar-user" style={{ padding: 8, borderTop: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 32, height: 32, borderRadius: 16, background: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{user.name.charAt(0).toUpperCase()}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>{user.role}</div>
        </div>
      </div>
    </aside>
  )
}

export function AdminTopBar({ user, notifications, onMarkAllRead, onToggleTheme }: { user: AdminUser; notifications: AdminNotification[]; onMarkAllRead: () => void; onToggleTheme: () => void }) {
  const [open, setOpen] = useState(false)
  const unread = notifications.filter((n) => !n.read).length
  return (
    <header data-testid="admin-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', borderBottom: '1px solid #e5e7eb', background: '#fff', position: 'sticky', top: 0, zIndex: 50 }}>
      <div data-testid="admin-topbar-search" style={{ flex: 1, maxWidth: 480 }}>
        <input type="search" placeholder="Search orders, products, customers…" style={{ width: '100%', padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 14 }} data-testid="admin-topbar-search-input" />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button data-testid="admin-topbar-theme" onClick={onToggleTheme} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', cursor: 'pointer' }} title="Toggle theme">🌓</button>
        <div style={{ position: 'relative' }}>
          <button data-testid="admin-topbar-notifications" onClick={() => setOpen(!open)} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', cursor: 'pointer', position: 'relative' }} aria-label="Notifications">
            🔔
            {unread > 0 && <span data-testid="admin-topbar-notifications-badge" style={{ position: 'absolute', top: -4, right: -4, background: '#dc2626', color: '#fff', fontSize: 10, padding: '1px 5px', borderRadius: 10 }}>{unread}</span>}
          </button>
          {open && (
            <div data-testid="admin-topbar-notifications-panel" style={{ position: 'absolute', right: 0, top: '100%', marginTop: 8, width: 320, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 100 }}>
              <div style={{ padding: 12, borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Notifications</strong>
                <button data-testid="admin-topbar-notifications-mark-all" onClick={onMarkAllRead} style={{ background: 'none', border: 'none', color: '#1e40af', cursor: 'pointer', fontSize: 12 }}>Mark all read</button>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: 320, overflowY: 'auto' }}>
                {notifications.length === 0 && <li style={{ padding: 16, color: '#6b7280', textAlign: 'center' }}>No notifications</li>}
                {notifications.map((n) => (
                  <li key={n.id} data-testid={`notification-${n.id}`} data-read={n.read} style={{ padding: 12, borderBottom: '1px solid #f3f4f6', background: n.read ? '#fff' : '#f0f9ff' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{n.body}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div data-testid="admin-topbar-user" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 16, background: '#1e40af', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{user.name.charAt(0).toUpperCase()}</div>
          <div style={{ fontSize: 13 }}>
            <div style={{ fontWeight: 600 }}>{user.name}</div>
            <div style={{ color: '#6b7280', fontSize: 11 }}>{user.email}</div>
          </div>
        </div>
      </div>
    </header>
  )
}
