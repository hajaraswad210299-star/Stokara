import { rd } from '../lib/dates'
export type POStatus =
  | 'draft'
  | 'awaiting_approval'
  | 'approved'
  | 'partially_received'
  | 'received'
  | 'rejected'
  | 'cancelled'

export type POLine = {
  id: string
  productId?: string
  name: string
  sku: string
  unit: string
  unitCost: number
  ordered: number
  received: number
  batch?: string
  expiry?: string
}

export type PODoc = {
  id: string
  name: string
  meta: string
}

export type POActivity = {
  id: string
  kind: 'receive' | 'shipped' | 'approve' | 'reject' | 'note'
  title: string
  meta: string
}

export type PurchaseOrderRecord = {
  id: string
  ref: string
  supplierId: string
  supplierName: string
  shipToWarehouse: string
  shipToDock: string
  status: POStatus
  createdDate: string
  createdBy: string
  requestedBy: string
  expectedDate: string
  expectedSub: string
  late?: boolean
  paymentTerms: string
  dueDateLabel: string
  referenceNote?: string
  note?: string
  itemsCountDisplay: number
  unitsOrderedDisplay: number
  unitsReceivedDisplay: number
  subtotalOverride?: number
  vatOverride?: number
  totalOverride?: number
  rejectReason?: string
  rejectComment?: string
  cancelReason?: string
  cancelNote?: string
  claimRef?: string
  lines: POLine[]
  documents: PODoc[]
  activity: POActivity[]
  timelineDates: {
    created?: string
    approved?: string
    sent?: string
    partiallyReceived?: string
    received?: string
    closed?: string
    rejected?: string
    cancelled?: string
  }
}

const po2207Lines: POLine[] = [
  { id: 'pl-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 48, received: 24, batch: 'B-2410-05', expiry: `${rd(357, { year: true })}` },
  { id: 'pl-2', productId: 'p1', name: 'Stretch Film 300mm · 23µm', sku: 'SKU-SF-300-012', unit: 'roll', unitCost: 33500, ordered: 36, received: 36, batch: 'B-2410-04', expiry: `${rd(357, { year: true })}` },
  { id: 'pl-3', productId: 'p6', name: 'Carton Box 40×30×30', sku: 'SKU-CB-403-108', unit: 'pcs', unitCost: 6800, ordered: 40, received: 0, batch: 'B-2410-08', expiry: `${rd(343, { year: true })}` },
  { id: 'pl-4', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-020', unit: 'roll', unitCost: 11500, ordered: 4, received: 0, batch: 'B-2410-09', expiry: `${rd(343, { year: true })}` },
]

export function calcPoSubtotal(po: PurchaseOrderRecord): number {
  if (po.subtotalOverride !== undefined) return po.subtotalOverride
  return po.lines.reduce((s, l) => s + l.ordered * l.unitCost, 0)
}

export function calcPoVat(po: PurchaseOrderRecord): number {
  if (po.vatOverride !== undefined) return po.vatOverride
  return Math.round(calcPoSubtotal(po) * 0.11)
}

/** Statuses that count as an open order everywhere (list tabs, KPIs, supplier totals). */
export const OPEN_PO_STATUSES: readonly POStatus[] = ['draft', 'awaiting_approval', 'approved', 'partially_received']

export function calcPoTotal(po: PurchaseOrderRecord): number {
  if (po.totalOverride !== undefined) return po.totalOverride
  return calcPoSubtotal(po) + calcPoVat(po)
}

export const initialPurchaseOrders: PurchaseOrderRecord[] = [
  {
    id: 'po-2207',
    ref: 'PO-2207',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Semarang',
    shipToDock: 'Semarang Warehouse · Dock 2',
    status: 'partially_received',
    createdDate: `Created ${rd(-4)}`,
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: `${rd(2)}`,
    expectedSub: 'in 2 days',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(32)}`,
    itemsCountDisplay: 12,
    unitsOrderedDisplay: 128,
    unitsReceivedDisplay: 60,
    subtotalOverride: 16578000,
    vatOverride: 1823580,
    totalOverride: 18401580,
    lines: po2207Lines,
    documents: [
      { id: 'pd1', name: 'PO-2207.pdf', meta: `Sent ${rd(-4)} · 212 KB` },
      { id: 'pd2', name: 'GRN-0093.pdf', meta: `Partial receipt · ${rd(0)}` },
      { id: 'pd3', name: 'INV-SL-88412.pdf', meta: 'Supplier invoice · pending match' },
    ],
    activity: [
      { id: 'pa1', kind: 'receive', title: 'GRN-0093 · 60 units received', meta: `${rd(0)}, 08:40 · Budi S.` },
      { id: 'pa2', kind: 'shipped', title: 'Supplier shipped', meta: `${rd(-1)} · resi JNE 8812004` },
    ],
    timelineDates: {
      created: `${rd(-4)}, 09:20`,
      approved: `${rd(-4)}, 11:05`,
      sent: `${rd(-4)}, 11:06`,
      partiallyReceived: '60 of 128 units',
      received: `ETA ${rd(2)}`,
      closed: '—',
    },
  },
  {
    id: 'po-2214',
    ref: 'PO-2214',
    supplierId: 'sup-7',
    supplierName: 'PT Kemasan Jaya',
    shipToWarehouse: 'Medan',
    shipToDock: 'Medan Warehouse · Dock 1',
    status: 'awaiting_approval',
    createdDate: `Created ${rd(0)}`,
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: `${rd(8)}`,
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(38)}`,
    itemsCountDisplay: 8,
    unitsOrderedDisplay: 96,
    unitsReceivedDisplay: 0,
    totalOverride: 12100000,
    subtotalOverride: 10900900,
    vatOverride: 1199100,
    lines: [
      { id: 'p2214-1', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', unit: 'roll', unitCost: 14800, ordered: 120, received: 0 },
      { id: 'p2214-2', productId: 'p6', name: 'Carton Box 40×30×30', sku: 'SKU-CB-403-108', unit: 'pcs', unitCost: 7400, ordered: 640, received: 0 },
      { id: 'p2214-3', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 43000, ordered: 102, received: 0 },
    ],
    documents: [
      { id: 'pd4', name: 'Quotation-KJ-441.pdf', meta: `Uploaded ${rd(0)} · 184 KB` },
    ],
    activity: [
      { id: 'pa3', kind: 'approve', title: 'Submitted for Admin approval', meta: `${rd(0)}, 10:14 · Andi Rahman` },
    ],
    timelineDates: {
      created: `${rd(0)}, 10:14`,
      approved: 'You · Admin',
    },
  },
  {
    id: 'po-2211',
    ref: 'PO-2211',
    supplierId: 'sup-8',
    supplierName: 'CV Plastindo',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 2',
    status: 'awaiting_approval',
    createdDate: `Created ${rd(-1)}`,
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: `${rd(5)}`,
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(35)}`,
    itemsCountDisplay: 6,
    unitsOrderedDisplay: 72,
    unitsReceivedDisplay: 0,
    totalOverride: 4800000,
    subtotalOverride: 4324324,
    vatOverride: 475676,
    lines: [
      { id: 'p2211-1', productId: 'p9', name: 'Bubble Wrap 125cm Roll', sku: 'SKU-BW-125-008', unit: 'roll', unitCost: 112000, ordered: 24, received: 0 },
      { id: 'p2211-2', productId: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', unit: 'roll', unitCost: 84000, ordered: 20, received: 0 },
    ],
    documents: [
      { id: 'pd5', name: 'PO-2211-draft.pdf', meta: `${rd(-1)} · 142 KB` },
    ],
    activity: [
      { id: 'pa4', kind: 'approve', title: 'Submitted for approval', meta: `${rd(-1)}, 11:05 · Dewi Kartika` },
    ],
    timelineDates: {
      created: `${rd(-1)}, 11:05`,
      approved: 'You · Admin',
    },
  },
  {
    id: 'po-2198',
    ref: 'PO-2198',
    supplierId: 'sup-2',
    supplierName: 'CV Prima Packaging',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 1',
    status: 'approved',
    createdDate: `Created ${rd(-10)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(-2)}`,
    expectedSub: '2 days late',
    late: true,
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(28)}`,
    itemsCountDisplay: 3,
    unitsOrderedDisplay: 40,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2198-1', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', unit: 'roll', unitCost: 138000, ordered: 12, received: 0 },
      { id: 'p2198-2', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', unit: 'roll', unitCost: 32000, ordered: 28, received: 0 },
    ],
    documents: [{ id: 'pd6', name: 'PO-2198.pdf', meta: `Sent ${rd(-10)} · 190 KB` }],
    activity: [{ id: 'pa5', kind: 'shipped', title: 'Sent to CV Prima Packaging', meta: `${rd(-10)}, 14:20` }],
    timelineDates: { created: `${rd(-10)}, 13:10`, approved: `${rd(-10)}, 14:00`, sent: `${rd(-10)}, 14:20` },
  },
  {
    id: 'po-2209',
    ref: 'PO-2209',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'approved',
    createdDate: `Created ${rd(-3)}`,
    createdBy: 'Rina Anggraini',
    requestedBy: 'Rina Anggraini',
    expectedDate: `${rd(1)}`,
    expectedSub: 'tomorrow',
    paymentTerms: 'NET 15',
    dueDateLabel: `due ${rd(16)}`,
    itemsCountDisplay: 5,
    unitsOrderedDisplay: 48,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2209-1', productId: 'p8', name: 'Safety Helmet White ANSI', sku: 'SKU-SH-WH-019', unit: 'pcs', unitCost: 78000, ordered: 24, received: 0 },
      { id: 'p2209-2', productId: 'p15', name: 'Nitrile Cut-Resist Gloves L', sku: 'SKU-NG-0L-041', unit: 'pair', unitCost: 26500, ordered: 24, received: 0 },
    ],
    documents: [{ id: 'pd7', name: 'PO-2209.pdf', meta: `Sent ${rd(-3)} · 165 KB` }],
    activity: [{ id: 'pa6', kind: 'shipped', title: 'Confirmed by UD Safety First', meta: `${rd(-3)}, 16:00` }],
    timelineDates: { created: `${rd(-3)}, 09:40`, approved: `${rd(-3)}, 11:10`, sent: `${rd(-3)}, 11:15` },
  },
  {
    id: 'po-2216',
    ref: 'PO-2216',
    supplierId: 'sup-6',
    supplierName: 'CV Label Mandiri',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 2',
    status: 'draft',
    createdDate: `Created ${rd(0)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(3)}`,
    expectedSub: 'draft',
    paymentTerms: 'NET 15',
    dueDateLabel: `due ${rd(18)}`,
    itemsCountDisplay: 4,
    unitsOrderedDisplay: 128,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2216-1', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', unit: 'roll', unitCost: 31000, ordered: 40, received: 0 },
      { id: 'p2216-2', productId: 'p19', name: 'Thermal Ribbon Wax 110×300', sku: 'SKU-TR-110-029', unit: 'roll', unitCost: 48000, ordered: 8, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa7', kind: 'note', title: 'Draft created', meta: `${rd(0)}, 15:02 · Claire Nakamura` }],
    timelineDates: { created: `${rd(0)}, 15:02` },
  },
  {
    id: 'po-2190',
    ref: 'PO-2190',
    supplierId: 'sup-3',
    supplierName: 'PT Baja Hidrolik Nusantara',
    shipToWarehouse: 'Semarang',
    shipToDock: 'Semarang Warehouse · Dock 1',
    status: 'received',
    createdDate: `Created ${rd(-14)}`,
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: `${rd(-3)}`,
    expectedSub: 'received',
    paymentTerms: 'NET 45',
    dueDateLabel: `due ${rd(42)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 10,
    unitsReceivedDisplay: 10,
    lines: [
      { id: 'p2190-1', productId: 'p7', name: 'Euro Pallet 1200×800', sku: 'SKU-EP-120-003', unit: 'unit', unitCost: 215000, ordered: 10, received: 10 },
    ],
    documents: [{ id: 'pd8', name: 'GRN-0084.pdf', meta: `Full receipt · ${rd(-4)}` }],
    activity: [{ id: 'pa8', kind: 'receive', title: 'GRN-0084 · 10 units received', meta: `${rd(-4)}, 13:15 · Budi S.` }],
    timelineDates: { created: `${rd(-14)}, 08:30`, approved: `${rd(-14)}, 10:15`, sent: `${rd(-14)}, 10:20`, partiallyReceived: `${rd(-4)}, 13:15`, received: `${rd(-4)}, 13:15` },
  },
  {
    id: 'po-2185',
    ref: 'PO-2185',
    supplierId: 'sup-5',
    supplierName: 'PT Energi Forklift',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 3',
    status: 'cancelled',
    createdDate: `Created ${rd(-17)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(-5)}`,
    expectedSub: 'cancelled',
    paymentTerms: 'NET 30',
    dueDateLabel: '—',
    itemsCountDisplay: 1,
    unitsOrderedDisplay: 4,
    unitsReceivedDisplay: 0,
    totalOverride: 24500000,
    subtotalOverride: 22072072,
    vatOverride: 2427928,
    cancelReason: 'Cancelled · supplier out of stock',
    cancelNote: 'Forklift Battery 48V unavailable until December. No goods were received.',
    lines: [
      { id: 'p2185-1', productId: 'p10', name: 'Electric Pallet Jack Battery', sku: 'SKU-PJ-BAT-004', unit: 'unit', unitCost: 4850000, ordered: 4, received: 0 },
    ],
    documents: [{ id: 'pd9', name: 'PO-2185.pdf', meta: `Sent ${rd(-17)} · 178 KB` }],
    activity: [{ id: 'pa9', kind: 'reject', title: 'Cancelled · supplier out of stock', meta: `${rd(-3)} · Claire N.` }],
    timelineDates: { created: `${rd(-17)}, 13:22`, approved: `${rd(-17)}, 15:00`, sent: `${rd(-17)}, 15:02`, cancelled: `${rd(-3)} · Claire N.` },
  },
  {
    id: 'po-2212',
    ref: 'PO-2212',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 1',
    status: 'approved',
    createdDate: `Created ${rd(-1)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(5)}`,
    expectedSub: 'in 5 days',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(35)}`,
    itemsCountDisplay: 6,
    unitsOrderedDisplay: 72,
    unitsReceivedDisplay: 0,
    totalOverride: 6200000,
    lines: [
      { id: 'p2212-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 48, received: 0 },
      { id: 'p2212-2', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', unit: 'pcs', unitCost: 64000, ordered: 24, received: 0 },
    ],
    documents: [{ id: 'pd10', name: 'PO-2212.pdf', meta: `Sent ${rd(-1)} · 198 KB` }],
    activity: [{ id: 'pa10', kind: 'shipped', title: 'Sent to PT Sinar Logistik', meta: `${rd(-1)}, 13:45` }],
    timelineDates: { created: `${rd(-1)}, 11:00`, approved: `${rd(-1)}, 13:40`, sent: `${rd(-1)}, 13:45` },
  },
  {
    id: 'po-2215',
    ref: 'PO-2215',
    supplierId: 'sup-9',
    supplierName: 'PT Karya Teknik',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 2',
    status: 'awaiting_approval',
    createdDate: `Created ${rd(0)}`,
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: `${rd(7)}`,
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(37)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 28,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2215-1', productId: 'p14', name: 'Hand Barcode Scanner BT', sku: 'SKU-HS-BT-006', unit: 'unit', unitCost: 920000, ordered: 12, received: 0 },
      { id: 'p2215-2', productId: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', unit: 'pcs', unitCost: 142000, ordered: 16, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa11', kind: 'approve', title: 'Awaiting Admin approval', meta: `${rd(0)}, 11:30 · Andi Rahman` }],
    timelineDates: { created: `${rd(0)}, 11:30`, approved: 'You · Admin' },
  },
  {
    id: 'po-2213',
    ref: 'PO-2213',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 2',
    status: 'partially_received',
    createdDate: `Created ${rd(-2)}`,
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: `${rd(3)}`,
    expectedSub: 'in 3 days',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(33)}`,
    itemsCountDisplay: 3,
    unitsOrderedDisplay: 120,
    unitsReceivedDisplay: 60,
    lines: [
      { id: 'p2213-1', productId: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', unit: 'roll', unitCost: 82000, ordered: 60, received: 60 },
      { id: 'p2213-2', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', unit: 'roll', unitCost: 134000, ordered: 60, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa12', kind: 'receive', title: 'GRN-0091 · 60 units received', meta: `${rd(-1)}, 15:10` }],
    timelineDates: { created: `${rd(-2)}, 09:00`, approved: `${rd(-2)}, 10:12`, sent: `${rd(-2)}, 10:20`, partiallyReceived: '60 of 120 units' },
  },
  {
    id: 'po-2210',
    ref: 'PO-2210',
    supplierId: 'sup-10',
    supplierName: 'UD Mitra Logam',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'draft',
    createdDate: `Created ${rd(-1)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(7)}`,
    expectedSub: 'draft',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(37)}`,
    itemsCountDisplay: 1,
    unitsOrderedDisplay: 40,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2210-1', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', unit: 'pcs', unitCost: 38000, ordered: 40, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa13', kind: 'note', title: 'Saved as draft', meta: `${rd(-1)}, 17:00` }],
    timelineDates: { created: `${rd(-1)}, 17:00` },
  },
  {
    id: 'po-2206',
    ref: 'PO-2206',
    supplierId: 'sup-3',
    supplierName: 'PT Baja Hidrolik Nusantara',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 1',
    status: 'approved',
    createdDate: `Created ${rd(-5)}`,
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: `${rd(6)}`,
    expectedSub: 'in 6 days',
    paymentTerms: 'NET 45',
    dueDateLabel: `due ${rd(51)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 16,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2206-1', productId: 'p2', name: 'Hand Truck Foldable', sku: 'SKU-HT-FD-022', unit: 'unit', unitCost: 685000, ordered: 12, received: 0 },
      { id: 'p2206-2', productId: 'p18', name: 'Hydraulic Floor Scale 2T', sku: 'SKU-FS-2T-002', unit: 'unit', unitCost: 6200000, ordered: 4, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa14', kind: 'shipped', title: 'Sent to supplier', meta: `${rd(-5)}, 16:40` }],
    timelineDates: { created: `${rd(-5)}, 14:15`, approved: `${rd(-5)}, 16:30`, sent: `${rd(-5)}, 16:40` },
  },
  {
    id: 'po-2204',
    ref: 'PO-2204',
    supplierId: 'sup-2',
    supplierName: 'CV Prima Packaging',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 1',
    status: 'rejected',
    createdDate: `Created ${rd(-6)}`,
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: `${rd(2)}`,
    expectedSub: 'rejected',
    paymentTerms: 'NET 30',
    dueDateLabel: '—',
    rejectReason: 'Price above contract',
    rejectComment: 'Carton Box quoted IDR 7,400 vs contract IDR 6,800. Revise the price or change supplier.',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 240,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2204-1', productId: 'p6', name: 'Corrugated Carton 40×30', sku: 'SKU-CC-403-021', unit: 'pcs', unitCost: 7400, ordered: 200, received: 0 },
      { id: 'p2204-2', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', unit: 'roll', unitCost: 14500, ordered: 40, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa15', kind: 'reject', title: 'Rejected · Price above contract', meta: `${rd(-6)}, 16:40 · Claire N.` }],
    timelineDates: { created: `${rd(-6)}, 10:14`, rejected: `${rd(-6)}, 16:40 · Claire N.` },
  },
  {
    id: 'po-2201',
    ref: 'PO-2201',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    shipToWarehouse: 'Medan',
    shipToDock: 'Medan Warehouse · Dock 2',
    status: 'received',
    createdDate: `Created ${rd(-8)}`,
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: `${rd(-4)}`,
    expectedSub: 'received',
    paymentTerms: 'NET 15',
    dueDateLabel: `due ${rd(11)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 36,
    unitsReceivedDisplay: 36,
    lines: [
      { id: 'p2201-1', productId: 'p12', name: 'Steel Toe Work Boots 42', sku: 'SKU-SB-042-015', unit: 'pair', unitCost: 345000, ordered: 12, received: 12 },
      { id: 'p2201-2', productId: 'p20', name: 'Hi-Vis Vest Reflective L', sku: 'SKU-HV-0L-033', unit: 'pcs', unitCost: 49000, ordered: 24, received: 24 },
    ],
    documents: [{ id: 'pd11', name: 'GRN-0089.pdf', meta: `Full receipt · ${rd(-4)}` }],
    activity: [{ id: 'pa16', kind: 'receive', title: 'GRN-0089 · 36 units received', meta: `${rd(-4)}, 10:20` }],
    timelineDates: { created: `${rd(-8)}, 09:00`, approved: `${rd(-8)}, 10:00`, sent: `${rd(-8)}, 10:05`, partiallyReceived: `${rd(-4)}, 10:20`, received: `${rd(-4)}, 10:20` },
  },
  {
    id: 'po-2196',
    ref: 'PO-2196',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 2',
    status: 'received',
    createdDate: `Created ${rd(-12)}`,
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: `${rd(-7)}`,
    expectedSub: 'received',
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(23)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 180,
    unitsReceivedDisplay: 180,
    lines: [
      { id: 'p2196-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 120, received: 120 },
      { id: 'p2196-2', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', unit: 'roll', unitCost: 11500, ordered: 60, received: 60 },
    ],
    documents: [],
    activity: [{ id: 'pa17', kind: 'receive', title: 'GRN-0081 · 180 units received', meta: `${rd(-7)}, 14:10` }],
    timelineDates: { created: `${rd(-12)}, 08:40`, approved: `${rd(-12)}, 09:30`, sent: `${rd(-12)}, 09:40`, partiallyReceived: `${rd(-7)}, 14:10`, received: `${rd(-7)}, 14:10` },
  },
  {
    id: 'po-2194',
    ref: 'PO-2194',
    supplierId: 'sup-6',
    supplierName: 'CV Label Mandiri',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'received',
    createdDate: `Created ${rd(-13)}`,
    createdBy: 'Rina Anggraini',
    requestedBy: 'Rina Anggraini',
    expectedDate: `${rd(-10)}`,
    expectedSub: 'received',
    paymentTerms: 'NET 15',
    dueDateLabel: `due ${rd(5)}`,
    itemsCountDisplay: 1,
    unitsOrderedDisplay: 100,
    unitsReceivedDisplay: 100,
    lines: [
      { id: 'p2194-1', productId: 'p17', name: 'Desiccant Silica Gel 50g', sku: 'SKU-SG-050-055', unit: 'pack', unitCost: 18500, ordered: 100, received: 100 },
    ],
    documents: [],
    activity: [{ id: 'pa18', kind: 'receive', title: 'GRN-0077 · 100 units received', meta: `${rd(-10)}, 11:05` }],
    timelineDates: { created: `${rd(-13)}, 10:15`, approved: `${rd(-13)}, 11:00`, sent: `${rd(-13)}, 11:05`, partiallyReceived: `${rd(-10)}, 11:05`, received: `${rd(-10)}, 11:05` },
  },
  {
    id: 'po-2191',
    ref: 'PO-2191',
    supplierId: 'sup-5',
    supplierName: 'PT Energi Forklift',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 3',
    status: 'partially_received',
    createdDate: `Created ${rd(-14)}`,
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: `${rd(-3)}`,
    expectedSub: '3 days late',
    late: true,
    paymentTerms: 'NET 30',
    dueDateLabel: `due ${rd(27)}`,
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 6,
    unitsReceivedDisplay: 2,
    lines: [
      { id: 'p2191-1', productId: 'p10', name: 'Electric Pallet Jack Battery', sku: 'SKU-PJ-BAT-004', unit: 'unit', unitCost: 4850000, ordered: 2, received: 2 },
      { id: 'p2191-2', productId: 'p21', name: 'Shrink Gun Propane Torch', sku: 'SKU-PT-SG-011', unit: 'unit', unitCost: 1420000, ordered: 4, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa19', kind: 'receive', title: 'GRN-0075 · 2 units received', meta: `${rd(-4)}, 09:50` }],
    timelineDates: { created: `${rd(-14)}, 14:20`, approved: `${rd(-14)}, 16:00`, sent: `${rd(-14)}, 16:10`, partiallyReceived: '2 of 6 units' },
  },
]
