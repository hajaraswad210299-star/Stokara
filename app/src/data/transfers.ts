import type { CatalogProduct, WarehouseName } from './inventory'
import { rd } from '../lib/dates'

export type TransferStatus =
  | 'draft'
  | 'picking'
  | 'in_transit'
  | 'receiving'
  | 'discrepancy'
  | 'completed'
  | 'cancelled'

export type TransferPriority = 'Normal' | 'Urgent' | 'Scheduled'

export type TransferLine = {
  id: string
  productId: string
  sku: string
  name: string
  unit: string
  unitCost: number
  weightKg: number
  batch: string
  fromBin: string
  shipped: number
  received: number | null
  note?: string
}

export type TransferActivity = {
  id: string
  kind: 'ship' | 'pick' | 'approve' | 'receive' | 'discrepancy'
  title: string
  meta: string
}

export type TransferRecord = {
  id: string
  ref: string
  createdAt: string
  createdBy: string
  assigneeInitials: string
  assigneeName: string
  fromWarehouse: WarehouseName | string
  fromDock: string
  toWarehouse: WarehouseName | string
  toDock: string
  routeMeta: string
  shippedAt: string
  eta: string
  etaSub: string
  delayed?: boolean
  status: TransferStatus
  priority: TransferPriority
  carrier: string
  vehicle: string
  driver: string
  sealNo: string
  distanceKm: number
  progressPct: number
  progressLabel: string
  note?: string
  pallets: number
  itemsCount: number
  unitsCount: number
  discrepancyNote?: string
  resolutionAction?: 'write_off' | 'claim' | 'return'
  lines: TransferLine[]
  activity: TransferActivity[]
}

export const transferStatusMeta: Record<TransferStatus, { label: string; badgeClass: string; boardLabel: string }> = {
  draft: { label: 'Draft', badgeClass: 'bg-canvas', boardLabel: 'Draft' },
  picking: { label: 'Picking', badgeClass: 'bg-warn-bg', boardLabel: 'Picking' },
  in_transit: { label: 'In transit', badgeClass: 'bg-info-bg', boardLabel: 'In transit' },
  receiving: { label: 'Receiving', badgeClass: 'bg-[#8548ee]', boardLabel: 'Receiving' },
  discrepancy: { label: 'Discrepancy', badgeClass: 'bg-warn-bg', boardLabel: 'Receiving' },
  completed: { label: 'Completed', badgeClass: 'bg-brand', boardLabel: 'Completed' },
  cancelled: { label: 'Cancelled', badgeClass: 'bg-err-bg', boardLabel: 'Cancelled' },
}

export const initialTransfers: TransferRecord[] = [
  {
    id: 'tr-0182',
    ref: 'TR-0182',
    createdAt: `Created ${rd(-2)}`,
    createdBy: 'Budi S.',
    assigneeInitials: 'BS',
    assigneeName: 'Budi Santoso',
    fromWarehouse: 'Semarang',
    fromDock: 'Kaligawe · Dock 2',
    toWarehouse: 'Surabaya',
    toDock: 'Rungkut · Dock 4',
    routeMeta: 'Dock 2 · Truck B 9123 KD',
    shippedAt: `Shipped ${rd(-2)}, 09:10`,
    eta: `${rd(0)}, 14:00`,
    etaSub: 'in 4h',
    status: 'in_transit',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: 'B 9123 KD · CDD box',
    driver: 'Agus Salim · 0812-3456-7890',
    sealNo: 'SL-448201',
    distanceKm: 348,
    progressPct: 71,
    progressLabel: 'Near Tuban · 102 km left · on time',
    pallets: 3,
    itemsCount: 12,
    unitsCount: 128,
    lines: [
      { id: 'l1', productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm · 23µm', unit: 'rolls', unitCost: 85000, weightKg: 2.2, batch: 'B-2410-02', fromBin: 'B-01-04', shipped: 24, received: null },
      { id: 'l2', productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', unit: 'pcs', unitCost: 12000, weightKg: 0.4, batch: '—', fromBin: 'C-02-11', shipped: 60, received: null },
      { id: 'l3', productId: 'p8', sku: 'SKU-SH-CE-051', name: 'Safety Helmet Class E', unit: 'pcs', unitCost: 95000, weightKg: 0.45, batch: 'B-2409-07', fromBin: 'A-02-06', shipped: 20, received: null },
      { id: 'l4', productId: 'p9', sku: 'SKU-LP-RB-210', name: 'Label Printer Ribbon', unit: 'pcs', unitCost: 48000, weightKg: 0.2, batch: 'B-2408-11', fromBin: 'A-04-02', shipped: 24, received: null },
    ],
    activity: [
      { id: 'ta1', kind: 'ship', title: 'Left Semarang Warehouse', meta: `${rd(-2)}, 09:10 · Budi S.` },
      { id: 'ta2', kind: 'pick', title: '12 items picked', meta: `${rd(-2)}, 08:55 · Rina A.` },
      { id: 'ta3', kind: 'approve', title: 'Approved by Claire N.', meta: `${rd(-2)}, 08:02` },
    ],
  },
  {
    id: 'tr-0185',
    ref: 'TR-0185',
    createdAt: `Created ${rd(-1)}`,
    createdBy: 'Rina A.',
    assigneeInitials: 'RA',
    assigneeName: 'Rina Aditya',
    fromWarehouse: 'Jakarta',
    fromDock: 'Marunda · Dock 1',
    toWarehouse: 'Bandung',
    toDock: 'Gedebage · Dock 2',
    routeMeta: 'Dock 1 · Truck D 8812 AB',
    shippedAt: `Shipped ${rd(-1)}, 11:20`,
    eta: `${rd(0)}, 16:30`,
    etaSub: 'in 6h',
    status: 'in_transit',
    priority: 'Urgent',
    carrier: 'Internal fleet',
    vehicle: 'D 8812 AB · CDD box',
    driver: 'Dedi Kurniawan · 0813-2241-0091',
    sealNo: 'SL-448305',
    distanceKm: 152,
    progressPct: 62,
    progressLabel: 'Toll Cipularang KM 84 · on time',
    pallets: 2,
    itemsCount: 8,
    unitsCount: 64,
    lines: [
      { id: 'l5', productId: 'p2', sku: 'SKU-HT-FD-005', name: 'Hand Truck Foldable 150kg', unit: 'pcs', unitCost: 380000, weightKg: 6.5, batch: 'B-2410-08', fromBin: 'A-04-02', shipped: 12, received: null },
      { id: 'l6', productId: 'p5', sku: 'SKU-PW-CT-009', name: 'Pallet Wrap Cutter Safety', unit: 'pcs', unitCost: 38000, weightKg: 0.3, batch: 'B-2409-14', fromBin: 'B-03-02', shipped: 52, received: null },
    ],
    activity: [
      { id: 'ta4', kind: 'ship', title: 'Left Jakarta Warehouse', meta: `${rd(-1)}, 11:20 · Budi S.` },
      { id: 'ta5', kind: 'pick', title: '8 items picked', meta: `${rd(-1)}, 10:15 · Andi R.` },
    ],
  },
  {
    id: 'tr-0186',
    ref: 'TR-0186',
    createdAt: `Created ${rd(-1)}`,
    createdBy: 'Dewi K.',
    assigneeInitials: 'DK',
    assigneeName: 'Dewi Kusuma',
    fromWarehouse: 'Semarang',
    fromDock: 'Kaligawe · Dock 1',
    toWarehouse: 'Medan',
    toDock: 'KIM II · Dock 1',
    routeMeta: 'Sea freight · KM Bahari',
    shippedAt: `Scheduled ${rd(0)}`,
    eta: `${rd(3)}`,
    etaSub: 'in 3 days',
    status: 'picking',
    priority: 'Normal',
    carrier: '3PL · Nusajaya Cargo',
    vehicle: 'Container 20ft · NJ-4410',
    driver: 'Pelindo Port Desk · ext. 402',
    sealNo: 'SL-448400',
    distanceKm: 1680,
    progressPct: 24,
    progressLabel: 'Picking in Zone B · 14/24 items staged',
    pallets: 6,
    itemsCount: 24,
    unitsCount: 480,
    lines: [
      { id: 'l7', productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm · 23µm', unit: 'rolls', unitCost: 85000, weightKg: 2.2, batch: 'B-2410-02', fromBin: 'B-01-04', shipped: 40, received: null },
      { id: 'l8', productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', unit: 'pcs', unitCost: 12000, weightKg: 0.4, batch: '—', fromBin: 'C-02-11', shipped: 240, received: null },
    ],
    activity: [
      { id: 'ta6', kind: 'approve', title: 'Assigned to Dewi K.', meta: `${rd(-1)}, 14:20 · Claire N.` },
    ],
  },
  {
    id: 'tr-0179',
    ref: 'TR-0179',
    createdAt: `Created ${rd(-4)}`,
    createdBy: 'Budi S.',
    assigneeInitials: 'BS',
    assigneeName: 'Budi Santoso',
    fromWarehouse: 'Surabaya',
    fromDock: 'Rungkut · Dock 3',
    toWarehouse: 'Jakarta',
    toDock: 'Marunda · Dock 4',
    routeMeta: 'Delayed at toll Cikampek',
    shippedAt: `Shipped ${rd(-3)}, 06:00`,
    eta: `${rd(-1)}, 18:00`,
    etaSub: '6h late',
    delayed: true,
    status: 'in_transit',
    priority: 'Urgent',
    carrier: 'Internal fleet',
    vehicle: 'L 7741 UX · Fuso Wingbox',
    driver: 'Slamet Riyadi · 0812-9910-4421',
    sealNo: 'SL-448112',
    distanceKm: 782,
    progressPct: 88,
    progressLabel: 'Toll Cikampek KM 57 · 6h delayed',
    pallets: 4,
    itemsCount: 6,
    unitsCount: 96,
    lines: [
      { id: 'l9', productId: 'p7', sku: 'SKU-BW-120-022', name: 'Bubble Wrap 120cm × 50m', unit: 'rolls', unitCost: 115000, weightKg: 3.1, batch: 'B-2410-03', fromBin: 'B-02-01', shipped: 36, received: null },
      { id: 'l10', productId: 'p10', sku: 'SKU-PP-STR-040', name: 'PP Strapping Band 12mm', unit: 'rolls', unitCost: 74000, weightKg: 5.0, batch: 'B-2409-19', fromBin: 'A-01-09', shipped: 60, received: null },
    ],
    activity: [
      { id: 'ta7', kind: 'ship', title: 'Traffic congestion logged at KM 57', meta: `${rd(-1)}, 20:10 · Dispatch` },
      { id: 'ta8', kind: 'ship', title: 'Left Surabaya Warehouse', meta: `${rd(-3)}, 06:00 · Rina A.` },
    ],
  },
  {
    id: 'tr-0187',
    ref: 'TR-0187',
    createdAt: `Created ${rd(0)}`,
    createdBy: 'Andi R.',
    assigneeInitials: 'AR',
    assigneeName: 'Andi Rahman',
    fromWarehouse: 'Medan',
    fromDock: 'KIM II · Dock 1',
    toWarehouse: 'Surabaya',
    toDock: 'Rungkut · Dock 2',
    routeMeta: 'Waiting for approval',
    shippedAt: 'Not scheduled',
    eta: '—',
    etaSub: 'not scheduled',
    status: 'draft',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: 'TBD',
    driver: 'Unassigned',
    sealNo: '—',
    distanceKm: 2240,
    progressPct: 0,
    progressLabel: 'Draft · awaiting warehouse sign-off',
    pallets: 1,
    itemsCount: 4,
    unitsCount: 36,
    lines: [
      { id: 'l11', productId: 'p3', sku: 'SKU-TP-48B-019', name: 'Packing Tape 48mm Brown', unit: 'rolls', unitCost: 16500, weightKg: 0.25, batch: 'B-2410-04', fromBin: 'C-01-08', shipped: 36, received: null },
    ],
    activity: [
      { id: 'ta9', kind: 'approve', title: 'Draft saved by Andi R.', meta: `${rd(0)}, 07:15` },
    ],
  },
  {
    id: 'tr-0180',
    ref: 'TR-0180',
    createdAt: `Created ${rd(-3)}`,
    createdBy: 'Rina A.',
    assigneeInitials: 'RA',
    assigneeName: 'Rina Aditya',
    fromWarehouse: 'Bandung',
    fromDock: 'Gedebage · Dock 1',
    toWarehouse: 'Semarang',
    toDock: 'Kaligawe · Dock 3',
    routeMeta: 'Dock 3 · receiving',
    shippedAt: `Shipped ${rd(-2)}, 07:30`,
    eta: `${rd(0)}, 09:30`,
    etaSub: 'arrived',
    status: 'receiving',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: 'D 9044 KL · CDD box',
    driver: 'Yusuf Pratama · 0811-2984-3310',
    sealNo: 'SL-448188',
    distanceKm: 412,
    progressPct: 100,
    progressLabel: 'Docked at Kaligawe · Dock 3 · ready to count',
    pallets: 3,
    itemsCount: 10,
    unitsCount: 140,
    lines: [
      { id: 'l12', productId: 'p4', sku: 'SKU-FD-HD-002', name: 'Film Dispenser Handle', unit: 'pcs', unitCost: 62000, weightKg: 0.8, batch: 'B-2409-18', fromBin: 'C-01-03', shipped: 30, received: null },
      { id: 'l13', productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm · 23µm', unit: 'rolls', unitCost: 85000, weightKg: 2.2, batch: 'B-2410-02', fromBin: 'B-01-04', shipped: 50, received: null },
      { id: 'l14', productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', unit: 'pcs', unitCost: 12000, weightKg: 0.4, batch: '—', fromBin: 'C-02-11', shipped: 60, received: null },
    ],
    activity: [
      { id: 'ta10', kind: 'receive', title: 'Arrived at Semarang Dock 3', meta: `${rd(0)}, 09:30 · Security Gate` },
      { id: 'ta11', kind: 'ship', title: 'Left Bandung Warehouse', meta: `${rd(-2)}, 07:30 · Andi R.` },
    ],
  },
  {
    id: 'tr-0177',
    ref: 'TR-0177',
    createdAt: `Created ${rd(-5)}`,
    createdBy: 'Dewi K.',
    assigneeInitials: 'DK',
    assigneeName: 'Dewi Kusuma',
    fromWarehouse: 'Jakarta',
    fromDock: 'Marunda · Dock 2',
    toWarehouse: 'Surabaya',
    toDock: 'Rungkut · Dock 1',
    routeMeta: `Received ${rd(-2)} by Budi S.`,
    shippedAt: `Shipped ${rd(-4)}, 08:00`,
    eta: `${rd(-2)}`,
    etaSub: 'on time',
    status: 'completed',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: 'B 8301 KL · Wingbox',
    driver: 'Herman Susanto · 0815-8821-1044',
    sealNo: 'SL-447992',
    distanceKm: 782,
    progressPct: 100,
    progressLabel: 'Put away in Zone A · all counts matched',
    pallets: 5,
    itemsCount: 14,
    unitsCount: 210,
    lines: [
      { id: 'l15', productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', unit: 'pcs', unitCost: 12000, weightKg: 0.4, batch: '—', fromBin: 'C-02-11', shipped: 150, received: 150 },
      { id: 'l16', productId: 'p9', sku: 'SKU-LP-RB-210', name: 'Label Printer Ribbon', unit: 'pcs', unitCost: 48000, weightKg: 0.2, batch: 'B-2408-11', fromBin: 'A-04-02', shipped: 60, received: 60 },
    ],
    activity: [
      { id: 'ta12', kind: 'receive', title: 'Completed & stocked at Surabaya', meta: `${rd(-2)}, 15:10 · Budi S.` },
    ],
  },
  {
    id: 'tr-0176',
    ref: 'TR-0176',
    createdAt: `Created ${rd(-6)}`,
    createdBy: 'Andi R.',
    assigneeInitials: 'AR',
    assigneeName: 'Andi Rahman',
    fromWarehouse: 'Semarang',
    fromDock: 'Kaligawe · Dock 4',
    toWarehouse: 'Jakarta',
    toDock: 'Marunda · Dock 5',
    routeMeta: 'Cancelled · stock reserved',
    shippedAt: 'Cancelled',
    eta: '—',
    etaSub: '—',
    status: 'cancelled',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: '—',
    driver: '—',
    sealNo: '—',
    distanceKm: 448,
    progressPct: 0,
    progressLabel: 'Cancelled before dispatch · stock released',
    pallets: 1,
    itemsCount: 3,
    unitsCount: 24,
    lines: [
      { id: 'l17', productId: 'p8', sku: 'SKU-SH-CE-051', name: 'Safety Helmet Class E', unit: 'pcs', unitCost: 95000, weightKg: 0.45, batch: 'B-2409-07', fromBin: 'A-02-06', shipped: 24, received: null },
    ],
    activity: [
      { id: 'ta13', kind: 'discrepancy', title: 'Cancelled by Andi R.', meta: `${rd(-5)}, 11:05 · Replaced by direct PO` },
    ],
  },
  {
    id: 'tr-0188',
    ref: 'TR-0188',
    createdAt: `Created ${rd(0)}`,
    createdBy: 'Budi S.',
    assigneeInitials: 'BS',
    assigneeName: 'Budi Santoso',
    fromWarehouse: 'Surabaya',
    fromDock: 'Rungkut · Dock 2',
    toWarehouse: 'Bandung',
    toDock: 'Gedebage · Dock 1',
    routeMeta: 'Picking in Zone A',
    shippedAt: `Scheduled ${rd(0)}`,
    eta: `${rd(1)}, 10:00`,
    etaSub: 'tomorrow',
    status: 'picking',
    priority: 'Urgent',
    carrier: 'Internal fleet',
    vehicle: 'L 9204 PL · CDD box',
    driver: 'Ahmad Fauzi',
    sealNo: 'SL-448510',
    distanceKm: 675,
    progressPct: 18,
    progressLabel: 'Picking started at Surabaya',
    pallets: 2,
    itemsCount: 5,
    unitsCount: 60,
    lines: [
      { id: 'l18', productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm · 23µm', unit: 'rolls', unitCost: 85000, weightKg: 2.2, batch: 'B-2410-02', fromBin: 'B-01-04', shipped: 60, received: null },
    ],
    activity: [{ id: 'ta14', kind: 'pick', title: 'Picking wave started', meta: `${rd(0)}, 09:05 · Budi S.` }],
  },
  {
    id: 'tr-0189',
    ref: 'TR-0189',
    createdAt: `Created ${rd(0)}`,
    createdBy: 'Rina A.',
    assigneeInitials: 'RA',
    assigneeName: 'Rina Aditya',
    fromWarehouse: 'Jakarta',
    fromDock: 'Marunda · Dock 3',
    toWarehouse: 'Medan',
    toDock: 'KIM II · Dock 2',
    routeMeta: 'Sea freight · MV Nusantara',
    shippedAt: `Scheduled ${rd(1)}`,
    eta: `${rd(4)}`,
    etaSub: 'in 4 days',
    status: 'picking',
    priority: 'Normal',
    carrier: '3PL · Nusajaya Cargo',
    vehicle: 'Container 20ft',
    driver: 'Port manifest ready',
    sealNo: 'SL-448520',
    distanceKm: 1900,
    progressPct: 15,
    progressLabel: 'Staging pallets at Jakarta Dock 3',
    pallets: 4,
    itemsCount: 9,
    unitsCount: 120,
    lines: [
      { id: 'l19', productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', unit: 'pcs', unitCost: 12000, weightKg: 0.4, batch: '—', fromBin: 'C-02-11', shipped: 120, received: null },
    ],
    activity: [{ id: 'ta15', kind: 'pick', title: 'Staged for vessel loading', meta: `${rd(0)}, 08:40 · Rina A.` }],
  },
  {
    id: 'tr-0181',
    ref: 'TR-0181',
    createdAt: `Created ${rd(-3)}`,
    createdBy: 'Dewi K.',
    assigneeInitials: 'DK',
    assigneeName: 'Dewi Kusuma',
    fromWarehouse: 'Jakarta',
    fromDock: 'Marunda · Dock 2',
    toWarehouse: 'Semarang',
    toDock: 'Kaligawe · Dock 2',
    routeMeta: 'Discrepancy · 2 damaged units',
    shippedAt: `Shipped ${rd(-3)}, 10:00`,
    eta: `${rd(-1)}, 15:00`,
    etaSub: 'received',
    status: 'discrepancy',
    priority: 'Normal',
    carrier: 'Internal fleet',
    vehicle: 'B 9012 ZX · CDD box',
    driver: 'Wahyu Nugroho',
    sealNo: 'SL-448195',
    distanceKm: 448,
    progressPct: 100,
    progressLabel: 'Received at Semarang · 1 discrepancy pending resolution',
    pallets: 2,
    itemsCount: 4,
    unitsCount: 54,
    discrepancyNote: '2 rolls of Stretch Film torn at pallet corner during unloading.',
    lines: [
      { id: 'l20', productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm · 23µm', unit: 'rolls', unitCost: 85000, weightKg: 2.2, batch: 'B-2410-02', fromBin: 'B-01-04', shipped: 24, received: 22, note: '2 damaged rolls on pallet 2' },
      { id: 'l21', productId: 'p4', sku: 'SKU-FD-HD-002', name: 'Film Dispenser Handle', unit: 'pcs', unitCost: 62000, weightKg: 0.8, batch: 'B-2409-18', fromBin: 'C-01-03', shipped: 30, received: 30 },
    ],
    activity: [
      { id: 'ta16', kind: 'discrepancy', title: '1 discrepancy flagged on receive', meta: `${rd(-1)}, 15:25 · Budi S.` },
      { id: 'ta17', kind: 'ship', title: 'Left Jakarta Warehouse', meta: `${rd(-3)}, 10:00 · Claire N.` },
    ],
  },
  {
    id: 'tr-0175',
    ref: 'TR-0175',
    createdAt: `Created ${rd(-7)}`,
    createdBy: 'Andi R.',
    assigneeInitials: 'AR',
    assigneeName: 'Andi Rahman',
    fromWarehouse: 'Medan',
    fromDock: 'KIM II · Dock 1',
    toWarehouse: 'Jakarta',
    toDock: 'Marunda · Dock 1',
    routeMeta: `Received ${rd(-2)} by Andi R.`,
    shippedAt: `Shipped ${rd(-6)}, 07:00`,
    eta: `${rd(-2)}`,
    etaSub: 'on time',
    status: 'completed',
    priority: 'Normal',
    carrier: '3PL · Nusajaya Cargo',
    vehicle: 'Air-cargo AWB 88412',
    driver: 'Kargo Desk',
    sealNo: 'SL-447920',
    distanceKm: 1900,
    progressPct: 100,
    progressLabel: 'Completed · stocked in Jakarta Zone A',
    pallets: 1,
    itemsCount: 2,
    unitsCount: 12,
    lines: [
      { id: 'l22', productId: 'p2', sku: 'SKU-HT-FD-005', name: 'Hand Truck Foldable 150kg', unit: 'pcs', unitCost: 380000, weightKg: 6.5, batch: 'B-2410-08', fromBin: 'A-04-02', shipped: 12, received: 12 },
    ],
    activity: [
      { id: 'ta18', kind: 'receive', title: 'Completed at Jakarta Warehouse', meta: `${rd(-2)}, 11:45 · Budi S.` },
    ],
  },
]

const PRODUCT_UNIT_WEIGHT_KG: Record<string, number> = {
  p1: 2.2,
  p2: 6.5,
  p3: 1.8,
  p4: 1.1,
  p5: 0.3,
  p6: 0.4,
  p7: 1.5,
  p8: 1.9,
}

export function productUnitWeightKg(productId: string): number {
  return PRODUCT_UNIT_WEIGHT_KG[productId] ?? 1.4
}

export function warehouseStockForProduct(product: CatalogProduct, wh: string): { qty: number; bin: string } {
  const short = wh.replace(/\s+warehouse$/i, '').trim()
  const matched = product.locations.find((l) => l.warehouse === short)
  if (matched) return { qty: matched.qty, bin: matched.bin }
  return product.warehouse === short ? { qty: product.onHand, bin: product.bin } : { qty: 0, bin: '—' }
}
