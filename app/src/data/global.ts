import { g } from '../lib/globalAssets'
import { rd } from '../lib/dates'

/* ── Command palette ─────────────────────────────────────────────── */

export type PaletteAction =
  | { type: 'nav'; to: string }
  | { type: 'scan' }
  | { type: 'adjust'; productId?: string }
  | { type: 'transfer' }

export type PaletteItem = {
  id: string
  title: string
  subtitle?: string
  icon: string
  /** White version used on the highlighted dark circle (falls back to a CSS invert of `icon`). */
  iconActive?: string
  keys?: string[]
  meta?: string
  tag?: { label: string; tone: 'warn' | 'err' | 'neutral' }
  action: PaletteAction
  /** Extra words that should match a search. */
  keywords?: string
}

export const suggested: PaletteItem[] = [
  { id: 's-add', title: 'Add product', icon: g.cpAddWhite, keys: ['N', 'P'], action: { type: 'nav', to: '/inventory' } },
  { id: 's-transfer', title: 'New transfer', icon: g.cpTransfer, keys: ['N', 'T'], action: { type: 'nav', to: '/transfers' } },
  { id: 's-po', title: 'Create purchase order', icon: g.cpBillList, keys: ['N', 'O'], action: { type: 'nav', to: '/purchase-orders/new' } },
  { id: 's-scan', title: 'Scan barcode', icon: g.cpBarcode, keys: ['S'], action: { type: 'scan' } },
]

export const recent: PaletteItem[] = [
  { id: 'r-sf', title: 'Stretch Film 500mm', subtitle: 'SKU-SF-500-014 · Product', icon: g.cpBox, iconActive: g.cpBoxWhite, meta: '2 h ago', action: { type: 'adjust', productId: 'p1' } },
  { id: 'r-po', title: 'PO-2207', subtitle: 'PT Sinar Logistik · Purchase order', icon: g.cpBillList, meta: 'Yesterday', action: { type: 'nav', to: '/purchase-orders/po-2207' } },
]

export const jumpTo: PaletteItem[] = [
  { id: 'j-wh', title: 'Warehouses', icon: g.cpWarehouse, keys: ['G', 'W'], action: { type: 'nav', to: '/warehouses' } },
  { id: 'j-fc', title: 'Demand forecast', icon: g.cpGraphUp, keys: ['G', 'F'], action: { type: 'nav', to: '/analytics' } },
]

/** Searchable records (the Figma "· Results" state searches for "stretch"). */
export const catalog: { products: PaletteItem[]; orders: PaletteItem[]; transfers: PaletteItem[] } = {
  products: [
    { id: 'c-p1', title: 'Stretch Film 500mm · 23µm', subtitle: 'SKU-SF-500-014 · 84 rolls · Low stock', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Low stock', tone: 'warn' }, action: { type: 'adjust', productId: 'p1' } },
    { id: 'c-p1b', title: 'Stretch Film 500mm · 17µm', subtitle: 'SKU-SF-500-013 · 0 rolls', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Out of stock', tone: 'err' }, action: { type: 'nav', to: '/inventory' } },
    { id: 'c-p1c', title: 'Stretch Film 300mm · 23µm', subtitle: 'SKU-SF-300-012 · 96 rolls', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'In stock', tone: 'neutral' }, action: { type: 'nav', to: '/inventory' } },
    { id: 'c-p1d', title: 'Stretch Film Pre-stretch 450mm', subtitle: 'SKU-SF-450-021 · 212 rolls', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'In stock', tone: 'neutral' }, action: { type: 'nav', to: '/inventory' } },
    { id: 'c-p2', title: 'Hand Truck Foldable', subtitle: 'SKU-HT-FD-022 · 0 units', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Out of stock', tone: 'err' }, action: { type: 'adjust', productId: 'p2' } },
    { id: 'c-p3', title: 'Packing Tape 48mm', subtitle: 'SKU-PT-48-017 · 18 rolls · Low stock', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Low stock', tone: 'warn' }, action: { type: 'adjust', productId: 'p3' } },
    { id: 'c-p4', title: 'Film Dispenser Handle', subtitle: 'SKU-FD-HD-002 · 96 pcs · Low stock', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Low stock', tone: 'warn' }, action: { type: 'adjust', productId: 'p4' } },
    { id: 'c-p5', title: 'Pallet Wrap Cutter', subtitle: 'SKU-PW-CT-009 · 6 pcs · Low stock', icon: g.cpBox, iconActive: g.cpBoxWhite, tag: { label: 'Low stock', tone: 'warn' }, action: { type: 'adjust', productId: 'p5' } },
  ],
  orders: [
    { id: 'c-po2207', title: 'PO-2207', subtitle: 'Stretch Film 500mm × 48 · partially received', icon: g.cpBillList, meta: 'IDR 18.4M', action: { type: 'nav', to: '/purchase-orders' } },
    { id: 'c-po2214', title: 'PO-2214', subtitle: 'Packing Tape 48mm × 120 · awaiting approval', icon: g.cpBillList, meta: 'IDR 12.1M', keywords: 'kemasan jaya tape', action: { type: 'nav', to: '/purchase-orders' } },
  ],
  transfers: [
    { id: 'c-tr0182', title: 'TR-0182', subtitle: 'Surabaya → Semarang · Stretch Film × 24 · in transit', icon: g.cpDelivery, meta: 'ETA 14:00', action: { type: 'transfer' } },
  ],
}

/* ── Notifications ───────────────────────────────────────────────── */

export type NoticeKind = 'approval' | 'alert' | 'transfer' | 'inbound' | 'team'
export type Notice = {
  id: string
  kind: NoticeKind
  group: 'Today' | 'Yesterday' | 'Earlier'
  title: string
  text: string
  when: string
  unread: boolean
  action?: 'approve' | 'create-po'
}

export const noticeStyle: Record<NoticeKind, { bg: string; icon: string; tab: 'alerts' | 'approvals' | null }> = {
  approval: { bg: 'bg-warn-bg', icon: g.ntShieldCheck, tab: 'approvals' },
  alert: { bg: 'bg-err-bg', icon: g.ntDanger, tab: 'alerts' },
  transfer: { bg: 'bg-info-bg', icon: g.ntDelivery, tab: 'alerts' },
  inbound: { bg: 'bg-brand-subtle', icon: g.ntImport, tab: null },
  team: { bg: 'bg-canvas', icon: g.ntUsers, tab: null },
}

export const notices: Notice[] = [
  { id: 'n1', kind: 'approval', group: 'Today', title: 'PO-2214 needs your approval', text: 'PT Kemasan Jaya · IDR 12.1M · requested by Andi R.', when: '10 min ago', unread: true, action: 'approve' },
  { id: 'n2', kind: 'alert', group: 'Today', title: `Stretch Film 500mm will stock out ${rd(7)}`, text: '84 rolls left · 7 days of cover in Surabaya', when: '1 h ago', unread: true, action: 'create-po' },
  { id: 'n3', kind: 'transfer', group: 'Today', title: 'TR-0182 is 102 km from Semarang', text: 'ETA 14:00 · Dock 2', when: '2 h ago', unread: true },
  { id: 'n4', kind: 'inbound', group: 'Yesterday', title: 'GRN-0093 received at Semarang', text: '60 of 128 units · 4 short', when: 'Yesterday, 16:40', unread: false },
  { id: 'n5', kind: 'team', group: 'Yesterday', title: 'Siti Rahma joined Stokara', text: 'Staff · Surabaya Warehouse', when: 'Yesterday, 09:12', unread: false },
  { id: 'n6', kind: 'approval', group: 'Earlier', title: 'PO-2211 needs your approval', text: 'CV Plastindo · IDR 4.8M · requested by Dewi K.', when: `${rd(-4)}, 11:05`, unread: true, action: 'approve' },
  { id: 'n7', kind: 'alert', group: 'Earlier', title: 'Packing Tape 48mm dropped below ROP', text: '18 rolls left · ROP 60 in Medan', when: `${rd(-5)}, 15:20`, unread: true },
  { id: 'n8', kind: 'team', group: 'Earlier', title: 'Weekly stock report is ready', text: 'Reports · Week 42', when: `${rd(-5)}, 07:00`, unread: false },
]
