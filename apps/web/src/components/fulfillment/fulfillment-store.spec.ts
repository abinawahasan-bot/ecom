import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { useFulfillmentStore } from './fulfillment-store'
import {
  toInvoiceView,
  toOrderTrackingView,
  toRefundView,
  toReturnView,
  toShipmentView,
} from './fulfillment-helpers'
import {
  buildInvoice,
  buildRefund,
  buildReturn,
  buildShipment,
  buildTracking,
  buildTrackingEvent,
} from './fulfillment-test-fixtures'

const SAMPLE_TRACKING = toOrderTrackingView(
  buildTracking({
    orderId: 'order-1',
    orderNumber: 'ORD-001',
    status: 'shipped',
    currentLocation: 'Memphis, TN',
    estimatedDelivery: '2025-01-10T00:00:00Z',
    carrier: 'ups',
    trackingNumber: '1Z999AA10123456784',
    events: [buildTrackingEvent({ id: 'e1', occurredAt: '2025-01-01T00:00:00Z', title: 'Picked up' })],
  }),
)
const SAMPLE_SHIPMENT = toShipmentView(
  buildShipment({ id: 'shp-1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit' }),
)
const SAMPLE_INVOICE = toInvoiceView(
  buildInvoice({ id: 'inv-1', invoiceNumber: 'INV-001', orderId: 'order-1', orderNumber: 'ORD-001', status: 'issued' }),
)

function resetStore() {
  act(() => {
    useFulfillmentStore.getState().reset('order-1', 'ORD-001')
  })
}

describe('useFulfillmentStore', () => {
  beforeEach(() => {
    resetStore()
  })

  afterEach(() => {
    resetStore()
  })

  it('initializes with safe defaults', () => {
    const state = useFulfillmentStore.getState()
    expect(state.orderId).toBe('order-1')
    expect(state.orderNumber).toBe('ORD-001')
    expect(state.activeTab).toBe('tracking')
    expect(state.returnStep).toBe('select-items')
    expect(state.selectedReturnId).toBeNull()
    expect(state.selectedShipmentId).toBeNull()
    expect(state.selectedInvoiceId).toBeNull()
    expect(state.isLoading).toBe(false)
    expect(state.error).toBeNull()
    expect(state.tracking).toBeNull()
    expect(state.shipments).toEqual([])
    expect(state.returns).toEqual([])
    expect(state.refunds).toEqual([])
    expect(state.invoices).toEqual([])
  })

  it('exposes all required setters', () => {
    const state = useFulfillmentStore.getState()
    expect(typeof state.setActiveTab).toBe('function')
    expect(typeof state.setReturnStep).toBe('function')
    expect(typeof state.setSelectedReturn).toBe('function')
    expect(typeof state.setSelectedShipment).toBe('function')
    expect(typeof state.setSelectedInvoice).toBe('function')
    expect(typeof state.setLoading).toBe('function')
    expect(typeof state.setError).toBe('function')
    expect(typeof state.setTrackingView).toBe('function')
    expect(typeof state.setShipmentsView).toBe('function')
    expect(typeof state.setReturnsView).toBe('function')
    expect(typeof state.setRefundsView).toBe('function')
    expect(typeof state.setInvoicesView).toBe('function')
    expect(typeof state.dispatch).toBe('function')
    expect(typeof state.reset).toBe('function')
  })

  it('updates active tab', () => {
    act(() => useFulfillmentStore.getState().setActiveTab('returns'))
    expect(useFulfillmentStore.getState().activeTab).toBe('returns')
  })

  it('updates return step', () => {
    act(() => useFulfillmentStore.getState().setReturnStep('review'))
    expect(useFulfillmentStore.getState().returnStep).toBe('review')
  })

  it('updates selected return id', () => {
    act(() => useFulfillmentStore.getState().setSelectedReturn('ret-1'))
    expect(useFulfillmentStore.getState().selectedReturnId).toBe('ret-1')
    act(() => useFulfillmentStore.getState().setSelectedReturn(null))
    expect(useFulfillmentStore.getState().selectedReturnId).toBeNull()
  })

  it('updates selected shipment id', () => {
    act(() => useFulfillmentStore.getState().setSelectedShipment('shp-1'))
    expect(useFulfillmentStore.getState().selectedShipmentId).toBe('shp-1')
  })

  it('updates selected invoice id', () => {
    act(() => useFulfillmentStore.getState().setSelectedInvoice('inv-1'))
    expect(useFulfillmentStore.getState().selectedInvoiceId).toBe('inv-1')
  })

  it('updates loading flag', () => {
    act(() => useFulfillmentStore.getState().setLoading(true))
    expect(useFulfillmentStore.getState().isLoading).toBe(true)
  })

  it('updates error string', () => {
    act(() => useFulfillmentStore.getState().setError('boom'))
    expect(useFulfillmentStore.getState().error).toBe('boom')
  })

  it('updates tracking view', () => {
    act(() => useFulfillmentStore.getState().setTrackingView(SAMPLE_TRACKING))
    expect(useFulfillmentStore.getState().tracking).toBe(SAMPLE_TRACKING)
  })

  it('updates shipments view', () => {
    const shipments = [SAMPLE_SHIPMENT]
    act(() => useFulfillmentStore.getState().setShipmentsView(shipments))
    expect(useFulfillmentStore.getState().shipments).toEqual(shipments)
  })

  it('updates returns view', () => {
    const ret = toReturnView(
      buildReturn({
        id: 'ret-1',
        rmaNumber: 'RMA-001',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        status: 'requested',
        primaryReason: 'damaged_in_transit',
      }),
    )
    act(() => useFulfillmentStore.getState().setReturnsView([ret]))
    expect(useFulfillmentStore.getState().returns).toHaveLength(1)
  })

  it('updates refunds view', () => {
    const ref = toRefundView(
      buildRefund({
        id: 'rf-1',
        refundNumber: 'RF-001',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        amount: 50,
        method: 'original_payment',
        reason: 'requested_by_customer',
        status: 'pending',
      }),
    )
    act(() => useFulfillmentStore.getState().setRefundsView([ref]))
    expect(useFulfillmentStore.getState().refunds).toHaveLength(1)
  })

  it('updates invoices view', () => {
    act(() => useFulfillmentStore.getState().setInvoicesView([SAMPLE_INVOICE]))
    expect(useFulfillmentStore.getState().invoices).toHaveLength(1)
  })

  it('dispatches SET_TRACKING', () => {
    const domainTracking = buildTracking({ orderId: 'order-1', orderNumber: 'ORD-001', status: 'shipped' })
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_TRACKING', tracking: domainTracking }),
    )
    expect(useFulfillmentStore.getState().tracking?.orderId).toBe('order-1')
  })

  it('dispatches SET_SHIPMENTS', () => {
    const domainShipment = buildShipment({ id: 'shp-1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit' })
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_SHIPMENTS', shipments: [domainShipment] }),
    )
    expect(useFulfillmentStore.getState().shipments).toHaveLength(1)
  })

  it('dispatches SET_RETURNS', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_RETURNS', returns: [] }),
    )
    expect(useFulfillmentStore.getState().returns).toEqual([])
  })

  it('dispatches SET_REFUNDS', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_REFUNDS', refunds: [] }),
    )
    expect(useFulfillmentStore.getState().refunds).toEqual([])
  })

  it('dispatches SET_INVOICES', () => {
    const domainInvoice = buildInvoice({ id: 'inv-1', invoiceNumber: 'INV-001', orderId: 'order-1', orderNumber: 'ORD-001', status: 'issued' })
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_INVOICES', invoices: [domainInvoice] }),
    )
    expect(useFulfillmentStore.getState().invoices).toHaveLength(1)
  })

  it('dispatches SET_ACTIVE_TAB with valid tab', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_ACTIVE_TAB', tab: 'invoices' }),
    )
    expect(useFulfillmentStore.getState().activeTab).toBe('invoices')
  })

  it('ignores SET_ACTIVE_TAB with invalid tab', () => {
    act(() =>
      useFulfillmentStore
        .getState()
        .dispatch({ type: 'SET_ACTIVE_TAB', tab: 'unknown' as unknown as 'tracking' }),
    )
    expect(useFulfillmentStore.getState().activeTab).toBe('tracking')
  })

  it('dispatches SET_RETURN_STEP', () => {
    act(() =>
      useFulfillmentStore
        .getState()
        .dispatch({ type: 'SET_RETURN_STEP', step: 'choose-reason' }),
    )
    expect(useFulfillmentStore.getState().returnStep).toBe('choose-reason')
  })

  it('dispatches SET_SELECTED_RETURN', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_SELECTED_RETURN', id: 'ret-99' }),
    )
    expect(useFulfillmentStore.getState().selectedReturnId).toBe('ret-99')
  })

  it('dispatches SET_SELECTED_SHIPMENT', () => {
    act(() =>
      useFulfillmentStore
        .getState()
        .dispatch({ type: 'SET_SELECTED_SHIPMENT', id: 'shp-99' }),
    )
    expect(useFulfillmentStore.getState().selectedShipmentId).toBe('shp-99')
  })

  it('dispatches SET_SELECTED_INVOICE', () => {
    act(() =>
      useFulfillmentStore
        .getState()
        .dispatch({ type: 'SET_SELECTED_INVOICE', id: 'inv-99' }),
    )
    expect(useFulfillmentStore.getState().selectedInvoiceId).toBe('inv-99')
  })

  it('dispatches SET_LOADING', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_LOADING', loading: true }),
    )
    expect(useFulfillmentStore.getState().isLoading).toBe(true)
  })

  it('dispatches SET_ERROR', () => {
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_ERROR', error: 'oops' }),
    )
    expect(useFulfillmentStore.getState().error).toBe('oops')
  })

  it('dispatches RESET to clear and re-bind order', () => {
    act(() => useFulfillmentStore.getState().setSelectedReturn('ret-99'))
    act(() => useFulfillmentStore.getState().setError('oops'))
    act(() =>
      useFulfillmentStore.getState().dispatch({
        type: 'RESET',
        orderId: 'order-2',
        orderNumber: 'ORD-002',
      }),
    )
    const state = useFulfillmentStore.getState()
    expect(state.orderId).toBe('order-2')
    expect(state.orderNumber).toBe('ORD-002')
    expect(state.selectedReturnId).toBeNull()
    expect(state.error).toBeNull()
    expect(state.tracking).toBeNull()
  })

  it('reset() helper resets state and binds new order', () => {
    act(() => useFulfillmentStore.getState().setError('boom'))
    act(() => useFulfillmentStore.getState().reset('order-3', 'ORD-003'))
    const state = useFulfillmentStore.getState()
    expect(state.orderId).toBe('order-3')
    expect(state.orderNumber).toBe('ORD-003')
    expect(state.error).toBeNull()
  })

  it('replaces shipments without affecting tracking', () => {
    act(() => useFulfillmentStore.getState().setTrackingView(SAMPLE_TRACKING))
    const domainShipment = buildShipment({ id: 'shp-1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit' })
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_SHIPMENTS', shipments: [domainShipment] }),
    )
    const state = useFulfillmentStore.getState()
    expect(state.tracking?.orderId).toBe(SAMPLE_TRACKING.orderId)
    expect(state.shipments).toHaveLength(1)
  })

  it('multiple dispatches apply in order', () => {
    act(() => {
      useFulfillmentStore.getState().dispatch({ type: 'SET_LOADING', loading: true })
      useFulfillmentStore.getState().dispatch({ type: 'SET_ERROR', error: null })
      useFulfillmentStore.getState().dispatch({ type: 'SET_ACTIVE_TAB', tab: 'shipments' })
    })
    const state = useFulfillmentStore.getState()
    expect(state.isLoading).toBe(true)
    expect(state.activeTab).toBe('shipments')
    expect(state.error).toBeNull()
  })

  it('SET_TRACKING can clear tracking by passing null', () => {
    act(() => useFulfillmentStore.getState().setTrackingView(SAMPLE_TRACKING))
    act(() =>
      useFulfillmentStore.getState().dispatch({ type: 'SET_TRACKING', tracking: null }),
    )
    expect(useFulfillmentStore.getState().tracking).toBeNull()
  })
})
