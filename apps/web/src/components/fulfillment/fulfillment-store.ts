import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { FulfillmentAction, FulfillmentState, FulfillmentTab, ReturnStep } from './fulfillment-types'

const TABS: Array<FulfillmentTab['id']> = ['tracking', 'shipments', 'returns', 'refunds', 'invoices']

interface FulfillmentStore extends FulfillmentState {
  setActiveTab: (tab: FulfillmentTab['id']) => void
  setReturnStep: (step: ReturnStep) => void
  setSelectedReturn: (id: string | null) => void
  setSelectedShipment: (id: string | null) => void
  setSelectedInvoice: (id: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setTrackingView: (view: FulfillmentState['tracking']) => void
  setShipmentsView: (views: FulfillmentState['shipments']) => void
  setReturnsView: (views: FulfillmentState['returns']) => void
  setRefundsView: (views: FulfillmentState['refunds']) => void
  setInvoicesView: (views: FulfillmentState['invoices']) => void
  dispatch: (action: FulfillmentAction) => void
  reset: (orderId: string, orderNumber: string) => void
}

const initialState: FulfillmentState = {
  orderId: '',
  orderNumber: '',
  tracking: null,
  shipments: [],
  returns: [],
  refunds: [],
  invoices: [],
  activeTab: 'tracking',
  returnStep: 'select-items',
  selectedReturnId: null,
  selectedShipmentId: null,
  selectedInvoiceId: null,
  isLoading: false,
  error: null,
}

export const useFulfillmentStore = create<FulfillmentStore>()(
  persist(
    (set) => ({
      ...initialState,
      setActiveTab: (tab) => set({ activeTab: tab }),
      setReturnStep: (step) => set({ returnStep: step }),
      setSelectedReturn: (id) => set({ selectedReturnId: id }),
      setSelectedShipment: (id) => set({ selectedShipmentId: id }),
      setSelectedInvoice: (id) => set({ selectedInvoiceId: id }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      setTrackingView: (tracking) => set({ tracking }),
      setShipmentsView: (shipments) => set({ shipments }),
      setReturnsView: (returns) => set({ returns }),
      setRefundsView: (refunds) => set({ refunds }),
      setInvoicesView: (invoices) => set({ invoices }),
      dispatch: (action) =>
        set((state) => {
          switch (action.type) {
            case 'SET_TRACKING':
              return { ...state, tracking: action.tracking as unknown as FulfillmentState['tracking'] }
            case 'SET_SHIPMENTS':
              return { ...state, shipments: action.shipments as unknown as FulfillmentState['shipments'] }
            case 'SET_RETURNS':
              return { ...state, returns: action.returns as unknown as FulfillmentState['returns'] }
            case 'SET_REFUNDS':
              return { ...state, refunds: action.refunds as unknown as FulfillmentState['refunds'] }
            case 'SET_INVOICES':
              return { ...state, invoices: action.invoices as unknown as FulfillmentState['invoices'] }
            case 'SET_ACTIVE_TAB':
              if (!TABS.includes(action.tab)) return state
              return { ...state, activeTab: action.tab }
            case 'SET_RETURN_STEP':
              return { ...state, returnStep: action.step }
            case 'SET_SELECTED_RETURN':
              return { ...state, selectedReturnId: action.id }
            case 'SET_SELECTED_SHIPMENT':
              return { ...state, selectedShipmentId: action.id }
            case 'SET_SELECTED_INVOICE':
              return { ...state, selectedInvoiceId: action.id }
            case 'SET_LOADING':
              return { ...state, isLoading: action.loading }
            case 'SET_ERROR':
              return { ...state, error: action.error }
            case 'RESET':
              return { ...initialState, orderId: action.orderId, orderNumber: action.orderNumber }
            default:
              return state
          }
        }),
      reset: (orderId, orderNumber) => set({ ...initialState, orderId, orderNumber }),
    }),
    { name: 'meridian.fulfillment.v1' },
  ),
)
