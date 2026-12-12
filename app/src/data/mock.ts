import { icons } from '../lib/assets'
import { initialTeamMembers } from './phase6'
import { TODAY, addDays, monthAxis, monthToDate, quarterLabel, rd } from '../lib/dates'

/** Default demo account. Name, email and role come from the same team record shown in Settings › Users & roles. */
const me = initialTeamMembers.find((m) => m.id === 'u-1')!
export const user = { name: me.name, first: me.name.split(' ')[0], initials: 'CN', role: me.role as string, email: me.email }

export type WarehouseKey = 'All' | 'Jakarta' | 'Surabaya' | 'Semarang' | 'Bandung' | 'Medan'

/** Share of total stock per warehouse — drives the Warehouse filter. */
export const warehouses: { key: WarehouseKey; share: number; seed: number }[] = [
  { key: 'All', share: 1, seed: 0 },
  { key: 'Jakarta', share: 0.31, seed: 1 },
  { key: 'Surabaya', share: 0.24, seed: 2 },
  { key: 'Semarang', share: 0.19, seed: 3 },
  { key: 'Bandung', share: 0.15, seed: 4 },
  { key: 'Medan', share: 0.11, seed: 5 },
]

export const periods = [monthToDate(), 'Last 7 days', 'Last 30 days', quarterLabel(), 'Year to date']

export const kpis = {
  stockValue: 2.48e9,
  stockValueDelta: 7.4,
  activeSkus: 1248,
  activeSkusDelta: 4,
  belowReorder: 14,
  belowReorderDelta: -22,
}

export type Series = 'onhand' | 'inbound' | 'outbound'
export const seriesTotals: Record<Series, { value: number; caption: string; delta: number }> = {
  onhand: { value: 32480, caption: 'Units on hand', delta: 6 },
  inbound: { value: 4820, caption: 'Units received', delta: 12 },
  outbound: { value: 3960, caption: 'Units shipped', delta: -3 },
}

/** Bar heights (px of a 240px plot) exactly as drawn in the Figma hero chart. */
export const barHeights = [
  48, 124, 158, 82, 116, 150, 74, 108, 184, 108, 142, 66, 100, 134, 58, 134, 168, 92, 126, 160, 84, 118, 84, 118, 152, 76,
  110, 144, 68, 144, 178, 102, 136, 60, 94, 128, 94, 128, 162, 86, 120, 154, 78, 154, 78, 112, 146, 70, 104, 138, 104, 138,
  172, 96, 130, 54, 88, 164, 88, 122, 156, 80, 114, 148, 114, 148, 72, 106, 140, 64, 98, 174, 98, 132, 166, 90, 124, 48,
  124, 158, 82, 116, 150, 74, 108, 184, 156, 190, 114, 148, 182, 106, 182, 216, 140, 174, 208, 132, 166, 132, 166, 200,
  124, 158, 192, 116, 192, 178, 102, 136, 60, 94, 128, 94, 128, 162, 86, 120, 154, 78, 154, 78, 112, 146, 70, 104, 138,
  104, 138, 172, 96, 130,
]

/** Ten months ending with the current month. */
export const axisMonths = monthAxis(10)

/** Range presets → width of the brush selection (fraction of the timeline). */
export const ranges = [
  { key: '1W', width: 0.045 },
  { key: '1M', width: 0.1585 },
  { key: '3M', width: 0.3 },
  { key: '6M', width: 0.52 },
  { key: '1Y', width: 0.82 },
  { key: 'MAX', width: 1 },
] as const
export type RangeKey = (typeof ranges)[number]['key']

export type StockStatus = 'in' | 'low' | 'out'

export type Product = {
  id: string
  name: string
  sku: string
  warehouse: string
  zone: string
  unit: string
  onHand: number
  max: number
  rop: number
  suggest: number
}

export const lowStock: Product[] = [
  { id: 'p1', name: 'Stretch Film 500mm', sku: 'SKU-SF-500-014', warehouse: 'Surabaya', zone: 'Zone A-03', unit: 'rolls', onHand: 84, max: 480, rop: 120, suggest: 200 },
  { id: 'p2', name: 'Hand Truck Foldable', sku: 'SKU-HT-FD-022', warehouse: 'Jakarta', zone: 'Zone C-11', unit: 'units', onHand: 0, max: 160, rop: 40, suggest: 80 },
  { id: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', warehouse: 'Medan', zone: 'Zone B-02', unit: 'rolls', onHand: 18, max: 240, rop: 60, suggest: 120 },
  { id: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', warehouse: 'Semarang', zone: 'Zone A-07', unit: 'pcs', onHand: 96, max: 600, rop: 150, suggest: 300 },
  { id: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', warehouse: 'Bandung', zone: 'Zone D-01', unit: 'pcs', onHand: 6, max: 96, rop: 24, suggest: 120 },
]

export const statusOf = (p: Product): StockStatus => (p.onHand <= 0 ? 'out' : p.onHand <= p.rop ? 'low' : 'in')

export type ActivityKind = 'inbound' | 'transfer' | 'outbound' | 'count' | 'return'
export type Activity = {
  id: string
  kind: ActivityKind
  title: string
  meta: string
  value: number
  transferId?: string
}

export const activityStyle: Record<ActivityKind, { bg: string; icon: string }> = {
  inbound: { bg: 'bg-brand-subtle', icon: icons.actImport },
  transfer: { bg: 'bg-info-bg', icon: icons.actArrowRightUp },
  outbound: { bg: 'bg-err-bg', icon: icons.actExport },
  count: { bg: 'bg-canvas', icon: icons.actPen },
  return: { bg: 'bg-warn-bg', icon: icons.actRefresh },
}

export const activities: Activity[] = [
  { id: 'a1', kind: 'inbound', title: 'GRN-0093 received', meta: 'PT Sinar Logistik · 60 units · 08:40', value: 60 },
  { id: 'a2', kind: 'transfer', title: 'TR-0182 shipped', meta: 'Surabaya → Semarang · 09:10', value: -24, transferId: 'TR-0182' },
  { id: 'a3', kind: 'outbound', title: 'SO-2215 picked', meta: 'Semarang Warehouse · 48 cartons · 11:02', value: -48 },
  { id: 'a4', kind: 'count', title: 'Cycle count Zone A', meta: 'Surabaya Warehouse · Dewi K. · 12:15', value: -4 },
  { id: 'a5', kind: 'return', title: 'RT-0062 returned', meta: 'Toko Maju · 6 pcs · 13:30', value: 6 },
]

export const movements = [
  { id: 'm1', name: 'Carton Box 40×30', sku: 'SKU-CB-4030-001', type: 'Inbound', qty: 240, when: 'Today · 08:40' },
  { id: 'm2', name: 'Stretch Film 500mm', sku: 'SKU-SF-500-014', type: 'Transfer', qty: -24, when: 'Today · 09:10' },
  { id: 'm3', name: 'Bubble Wrap 1m', sku: 'SKU-BW-1M-008', type: 'Outbound', qty: -48, when: 'Today · 11:02' },
  { id: 'm4', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', type: 'Count', qty: -4, when: 'Today · 12:15' },
]

export const pendingPOs = [
  { id: 'PO-0418', supplier: 'PT Sinar Logistik', items: 6, total: 'IDR 18.4M', eta: `${rd(2)}` },
  { id: 'PO-0421', supplier: 'CV Kemasan Prima', items: 3, total: 'IDR 7.9M', eta: `${rd(5)}` },
  { id: 'PO-0423', supplier: 'PT Alat Gudang', items: 2, total: 'IDR 12.1M', eta: `${rd(8)}` },
]

export const insights = {
  alerts: { out: 3, below: 6, expiring: 27, ticks: Array.from({ length: 7 }, (_, i) => {
      const d = addDays(TODAY, i - 6)
      return i === 0 ? `${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()}` : String(d.getDate())
    }) },
  flow: { inbound: 4820, inboundPct: 55, outbound: 3960, outboundPct: 45 },
  capacity: { pct: 68, highest: 'Semarang 92%', lowest: 'Bandung 28%' },
  reorder: { count: 9, urgent: 3, coverage: 84 },
}

export const transferDetail = {
  id: 'TR-0182',
  status: 'In transit',
  from: 'Semarang',
  to: 'Surabaya',
  summary: `128 units · 12 items · ETA ${rd(0)}, 14:00`,
  stages: [
    { label: 'Requested', when: `${rd(-2)} · 08:12`, icon: icons.stageClipboard, done: true },
    { label: 'Shipped', when: `${rd(-2)} · 09:10`, icon: icons.stageDelivery, done: true },
    { label: 'Arriving', when: `${rd(0)} · 14:00`, icon: icons.stageHome, done: false },
  ],
  feed: [
    { id: 'f1', initials: 'BS', name: 'Budi Santoso', when: `${rd(-2)}, 09:10`, text: 'Loaded 12 pallets, truck B 9123 KD departed Semarang.', liked: true, tint: true },
    { id: 'f2', initials: 'DK', name: 'Dewi Kartika', when: `${rd(-2)}, 14:22`, text: '2 cartons of carton box flagged as damaged at checkpoint.', liked: false, tint: false },
    { id: 'f3', initials: 'RA', name: 'Rina Anggraini', when: `${rd(-1)}, 08:05`, text: 'Receiving team at Surabaya is ready. Bin A-03 reserved.', liked: true, tint: false },
  ],
  documents: [
    { id: 'd1', name: 'Delivery note DN-0182.pdf', meta: '240 KB · Budi Santoso' },
    { id: 'd2', name: 'Packing list TR-0182.pdf', meta: '128 KB · Budi Santoso' },
  ],
}

export const adjustReasons = ['Cycle count', 'Damaged', 'Returned', 'Found', 'Other'] as const
