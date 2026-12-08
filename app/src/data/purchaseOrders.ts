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
  { id: 'pl-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 48, received: 24, batch: 'B-2410-05', expiry: '14 Oct 2027' },
  { id: 'pl-2', productId: 'p1', name: 'Stretch Film 300mm · 23µm', sku: 'SKU-SF-300-012', unit: 'roll', unitCost: 33500, ordered: 36, received: 36, batch: 'B-2410-04', expiry: '14 Oct 2027' },
  { id: 'pl-3', productId: 'p6', name: 'Carton Box 40×30×30', sku: 'SKU-CB-403-108', unit: 'pcs', unitCost: 6800, ordered: 40, received: 0, batch: 'B-2410-08', expiry: '30 Sep 2027' },
  { id: 'pl-4', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-020', unit: 'roll', unitCost: 11500, ordered: 4, received: 0, batch: 'B-2410-09', expiry: '30 Sep 2027' },
]

export function calcPoSubtotal(po: PurchaseOrderRecord): number {
  if (po.subtotalOverride !== undefined) return po.subtotalOverride
  return po.lines.reduce((s, l) => s + l.ordered * l.unitCost, 0)
}

export function calcPoVat(po: PurchaseOrderRecord): number {
  if (po.vatOverride !== undefined) return po.vatOverride
  return Math.round(calcPoSubtotal(po) * 0.11)
}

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
    createdDate: 'Created 18 Oct',
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: '24 Oct',
    expectedSub: 'in 2 days',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 23 Nov',
    itemsCountDisplay: 12,
    unitsOrderedDisplay: 128,
    unitsReceivedDisplay: 60,
    subtotalOverride: 16578000,
    vatOverride: 1823580,
    totalOverride: 18401580,
    lines: po2207Lines,
    documents: [
      { id: 'pd1', name: 'PO-2207.pdf', meta: 'Sent 18 Oct · 212 KB' },
      { id: 'pd2', name: 'GRN-0093.pdf', meta: 'Partial receipt · 22 Oct' },
      { id: 'pd3', name: 'INV-SL-88412.pdf', meta: 'Supplier invoice · pending match' },
    ],
    activity: [
      { id: 'pa1', kind: 'receive', title: 'GRN-0093 · 60 units received', meta: '22 Oct, 08:40 · Budi S.' },
      { id: 'pa2', kind: 'shipped', title: 'Supplier shipped', meta: '21 Oct · resi JNE 8812004' },
    ],
    timelineDates: {
      created: '18 Oct, 09:20',
      approved: '18 Oct, 11:05',
      sent: '18 Oct, 11:06',
      partiallyReceived: '60 of 128 units',
      received: 'ETA 24 Oct',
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
    createdDate: 'Created 22 Oct',
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: '30 Oct',
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 29 Nov',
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
      { id: 'pd4', name: 'Quotation-KJ-441.pdf', meta: 'Uploaded 22 Oct · 184 KB' },
    ],
    activity: [
      { id: 'pa3', kind: 'approve', title: 'Submitted for Admin approval', meta: '22 Oct, 10:14 · Andi Rahman' },
    ],
    timelineDates: {
      created: '22 Oct, 10:14',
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
    createdDate: 'Created 21 Oct',
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: '27 Oct',
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 26 Nov',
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
      { id: 'pd5', name: 'PO-2211-draft.pdf', meta: '21 Oct · 142 KB' },
    ],
    activity: [
      { id: 'pa4', kind: 'approve', title: 'Submitted for approval', meta: '21 Oct, 11:05 · Dewi Kartika' },
    ],
    timelineDates: {
      created: '21 Oct, 11:05',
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
    createdDate: 'Created 12 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '20 Oct',
    expectedSub: '2 days late',
    late: true,
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 19 Nov',
    itemsCountDisplay: 3,
    unitsOrderedDisplay: 40,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2198-1', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', unit: 'roll', unitCost: 138000, ordered: 12, received: 0 },
      { id: 'p2198-2', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', unit: 'roll', unitCost: 32000, ordered: 28, received: 0 },
    ],
    documents: [{ id: 'pd6', name: 'PO-2198.pdf', meta: 'Sent 12 Oct · 190 KB' }],
    activity: [{ id: 'pa5', kind: 'shipped', title: 'Sent to CV Prima Packaging', meta: '12 Oct, 14:20' }],
    timelineDates: { created: '12 Oct, 13:10', approved: '12 Oct, 14:00', sent: '12 Oct, 14:20' },
  },
  {
    id: 'po-2209',
    ref: 'PO-2209',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'approved',
    createdDate: 'Created 19 Oct',
    createdBy: 'Rina Anggraini',
    requestedBy: 'Rina Anggraini',
    expectedDate: '23 Oct',
    expectedSub: 'tomorrow',
    paymentTerms: 'NET 15',
    dueDateLabel: 'due 7 Nov',
    itemsCountDisplay: 5,
    unitsOrderedDisplay: 48,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2209-1', productId: 'p8', name: 'Safety Helmet White ANSI', sku: 'SKU-SH-WH-019', unit: 'pcs', unitCost: 78000, ordered: 24, received: 0 },
      { id: 'p2209-2', productId: 'p15', name: 'Nitrile Cut-Resist Gloves L', sku: 'SKU-NG-0L-041', unit: 'pair', unitCost: 26500, ordered: 24, received: 0 },
    ],
    documents: [{ id: 'pd7', name: 'PO-2209.pdf', meta: 'Sent 19 Oct · 165 KB' }],
    activity: [{ id: 'pa6', kind: 'shipped', title: 'Confirmed by UD Safety First', meta: '19 Oct, 16:00' }],
    timelineDates: { created: '19 Oct, 09:40', approved: '19 Oct, 11:10', sent: '19 Oct, 11:15' },
  },
  {
    id: 'po-2216',
    ref: 'PO-2216',
    supplierId: 'sup-6',
    supplierName: 'CV Label Mandiri',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 2',
    status: 'draft',
    createdDate: 'Created 22 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '25 Oct',
    expectedSub: 'draft',
    paymentTerms: 'NET 15',
    dueDateLabel: 'due 9 Nov',
    itemsCountDisplay: 4,
    unitsOrderedDisplay: 128,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2216-1', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', unit: 'roll', unitCost: 31000, ordered: 40, received: 0 },
      { id: 'p2216-2', productId: 'p19', name: 'Thermal Ribbon Wax 110×300', sku: 'SKU-TR-110-029', unit: 'roll', unitCost: 48000, ordered: 8, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa7', kind: 'note', title: 'Draft created', meta: '22 Oct, 15:02 · Claire Nakamura' }],
    timelineDates: { created: '22 Oct, 15:02' },
  },
  {
    id: 'po-2190',
    ref: 'PO-2190',
    supplierId: 'sup-3',
    supplierName: 'PT Baja Hidrolik Nusantara',
    shipToWarehouse: 'Semarang',
    shipToDock: 'Semarang Warehouse · Dock 1',
    status: 'received',
    createdDate: 'Created 8 Oct',
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: '19 Oct',
    expectedSub: 'received',
    paymentTerms: 'NET 45',
    dueDateLabel: 'due 3 Dec',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 10,
    unitsReceivedDisplay: 10,
    lines: [
      { id: 'p2190-1', productId: 'p7', name: 'Euro Pallet 1200×800', sku: 'SKU-EP-120-003', unit: 'unit', unitCost: 215000, ordered: 10, received: 10 },
    ],
    documents: [{ id: 'pd8', name: 'GRN-0084.pdf', meta: 'Full receipt · 18 Oct' }],
    activity: [{ id: 'pa8', kind: 'receive', title: 'GRN-0084 · 10 units received', meta: '18 Oct, 13:15 · Budi S.' }],
    timelineDates: { created: '8 Oct, 08:30', approved: '8 Oct, 10:15', sent: '8 Oct, 10:20', partiallyReceived: '18 Oct, 13:15', received: '18 Oct, 13:15' },
  },
  {
    id: 'po-2185',
    ref: 'PO-2185',
    supplierId: 'sup-5',
    supplierName: 'PT Energi Forklift',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 3',
    status: 'cancelled',
    createdDate: 'Created 5 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '17 Oct',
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
    documents: [{ id: 'pd9', name: 'PO-2185.pdf', meta: 'Sent 5 Oct · 178 KB' }],
    activity: [{ id: 'pa9', kind: 'reject', title: 'Cancelled · supplier out of stock', meta: '19 Oct · Claire N.' }],
    timelineDates: { created: '5 Oct, 13:22', approved: '5 Oct, 15:00', sent: '5 Oct, 15:02', cancelled: '19 Oct · Claire N.' },
  },
  {
    id: 'po-2212',
    ref: 'PO-2212',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 1',
    status: 'approved',
    createdDate: 'Created 21 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '27 Oct',
    expectedSub: 'in 5 days',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 26 Nov',
    itemsCountDisplay: 6,
    unitsOrderedDisplay: 72,
    unitsReceivedDisplay: 0,
    totalOverride: 6200000,
    lines: [
      { id: 'p2212-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 48, received: 0 },
      { id: 'p2212-2', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', unit: 'pcs', unitCost: 64000, ordered: 24, received: 0 },
    ],
    documents: [{ id: 'pd10', name: 'PO-2212.pdf', meta: 'Sent 21 Oct · 198 KB' }],
    activity: [{ id: 'pa10', kind: 'shipped', title: 'Sent to PT Sinar Logistik', meta: '21 Oct, 13:45' }],
    timelineDates: { created: '21 Oct, 11:00', approved: '21 Oct, 13:40', sent: '21 Oct, 13:45' },
  },
  {
    id: 'po-2215',
    ref: 'PO-2215',
    supplierId: 'sup-9',
    supplierName: 'PT Karya Teknik',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 2',
    status: 'awaiting_approval',
    createdDate: 'Created 22 Oct',
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: '29 Oct',
    expectedSub: 'not sent',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 28 Nov',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 28,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2215-1', productId: 'p14', name: 'Hand Barcode Scanner BT', sku: 'SKU-HS-BT-006', unit: 'unit', unitCost: 920000, ordered: 12, received: 0 },
      { id: 'p2215-2', productId: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', unit: 'pcs', unitCost: 142000, ordered: 16, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa11', kind: 'approve', title: 'Awaiting Admin approval', meta: '22 Oct, 11:30 · Andi Rahman' }],
    timelineDates: { created: '22 Oct, 11:30', approved: 'You · Admin' },
  },
  {
    id: 'po-2213',
    ref: 'PO-2213',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 2',
    status: 'partially_received',
    createdDate: 'Created 20 Oct',
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: '25 Oct',
    expectedSub: 'in 3 days',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 24 Nov',
    itemsCountDisplay: 3,
    unitsOrderedDisplay: 120,
    unitsReceivedDisplay: 60,
    lines: [
      { id: 'p2213-1', productId: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', unit: 'roll', unitCost: 82000, ordered: 60, received: 60 },
      { id: 'p2213-2', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', unit: 'roll', unitCost: 134000, ordered: 60, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa12', kind: 'receive', title: 'GRN-0091 · 60 units received', meta: '21 Oct, 15:10' }],
    timelineDates: { created: '20 Oct, 09:00', approved: '20 Oct, 10:12', sent: '20 Oct, 10:20', partiallyReceived: '60 of 120 units' },
  },
  {
    id: 'po-2210',
    ref: 'PO-2210',
    supplierId: 'sup-10',
    supplierName: 'UD Mitra Logam',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'draft',
    createdDate: 'Created 21 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '29 Oct',
    expectedSub: 'draft',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 28 Nov',
    itemsCountDisplay: 1,
    unitsOrderedDisplay: 40,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2210-1', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', unit: 'pcs', unitCost: 38000, ordered: 40, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa13', kind: 'note', title: 'Saved as draft', meta: '21 Oct, 17:00' }],
    timelineDates: { created: '21 Oct, 17:00' },
  },
  {
    id: 'po-2206',
    ref: 'PO-2206',
    supplierId: 'sup-3',
    supplierName: 'PT Baja Hidrolik Nusantara',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 1',
    status: 'approved',
    createdDate: 'Created 17 Oct',
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: '28 Oct',
    expectedSub: 'in 6 days',
    paymentTerms: 'NET 45',
    dueDateLabel: 'due 12 Dec',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 16,
    unitsReceivedDisplay: 0,
    lines: [
      { id: 'p2206-1', productId: 'p2', name: 'Hand Truck Foldable', sku: 'SKU-HT-FD-022', unit: 'unit', unitCost: 685000, ordered: 12, received: 0 },
      { id: 'p2206-2', productId: 'p18', name: 'Hydraulic Floor Scale 2T', sku: 'SKU-FS-2T-002', unit: 'unit', unitCost: 6200000, ordered: 4, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa14', kind: 'shipped', title: 'Sent to supplier', meta: '17 Oct, 16:40' }],
    timelineDates: { created: '17 Oct, 14:15', approved: '17 Oct, 16:30', sent: '17 Oct, 16:40' },
  },
  {
    id: 'po-2204',
    ref: 'PO-2204',
    supplierId: 'sup-2',
    supplierName: 'CV Prima Packaging',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 1',
    status: 'rejected',
    createdDate: 'Created 16 Oct',
    createdBy: 'Andi Rahman',
    requestedBy: 'Andi Rahman',
    expectedDate: '24 Oct',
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
    activity: [{ id: 'pa15', kind: 'reject', title: 'Rejected · Price above contract', meta: '16 Oct, 16:40 · Claire N.' }],
    timelineDates: { created: '16 Oct, 10:14', rejected: '16 Oct, 16:40 · Claire N.' },
  },
  {
    id: 'po-2201',
    ref: 'PO-2201',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    shipToWarehouse: 'Medan',
    shipToDock: 'Medan Warehouse · Dock 2',
    status: 'received',
    createdDate: 'Created 14 Oct',
    createdBy: 'Dewi Kartika',
    requestedBy: 'Dewi Kartika',
    expectedDate: '18 Oct',
    expectedSub: 'received',
    paymentTerms: 'NET 15',
    dueDateLabel: 'due 2 Nov',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 36,
    unitsReceivedDisplay: 36,
    lines: [
      { id: 'p2201-1', productId: 'p12', name: 'Steel Toe Work Boots 42', sku: 'SKU-SB-042-015', unit: 'pair', unitCost: 345000, ordered: 12, received: 12 },
      { id: 'p2201-2', productId: 'p20', name: 'Hi-Vis Vest Reflective L', sku: 'SKU-HV-0L-033', unit: 'pcs', unitCost: 49000, ordered: 24, received: 24 },
    ],
    documents: [{ id: 'pd11', name: 'GRN-0089.pdf', meta: 'Full receipt · 18 Oct' }],
    activity: [{ id: 'pa16', kind: 'receive', title: 'GRN-0089 · 36 units received', meta: '18 Oct, 10:20' }],
    timelineDates: { created: '14 Oct, 09:00', approved: '14 Oct, 10:00', sent: '14 Oct, 10:05', partiallyReceived: '18 Oct, 10:20', received: '18 Oct, 10:20' },
  },
  {
    id: 'po-2196',
    ref: 'PO-2196',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    shipToWarehouse: 'Jakarta',
    shipToDock: 'Jakarta Warehouse · Dock 2',
    status: 'received',
    createdDate: 'Created 10 Oct',
    createdBy: 'Claire Nakamura',
    requestedBy: 'Claire Nakamura',
    expectedDate: '15 Oct',
    expectedSub: 'received',
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 14 Nov',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 180,
    unitsReceivedDisplay: 180,
    lines: [
      { id: 'p2196-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', unit: 'roll', unitCost: 42500, ordered: 120, received: 120 },
      { id: 'p2196-2', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', unit: 'roll', unitCost: 11500, ordered: 60, received: 60 },
    ],
    documents: [],
    activity: [{ id: 'pa17', kind: 'receive', title: 'GRN-0081 · 180 units received', meta: '15 Oct, 14:10' }],
    timelineDates: { created: '10 Oct, 08:40', approved: '10 Oct, 09:30', sent: '10 Oct, 09:40', partiallyReceived: '15 Oct, 14:10', received: '15 Oct, 14:10' },
  },
  {
    id: 'po-2194',
    ref: 'PO-2194',
    supplierId: 'sup-6',
    supplierName: 'CV Label Mandiri',
    shipToWarehouse: 'Bandung',
    shipToDock: 'Bandung Warehouse · Dock 1',
    status: 'received',
    createdDate: 'Created 9 Oct',
    createdBy: 'Rina Anggraini',
    requestedBy: 'Rina Anggraini',
    expectedDate: '12 Oct',
    expectedSub: 'received',
    paymentTerms: 'NET 15',
    dueDateLabel: 'due 27 Oct',
    itemsCountDisplay: 1,
    unitsOrderedDisplay: 100,
    unitsReceivedDisplay: 100,
    lines: [
      { id: 'p2194-1', productId: 'p17', name: 'Desiccant Silica Gel 50g', sku: 'SKU-SG-050-055', unit: 'pack', unitCost: 18500, ordered: 100, received: 100 },
    ],
    documents: [],
    activity: [{ id: 'pa18', kind: 'receive', title: 'GRN-0077 · 100 units received', meta: '12 Oct, 11:05' }],
    timelineDates: { created: '9 Oct, 10:15', approved: '9 Oct, 11:00', sent: '9 Oct, 11:05', partiallyReceived: '12 Oct, 11:05', received: '12 Oct, 11:05' },
  },
  {
    id: 'po-2191',
    ref: 'PO-2191',
    supplierId: 'sup-5',
    supplierName: 'PT Energi Forklift',
    shipToWarehouse: 'Surabaya',
    shipToDock: 'Surabaya Warehouse · Dock 3',
    status: 'partially_received',
    createdDate: 'Created 8 Oct',
    createdBy: 'Budi Santoso',
    requestedBy: 'Budi Santoso',
    expectedDate: '19 Oct',
    expectedSub: '3 days late',
    late: true,
    paymentTerms: 'NET 30',
    dueDateLabel: 'due 18 Nov',
    itemsCountDisplay: 2,
    unitsOrderedDisplay: 6,
    unitsReceivedDisplay: 2,
    lines: [
      { id: 'p2191-1', productId: 'p10', name: 'Electric Pallet Jack Battery', sku: 'SKU-PJ-BAT-004', unit: 'unit', unitCost: 4850000, ordered: 2, received: 2 },
      { id: 'p2191-2', productId: 'p21', name: 'Shrink Gun Propane Torch', sku: 'SKU-PT-SG-011', unit: 'unit', unitCost: 1420000, ordered: 4, received: 0 },
    ],
    documents: [],
    activity: [{ id: 'pa19', kind: 'receive', title: 'GRN-0075 · 2 units received', meta: '18 Oct, 09:50' }],
    timelineDates: { created: '8 Oct, 14:20', approved: '8 Oct, 16:00', sent: '8 Oct, 16:10', partiallyReceived: '2 of 6 units' },
  },
]
