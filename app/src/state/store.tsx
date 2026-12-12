import { rd } from '../lib/dates'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { initialCatalog, type CatalogProduct, type ProductMovement, type WarehouseName } from '../data/inventory'
import { activities as seedActivities, type Activity } from '../data/mock'
import {
  initialPurchaseOrders,
  type POLine,
  type POStatus,
  type PurchaseOrderRecord,
} from '../data/purchaseOrders'
import { initialSuppliers, type SupplierRecord } from '../data/suppliers'
import {
  initialIntegrations,
  initialNotificationMatrix,
  initialReorderSuggestions,
  initialSavedReports,
  initialTeamMembers,
  initialWorkspaceSettings,
  type IntegrationItem,
  type NotificationPreference,
  type ReorderSuggestionItem,
  type SavedReportRecord,
  type TeamMember,
  type TeamRole,
  type WorkspaceSettings,
} from '../data/phase6'
import {
  initialTransfers,
  type TransferLine,
  type TransferPriority,
  type TransferRecord,
  type TransferStatus,
} from '../data/transfers'
import {
  buildZonesForWarehouse,
  initialWarehouses,
  type WarehouseRecord,
  type WarehouseType,
} from '../data/warehouses'

export type ToastInput = {
  message: string
  action?: { label: string; onClick: () => void }
  duration?: number
}
export type ToastItem = ToastInput & { id: number }

export type NewProductInput = Omit<CatalogProduct, 'id' | 'series12W' | 'movements' | 'updatedAt'> & {
  id?: string
}

export type NewWarehouseInput = {
  type: WarehouseType
  name: string
  code: string
  address: string
  manager: string
  hours: string
  floorArea: number
  binsTotal: number
  docks: number
  useBins: boolean
  allowNegative: boolean
}

export type NewSupplierInput = {
  name: string
  taxId: string
  category: string
  city?: string
  contactName: string
  phone: string
  email: string
  paymentTerms: string
  currency: 'IDR' | 'USD'
  leadTimeDays: number
  minOrder: number
  preferred: boolean
}

export type CreatePOInput = {
  supplierId: string
  shipToWarehouse: string
  expectedDate: string
  referenceNote?: string
  note?: string
  asDraft?: boolean
  lines: POLine[]
}

export type ReceivePOOpts = {
  dock?: string
  deliveryNote?: string
  closeRemaining?: boolean
  batchesByLineId?: Record<string, { batch?: string; expiry?: string }>
}

export type CreateTransferInput = {
  fromWarehouse: string
  toWarehouse: string
  shipDate: string
  carrier: string
  priority: TransferPriority
  note?: string
  asDraft?: boolean
  lines: TransferLine[]
}

type Store = {
  products: CatalogProduct[]
  activities: Activity[]
  warehouses: WarehouseRecord[]
  transfers: TransferRecord[]
  suppliers: SupplierRecord[]
  purchaseOrders: PurchaseOrderRecord[]
  adjustStock: (id: string, nextOnHand: number, reason: string) => () => void
  addProduct: (input: NewProductInput) => string
  updateProduct: (id: string, patch: Partial<CatalogProduct>) => void
  archiveProducts: (ids: string[]) => () => void
  transferStock: (params: {
    id: string
    fromWarehouse: WarehouseName
    toWarehouse: WarehouseName
    qty: number
    fromBin?: string
    toBin?: string
    priority?: string
    shipDate?: string
    note?: string
  }) => () => void
  setPreferredSupplier: (productId: string, supplierId: string) => void
  addActivity: (a: Omit<Activity, 'id'>) => void
  addWarehouse: (input: NewWarehouseInput) => string
  updateWarehouse: (id: string, patch: Partial<WarehouseRecord>) => void
  toggleBinHold: (warehouseId: string, zoneId: string, binCode: string) => void
  createTransfer: (input: CreateTransferInput) => { id: string; ref: string }
  updateTransferStatus: (id: string, status: TransferStatus) => void
  receiveTransfer: (
    id: string,
    receivedByLineId: Record<string, number>,
    opts?: { destBin?: string; discrepancyNote?: string },
  ) => { status: 'completed' | 'discrepancy'; flagged: number }
  resolveDiscrepancy: (id: string, action: 'write_off' | 'claim' | 'return', note?: string) => void
  addSupplier: (input: NewSupplierInput) => string
  updateSupplierPrice: (supplierId: string, itemId: string, nextCost: number) => void
  createPO: (input: CreatePOInput) => { id: string; ref: string; status: POStatus }
  submitPO: (id: string) => void
  approvePO: (id: string, comment?: string) => () => void
  rejectPO: (id: string, reason: string, comment: string) => void
  requestPOChanges: (id: string, comment: string) => void
  cancelPO: (id: string, reason?: string) => void
  deletePO: (id: string) => void
  receivePO: (
    id: string,
    qtyByLineId: Record<string, number>,
    opts?: ReceivePOOpts,
  ) => { grnRef: string; totalReceivedNow: number; status: POStatus }
  reorderSuggestions: ReorderSuggestionItem[]
  updateReorderQty: (id: string, qty: number) => void
  removeReorderItems: (ids: string[]) => void
  savedReports: SavedReportRecord[]
  addSavedReport: (r: Omit<SavedReportRecord, 'id'>) => void
  workspaceSettings: WorkspaceSettings
  updateWorkspaceSettings: (patch: Partial<WorkspaceSettings>) => void
  teamMembers: TeamMember[]
  updateMemberRole: (id: string, role: TeamRole) => void
  inviteTeamMembers: (emails: string[], role: TeamRole, warehouses: string) => void
  integrations: IntegrationItem[]
  toggleIntegration: (id: string) => void
  markIntegrationSynced: (id: string) => void
  notificationMatrix: NotificationPreference[]
  toggleNotificationChannel: (id: string, channel: 'inApp' | 'email' | 'whatsapp' | 'slack') => void
  reordered: Set<string>
  toggleReorder: (id: string) => void
  lastPublishedId: string | null
  clearLastPublished: () => void
  toast: ToastItem | null
  showToast: (t: ToastInput) => void
  dismissToast: () => void
}

const Ctx = createContext<Store | null>(null)

let uid = 100

function nowLabel() {
  const d = new Date()
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `Today, ${time}`
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<CatalogProduct[]>(initialCatalog)
  const [activities, setActivities] = useState<Activity[]>(seedActivities)
  const [warehouses, setWarehouses] = useState<WarehouseRecord[]>(initialWarehouses)
  const [transfers, setTransfers] = useState<TransferRecord[]>(initialTransfers)
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(initialSuppliers)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>(initialPurchaseOrders)
  const [reorderSuggestions, setReorderSuggestions] = useState<ReorderSuggestionItem[]>(initialReorderSuggestions)
  const [savedReports, setSavedReports] = useState<SavedReportRecord[]>(initialSavedReports)
  const [workspaceSettings, setWorkspaceSettings] = useState<WorkspaceSettings>(initialWorkspaceSettings)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialTeamMembers)
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(initialIntegrations)
  const [notificationMatrix, setNotificationMatrix] = useState<NotificationPreference[]>(initialNotificationMatrix)
  const [reordered, setReordered] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<ToastItem | null>(null)
  const [lastPublishedId, setLastPublishedId] = useState<string | null>(null)

  const productsRef = useRef(products)
  productsRef.current = products
  const transfersRef = useRef(transfers)
  transfersRef.current = transfers
  const suppliersRef = useRef(suppliers)
  suppliersRef.current = suppliers
  const posRef = useRef(purchaseOrders)
  posRef.current = purchaseOrders

  const showToast = useCallback((t: ToastInput) => setToast({ ...t, id: ++uid }), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const clearLastPublished = useCallback(() => setLastPublishedId(null), [])

  const addActivity = useCallback((a: Omit<Activity, 'id'>) => {
    setActivities((list) => [{ ...a, id: `a${++uid}` }, ...list].slice(0, 5))
  }, [])

  const adjustStock = useCallback((id: string, nextOnHand: number, reason: string) => {
    const prev = productsRef.current.find((p) => p.id === id)
    if (!prev) return () => {}
    const delta = nextOnHand - prev.onHand
    const activityId = `a${++uid}`
    const movId = `m${++uid}`
    const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    const mov: ProductMovement = {
      id: movId,
      date: nowLabel(),
      type: 'adjust',
      title: reason,
      ref: `ADJ-${Math.floor(1000 + (uid % 8999))}`,
      location: `${prev.warehouse} Warehouse · ${prev.bin}`,
      user: 'Claire N.',
      qty: delta,
      balance: nextOnHand,
    }

    setProducts((list) =>
      list.map((p) => {
        if (p.id !== id) return p
        const nextLocs = p.locations.map((loc, idx) =>
          idx === 0 ? { ...loc, qty: Math.max(0, loc.qty + delta) } : loc,
        )
        const nextSeries = [...p.series12W.slice(0, -1), nextOnHand]
        return {
          ...p,
          onHand: nextOnHand,
          locations: nextLocs,
          movements: [mov, ...p.movements],
          series12W: nextSeries,
          updatedAt: 'updated just now',
        }
      }),
    )

    setActivities((list) =>
      [
        {
          id: activityId,
          kind: 'count' as const,
          title: `${prev.name} adjusted`,
          meta: `${reason} · ${prev.warehouse} · Claire N. · ${time}`,
          value: delta,
        },
        ...list,
      ].slice(0, 5),
    )

    return () => {
      setProducts((list) =>
        list.map((p) =>
          p.id === id
            ? {
                ...p,
                onHand: prev.onHand,
                locations: prev.locations,
                movements: prev.movements,
                series12W: prev.series12W,
                updatedAt: prev.updatedAt,
              }
            : p,
        ),
      )
      setActivities((list) => {
        const without = list.filter((a) => a.id !== activityId)
        const missing = seedActivities.find((s) => !without.some((a) => a.id === s.id))
        return missing && without.length < 5 ? [...without, missing] : without
      })
    }
  }, [])

  const addProduct = useCallback((input: NewProductInput) => {
    const id = input.id ?? `p${++uid}`
    const created: CatalogProduct = {
      ...input,
      id,
      updatedAt: input.status === 'draft' ? 'saved just now' : 'updated just now',
      series12W: [
        Math.round(input.onHand * 0.4),
        Math.round(input.onHand * 0.4),
        Math.round(input.onHand * 0.6),
        Math.round(input.onHand * 0.6),
        Math.round(input.onHand * 0.8),
        input.onHand,
        input.onHand,
        input.onHand,
        input.onHand,
        input.onHand,
        input.onHand,
        input.onHand,
      ],
      movements:
        input.onHand > 0
          ? [
              {
                id: `${id}-init`,
                date: nowLabel(),
                type: 'receive',
                title: 'Opening stock',
                ref: `INIT-${id.toUpperCase()}`,
                location: `${input.warehouse} Warehouse · ${input.bin}`,
                user: 'Claire N.',
                qty: input.onHand,
                balance: input.onHand,
              },
            ]
          : [],
    }
    setProducts((list) => {
      const exists = list.some((p) => p.id === id)
      return exists ? list.map((p) => (p.id === id ? created : p)) : [created, ...list]
    })
    if (created.status === 'active') setLastPublishedId(id)
    return id
  }, [])

  const updateProduct = useCallback((id: string, patch: Partial<CatalogProduct>) => {
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: 'updated just now' } : p)))
  }, [])

  const archiveProducts = useCallback((ids: string[]) => {
    const setIds = new Set(ids)
    const prevSnapshot = productsRef.current.filter((p) => setIds.has(p.id))
    setProducts((list) => list.map((p) => (setIds.has(p.id) ? { ...p, status: 'archived' } : p)))
    return () => {
      const prevMap = new Map(prevSnapshot.map((p) => [p.id, p.status]))
      setProducts((list) =>
        list.map((p) => (setIds.has(p.id) ? { ...p, status: prevMap.get(p.id) ?? 'active' } : p)),
      )
    }
  }, [])

  const transferStock = useCallback(
    ({
      id,
      fromWarehouse,
      toWarehouse,
      qty,
      fromBin,
      toBin,
      note,
    }: {
      id: string
      fromWarehouse: WarehouseName
      toWarehouse: WarehouseName
      qty: number
      fromBin?: string
      toBin?: string
      priority?: string
      shipDate?: string
      note?: string
    }) => {
      const prev = productsRef.current.find((p) => p.id === id)
      if (!prev || qty <= 0) return () => {}

      const activityId = `a${++uid}`
      const trRef = `TR-0${210 + (uid % 700)}`
      const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      const mov: ProductMovement = {
        id: `m${++uid}`,
        date: nowLabel(),
        type: 'transfer',
        title: `Transfer ${fromWarehouse} → ${toWarehouse}${note ? ` · ${note}` : ''}`,
        ref: trRef,
        location: `${fromWarehouse} → ${toWarehouse}`,
        user: 'Claire N.',
        qty: -qty,
        balance: prev.onHand,
      }

      setProducts((list) =>
        list.map((p) => {
          if (p.id !== id) return p
          let deducted = false
          let added = false
          const nextLocs = p.locations.map((loc) => {
            if (!deducted && loc.warehouse === fromWarehouse) {
              deducted = true
              return { ...loc, qty: Math.max(0, loc.qty - qty) }
            }
            if (!added && loc.warehouse === toWarehouse) {
              added = true
              return { ...loc, qty: loc.qty + qty }
            }
            return loc
          })
          if (!added) {
            nextLocs.push({
              id: `${p.id}-loc-${++uid}`,
              warehouse: toWarehouse,
              zone: 'Zone A',
              bin: toBin ?? 'A-01',
              batch: `TR-${trRef}`,
              expiry: '2028-01-15',
              qty,
              max: Math.round(p.max * 0.3),
              reserved: 0,
            })
          }
          return {
            ...p,
            locations: nextLocs,
            movements: [mov, ...p.movements],
            updatedAt: 'updated just now',
          }
        }),
      )

      setActivities((list) =>
        [
          {
            id: activityId,
            kind: 'transfer' as const,
            title: `${prev.name} transferred`,
            meta: `${fromWarehouse}${fromBin ? ` (${fromBin})` : ''} → ${toWarehouse} · Claire N. · ${time}`,
            value: -qty,
          },
          ...list,
        ].slice(0, 5),
      )

      return () => {
        setProducts((list) =>
          list.map((p) =>
            p.id === id
              ? { ...p, locations: prev.locations, movements: prev.movements, updatedAt: prev.updatedAt }
              : p,
          ),
        )
        setActivities((list) => list.filter((a) => a.id !== activityId))
      }
    },
    [],
  )

  const setPreferredSupplier = useCallback((productId: string, supplierId: string) => {
    setProducts((list) =>
      list.map((p) => {
        if (p.id !== productId) return p
        return {
          ...p,
          suppliers: p.suppliers.map((s) => ({ ...s, preferred: s.id === supplierId })),
        }
      }),
    )
  }, [])

  const toggleReorder = useCallback((id: string) => {
    setReordered((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }, [])

  const addWarehouse = useCallback((input: NewWarehouseInput) => {
    const id = `wh-${++uid}`
    const cleanName = input.name.trim()
    const shortName = cleanName.replace(/\s+warehouse$/i, '').trim() || cleanName
    const cityPart = input.address.split(',').slice(-1)[0]?.trim() || shortName
    const created: WarehouseRecord = {
      id,
      name: cleanName,
      shortName,
      code: input.code.trim().toUpperCase() || `WH-${shortName.slice(0, 3).toUpperCase()}`,
      region: 'Sulawesi',
      city: cityPart,
      address: input.address.trim(),
      type: input.type,
      hours: input.hours,
      manager: input.manager,
      status: 'Active',
      floorArea: input.floorArea,
      binsTotal: input.binsTotal,
      binsUsed: 0,
      docks: input.docks,
      skus: 0,
      valueShort: '0',
      valueUnit: 'M',
      valueFull: 'IDR 0',
      dockToStock: 3.0,
      utilization: 0,
      useBins: input.useBins,
      allowNegative: input.allowNegative,
      zones: buildZonesForWarehouse(shortName, 20).map((z) => ({
        ...z,
        pct: 0,
        bins: z.bins.map((b) => ({ ...b, state: 'empty' as const, pct: 0, volumeUsed: 0, weightUsed: 0, skus: [] })),
      })),
      docksToday: [],
      heatmap: initialWarehouses[0].heatmap,
    }
    setWarehouses((list) => [created, ...list])
    setLastPublishedId(id)
    setActivities((list) =>
      [
        {
          id: `a${++uid}`,
          kind: 'count' as const,
          title: `${created.name} added`,
          meta: `${created.code} · ${created.binsTotal} bins · Claire N. · just now`,
          value: created.binsTotal,
        },
        ...list,
      ].slice(0, 5),
    )
    return id
  }, [])

  const updateWarehouse = useCallback((id: string, patch: Partial<WarehouseRecord>) => {
    setWarehouses((list) =>
      list.map((w) => {
        if (w.id !== id) return w
        const nextName = patch.name?.trim() || w.name
        const nextShort = nextName.replace(/\s+warehouse$/i, '').trim() || nextName
        const nextCity = patch.address ? patch.address.split(',').slice(-1)[0]?.trim() || w.city : w.city
        return {
          ...w,
          ...patch,
          name: nextName,
          shortName: nextShort,
          city: nextCity,
        }
      }),
    )
  }, [])

  const toggleBinHold = useCallback((warehouseId: string, zoneId: string, binCode: string) => {
    setWarehouses((list) =>
      list.map((w) => {
        if (w.id !== warehouseId) return w
        return {
          ...w,
          zones: w.zones.map((z) => {
            if (z.id !== zoneId) return z
            return {
              ...z,
              bins: z.bins.map((b) => {
                if (b.code !== binCode) return b
                if (b.state === 'hold') {
                  const restored = b.skus.length === 0 ? 'empty' : b.pct === 100 ? 'full' : 'partial'
                  return { ...b, state: restored }
                }
                return { ...b, state: 'hold' }
              }),
            }
          }),
        }
      }),
    )
  }, [])

  const createTransfer = useCallback((input: CreateTransferInput) => {
    const seq = 190 + (++uid % 800)
    const ref = `TR-0${seq}`
    const id = `tr-${seq}-${uid}`
    const totalUnits = input.lines.reduce((s, l) => s + l.shipped, 0)
    const status: TransferStatus = input.asDraft ? 'draft' : 'picking'
    const shortFrom = input.fromWarehouse.replace(/\s+warehouse$/i, '')
    const shortTo = input.toWarehouse.replace(/\s+warehouse$/i, '')
    const created: TransferRecord = {
      id,
      ref,
      createdAt: 'Created just now',
      createdBy: 'Claire N.',
      assigneeInitials: 'CN',
      assigneeName: 'Claire N.',
      fromWarehouse: shortFrom,
      fromDock: `${shortFrom} · Dock 1`,
      toWarehouse: shortTo,
      toDock: `${shortTo} · Dock 2`,
      routeMeta: input.carrier,
      shippedAt: input.asDraft ? 'Not scheduled' : `Scheduled ${input.shipDate}`,
      eta: `${rd(1)}, 14:00`,
      etaSub: input.asDraft ? 'draft' : 'in 26h',
      status,
      priority: input.priority,
      carrier: input.carrier,
      vehicle: 'B 9410 KJ · CDD box',
      driver: 'Assigned on dispatch',
      sealNo: '—',
      distanceKm: 348,
      progressPct: input.asDraft ? 0 : 12,
      progressLabel: input.asDraft ? 'Saved as draft' : `Picking wave queued in ${shortFrom}`,
      note: input.note,
      pallets: Math.max(1, Math.ceil(totalUnits / 40)),
      itemsCount: input.lines.length,
      unitsCount: totalUnits,
      lines: input.lines,
      activity: [
        {
          id: `ta-${++uid}`,
          kind: 'approve',
          title: input.asDraft ? 'Saved as draft by Claire N.' : 'Created by Claire N.',
          meta: nowLabel(),
        },
      ],
    }
    setTransfers((list) => [created, ...list])
    setLastPublishedId(id)
    setActivities((list) =>
      [
        {
          id: `a${++uid}`,
          kind: 'transfer' as const,
          title: `${ref} ${input.asDraft ? 'drafted' : 'created'}`,
          meta: `${shortFrom} → ${shortTo} · ${totalUnits} units · Claire N.`,
          value: totalUnits,
        },
        ...list,
      ].slice(0, 5),
    )
    return { id, ref }
  }, [])

  const updateTransferStatus = useCallback((id: string, status: TransferStatus) => {
    setTransfers((list) =>
      list.map((t) => {
        if (t.id !== id) return t
        const nextPct =
          status === 'draft'
            ? 0
            : status === 'picking'
              ? 20
              : status === 'in_transit'
                ? 65
                : status === 'receiving' || status === 'completed'
                  ? 100
                  : 0
        return {
          ...t,
          status,
          progressPct: nextPct,
          progressLabel:
            status === 'receiving'
              ? `Docked at ${t.toWarehouse} · ready to count`
              : status === 'in_transit'
                ? `En route to ${t.toWarehouse}`
                : status === 'picking'
                  ? `Picking at ${t.fromWarehouse}`
                  : t.progressLabel,
          activity: [
            { id: `ta-${++uid}`, kind: 'approve', title: `Moved to ${status.replace('_', ' ')}`, meta: `${nowLabel()} · Claire N.` },
            ...t.activity,
          ],
        }
      }),
    )
  }, [])

  const applyStockForTransfer = useCallback(
    (transfer: TransferRecord, qtyByLineId: Record<string, number>, destBin?: string) => {
      const toWh = transfer.toWarehouse.replace(/\s+warehouse$/i, '') as WarehouseName
      const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      let totalReceived = 0

      setProducts((list) =>
        list.map((p) => {
          const matchedLine = transfer.lines.find((l) => l.productId === p.id || l.sku === p.sku)
          if (!matchedLine) return p
          const qty = qtyByLineId[matchedLine.id] ?? matchedLine.received ?? matchedLine.shipped
          if (qty <= 0) return p
          totalReceived += qty

          let updatedDest = false
          const nextLocs = p.locations.map((loc) => {
            if (!updatedDest && loc.warehouse === toWh) {
              updatedDest = true
              return { ...loc, qty: loc.qty + qty, bin: destBin || loc.bin }
            }
            return loc
          })
          if (!updatedDest) {
            nextLocs.push({
              id: `${p.id}-loc-${++uid}`,
              warehouse: toWh,
              zone: 'Zone A',
              bin: destBin ?? 'A-01',
              batch: matchedLine.batch || `TR-${transfer.ref}`,
              expiry: '2028-01-15',
              qty,
              max: Math.max(100, Math.round(p.max * 0.3)),
              reserved: 0,
            })
          }
          const mov: ProductMovement = {
            id: `m-${++uid}`,
            date: nowLabel(),
            type: 'receive',
            title: `Received ${transfer.ref} (${transfer.fromWarehouse} → ${toWh})`,
            ref: transfer.ref,
            location: `${toWh} Warehouse · ${destBin || 'Staging'}`,
            user: 'Claire N.',
            qty,
            balance: p.onHand + qty,
          }
          return {
            ...p,
            onHand: p.onHand + qty,
            locations: nextLocs,
            movements: [mov, ...p.movements],
            updatedAt: 'updated just now',
          }
        }),
      )

      setActivities((list) =>
        [
          {
            id: `a-${++uid}`,
            kind: 'inbound' as const,
            title: `${transfer.ref} received at ${toWh}`,
            meta: `${transfer.fromWarehouse} → ${toWh} · ${totalReceived || transfer.unitsCount} units · ${time}`,
            value: totalReceived || transfer.unitsCount,
          },
          ...list,
        ].slice(0, 5),
      )
    },
    [],
  )

  const receiveTransfer = useCallback(
    (
      id: string,
      receivedByLineId: Record<string, number>,
      opts?: { destBin?: string; discrepancyNote?: string },
    ): { status: 'completed' | 'discrepancy'; flagged: number } => {
      const target = transfersRef.current.find((t) => t.id === id)
      if (!target) return { status: 'completed', flagged: 0 }

      const updatedLines = target.lines.map((l) => ({
        ...l,
        received: receivedByLineId[l.id] ?? l.shipped,
      }))
      const flagged = updatedLines.filter((l) => (l.received ?? 0) !== l.shipped).length
      const nextStatus: 'completed' | 'discrepancy' = flagged > 0 ? 'discrepancy' : 'completed'

      setTransfers((list) =>
        list.map((t) =>
          t.id !== id
            ? t
            : {
                ...t,
                status: nextStatus,
                progressPct: 100,
                progressLabel:
                  nextStatus === 'discrepancy'
                    ? `Received at ${t.toWarehouse} · ${flagged} discrepancy pending resolution`
                    : `Completed & put away in ${opts?.destBin || 'Zone A'}`,
                etaSub: nextStatus === 'discrepancy' ? `${flagged} issue` : 'on time',
                discrepancyNote: opts?.discrepancyNote ?? t.discrepancyNote,
                lines: updatedLines,
                activity: [
                  {
                    id: `ta-${++uid}`,
                    kind: nextStatus === 'discrepancy' ? 'discrepancy' : 'receive',
                    title:
                      nextStatus === 'discrepancy'
                        ? `${flagged} discrepancy flagged on receive`
                        : `Received & put away (${opts?.destBin || 'A-02'})`,
                    meta: `${nowLabel()} · Claire N.`,
                  },
                  ...t.activity,
                ],
              },
        ),
      )

      if (nextStatus === 'completed') {
        applyStockForTransfer(target, receivedByLineId, opts?.destBin)
      }
      return { status: nextStatus, flagged }
    },
    [applyStockForTransfer],
  )

  const resolveDiscrepancy = useCallback(
    (id: string, action: 'write_off' | 'claim' | 'return', note?: string) => {
      const target = transfersRef.current.find((t) => t.id === id)
      if (!target) return
      const label = action === 'write_off' ? 'Write off variance' : action === 'claim' ? 'Carrier claim filed' : 'Return to sender'
      const qtyMap: Record<string, number> = {}
      target.lines.forEach((l) => {
        qtyMap[l.id] = l.received ?? l.shipped
      })

      setTransfers((list) =>
        list.map((t) =>
          t.id !== id
            ? t
            : {
                ...t,
                status: 'completed',
                resolutionAction: action,
                discrepancyNote: note || t.discrepancyNote,
                progressPct: 100,
                progressLabel: `Completed · ${label}`,
                etaSub: 'resolved',
                activity: [
                  {
                    id: `ta-${++uid}`,
                    kind: 'receive',
                    title: `Discrepancy resolved · ${label}`,
                    meta: `${nowLabel()} · Claire N.`,
                  },
                  ...t.activity,
                ],
              },
        ),
      )

      applyStockForTransfer(target, qtyMap)
    },
    [applyStockForTransfer],
  )

  const addSupplier = useCallback((input: NewSupplierInput) => {
    const id = `sup-${++uid}`
    const words = input.name.replace(/^(PT|CV|UD)\s+/i, '').trim().split(/\s+/)
    const initials = (words.length >= 2 ? words[0][0] + words[1][0] : input.name.slice(0, 2)).toUpperCase()
    const created: SupplierRecord = {
      id,
      name: input.name.trim(),
      initials,
      category: input.category,
      tags: [input.category.split('&')[0].trim()],
      city: input.city?.trim() || 'Surabaya',
      sinceYear: 2026,
      status: input.preferred ? 'preferred' : 'active',
      leadTimeDays: input.leadTimeDays,
      onTimePct: 100,
      fillRatePct: 100,
      avgLeadDays: input.leadTimeDays,
      targetLeadDays: input.leadTimeDays,
      openPos: 0,
      spendYtd: 0,
      spendLabel: 'IDR 0',
      rating: 4.8,
      reviewsCount: 1,
      contactName: `${input.contactName.trim()} · Account manager`,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: `${input.city?.trim() || 'Surabaya'} Industrial Park`,
      paymentTerms: input.paymentTerms,
      currency: input.currency,
      minOrder: input.minOrder,
      taxId: input.taxId.trim(),
      contractUntil: `until ${rd(70, { year: true })}`,
      verifiedTax: true,
      monthlySpend2026: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      monthlySpend2025: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      scorecard: [
        { label: 'Delivery on time', pct: 100, targetPct: 95, tone: 'ok' },
        { label: 'Order accuracy', pct: 100, targetPct: 97, tone: 'ok' },
        { label: 'Price stability', pct: 100, targetPct: 90, tone: 'ok' },
        { label: 'Quality (no damage)', pct: 100, targetPct: 98, tone: 'ok' },
        { label: 'Response time', pct: 100, targetPct: 85, tone: 'ok' },
      ],
      products: [],
      contacts: [
        {
          id: `sc-${++uid}`,
          name: input.contactName.trim(),
          role: 'Primary contact',
          phone: input.phone.trim(),
          email: input.email.trim(),
          primary: true,
        },
      ],
      documents: [],
    }
    setSuppliers((list) => [created, ...list])
    setLastPublishedId(id)
    setActivities((list) =>
      [
        {
          id: `a-${++uid}`,
          kind: 'count' as const,
          title: `${created.name} onboarded`,
          meta: `${created.category} · ${created.paymentTerms} · Claire N.`,
          value: 1,
        },
        ...list,
      ].slice(0, 5),
    )
    return id
  }, [])

  const updateSupplierPrice = useCallback((supplierId: string, itemId: string, nextCost: number) => {
    setSuppliers((list) =>
      list.map((s) =>
        s.id !== supplierId
          ? s
          : {
              ...s,
              products: s.products.map((item) => {
                if (item.id !== itemId || item.unitCost === nextCost) return item
                const pct = Number((((nextCost - item.unitCost) / Math.max(1, item.unitCost)) * 100).toFixed(1))
                return { ...item, unitCost: nextCost, priceChangePct: pct }
              }),
            },
      ),
    )
  }, [])

  const createPO = useCallback((input: CreatePOInput) => {
    const maxNum = Math.max(2216, ...posRef.current.map((p) => Number(p.ref.replace(/\D/g, '')) || 0))
    const num = maxNum + 1
    const ref = `PO-${num}`
    const id = `po-${num}-${++uid}`
    const supplier = suppliersRef.current.find((s) => s.id === input.supplierId) ?? suppliersRef.current[0]
    const subtotal = input.lines.reduce((s, l) => s + l.ordered * l.unitCost, 0)
    const vat = Math.round(subtotal * 0.11)
    const total = subtotal + vat
    const unitsTotal = input.lines.reduce((s, l) => s + l.ordered, 0)
    const whShort = input.shipToWarehouse.replace(/\s+warehouse.*$/i, '').trim()
    const status: POStatus = input.asDraft
      ? 'draft'
      : total > 10000000
        ? 'awaiting_approval'
        : 'approved'

    const created: PurchaseOrderRecord = {
      id,
      ref,
      supplierId: supplier.id,
      supplierName: supplier.name,
      shipToWarehouse: whShort,
      shipToDock: input.shipToWarehouse.includes('Warehouse') ? input.shipToWarehouse : `${whShort} Warehouse · Dock 1`,
      status,
      createdDate: 'Created today',
      createdBy: 'Claire Nakamura',
      requestedBy: 'Claire Nakamura',
      expectedDate: input.expectedDate.replace(/,?\s*2026$/, ''),
      expectedSub: status === 'draft' ? 'draft' : status === 'awaiting_approval' ? 'not sent' : `in ${supplier.leadTimeDays} days`,
      paymentTerms: supplier.paymentTerms,
      dueDateLabel: `due ${rd(39)}`,
      referenceNote: input.referenceNote,
      note: input.note,
      itemsCountDisplay: input.lines.length,
      unitsOrderedDisplay: unitsTotal,
      unitsReceivedDisplay: 0,
      subtotalOverride: subtotal,
      vatOverride: vat,
      totalOverride: total,
      lines: input.lines,
      documents: status === 'approved' ? [{ id: `pod-${++uid}`, name: `${ref}.pdf`, meta: 'Sent just now · 180 KB' }] : [],
      activity: [
        {
          id: `poa-${++uid}`,
          kind: status === 'draft' ? 'note' : status === 'awaiting_approval' ? 'approve' : 'shipped',
          title:
            status === 'draft'
              ? 'Draft saved by Claire Nakamura'
              : status === 'awaiting_approval'
                ? 'Submitted for Admin approval (> IDR 10M)'
                : `Approved & sent to ${supplier.name}`,
          meta: nowLabel(),
        },
      ],
      timelineDates: {
        created: nowLabel(),
        approved: status === 'approved' ? nowLabel() : status === 'awaiting_approval' ? 'You · Admin' : undefined,
        sent: status === 'approved' ? nowLabel() : undefined,
      },
    }

    posRef.current = [created, ...posRef.current]
    setPurchaseOrders(posRef.current)
    setLastPublishedId(id)
    return { id, ref, status }
  }, [])

  const submitPO = useCallback((id: string) => {
    setPurchaseOrders((list) =>
      list.map((po) => {
        if (po.id !== id) return po
        const total = po.totalOverride ?? Math.round(po.lines.reduce((s, l) => s + l.ordered * l.unitCost, 0) * 1.11)
        const nextStatus: POStatus = total > 10000000 ? 'awaiting_approval' : 'approved'
        return {
          ...po,
          status: nextStatus,
          expectedSub: nextStatus === 'awaiting_approval' ? 'not sent' : 'in 5 days',
          timelineDates: {
            ...po.timelineDates,
            approved: nextStatus === 'approved' ? nowLabel() : 'You · Admin',
            sent: nextStatus === 'approved' ? nowLabel() : undefined,
          },
          activity: [
            {
              id: `poa-${++uid}`,
              kind: 'approve',
              title: nextStatus === 'awaiting_approval' ? 'Submitted for review' : `Approved & sent to ${po.supplierName}`,
              meta: `${nowLabel()} · Claire N.`,
            },
            ...po.activity,
          ],
        }
      }),
    )
  }, [])

  const approvePO = useCallback((id: string, comment?: string) => {
    const prev = posRef.current.find((p) => p.id === id)
    if (!prev) return () => {}
    setPurchaseOrders((list) =>
      list.map((po) =>
        po.id !== id
          ? po
          : {
              ...po,
              status: 'approved',
              expectedSub: 'in 5 days',
              timelineDates: { ...po.timelineDates, approved: nowLabel(), sent: nowLabel() },
              documents: po.documents.some((d) => d.name === `${po.ref}.pdf`)
                ? po.documents
                : [{ id: `pod-${++uid}`, name: `${po.ref}.pdf`, meta: 'Sent just now · 195 KB' }, ...po.documents],
              activity: [
                {
                  id: `poa-${++uid}`,
                  kind: 'shipped',
                  title: `Approved & sent to ${po.supplierName}${comment ? ` · “${comment}”` : ''}`,
                  meta: `${nowLabel()} · Claire N.`,
                },
                ...po.activity,
              ],
            },
      ),
    )
    return () => {
      setPurchaseOrders((list) => list.map((po) => (po.id === id ? prev : po)))
    }
  }, [])

  const rejectPO = useCallback((id: string, reason: string, comment: string) => {
    setPurchaseOrders((list) =>
      list.map((po) =>
        po.id !== id
          ? po
          : {
              ...po,
              status: 'rejected',
              expectedSub: 'rejected',
              rejectReason: reason,
              rejectComment: comment,
              timelineDates: { ...po.timelineDates, rejected: `${nowLabel()} · Claire N.` },
              activity: [
                {
                  id: `poa-${++uid}`,
                  kind: 'reject',
                  title: `Rejected · ${reason}`,
                  meta: `${nowLabel()} · Claire N.`,
                },
                ...po.activity,
              ],
            },
      ),
    )
  }, [])

  const requestPOChanges = useCallback((id: string, comment: string) => {
    setPurchaseOrders((list) =>
      list.map((po) =>
        po.id !== id
          ? po
          : {
              ...po,
              status: 'draft',
              expectedSub: 'changes requested',
              note: comment || po.note,
              activity: [
                {
                  id: `poa-${++uid}`,
                  kind: 'note',
                  title: `Changes requested${comment ? ` · ${comment}` : ''}`,
                  meta: `${nowLabel()} · Claire N.`,
                },
                ...po.activity,
              ],
            },
      ),
    )
  }, [])

  const cancelPO = useCallback((id: string, reason = 'Cancelled by buyer') => {
    setPurchaseOrders((list) =>
      list.map((po) =>
        po.id !== id
          ? po
          : {
              ...po,
              status: 'cancelled',
              expectedSub: 'cancelled',
              cancelReason: `Cancelled · ${reason}`,
              cancelNote: 'Order cancelled and supplier notified. No remaining goods expected.',
              timelineDates: { ...po.timelineDates, cancelled: `${nowLabel()} · Claire N.` },
              activity: [
                {
                  id: `poa-${++uid}`,
                  kind: 'reject',
                  title: `Cancelled · ${reason}`,
                  meta: `${nowLabel()} · Claire N.`,
                },
                ...po.activity,
              ],
            },
      ),
    )
  }, [])

  const deletePO = useCallback((id: string) => {
    setPurchaseOrders((list) => list.filter((po) => po.id !== id))
  }, [])

  const receivePO = useCallback(
    (id: string, qtyByLineId: Record<string, number>, opts?: ReceivePOOpts) => {
      const target = posRef.current.find((p) => p.id === id)
      const grnRef = `GRN-00${95 + (++uid % 89)}`
      if (!target) return { grnRef, totalReceivedNow: 0, status: 'received' as POStatus }

      const updatedLines = target.lines.map((l) => {
        const inc = Math.max(0, qtyByLineId[l.id] ?? 0)
        const batchMeta = opts?.batchesByLineId?.[l.id]
        return {
          ...l,
          received: Math.min(l.ordered, l.received + inc),
          batch: batchMeta?.batch ?? l.batch,
          expiry: batchMeta?.expiry ?? l.expiry,
        }
      })

      const totalReceivedNow = Object.values(qtyByLineId).reduce((s, n) => s + Math.max(0, n), 0)
      const totalOrdered = updatedLines.reduce((s, l) => s + l.ordered, 0)
      const totalReceivedAll = updatedLines.reduce((s, l) => s + l.received, 0)
      const allDone = totalReceivedAll >= totalOrdered || Boolean(opts?.closeRemaining)
      const nextStatus: POStatus = allDone ? 'received' : 'partially_received'
      const whShort = target.shipToWarehouse.replace(/\s+warehouse.*$/i, '').trim() as WarehouseName
      const shortUnits = Math.max(0, totalOrdered - totalReceivedAll)
      const claimRef = opts?.closeRemaining && shortUnits > 0 ? `CLM-00${42 + (uid % 50)}` : target.claimRef

      setPurchaseOrders((list) =>
        list.map((po) =>
          po.id !== id
            ? po
            : {
                ...po,
                status: nextStatus,
                unitsReceivedDisplay: Math.min(po.unitsOrderedDisplay, po.unitsReceivedDisplay + totalReceivedNow),
                claimRef,
                lines: updatedLines,
                timelineDates: {
                  ...po.timelineDates,
                  partiallyReceived: nowLabel(),
                  received: nextStatus === 'received' ? nowLabel() : po.timelineDates.received,
                },
                documents: [
                  { id: `pod-${++uid}`, name: `${grnRef}.pdf`, meta: `Received ${nowLabel()}${opts?.deliveryNote ? ` · ${opts.deliveryNote}` : ''}` },
                  ...po.documents,
                ],
                activity: [
                  {
                    id: `poa-${++uid}`,
                    kind: 'receive',
                    title: `${grnRef} · ${totalReceivedNow} units received`,
                    meta: `${nowLabel()} · Claire N.`,
                  },
                  ...po.activity,
                ],
              },
        ),
      )

      if (totalReceivedNow > 0) {
        setProducts((list) =>
          list.map((p) => {
            const matchedInc = target.lines.reduce((acc, l) => {
              if (l.productId === p.id || l.sku.startsWith(p.sku.slice(0, 10))) {
                return acc + Math.max(0, qtyByLineId[l.id] ?? 0)
              }
              return acc
            }, 0)
            if (matchedInc <= 0) return p
            let added = false
            const nextLocs = p.locations.map((loc) => {
              if (!added && loc.warehouse === whShort) {
                added = true
                return { ...loc, qty: loc.qty + matchedInc }
              }
              return loc
            })
            if (!added) {
              nextLocs.push({
                id: `${p.id}-po-${++uid}`,
                warehouse: whShort,
                zone: 'Zone A',
                bin: 'A-03',
                batch: `PO-${target.ref}`,
                expiry: '2027-10-14',
                qty: matchedInc,
                max: Math.max(120, Math.round(p.max * 0.4)),
                reserved: 0,
              })
            }
            const mov: ProductMovement = {
              id: `m-${++uid}`,
              date: nowLabel(),
              type: 'receive',
              title: `Received ${target.ref} from ${target.supplierName}`,
              ref: grnRef,
              location: `${whShort} Warehouse · Staging`,
              user: 'Claire N.',
              qty: matchedInc,
              balance: p.onHand + matchedInc,
            }
            return {
              ...p,
              onHand: p.onHand + matchedInc,
              incoming: Math.max(0, p.incoming - matchedInc),
              locations: nextLocs,
              movements: [mov, ...p.movements],
              updatedAt: 'updated just now',
            }
          }),
        )

        setActivities((list) =>
          [
            {
              id: `a-${++uid}`,
              kind: 'inbound' as const,
              title: `${grnRef} (${target.ref}) received`,
              meta: `${target.supplierName} → ${whShort} · ${totalReceivedNow} units · Claire N.`,
              value: totalReceivedNow,
            },
            ...list,
          ].slice(0, 5),
        )
      }

      return { grnRef, totalReceivedNow, status: nextStatus }
    },
    [],
  )

  const updateReorderQty = useCallback((id: string, qty: number) => {
    setReorderSuggestions((prev) => prev.map((it) => (it.id === id ? { ...it, suggestedQty: Math.max(1, qty) } : it)))
  }, [])

  const removeReorderItems = useCallback((ids: string[]) => {
    const drop = new Set(ids)
    setReorderSuggestions((prev) => prev.filter((it) => !drop.has(it.id)))
  }, [])

  const addSavedReport = useCallback((r: Omit<SavedReportRecord, 'id'>) => {
    setSavedReports((prev) => [{ ...r, id: `rep-${++uid}` }, ...prev])
  }, [])

  const updateWorkspaceSettings = useCallback((patch: Partial<WorkspaceSettings>) => {
    setWorkspaceSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const updateMemberRole = useCallback((id: string, role: TeamRole) => {
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)))
  }, [])

  const inviteTeamMembers = useCallback((emails: string[], role: TeamRole, warehousesLabel: string) => {
    const next: TeamMember[] = emails.map((email) => {
      const local = email.split('@')[0] || 'member'
      const prettyName = local
        .split(/[._-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
      return {
        id: `u-${++uid}`,
        name: prettyName || email,
        email,
        role,
        warehouses: warehousesLabel,
        lastActive: '—',
        status: 'Invited',
      }
    })
    setTeamMembers((prev) => [...next, ...prev])
  }, [])

  const toggleIntegration = useCallback((id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              connected: !item.connected,
              hasSyncIssue: false,
              meta: !item.connected ? 'Connected just now' : 'Not connected',
            }
          : item,
      ),
    )
  }, [])

  const markIntegrationSynced = useCallback((id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, connected: true, hasSyncIssue: false, meta: 'Synced just now' } : item,
      ),
    )
  }, [])

  const toggleNotificationChannel = useCallback((id: string, channel: 'inApp' | 'email' | 'whatsapp' | 'slack') => {
    setNotificationMatrix((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [channel]: !row[channel] } : row)),
    )
  }, [])

  const value = useMemo(
    () => ({
      products,
      activities,
      warehouses,
      transfers,
      suppliers,
      purchaseOrders,
      adjustStock,
      addProduct,
      updateProduct,
      archiveProducts,
      transferStock,
      setPreferredSupplier,
      addActivity,
      addWarehouse,
      updateWarehouse,
      toggleBinHold,
      createTransfer,
      updateTransferStatus,
      receiveTransfer,
      resolveDiscrepancy,
      addSupplier,
      updateSupplierPrice,
      createPO,
      submitPO,
      approvePO,
      rejectPO,
      requestPOChanges,
      cancelPO,
      deletePO,
      receivePO,
      reorderSuggestions,
      updateReorderQty,
      removeReorderItems,
      savedReports,
      addSavedReport,
      workspaceSettings,
      updateWorkspaceSettings,
      teamMembers,
      updateMemberRole,
      inviteTeamMembers,
      integrations,
      toggleIntegration,
      markIntegrationSynced,
      notificationMatrix,
      toggleNotificationChannel,
      reordered,
      toggleReorder,
      lastPublishedId,
      clearLastPublished,
      toast,
      showToast,
      dismissToast,
    }),
    [
      products,
      activities,
      warehouses,
      transfers,
      suppliers,
      purchaseOrders,
      adjustStock,
      addProduct,
      updateProduct,
      archiveProducts,
      transferStock,
      setPreferredSupplier,
      addActivity,
      addWarehouse,
      updateWarehouse,
      toggleBinHold,
      createTransfer,
      updateTransferStatus,
      receiveTransfer,
      resolveDiscrepancy,
      addSupplier,
      updateSupplierPrice,
      createPO,
      submitPO,
      approvePO,
      rejectPO,
      requestPOChanges,
      cancelPO,
      deletePO,
      receivePO,
      reorderSuggestions,
      updateReorderQty,
      removeReorderItems,
      savedReports,
      addSavedReport,
      workspaceSettings,
      updateWorkspaceSettings,
      teamMembers,
      updateMemberRole,
      inviteTeamMembers,
      integrations,
      toggleIntegration,
      markIntegrationSynced,
      notificationMatrix,
      toggleNotificationChannel,
      reordered,
      toggleReorder,
      lastPublishedId,
      clearLastPublished,
      toast,
      showToast,
      dismissToast,
    ],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside <StoreProvider>')
  return s
}
