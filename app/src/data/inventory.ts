import { lowStock, type Product } from './mock'
import { rd } from '../lib/dates'

export const categories = [
  'Packaging',
  'Material Handling',
  'Safety',
  'Tools',
  'Spare Parts',
  'Consumables',
] as const
export type CategoryKey = (typeof categories)[number]

export const warehouseNames = ['Jakarta', 'Surabaya', 'Semarang', 'Bandung', 'Medan'] as const
export type WarehouseName = (typeof warehouseNames)[number]

export const units = ['roll', 'box', 'unit', 'pallet', 'pcs', 'drum', 'pack', 'pair', 'kg'] as const
export const taxes = ['VAT 11%', 'PPN 12%', 'Tax exempt 0%'] as const

export type ProductLocation = {
  id: string
  warehouse: WarehouseName
  zone: string
  bin: string
  batch: string
  expiry: string
  qty: number
  max: number
  reserved: number
}

export type ProductMovement = {
  id: string
  date: string
  type: 'pick' | 'receive' | 'transfer' | 'adjust'
  title: string
  ref: string
  location: string
  user: string
  qty: number
  balance: number
}

export type ProductVariant = {
  id: string
  name: string
  sku: string
  barcode: string
  unitCost: number
  onHand: number
  max: number
  rop: number
}

export type ProductSupplier = {
  id: string
  name: string
  initials: string
  sku: string
  unitCost: number
  leadTime: number
  moq: number
  lastPo: string
  preferred: boolean
}

export type SupplierOption = {
  id: string
  name: string
  initials: string
  leadTime: number
  moq: number
}

export const supplierDirectory: SupplierOption[] = [
  { id: 's1', name: 'PT Sinar Logistik', initials: 'SL', leadTime: 5, moq: 24 },
  { id: 's2', name: 'CV Prima Packaging', initials: 'PP', leadTime: 4, moq: 40 },
  { id: 's3', name: 'PT Jaya Safety Indo', initials: 'JS', leadTime: 7, moq: 12 },
  { id: 's4', name: 'PT Karya Teknik', initials: 'KT', leadTime: 6, moq: 10 },
  { id: 's5', name: 'PT Nusantara Polymer', initials: 'NP', leadTime: 5, moq: 50 },
]

export type CatalogProduct = Product & {
  barcode: string
  category: CategoryKey
  productType: 'stock' | 'non_stock' | 'kit'
  status: 'active' | 'draft' | 'archived'
  description: string
  bin: string
  minQty: number
  reserved: number
  incoming: number
  unitCost: number
  sellingPrice: number
  tax: string
  dimensions: string
  tracking: string
  updatedAt: string
  image?: string
  images: string[]
  series12W: number[]
  events12W?: { index: number; label: string; tone: 'brand' | 'err' }[]
  locations: ProductLocation[]
  movements: ProductMovement[]
  variants: ProductVariant[]
  variantOptions?: { name: string; values: string[] }[]
  suppliers: ProductSupplier[]
  autoSuggestPo?: boolean
}

export type BinSlot = {
  code: string
  zone: 'Zone A' | 'Zone B' | 'Zone C' | 'Staging'
  occupancy: 'empty' | 'partly' | 'full'
  fillPct: number
  rackType: string
  capacityText: string
}

export const binZones: { key: BinSlot['zone']; count: number; prefix: string }[] = [
  { key: 'Zone A', count: 24, prefix: 'A' },
  { key: 'Zone B', count: 16, prefix: 'B' },
  { key: 'Zone C', count: 12, prefix: 'C' },
  { key: 'Staging', count: 4, prefix: 'S' },
]

export const warehouseBins: BinSlot[] = binZones.flatMap((z) =>
  Array.from({ length: z.count }, (_, idx) => {
    const code = `${z.prefix}-${String(idx + 1).padStart(2, '0')}`
    const fullCodes = new Set(['A-03', 'A-07', 'A-11', 'B-02', 'B-09', 'C-04'])
    const partlyCodes = new Set(['A-01', 'A-04', 'A-09', 'A-14', 'A-18', 'B-01', 'B-04', 'B-06', 'C-02', 'C-07', 'S-01'])
    const occupancy: BinSlot['occupancy'] = fullCodes.has(code)
      ? 'full'
      : partlyCodes.has(code)
        ? 'partly'
        : idx % 5 === 0
          ? 'partly'
          : 'empty'
    const fillPct = occupancy === 'full' ? 100 : occupancy === 'partly' ? (code === 'A-14' ? 12 : 38 + ((idx * 17) % 45)) : 0
    return {
      code,
      zone: z.key,
      occupancy,
      fillPct,
      rackType: z.key === 'Staging' ? 'Floor lane' : 'Racking',
      capacityText: z.key === 'Staging' ? 'Staging pallet · 3.0 m bay' : `${fillPct}% used · fits 24 rolls · 2.4 m height`,
    }
  }),
)

type ExtraSeed = {
  id: string
  name: string
  sku: string
  warehouse: WarehouseName
  zone: string
  unit: string
  onHand: number
  max: number
  rop: number
  suggest: number
  barcode: string
  category: CategoryKey
  bin: string
  unitCost: number
  sellingPrice: number
  reserved?: number
  incoming?: number
  dimensions?: string
  supplierIdx?: number
  image?: string
  variants?: ProductVariant[]
}

const seedItems: ExtraSeed[] = [
  {
    ...lowStock[0],
    warehouse: 'Surabaya',
    zone: 'Zone A',
    barcode: '8991234567890',
    category: 'Packaging',
    bin: 'A-03',
    unitCost: 42500,
    sellingPrice: 55000,
    reserved: 12,
    incoming: 200,
    dimensions: '50 × 10 × 10 cm · 2.4 kg',
    variants: [
      { id: 'v1', name: '300 mm · 17 µm', sku: 'SKU-SF-300-011', barcode: '8991234567801', unitCost: 34000, onHand: 18, max: 120, rop: 30 },
      { id: 'v2', name: '300 mm · 23 µm', sku: 'SKU-SF-300-012', barcode: '8991234567802', unitCost: 38000, onHand: 14, max: 120, rop: 25 },
      { id: 'v3', name: '500 mm · 17 µm', sku: 'SKU-SF-500-013', barcode: '8991234567803', unitCost: 40500, onHand: 22, max: 120, rop: 30 },
      { id: 'v4', name: '500 mm · 23 µm', sku: 'SKU-SF-500-014', barcode: '8991234567890', unitCost: 42500, onHand: 30, max: 120, rop: 35 },
    ],
  },
  {
    ...lowStock[1],
    warehouse: 'Jakarta',
    zone: 'Zone C',
    barcode: '8991234567891',
    category: 'Material Handling',
    bin: 'C-11',
    unitCost: 685000,
    sellingPrice: 890000,
    reserved: 0,
    incoming: 20,
    dimensions: '115 × 52 × 48 cm',
    supplierIdx: 3,
  },
  {
    ...lowStock[2],
    warehouse: 'Medan',
    zone: 'Zone B',
    barcode: '8991234567892',
    category: 'Packaging',
    bin: 'B-02',
    unitCost: 14500,
    sellingPrice: 19500,
    reserved: 4,
    incoming: 120,
    dimensions: '48 mm × 90 m',
    supplierIdx: 1,
  },
  {
    ...lowStock[3],
    warehouse: 'Semarang',
    zone: 'Zone A',
    barcode: '8991234567893',
    category: 'Tools',
    bin: 'A-07',
    unitCost: 145000,
    sellingPrice: 195000,
    reserved: 12,
    incoming: 300,
    dimensions: '28 × 14 × 10 cm',
    supplierIdx: 3,
  },
  {
    ...lowStock[4],
    warehouse: 'Bandung',
    zone: 'Zone D',
    barcode: '8991234567894',
    category: 'Tools',
    bin: 'D-01',
    unitCost: 38000,
    sellingPrice: 52000,
    reserved: 2,
    incoming: 120,
    dimensions: '16 × 6 × 2 cm',
    supplierIdx: 1,
  },
  { id: 'p6', name: 'Corrugated Carton 40×30', sku: 'SKU-CC-403-021', warehouse: 'Surabaya', zone: 'Zone A', unit: 'pcs', onHand: 380, max: 500, rop: 120, suggest: 0, barcode: '8991234567895', category: 'Packaging', bin: 'A-04', unitCost: 9200, sellingPrice: 13500, supplierIdx: 1 },
  { id: 'p7', name: 'Euro Pallet 1200×800', sku: 'SKU-EP-120-003', warehouse: 'Jakarta', zone: 'Zone A', unit: 'unit', onHand: 142, max: 200, rop: 45, suggest: 0, barcode: '8991234567896', category: 'Material Handling', bin: 'A-14', unitCost: 215000, sellingPrice: 280000, supplierIdx: 0 },
  { id: 'p8', name: 'Safety Helmet White ANSI', sku: 'SKU-SH-WH-019', warehouse: 'Semarang', zone: 'Zone B', unit: 'pcs', onHand: 96, max: 140, rop: 30, suggest: 0, barcode: '8991234567897', category: 'Safety', bin: 'B-04', unitCost: 78000, sellingPrice: 105000, supplierIdx: 2 },
  { id: 'p9', name: 'Bubble Wrap 125cm Roll', sku: 'SKU-BW-125-008', warehouse: 'Bandung', zone: 'Zone B', unit: 'roll', onHand: 224, max: 180, rop: 40, suggest: 0, barcode: '8991234567898', category: 'Packaging', bin: 'B-06', unitCost: 112000, sellingPrice: 148000, supplierIdx: 4 },
  { id: 'p10', name: 'Electric Pallet Jack Battery', sku: 'SKU-PJ-BAT-004', warehouse: 'Surabaya', zone: 'Zone C', unit: 'unit', onHand: 19, max: 30, rop: 8, suggest: 0, barcode: '8991234567899', category: 'Spare Parts', bin: 'C-01', unitCost: 4850000, sellingPrice: 5900000, supplierIdx: 3 },
  { id: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', warehouse: 'Jakarta', zone: 'Zone C', unit: 'roll', onHand: 44, max: 300, rop: 75, suggest: 200, barcode: '8991234567900', category: 'Consumables', bin: 'C-05', unitCost: 32000, sellingPrice: 44000, supplierIdx: 1 },
  { id: 'p12', name: 'Steel Toe Work Boots 42', sku: 'SKU-SB-042-015', warehouse: 'Medan', zone: 'Zone B', unit: 'pair', onHand: 64, max: 100, rop: 24, suggest: 0, barcode: '8991234567901', category: 'Safety', bin: 'B-08', unitCost: 345000, sellingPrice: 450000, supplierIdx: 2 },
  { id: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', warehouse: 'Semarang', zone: 'Zone A', unit: 'roll', onHand: 188, max: 240, rop: 60, suggest: 0, barcode: '8991234567902', category: 'Packaging', bin: 'A-16', unitCost: 84000, sellingPrice: 110000, supplierIdx: 4 },
  { id: 'p14', name: 'Hand Barcode Scanner BT', sku: 'SKU-HS-BT-006', warehouse: 'Jakarta', zone: 'Zone C', unit: 'unit', onHand: 0, max: 40, rop: 10, suggest: 24, barcode: '8991234567903', category: 'Tools', bin: 'C-08', unitCost: 920000, sellingPrice: 1190000, supplierIdx: 3 },
  { id: 'p15', name: 'Nitrile Cut-Resist Gloves L', sku: 'SKU-NG-0L-041', warehouse: 'Bandung', zone: 'Zone B', unit: 'pair', onHand: 260, max: 400, rop: 90, suggest: 0, barcode: '8991234567904', category: 'Safety', bin: 'B-11', unitCost: 26500, sellingPrice: 36000, supplierIdx: 2 },
  { id: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', warehouse: 'Surabaya', zone: 'Zone A', unit: 'roll', onHand: 92, max: 140, rop: 35, suggest: 0, barcode: '8991234567905', category: 'Packaging', bin: 'A-19', unitCost: 138000, sellingPrice: 175000, supplierIdx: 1 },
  { id: 'p17', name: 'Desiccant Silica Gel 50g', sku: 'SKU-SG-050-055', warehouse: 'Medan', zone: 'Zone B', unit: 'pack', onHand: 36, max: 240, rop: 60, suggest: 150, barcode: '8991234567906', category: 'Consumables', bin: 'B-05', unitCost: 18500, sellingPrice: 25000, supplierIdx: 4 },
  { id: 'p18', name: 'Hydraulic Floor Scale 2T', sku: 'SKU-FS-2T-002', warehouse: 'Semarang', zone: 'Staging', unit: 'unit', onHand: 11, max: 16, rop: 4, suggest: 0, barcode: '8991234567907', category: 'Material Handling', bin: 'S-01', unitCost: 6200000, sellingPrice: 7800000, supplierIdx: 3 },
  { id: 'p19', name: 'Thermal Ribbon Wax 110×300', sku: 'SKU-TR-110-029', warehouse: 'Bandung', zone: 'Zone C', unit: 'roll', onHand: 340, max: 280, rop: 65, suggest: 0, barcode: '8991234567908', category: 'Consumables', bin: 'C-03', unitCost: 48000, sellingPrice: 64000, supplierIdx: 1 },
  { id: 'p20', name: 'Hi-Vis Vest Reflective L', sku: 'SKU-HV-0L-033', warehouse: 'Jakarta', zone: 'Zone B', unit: 'pcs', onHand: 155, max: 200, rop: 45, suggest: 0, barcode: '8991234567909', category: 'Safety', bin: 'B-12', unitCost: 49000, sellingPrice: 68000, supplierIdx: 2 },
  { id: 'p21', name: 'Shrink Gun Propane Torch', sku: 'SKU-PT-SG-011', warehouse: 'Surabaya', zone: 'Zone C', unit: 'unit', onHand: 14, max: 24, rop: 6, suggest: 0, barcode: '8991234567910', category: 'Tools', bin: 'C-06', unitCost: 1420000, sellingPrice: 1850000, supplierIdx: 3 },
  { id: 'p22', name: 'Forklift Polyurethane Wheel', sku: 'SKU-FW-PU-007', warehouse: 'Semarang', zone: 'Zone C', unit: 'pcs', onHand: 38, max: 60, rop: 15, suggest: 0, barcode: '8991234567911', category: 'Spare Parts', bin: 'C-09', unitCost: 540000, sellingPrice: 720000, supplierIdx: 3 },
  { id: 'p23', name: 'Fragile Warning Tape 48mm', sku: 'SKU-FT-48M-044', warehouse: 'Medan', zone: 'Zone A', unit: 'roll', onHand: 0, max: 320, rop: 80, suggest: 200, barcode: '8991234567912', category: 'Packaging', bin: 'A-21', unitCost: 16800, sellingPrice: 23000, supplierIdx: 1 },
  { id: 'p24', name: 'Crate Divider Foam PE', sku: 'SKU-CD-PE-026', warehouse: 'Bandung', zone: 'Zone A', unit: 'pcs', onHand: 210, max: 300, rop: 75, suggest: 0, barcode: '8991234567913', category: 'Packaging', bin: 'A-10', unitCost: 22000, sellingPrice: 30000, supplierIdx: 4 },
  { id: 'p25', name: 'Cordless Drill 18V Kit', sku: 'SKU-CD-18V-005', warehouse: 'Jakarta', zone: 'Zone C', unit: 'unit', onHand: 12, max: 32, rop: 10, suggest: 0, barcode: '8991234567914', category: 'Tools', bin: 'C-10', unitCost: 1680000, sellingPrice: 2150000, supplierIdx: 3 },
  { id: 'p26', name: 'Corner Protector Cardboard', sku: 'SKU-CP-CB-038', warehouse: 'Surabaya', zone: 'Zone A', unit: 'pcs', onHand: 460, max: 600, rop: 150, suggest: 0, barcode: '8991234567915', category: 'Packaging', bin: 'A-06', unitCost: 7500, sellingPrice: 10500, supplierIdx: 0 },
  { id: 'p27', name: 'Industrial Floor Cleaner 20L', sku: 'SKU-FC-20L-012', warehouse: 'Semarang', zone: 'Staging', unit: 'drum', onHand: 58, max: 48, rop: 12, suggest: 0, barcode: '8991234567916', category: 'Consumables', bin: 'S-02', unitCost: 315000, sellingPrice: 410000, supplierIdx: 4 },
  { id: 'p28', name: 'Mesh Steel Rolling Cage', sku: 'SKU-RC-MS-001', warehouse: 'Jakarta', zone: 'Staging', unit: 'unit', onHand: 27, max: 40, rop: 10, suggest: 0, barcode: '8991234567917', category: 'Material Handling', bin: 'S-03', unitCost: 1950000, sellingPrice: 2490000, supplierIdx: 0 },
  { id: 'p29', name: 'Cable Ties Heavy Duty 300mm', sku: 'SKU-CT-300-061', warehouse: 'Medan', zone: 'Zone B', unit: 'pack', onHand: 175, max: 250, rop: 60, suggest: 0, barcode: '8991234567918', category: 'Consumables', bin: 'B-14', unitCost: 29000, sellingPrice: 39000, supplierIdx: 4 },
  { id: 'p30', name: 'Pallet Jack Seal Repair Kit', sku: 'SKU-PK-SL-013', warehouse: 'Bandung', zone: 'Zone C', unit: 'box', onHand: 22, max: 40, rop: 10, suggest: 0, barcode: '8991234567919', category: 'Spare Parts', bin: 'C-11', unitCost: 265000, sellingPrice: 350000, supplierIdx: 3 },
]

function buildProduct(s: ExtraSeed, index: number): CatalogProduct {
  const sup = supplierDirectory[s.supplierIdx ?? 0]
  const altSup = supplierDirectory[((s.supplierIdx ?? 0) + 1) % supplierDirectory.length]
  const otherWh = warehouseNames.filter((w) => w !== s.warehouse)
  const primaryQty = s.id === 'p1' ? 48 : Math.round(s.onHand * 0.58)
  const secondQty = s.id === 'p1' ? 24 : Math.round(s.onHand * 0.28)
  const thirdQty = Math.max(0, s.onHand - primaryQty - secondQty)

  const locations: ProductLocation[] =
    s.onHand === 0
      ? [
          {
            id: `${s.id}-loc-1`,
            warehouse: s.warehouse,
            zone: s.zone,
            bin: s.bin,
            batch: `BATCH-2026-${10 + index}`,
            expiry: '2027-08-30',
            qty: 0,
            max: Math.round(s.max * 0.5),
            reserved: 0,
          },
        ]
      : [
          {
            id: `${s.id}-loc-1`,
            warehouse: s.warehouse,
            zone: s.zone,
            bin: s.bin,
            batch: `BATCH-2026-${10 + index}`,
            expiry: '2027-08-30',
            qty: primaryQty,
            max: Math.round(s.max * 0.5),
            reserved: Math.min(primaryQty, s.reserved ?? 8),
          },
          {
            id: `${s.id}-loc-2`,
            warehouse: otherWh[0],
            zone: 'Zone A',
            bin: 'A-12',
            batch: `BATCH-2026-${20 + index}`,
            expiry: '2027-11-15',
            qty: secondQty,
            max: Math.round(s.max * 0.3),
            reserved: Math.min(secondQty, 4),
          },
          {
            id: `${s.id}-loc-3`,
            warehouse: otherWh[1],
            zone: 'Zone C',
            bin: 'C-04',
            batch: `BATCH-2026-${30 + index}`,
            expiry: '2028-02-01',
            qty: thirdQty,
            max: Math.round(s.max * 0.2),
            reserved: 0,
          },
        ]

  const baseSeries =
    s.id === 'p1'
      ? [236, 226, 214, 198, 318, 300, 180, 131, 118, 106, 96, 84]
      : Array.from({ length: 12 }, (_, k) => {
          const drift = Math.sin((k + index) * 0.65) * Math.max(8, s.max * 0.14)
          return Math.max(0, Math.round(s.onHand + (11 - k) * ((s.max * 0.35 - s.onHand) / 11) + drift))
        })
  baseSeries[11] = s.onHand

  const movements: ProductMovement[] = [
    {
      id: `${s.id}-m1`,
      date: `${rd(-2)}, 09:12`,
      type: 'pick',
      title: 'Picked for sales order',
      ref: `SO-${2210 + index}`,
      location: `${s.warehouse} Warehouse · ${s.bin}`,
      user: 'Rina A.',
      qty: -Math.max(4, Math.round(s.max * 0.08)),
      balance: s.onHand,
    },
    {
      id: `${s.id}-m2`,
      date: `${rd(-4)}, 14:40`,
      type: 'receive',
      title: 'Received from supplier',
      ref: `GRN-00${91 - index}`,
      location: `${s.warehouse} Warehouse · A-03`,
      user: 'Budi S.',
      qty: Math.max(12, Math.round(s.max * 0.16)),
      balance: s.onHand + Math.max(4, Math.round(s.max * 0.08)),
    },
    {
      id: `${s.id}-m3`,
      date: `${rd(-6)}, 11:20`,
      type: 'transfer',
      title: `Transfer to ${otherWh[0]}`,
      ref: `TR-01${82 + index}`,
      location: `${s.warehouse} → ${otherWh[0]} · in transit`,
      user: 'Claire N.',
      qty: -Math.max(6, Math.round(s.max * 0.05)),
      balance: s.onHand + Math.max(10, Math.round(s.max * 0.1)),
    },
    {
      id: `${s.id}-m4`,
      date: `${rd(-7)}, 08:05`,
      type: 'adjust',
      title: 'Cycle count',
      ref: `ADJ-04${12 + index}`,
      location: `${s.warehouse} Warehouse · ${s.bin}`,
      user: 'Dewi K.',
      qty: -4,
      balance: s.onHand + Math.max(14, Math.round(s.max * 0.12)),
    },
  ]

  return {
    id: s.id,
    name: s.name,
    sku: s.sku,
    warehouse: s.warehouse,
    zone: s.zone,
    unit: s.unit,
    onHand: s.onHand,
    max: s.max,
    rop: s.rop,
    suggest: s.suggest,
    barcode: s.barcode,
    category: s.category,
    productType: 'stock',
    status: 'active',
    description: `${s.name} stocked for regional fulfillment across Indonesian distribution hubs.`,
    bin: s.bin,
    minQty: Math.max(1, s.rop >= 30 ? Math.round((s.rop * 0.42) / 10) * 10 : Math.round(s.rop * 0.42)),
    reserved: s.reserved ?? 0,
    incoming: s.incoming ?? 0,
    unitCost: s.unitCost,
    sellingPrice: s.sellingPrice,
    tax: 'VAT 11%',
    dimensions: s.dimensions ?? '40 × 30 × 25 cm',
    tracking: 'Batches & expiry',
    updatedAt: 'updated 2 hours ago',
    image: s.image,
    images: s.image ? [s.image] : [],
    series12W: baseSeries,
    events12W:
      s.id === 'p1'
        ? [
            { index: 5, label: 'GRN-0071 · +180', tone: 'brand' },
            { index: 11, label: 'Below ROP', tone: 'err' },
          ]
        : undefined,
    locations,
    movements,
    variants: s.variants ?? [],
    variantOptions: s.variants?.length
      ? [
          { name: 'Width', values: ['300 mm', '500 mm'] },
          { name: 'Thickness', values: ['17 µm', '23 µm'] },
        ]
      : undefined,
    suppliers: [
      {
        id: sup.id,
        name: sup.name,
        initials: sup.initials,
        sku: `SUP-${s.sku.replace('SKU-', '')}`,
        unitCost: s.unitCost,
        leadTime: sup.leadTime,
        moq: sup.moq,
        lastPo: `PO-1042 · ${rd(-10)}`,
        preferred: true,
      },
      {
        id: altSup.id,
        name: altSup.name,
        initials: altSup.initials,
        sku: `ALT-${s.sku.replace('SKU-', '')}`,
        unitCost: Math.round(s.unitCost * 1.04),
        leadTime: altSup.leadTime + 2,
        moq: altSup.moq,
        lastPo: `PO-0991 · ${rd(-34)}`,
        preferred: false,
      },
    ],
    autoSuggestPo: true,
  }
}

export const initialCatalog: CatalogProduct[] = seedItems.map(buildProduct)

export function formatIdr(value: number): string {
  return `IDR ${Math.round(value).toLocaleString('en-US')}`
}

export function formatCompactIdr(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(Math.round(value))
}
