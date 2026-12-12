import type { WarehouseName } from './inventory'
import { whIcons } from '../lib/warehouseAssets'
import { rd } from '../lib/dates'

export type WarehouseType = 'Distribution center' | 'Cold storage' | 'Cross-dock'
export type WarehouseStatus = 'Active' | 'Maintenance'
export type BinState = 'empty' | 'partial' | 'full' | 'hold'

export type BinSkuItem = {
  productId: string
  sku: string
  name: string
  batch: string
  expiry?: string
  qty: number
  unit: string
}

export type WarehouseBin = {
  code: string
  rack: string
  level: string
  state: BinState
  pct: number
  volumeUsed: number
  volumeMax: number
  weightUsed: number
  weightMax: number
  skus: BinSkuItem[]
}

export type WarehouseZone = {
  id: string
  name: string
  kind: string
  binsCount: number
  pct: number
  racks: number
  bins: WarehouseBin[]
}

export type DockScheduleItem = {
  id: string
  time: string
  kind: 'in' | 'transfer' | 'out'
  ref: string
  meta: string
  dock: string
}

export type WarehouseTeamMember = {
  id: string
  initials: string
  name: string
  role: string
  shift: 'Morning · 07:00–15:00' | 'Evening · 15:00–23:00' | 'Night · 23:00–07:00'
  zone: string
  onDuty: boolean
}

export type WarehouseRecord = {
  id: string
  name: WarehouseName | string
  shortName: string
  code: string
  region: 'West Java' | 'Central Java' | 'East Java' | 'Sumatra' | 'Sulawesi' | 'Kalimantan'
  city: string
  address: string
  type: WarehouseType
  hours: string
  manager: string
  status: WarehouseStatus
  floorArea: number
  binsTotal: number
  binsUsed: number
  docks: number
  skus: number
  valueShort: string
  valueUnit: string
  valueFull: string
  dockToStock: number
  utilization: number
  photo?: string
  heroPhoto?: string
  useBins: boolean
  allowNegative: boolean
  zones: WarehouseZone[]
  docksToday: DockScheduleItem[]
  heatmap: number[][]
  team?: WarehouseTeamMember[]
}

function buildZoneBins(prefix: string, racks: number, targetPct: number, warehouseName: string): WarehouseBin[] {
  const cols = 8
  const total = Math.min(48, racks * cols)
  const sampleSkus: BinSkuItem[] = [
    { productId: 'p1', sku: 'SKU-SF-500-014', name: 'Stretch Film 500mm', batch: 'B-2410-02', expiry: `${rd(358, { year: true })}`, qty: 24, unit: 'rolls' },
    { productId: 'p4', sku: 'SKU-FD-HD-002', name: 'Film Dispenser Handle', batch: 'B-2409-18', expiry: '—', qty: 18, unit: 'pcs' },
    { productId: 'p6', sku: 'SKU-CB-403-108', name: 'Carton Box 40×30×30', batch: 'No batch', expiry: '—', qty: 120, unit: 'pcs' },
    { productId: 'p9', sku: 'SKU-LP-RB-210', name: 'Label Printer Ribbon', batch: 'B-2408-11', expiry: `${rd(312, { year: true })}`, qty: 36, unit: 'pcs' },
  ]
  const out: WarehouseBin[] = []
  for (let i = 0; i < total; i++) {
    const rackIdx = Math.floor(i / cols) + 1
    const colIdx = (i % cols) + 1
    const num = String(i + 1).padStart(2, '0')
    const code = `${prefix}-${num}`
    const seed = (i * 17 + warehouseName.length * 7 + prefix.charCodeAt(0)) % 100
    let state: BinState = 'empty'
    let pct = 0
    if (i === 22 && prefix === 'A') {
      state = 'hold'
      pct = 0
    } else if (targetPct >= 95) {
      state = seed < 12 ? 'partial' : 'full'
      pct = state === 'full' ? 100 : 72
    } else if (seed < targetPct - 20) {
      state = 'full'
      pct = 100
    } else if (seed < targetPct + 12) {
      state = 'partial'
      pct = [35, 48, 62, 72, 74][i % 5]
    }
    if (prefix === 'A' && code === 'A-14') {
      state = 'partial'
      pct = 72
    }
    const volMax = 2.5
    const volUsed = Number(((pct / 100) * volMax).toFixed(1))
    const wtMax = 1000
    const wtUsed = Math.round((pct / 100) * 680)
    const skus =
      state === 'empty' || state === 'hold'
        ? []
        : prefix === 'A' && code === 'A-14'
          ? [sampleSkus[0], sampleSkus[2], sampleSkus[3]]
          : [sampleSkus[i % sampleSkus.length], ...(pct === 100 ? [sampleSkus[(i + 1) % sampleSkus.length]] : [])]

    out.push({
      code,
      rack: `R${rackIdx}`,
      level: `Rack ${rackIdx} · Level ${((colIdx - 1) % 3) + 1}`,
      state,
      pct,
      volumeUsed: volUsed,
      volumeMax: volMax,
      weightUsed: wtUsed,
      weightMax: wtMax,
      skus,
    })
  }
  return out
}

export function buildZonesForWarehouse(name: string, avgPct: number): WarehouseZone[] {
  const isSmg = name === 'Semarang'
  const defs = [
    { id: 'zone-a', name: 'Zone A', prefix: 'A', kind: 'Racking', binsCount: 96, racks: 6, smgPct: 86, delta: -6 },
    { id: 'zone-b', name: 'Zone B', prefix: 'B', kind: 'Bulk floor', binsCount: 48, racks: 4, smgPct: 100, delta: 8 },
    { id: 'zone-c', name: 'Zone C', prefix: 'C', kind: 'Pallet racking', binsCount: 80, racks: 5, smgPct: 58, delta: -24 },
    { id: 'zone-d', name: 'Zone D', prefix: 'D', kind: 'Cold storage', binsCount: 32, racks: 4, smgPct: 24, delta: -42 },
    { id: 'staging', name: 'Staging', prefix: 'S', kind: 'Inbound & outbound', binsCount: 40, racks: 4, smgPct: 64, delta: -20 },
    { id: 'returns', name: 'Returns', prefix: 'R', kind: 'Inspection', binsCount: 24, racks: 3, smgPct: 40, delta: -36 },
  ]
  return defs.map((z) => {
    const pct = isSmg ? z.smgPct : Math.max(15, Math.min(100, avgPct + z.delta))
    return {
      id: z.id,
      name: z.name,
      kind: z.kind,
      binsCount: z.binsCount,
      pct,
      racks: z.racks,
      bins: buildZoneBins(z.prefix, z.racks, pct, name),
    }
  })
}

export const defaultWarehouseTeam: WarehouseTeamMember[] = [
  { id: 'tm-1', initials: 'DK', name: 'Dewi Kartika', role: 'Warehouse manager', shift: 'Morning · 07:00–15:00', zone: 'All zones', onDuty: true },
  { id: 'tm-2', initials: 'BS', name: 'Budi Santoso', role: 'Inbound lead', shift: 'Morning · 07:00–15:00', zone: 'Dock 1 · Staging', onDuty: true },
  { id: 'tm-3', initials: 'RA', name: 'Rina Aditya', role: 'Outbound coordinator', shift: 'Morning · 07:00–15:00', zone: 'Zone A · Dock 3', onDuty: true },
  { id: 'tm-4', initials: 'FA', name: 'Fajar Nugroho', role: 'Reach-truck operator', shift: 'Morning · 07:00–15:00', zone: 'Zone A · Racks 1–6', onDuty: true },
  { id: 'tm-5', initials: 'SL', name: 'Sari Lestari', role: 'QC & cycle counter', shift: 'Evening · 15:00–23:00', zone: 'Returns · Zone C', onDuty: false },
  { id: 'tm-6', initials: 'HP', name: 'Hadi Pranoto', role: 'Night dock supervisor', shift: 'Night · 23:00–07:00', zone: 'Docks 1–4', onDuty: false },
]

const baseHeatmap: number[][] = [
  [0, 1, 2, 2, 2, 2, 0, 2, 2, 2, 2, 1, 1, 1, 0, 1],
  [1, 0, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1, 1, 0, 1, 1],
  [1, 1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1, 0, 0, 0, 0],
  [1, 1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 0, 0, 0, 1, 1],
  [1, 1, 2, 2, 2, 2, 0, 2, 2, 2, 2, 1, 0, 1, 0, 1],
  [0, 0, 0, 2, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0],
  [0, 0, 1, 0, 1, 2, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0],
]

export const initialWarehouses: WarehouseRecord[] = [
  {
    id: 'wh-sby',
    name: 'Surabaya Warehouse',
    shortName: 'Surabaya',
    code: 'WH-SBY',
    region: 'East Java',
    city: 'Rungkut, Surabaya',
    address: 'Jl. Rungkut Industri III No. 18, Surabaya',
    type: 'Distribution center',
    hours: '24/7',
    manager: 'Rina Aditya',
    status: 'Active',
    floorArea: 4200,
    binsTotal: 240,
    binsUsed: 154,
    docks: 4,
    skus: 486,
    valueShort: '1.2',
    valueUnit: 'B',
    valueFull: 'IDR 1.2B',
    dockToStock: 2.9,
    utilization: 64,
    photo: whIcons.photoSurabaya,
    heroPhoto: whIcons.photoSurabaya,
    useBins: true,
    allowNegative: false,
    zones: buildZonesForWarehouse('Surabaya', 64),
    heatmap: baseHeatmap,
    docksToday: [
      { id: 'd11', time: '08:30', kind: 'in', ref: 'GRN-0095', meta: 'PT Aneka Polymer · 8 pallets', dock: 'Dock 1' },
      { id: 'd12', time: '14:00', kind: 'transfer', ref: 'TR-0182', meta: 'From Semarang · 128 units', dock: 'Dock 4' },
    ],
  },
  {
    id: 'wh-smg',
    name: 'Semarang Warehouse',
    shortName: 'Semarang',
    code: 'WH-SMG',
    region: 'Central Java',
    city: 'Kaligawe, Semarang',
    address: 'Jl. Raya Kaligawe Km 7, Genuk, Semarang',
    type: 'Distribution center',
    hours: '24/7',
    manager: 'Dewi Kartika',
    status: 'Active',
    floorArea: 4800,
    binsTotal: 320,
    binsUsed: 294,
    docks: 4,
    skus: 512,
    valueShort: '980',
    valueUnit: 'M',
    valueFull: 'IDR 980M',
    dockToStock: 3.4,
    utilization: 92,
    photo: whIcons.photoJakarta,
    heroPhoto: whIcons.photoHero,
    useBins: true,
    allowNegative: false,
    zones: buildZonesForWarehouse('Semarang', 92),
    heatmap: baseHeatmap,
    docksToday: [
      { id: 'd5', time: '08:00', kind: 'in', ref: 'GRN-0093', meta: 'PT Sinar Logistik · 12 pallets', dock: 'Dock 1' },
      { id: 'd6', time: '09:30', kind: 'transfer', ref: 'TR-0182', meta: 'From Surabaya · 24 rolls', dock: 'Dock 2' },
      { id: 'd7', time: '11:00', kind: 'out', ref: 'SO-2215', meta: 'To Toko Maju · 48 cartons', dock: 'Dock 3' },
      { id: 'd8', time: '14:00', kind: 'in', ref: 'GRN-0094', meta: 'CV Prima Packaging · 6 pallets', dock: 'Dock 1' },
    ],
  },
  {
    id: 'wh-jkt',
    name: 'Jakarta Warehouse',
    shortName: 'Jakarta',
    code: 'WH-JKT',
    region: 'West Java',
    city: 'Cakung, Jakarta Timur',
    address: 'Jl. Cakung Cilincing Km 3, Jakarta Timur',
    type: 'Distribution center',
    hours: '24/7',
    manager: 'Budi Santoso',
    status: 'Active',
    floorArea: 5600,
    binsTotal: 280,
    binsUsed: 199,
    docks: 6,
    skus: 398,
    valueShort: '1.4',
    valueUnit: 'B',
    valueFull: 'IDR 1.4B',
    dockToStock: 2.8,
    utilization: 71,
    photo: whIcons.photoMedan,
    heroPhoto: whIcons.photoMedan,
    useBins: true,
    allowNegative: false,
    zones: buildZonesForWarehouse('Jakarta', 71),
    heatmap: baseHeatmap,
    docksToday: [
      { id: 'd1', time: '08:00', kind: 'in', ref: 'GRN-0098', meta: 'PT Mega Karton · 14 pallets', dock: 'Dock 1' },
      { id: 'd2', time: '10:30', kind: 'out', ref: 'TR-0185', meta: 'To Bandung · 64 units', dock: 'Dock 2' },
      { id: 'd3', time: '13:15', kind: 'transfer', ref: 'TR-0179', meta: 'From Surabaya · 96 units', dock: 'Dock 4' },
      { id: 'd4', time: '15:30', kind: 'out', ref: 'SO-2218', meta: 'To Mitra Retail · 62 cartons', dock: 'Dock 3' },
    ],
  },
  {
    id: 'wh-mdn',
    name: 'Medan Warehouse',
    shortName: 'Medan',
    code: 'WH-MDN',
    region: 'Sumatra',
    city: 'KIM II, Medan',
    address: 'Kawasan Industri Medan II Kav. 14, Medan',
    type: 'Cold storage',
    hours: 'Mon–Sat · 07:00–19:00',
    manager: 'Hendra Wijaya',
    status: 'Active',
    floorArea: 2600,
    binsTotal: 160,
    binsUsed: 77,
    docks: 2,
    skus: 214,
    valueShort: '420',
    valueUnit: 'M',
    valueFull: 'IDR 420M',
    dockToStock: 3.6,
    utilization: 48,
    photo: whIcons.photoHero,
    heroPhoto: whIcons.photoHero,
    useBins: true,
    allowNegative: false,
    zones: buildZonesForWarehouse('Medan', 48),
    heatmap: baseHeatmap,
    docksToday: [
      { id: 'd13', time: '10:00', kind: 'in', ref: 'GRN-0092', meta: 'Cold dock inspection · 6 pallets', dock: 'Dock 1' },
    ],
  },
  {
    id: 'wh-bdg',
    name: 'Bandung Warehouse',
    shortName: 'Bandung',
    code: 'WH-BDG',
    region: 'West Java',
    city: 'Gedebage, Bandung',
    address: 'Jl. Soekarno-Hatta No. 412, Gedebage, Bandung',
    type: 'Distribution center',
    hours: 'Mon–Sat · 07:00–19:00',
    manager: 'Andi Rahman',
    status: 'Maintenance',
    floorArea: 3200,
    binsTotal: 120,
    binsUsed: 34,
    docks: 3,
    skus: 168,
    valueShort: '210',
    valueUnit: 'M',
    valueFull: 'IDR 210M',
    dockToStock: 4.1,
    utilization: 28,
    photo: whIcons.photoSurabaya,
    heroPhoto: whIcons.photoSurabaya,
    useBins: true,
    allowNegative: false,
    zones: buildZonesForWarehouse('Bandung', 28),
    heatmap: baseHeatmap,
    docksToday: [
      { id: 'd9', time: '09:00', kind: 'out', ref: 'TR-0180', meta: 'To Semarang · 140 units', dock: 'Dock 1' },
      { id: 'd10', time: '16:30', kind: 'transfer', ref: 'TR-0185', meta: 'From Jakarta · 64 units', dock: 'Dock 2' },
    ],
  },
]

export function computeNetworkMetrics(list: WarehouseRecord[]) {
  const totalBins = list.reduce((sum, w) => sum + w.binsTotal, 0)
  const totalUsed = list.reduce((sum, w) => sum + w.binsUsed, 0)
  const networkPct = totalBins > 0 ? Math.round((totalUsed / totalBins) * 100) : 0
  const byUtil = [...list].sort((a, b) => b.utilization - a.utilization)
  return {
    totalBins,
    totalUsed,
    networkPct,
    highest: byUtil[0],
    lowest: byUtil[byUtil.length - 1],
  }
}
