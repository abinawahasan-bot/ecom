'use client'
import { useState } from 'react'
import { AdminSidebar, AdminTopBar } from './AdminLayout'
import { inventoryClient, getInventoryStatsView } from '@/components/inventory/inventory-client-store'
import { createCustomerClientStore, getCustomerStatsView } from '@/components/customers/customers-client-store'
import { reportsClient, getReportsStatsView } from '@/components/reports/reports-client-store'
import { financeClient, getFinanceStatsView } from '@/components/finance/finance-client-store'
import type { AdminNotification, AdminUser } from './admin-types'

export function AdminShell({ user, children, currentPath }: { user: AdminUser; children: React.ReactNode; currentPath: string }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [notifications, setNotifications] = useState<AdminNotification[]>([
    { id: 'n1', type: 'info', title: 'New order', body: 'Order #1234 was placed', href: '/admin/orders', read: false, createdAt: new Date().toISOString() },
    { id: 'n2', type: 'warning', title: 'Low stock', body: 'SKU S1 is below reorder point', href: '/admin/inventory', read: false, createdAt: new Date().toISOString() },
    { id: 'n3', type: 'success', title: 'Report ready', body: 'Daily sales report is ready', href: '/admin/reports', read: true, createdAt: new Date().toISOString() },
  ])

  const inventory = getInventoryStatsView(inventoryClient)
  const customers = getCustomerStatsView(createCustomerClientStore())
  const reports = getReportsStatsView(reportsClient)
  const finance = getFinanceStatsView(financeClient)

  return (
    <div data-testid="admin-shell" data-theme={theme} style={{ display: 'grid', gridTemplateColumns: '240px 1fr', minHeight: '100vh', background: '#f8fafc' }}>
      <AdminSidebar user={user} currentPath={currentPath} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <AdminTopBar user={user} notifications={notifications} onMarkAllRead={() => setNotifications((n) => n.map((x) => ({ ...x, read: true })))} onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))} />
        <main data-testid="admin-main" style={{ padding: 24, flex: 1 }}>
          {currentPath === '/admin' || currentPath === '/admin/' ? (
            <DashboardOverview inventory={inventory} customers={customers} reports={reports} finance={finance} />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}

function DashboardOverview({ inventory, customers, reports, finance }: { inventory: ReturnType<typeof getInventoryStatsView>; customers: ReturnType<typeof getCustomerStatsView>; reports: ReturnType<typeof getReportsStatsView>; finance: ReturnType<typeof getFinanceStatsView> }) {
  return (
    <div data-testid="admin-dashboard" style={{ display: 'grid', gap: 16 }}>
      <h1>Dashboard</h1>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Card label="Inventory levels" value={String(inventory.totalStockLevels)} subtitle={`${inventory.lowStockSkus} low stock`} />
        <Card label="Warehouses" value={String(inventory.totalWarehouses)} subtitle={`${inventory.totalSkus} SKUs`} />
        <Card label="Active alerts" value={String(inventory.activeAlerts)} subtitle={`${inventory.totalAlerts} total`} />
        <Card label="Revenue" value={finance.totalRevenue.toFixed(2)} subtitle={`Net ${finance.netRevenue.toFixed(2)}`} />
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <Card label="Customers" value={String(customers.total)} subtitle={`${customers.byStatus.active ?? 0} active`} />
        <Card label="Reports" value={String(reports.totalReports)} subtitle={`${reports.scheduled} scheduled`} />
        <Card label="Outstanding" value={finance.invoiceTotalOutstanding.toFixed(2)} subtitle={`Overdue ${finance.invoiceTotalOverdue.toFixed(2)}`} />
      </section>
    </div>
  )
}

function Card({ label, value, subtitle }: { label: string; value: string; subtitle?: string }) {
  return (
    <div data-testid={`admin-dashboard-card-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} style={{ padding: 16, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{value}</div>
      {subtitle && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{subtitle}</div>}
    </div>
  )
}
