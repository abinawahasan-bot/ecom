import type { Order, OrderStore } from './orders-types'

export function createOrdersStore(): OrderStore { return { orders: new Map(), sequence: 0, auditLog: [] } }
export function getOrderById(store: OrderStore, id: string): Order | undefined { return store.orders.get(id) }
export function getOrderByNumber(store: OrderStore, orderNumber: string): Order | undefined { for (const o of store.orders.values()) if (o.orderNumber === orderNumber) return o; return undefined }
export function listAllOrders(store: OrderStore): Order[] { return Array.from(store.orders.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
export function listOrdersByStatus(store: OrderStore, status: string): Order[] { return listAllOrders(store).filter((o) => o.status === status) }
export function listOrdersByCustomer(store: OrderStore, email: string): Order[] { return listAllOrders(store).filter((o) => o.customerEmail.toLowerCase() === email.toLowerCase()) }
export function listOrdersByPaymentStatus(store: OrderStore, status: string): Order[] { return listAllOrders(store).filter((o) => o.paymentStatus === status) }
export function nextSequence(store: OrderStore): number { store.sequence += 1; return store.sequence }
export function appendAudit(store: OrderStore, type: string, payload: Record<string, string | number | boolean | undefined>): void { store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, type, payload, occurredAt: nowIso() }) }
import { nowIso } from './orders-helpers'
