import { rd } from '../lib/dates'
export type SupplierStatus = 'preferred' | 'active' | 'on_hold' | 'blocked'

export type SupplierCatalogItem = {
  id: string
  productId?: string
  name: string
  sku: string
  supplierSku: string
  unitCost: number
  priceChangePct: number
  moq: number
  leadTimeDays: number
  unit: string
}

export type SupplierScoreMetric = {
  label: string
  pct: number
  targetPct: number
  tone: 'ok' | 'warn'
}

export type SupplierContact = {
  id: string
  name: string
  role: string
  phone: string
  email: string
  primary?: boolean
}

export type SupplierDoc = {
  id: string
  name: string
  meta: string
}

export type SupplierRecord = {
  id: string
  name: string
  initials: string
  category: string
  tags: string[]
  city: string
  sinceYear: number
  status: SupplierStatus
  leadTimeDays: number
  onTimePct: number
  fillRatePct: number
  avgLeadDays: number
  targetLeadDays: number
  openPos: number
  spendYtd: number
  spendLabel: string
  rating: number
  reviewsCount: number
  contactName: string
  phone: string
  email: string
  address: string
  paymentTerms: string
  currency: 'IDR' | 'USD'
  minOrder: number
  taxId: string
  contractUntil: string
  verifiedTax: boolean
  monthlySpend2026: number[]
  monthlySpend2025: number[]
  scorecard: SupplierScoreMetric[]
  products: SupplierCatalogItem[]
  contacts: SupplierContact[]
  documents: SupplierDoc[]
}

const defaultScorecard = (onTime: number): SupplierScoreMetric[] => [
  { label: 'Delivery on time', pct: onTime, targetPct: 95, tone: onTime >= 95 ? 'ok' : 'warn' },
  { label: 'Order accuracy', pct: Math.min(99, onTime + 4), targetPct: 97, tone: onTime + 4 >= 97 ? 'ok' : 'warn' },
  { label: 'Price stability', pct: Math.max(78, onTime - 3), targetPct: 90, tone: onTime - 3 >= 90 ? 'ok' : 'warn' },
  { label: 'Quality (no damage)', pct: Math.min(99, onTime + 2), targetPct: 98, tone: onTime + 2 >= 98 ? 'ok' : 'warn' },
  { label: 'Response time', pct: Math.max(72, onTime - 6), targetPct: 85, tone: onTime - 6 >= 85 ? 'ok' : 'warn' },
]

const sinarProducts: SupplierCatalogItem[] = [
  { id: 'sp-1', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', supplierSku: 'SL-SF500-23', unitCost: 42500, priceChangePct: 3.2, moq: 24, leadTimeDays: 5, unit: 'roll' },
  { id: 'sp-2', productId: 'p1', name: 'Stretch Film 500mm · 17µm', sku: 'SKU-SF-500-013', supplierSku: 'SL-SF500-17', unitCost: 38000, priceChangePct: 0, moq: 24, leadTimeDays: 5, unit: 'roll' },
  { id: 'sp-3', productId: 'p1', name: 'Stretch Film 300mm · 23µm', sku: 'SKU-SF-300-012', supplierSku: 'SL-SF300-23', unitCost: 33500, priceChangePct: 1.5, moq: 36, leadTimeDays: 5, unit: 'roll' },
  { id: 'sp-4', productId: 'p6', name: 'Carton Box 40×30×30', sku: 'SKU-CB-403-108', supplierSku: 'SL-CB-4033', unitCost: 6800, priceChangePct: -2.1, moq: 200, leadTimeDays: 7, unit: 'pcs' },
  { id: 'sp-5', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', supplierSku: 'SL-PWC-01', unitCost: 64000, priceChangePct: 0, moq: 12, leadTimeDays: 5, unit: 'pcs' },
  { id: 'sp-6', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-020', supplierSku: 'SL-TP48-C', unitCost: 11500, priceChangePct: 4.0, moq: 72, leadTimeDays: 3, unit: 'roll' },
  { id: 'sp-7', productId: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', supplierSku: 'SL-FDH-02', unitCost: 145000, priceChangePct: 0, moq: 10, leadTimeDays: 5, unit: 'pcs' },
  { id: 'sp-8', productId: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', supplierSku: 'SL-SB12-PP', unitCost: 82000, priceChangePct: -1.2, moq: 20, leadTimeDays: 4, unit: 'roll' },
  { id: 'sp-9', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', supplierSku: 'SL-KVF-75', unitCost: 134000, priceChangePct: 2.1, moq: 12, leadTimeDays: 6, unit: 'roll' },
  { id: 'sp-10', productId: 'p9', name: 'Bubble Wrap 125cm Roll', sku: 'SKU-BW-125-008', supplierSku: 'SL-BW125-R', unitCost: 109000, priceChangePct: 0, moq: 15, leadTimeDays: 5, unit: 'roll' },
]

export const initialSuppliers: SupplierRecord[] = [
  {
    id: 'sup-1',
    name: 'PT Sinar Logistik',
    initials: 'SL',
    category: 'Packaging & films',
    tags: ['Packaging', 'Films'],
    city: 'Semarang',
    sinceYear: 2021,
    status: 'preferred',
    leadTimeDays: 5,
    onTimePct: 94,
    fillRatePct: 98,
    avgLeadDays: 4.6,
    targetLeadDays: 5,
    openPos: 18,
    spendYtd: 1200000000,
    spendLabel: 'IDR 1.2B',
    rating: 4.8,
    reviewsCount: 38,
    contactName: 'Hendra Wijaya · Account manager',
    phone: '+62 24 7654 3210',
    email: 'sales@sinarlogistik.co.id',
    address: 'Jl. Kaligawe Raya 88, Semarang',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 2000000,
    taxId: '01.234.567.8-512.000',
    contractUntil: `until ${rd(70, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [68, 92, 78, 114, 102, 134, 96, 122, 146, 118, 0, 0],
    monthlySpend2025: [54, 72, 65, 88, 92, 108, 84, 96, 112, 105, 98, 120],
    scorecard: [
      { label: 'Delivery on time', pct: 94, targetPct: 95, tone: 'warn' },
      { label: 'Order accuracy', pct: 98, targetPct: 97, tone: 'ok' },
      { label: 'Price stability', pct: 91, targetPct: 90, tone: 'ok' },
      { label: 'Quality (no damage)', pct: 96, targetPct: 98, tone: 'warn' },
      { label: 'Response time', pct: 88, targetPct: 85, tone: 'ok' },
    ],
    products: sinarProducts,
    contacts: [
      { id: 'c1', name: 'Hendra Wijaya', role: 'Account manager', phone: '+62 24 7654 3210', email: 'hendra@sinarlogistik.co.id', primary: true },
      { id: 'c2', name: 'Ratna Sari', role: 'Dispatch coordinator', phone: '+62 24 7654 3218', email: 'dispatch@sinarlogistik.co.id' },
      { id: 'c3', name: 'Fajar Pratama', role: 'AR & billing', phone: '+62 24 7654 3224', email: 'finance@sinarlogistik.co.id' },
    ],
    documents: [
      { id: 'sd1', name: 'Master Supply Agreement 2026.pdf', meta: `Signed ${rd(-283)} · 1.4 MB` },
      { id: 'sd2', name: 'NPWP & PKP Verification.pdf', meta: 'Verified · 310 KB' },
      { id: 'sd3', name: 'Q4 Price List Revision.xlsx', meta: `Effective ${rd(-21)} · 184 KB` },
    ],
  },
  {
    id: 'sup-2',
    name: 'CV Prima Packaging',
    initials: 'PP',
    category: 'Packaging',
    tags: ['Packaging', 'Cartons'],
    city: 'Jakarta',
    sinceYear: 2022,
    status: 'active',
    leadTimeDays: 7,
    onTimePct: 88,
    fillRatePct: 95,
    avgLeadDays: 6.8,
    targetLeadDays: 7,
    openPos: 6,
    spendYtd: 420000000,
    spendLabel: 'IDR 420M',
    rating: 4.5,
    reviewsCount: 24,
    contactName: 'Rudi Hartono · Key account',
    phone: '+62 21 5502 8910',
    email: 'orders@primapack.co.id',
    address: 'Jl. Raya Bekasi KM 22, Jakarta',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 1500000,
    taxId: '02.418.902.1-408.000',
    contractUntil: `until ${rd(-114, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [28, 36, 42, 38, 44, 52, 46, 40, 48, 46, 0, 0],
    monthlySpend2025: [22, 30, 34, 32, 38, 40, 36, 35, 42, 38, 40, 44],
    scorecard: defaultScorecard(88),
    products: [
      { id: 'pp-1', productId: 'p6', name: 'Corrugated Carton 40×30', sku: 'SKU-CC-403-021', supplierSku: 'PP-CC4030', unitCost: 9200, priceChangePct: 1.8, moq: 100, leadTimeDays: 7, unit: 'pcs' },
      { id: 'pp-2', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', supplierSku: 'PP-PT48', unitCost: 14500, priceChangePct: 0, moq: 48, leadTimeDays: 4, unit: 'roll' },
      { id: 'pp-3', productId: 'p16', name: 'Kraft Void Fill Paper 75cm', sku: 'SKU-KP-750-018', supplierSku: 'PP-KRF75', unitCost: 138000, priceChangePct: -1.4, moq: 10, leadTimeDays: 7, unit: 'roll' },
      { id: 'pp-4', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', supplierSku: 'PP-TL100', unitCost: 32000, priceChangePct: 0, moq: 40, leadTimeDays: 5, unit: 'roll' },
    ],
    contacts: [
      { id: 'c4', name: 'Rudi Hartono', role: 'Key account', phone: '+62 21 5502 8910', email: 'rudi@primapack.co.id', primary: true },
      { id: 'c5', name: 'Maya Putri', role: 'Warehouse dispatch', phone: '+62 21 5502 8911', email: 'dispatch@primapack.co.id' },
    ],
    documents: [
      { id: 'sd4', name: 'Vendor Onboarding Pack.pdf', meta: `Signed ${rd(-232)} · 920 KB` },
    ],
  },
  {
    id: 'sup-3',
    name: 'PT Baja Hidrolik Nusantara',
    initials: 'BH',
    category: 'Material handling',
    tags: ['Material handling', 'Equipment'],
    city: 'Surabaya',
    sinceYear: 2020,
    status: 'preferred',
    leadTimeDays: 14,
    onTimePct: 91,
    fillRatePct: 97,
    avgLeadDays: 13.1,
    targetLeadDays: 14,
    openPos: 4,
    spendYtd: 980000000,
    spendLabel: 'IDR 980M',
    rating: 4.7,
    reviewsCount: 31,
    contactName: 'Agus Setiawan · Sales engineering',
    phone: '+62 31 8419 7720',
    email: 'sales@bajahidrolik.co.id',
    address: 'Kawasan Industri Rungkut Blok H-12, Surabaya',
    paymentTerms: 'NET 45',
    currency: 'IDR',
    minOrder: 5000000,
    taxId: '01.889.114.2-615.000',
    contractUntil: `until ${rd(70, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [80, 95, 70, 110, 98, 125, 105, 88, 112, 97, 0, 0],
    monthlySpend2025: [60, 74, 68, 82, 90, 94, 88, 76, 95, 89, 85, 102],
    scorecard: defaultScorecard(91),
    products: [
      { id: 'bh-1', productId: 'p2', name: 'Hand Truck Foldable', sku: 'SKU-HT-FD-022', supplierSku: 'BH-HT300', unitCost: 685000, priceChangePct: 0, moq: 4, leadTimeDays: 14, unit: 'unit' },
      { id: 'bh-2', productId: 'p7', name: 'Euro Pallet 1200×800', sku: 'SKU-EP-120-003', supplierSku: 'BH-EP120', unitCost: 215000, priceChangePct: -1.8, moq: 20, leadTimeDays: 10, unit: 'unit' },
      { id: 'bh-3', productId: 'p18', name: 'Hydraulic Floor Scale 2T', sku: 'SKU-FS-2T-002', supplierSku: 'BH-FS2000', unitCost: 6200000, priceChangePct: 2.5, moq: 1, leadTimeDays: 14, unit: 'unit' },
    ],
    contacts: [
      { id: 'c6', name: 'Agus Setiawan', role: 'Sales engineering', phone: '+62 31 8419 7720', email: 'agus@bajahidrolik.co.id', primary: true },
    ],
    documents: [
      { id: 'sd5', name: 'SLA & Calibration Terms.pdf', meta: `Renewed ${rd(-82)} · 680 KB` },
    ],
  },
  {
    id: 'sup-4',
    name: 'UD Safety First',
    initials: 'SF',
    category: 'Safety & PPE',
    tags: ['Safety', 'PPE'],
    city: 'Bandung',
    sinceYear: 2023,
    status: 'active',
    leadTimeDays: 4,
    onTimePct: 97,
    fillRatePct: 99,
    avgLeadDays: 3.8,
    targetLeadDays: 4,
    openPos: 3,
    spendYtd: 186000000,
    spendLabel: 'IDR 186M',
    rating: 4.9,
    reviewsCount: 19,
    contactName: 'Siti Nurhaliza · Account rep',
    phone: '+62 22 7310 4455',
    email: 'halo@safetyfirst.co.id',
    address: 'Jl. Soekarno Hatta 412, Bandung',
    paymentTerms: 'NET 15',
    currency: 'IDR',
    minOrder: 1000000,
    taxId: '03.112.440.9-424.000',
    contractUntil: `until ${rd(39, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [14, 18, 16, 22, 19, 20, 17, 21, 19, 20, 0, 0],
    monthlySpend2025: [10, 12, 14, 16, 15, 18, 14, 16, 17, 15, 16, 18],
    scorecard: defaultScorecard(97),
    products: [
      { id: 'sf-1', productId: 'p8', name: 'Safety Helmet White ANSI', sku: 'SKU-SH-WH-019', supplierSku: 'USF-SHW', unitCost: 78000, priceChangePct: 0, moq: 12, leadTimeDays: 4, unit: 'pcs' },
      { id: 'sf-2', productId: 'p12', name: 'Steel Toe Work Boots 42', sku: 'SKU-SB-042-015', supplierSku: 'USF-SB42', unitCost: 345000, priceChangePct: 2.0, moq: 6, leadTimeDays: 4, unit: 'pair' },
      { id: 'sf-3', productId: 'p15', name: 'Nitrile Cut-Resist Gloves L', sku: 'SKU-NG-0L-041', supplierSku: 'USF-NGL', unitCost: 26500, priceChangePct: -3.0, moq: 24, leadTimeDays: 3, unit: 'pair' },
      { id: 'sf-4', productId: 'p20', name: 'Hi-Vis Vest Reflective L', sku: 'SKU-HV-0L-033', supplierSku: 'USF-HVL', unitCost: 49000, priceChangePct: 0, moq: 20, leadTimeDays: 4, unit: 'pcs' },
    ],
    contacts: [
      { id: 'c7', name: 'Siti Nurhaliza', role: 'Account rep', phone: '+62 22 7310 4455', email: 'siti@safetyfirst.co.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-5',
    name: 'PT Energi Forklift',
    initials: 'EF',
    category: 'Spare parts',
    tags: ['Spare parts', 'Batteries'],
    city: 'Jakarta',
    sinceYear: 2021,
    status: 'on_hold',
    leadTimeDays: 12,
    onTimePct: 72,
    fillRatePct: 84,
    avgLeadDays: 14.5,
    targetLeadDays: 12,
    openPos: 2,
    spendYtd: 640000000,
    spendLabel: 'IDR 640M',
    rating: 3.9,
    reviewsCount: 15,
    contactName: 'Darmawan Putra · Service sales',
    phone: '+62 21 6512 9088',
    email: 'parts@energiforklift.co.id',
    address: 'Jl. Yos Sudarso Kav 19, Jakarta Utara',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 3000000,
    taxId: '01.992.341.0-044.000',
    contractUntil: 'under review',
    verifiedTax: true,
    monthlySpend2026: [52, 64, 48, 72, 60, 84, 58, 66, 70, 66, 0, 0],
    monthlySpend2025: [48, 54, 52, 60, 58, 64, 62, 58, 64, 60, 56, 62],
    scorecard: defaultScorecard(72),
    products: [
      { id: 'ef-1', productId: 'p10', name: 'Electric Pallet Jack Battery', sku: 'SKU-PJ-BAT-004', supplierSku: 'EF-BAT48', unitCost: 4850000, priceChangePct: 5.5, moq: 1, leadTimeDays: 12, unit: 'unit' },
      { id: 'ef-2', productId: 'p21', name: 'Shrink Gun Propane Torch', sku: 'SKU-PT-SG-011', supplierSku: 'EF-SG11', unitCost: 1420000, priceChangePct: 0, moq: 2, leadTimeDays: 10, unit: 'unit' },
    ],
    contacts: [
      { id: 'c8', name: 'Darmawan Putra', role: 'Service sales', phone: '+62 21 6512 9088', email: 'darmawan@energiforklift.co.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-6',
    name: 'CV Label Mandiri',
    initials: 'LM',
    category: 'Consumables',
    tags: ['Consumables', 'Labels'],
    city: 'Surabaya',
    sinceYear: 2022,
    status: 'active',
    leadTimeDays: 3,
    onTimePct: 95,
    fillRatePct: 98,
    avgLeadDays: 2.9,
    targetLeadDays: 3,
    openPos: 5,
    spendYtd: 92000000,
    spendLabel: 'IDR 92M',
    rating: 4.6,
    reviewsCount: 22,
    contactName: 'Rina Kurnia · Sales lead',
    phone: '+62 31 5920 3311',
    email: 'cs@labelmandiri.id',
    address: 'Jl. Margomulyo Indah Blok C-9, Surabaya',
    paymentTerms: 'NET 15',
    currency: 'IDR',
    minOrder: 500000,
    taxId: '04.221.678.3-604.000',
    contractUntil: `until ${rd(70, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [8, 9, 8, 10, 9, 11, 8, 10, 9, 10, 0, 0],
    monthlySpend2025: [6, 7, 7, 8, 8, 9, 7, 8, 8, 9, 8, 9],
    scorecard: defaultScorecard(95),
    products: [
      { id: 'lm-1', productId: 'p11', name: 'Thermal Label 100×150mm', sku: 'SKU-TL-100-032', supplierSku: 'LM-TL100', unitCost: 31000, priceChangePct: -1.5, moq: 20, leadTimeDays: 3, unit: 'roll' },
      { id: 'lm-2', productId: 'p19', name: 'Thermal Ribbon Wax 110×300', sku: 'SKU-TR-110-029', supplierSku: 'LM-TR110', unitCost: 48000, priceChangePct: 0, moq: 10, leadTimeDays: 3, unit: 'roll' },
      { id: 'lm-3', productId: 'p17', name: 'Desiccant Silica Gel 50g', sku: 'SKU-SG-050-055', supplierSku: 'LM-SG50', unitCost: 18500, priceChangePct: 1.2, moq: 50, leadTimeDays: 3, unit: 'pack' },
    ],
    contacts: [
      { id: 'c9', name: 'Rina Kurnia', role: 'Sales lead', phone: '+62 31 5920 3311', email: 'rina@labelmandiri.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-7',
    name: 'PT Kemasan Jaya',
    initials: 'KJ',
    category: 'Packaging',
    tags: ['Packaging', 'Tape & boxes'],
    city: 'Medan',
    sinceYear: 2022,
    status: 'active',
    leadTimeDays: 6,
    onTimePct: 86,
    fillRatePct: 92,
    avgLeadDays: 6.4,
    targetLeadDays: 6,
    openPos: 1,
    spendYtd: 154000000,
    spendLabel: 'IDR 154M',
    rating: 4.2,
    reviewsCount: 17,
    contactName: 'Taufik Hidayat · Regional manager',
    phone: '+62 61 4520 8891',
    email: 'sales@kemasanjaya.co.id',
    address: 'Jl. Medan-Belawan KM 11, Medan',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 1500000,
    taxId: '02.771.209.5-121.000',
    contractUntil: `until ${rd(-22, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [12, 16, 14, 18, 15, 19, 14, 16, 15, 15, 0, 0],
    monthlySpend2025: [10, 12, 11, 14, 13, 15, 12, 14, 14, 13, 12, 15],
    scorecard: defaultScorecard(86),
    products: [
      { id: 'kj-1', productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-017', supplierSku: 'KJ-PT48', unitCost: 14800, priceChangePct: 2.1, moq: 60, leadTimeDays: 6, unit: 'roll' },
      { id: 'kj-2', productId: 'p6', name: 'Carton Box 40×30×30', sku: 'SKU-CB-403-108', supplierSku: 'KJ-CB40', unitCost: 7400, priceChangePct: 8.8, moq: 100, leadTimeDays: 6, unit: 'pcs' },
      { id: 'kj-3', productId: 'p1', name: 'Stretch Film 500mm · 23µm', sku: 'SKU-SF-500-014', supplierSku: 'KJ-SF500', unitCost: 43000, priceChangePct: 1.2, moq: 24, leadTimeDays: 6, unit: 'roll' },
    ],
    contacts: [
      { id: 'c10', name: 'Taufik Hidayat', role: 'Regional manager', phone: '+62 61 4520 8891', email: 'taufik@kemasanjaya.co.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-8',
    name: 'CV Plastindo',
    initials: 'PL',
    category: 'Plastics',
    tags: ['Plastics', 'Wrap'],
    city: 'Jakarta',
    sinceYear: 2023,
    status: 'blocked',
    leadTimeDays: 9,
    onTimePct: 64,
    fillRatePct: 76,
    avgLeadDays: 11.2,
    targetLeadDays: 9,
    openPos: 0,
    spendYtd: 38000000,
    spendLabel: 'IDR 38M',
    rating: 3.4,
    reviewsCount: 9,
    contactName: 'Bambang Susilo · Sales desk',
    phone: '+62 21 5401 2299',
    email: 'admin@plastindo.id',
    address: 'Jl. Daan Mogot KM 18, Jakarta Barat',
    paymentTerms: 'COD',
    currency: 'IDR',
    minOrder: 1000000,
    taxId: '05.339.120.4-034.000',
    contractUntil: 'suspended',
    verifiedTax: false,
    monthlySpend2026: [6, 5, 4, 6, 4, 5, 3, 2, 2, 1, 0, 0],
    monthlySpend2025: [8, 9, 8, 7, 6, 8, 7, 6, 5, 5, 4, 4],
    scorecard: defaultScorecard(64),
    products: [
      { id: 'pl-1', productId: 'p9', name: 'Bubble Wrap 125cm Roll', sku: 'SKU-BW-125-008', supplierSku: 'PL-BW125', unitCost: 112000, priceChangePct: 3.5, moq: 10, leadTimeDays: 9, unit: 'roll' },
      { id: 'pl-2', productId: 'p13', name: 'Strapping Band PP 12mm', sku: 'SKU-ST-12M-027', supplierSku: 'PL-PP12', unitCost: 84000, priceChangePct: 0, moq: 20, leadTimeDays: 9, unit: 'roll' },
    ],
    contacts: [
      { id: 'c11', name: 'Bambang Susilo', role: 'Sales desk', phone: '+62 21 5401 2299', email: 'bambang@plastindo.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-9',
    name: 'PT Karya Teknik',
    initials: 'KT',
    category: 'Tools & hardware',
    tags: ['Tools', 'Scanners'],
    city: 'Semarang',
    sinceYear: 2021,
    status: 'preferred',
    leadTimeDays: 6,
    onTimePct: 93,
    fillRatePct: 97,
    avgLeadDays: 5.7,
    targetLeadDays: 6,
    openPos: 2,
    spendYtd: 310000000,
    spendLabel: 'IDR 310M',
    rating: 4.7,
    reviewsCount: 27,
    contactName: 'Nadia Kusuma · Enterprise sales',
    phone: '+62 24 8312 6610',
    email: 'sales@karyateknik.co.id',
    address: 'Jl. Majapahit 210, Semarang',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 1500000,
    taxId: '01.662.910.8-503.000',
    contractUntil: `until ${rd(70, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [24, 28, 30, 32, 29, 36, 31, 34, 32, 34, 0, 0],
    monthlySpend2025: [20, 22, 24, 25, 24, 28, 26, 28, 27, 29, 26, 30],
    scorecard: defaultScorecard(93),
    products: [
      { id: 'kt-1', productId: 'p14', name: 'Hand Barcode Scanner BT', sku: 'SKU-HS-BT-006', supplierSku: 'KT-HSBT', unitCost: 920000, priceChangePct: 0, moq: 4, leadTimeDays: 6, unit: 'unit' },
      { id: 'kt-2', productId: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', supplierSku: 'KT-FDH2', unitCost: 142000, priceChangePct: -2.0, moq: 10, leadTimeDays: 5, unit: 'pcs' },
    ],
    contacts: [
      { id: 'c12', name: 'Nadia Kusuma', role: 'Enterprise sales', phone: '+62 24 8312 6610', email: 'nadia@karyateknik.co.id', primary: true },
    ],
    documents: [],
  },
  {
    id: 'sup-10',
    name: 'UD Mitra Logam',
    initials: 'ML',
    category: 'Racking & hardware',
    tags: ['Racking', 'Hardware'],
    city: 'Bandung',
    sinceYear: 2024,
    status: 'active',
    leadTimeDays: 8,
    onTimePct: 90,
    fillRatePct: 94,
    avgLeadDays: 7.9,
    targetLeadDays: 8,
    openPos: 1,
    spendYtd: 128000000,
    spendLabel: 'IDR 128M',
    rating: 4.4,
    reviewsCount: 11,
    contactName: 'Eko Prasetyo · Owner',
    phone: '+62 22 6018 7732',
    email: 'order@mitralogam.id',
    address: 'Jl. Industri Barat 14, Cimahi, Bandung',
    paymentTerms: 'NET 30',
    currency: 'IDR',
    minOrder: 1000000,
    taxId: '06.104.889.2-421.000',
    contractUntil: `until ${rd(-52, { year: true })}`,
    verifiedTax: true,
    monthlySpend2026: [10, 12, 11, 14, 13, 15, 12, 14, 13, 14, 0, 0],
    monthlySpend2025: [8, 9, 9, 10, 11, 12, 10, 11, 12, 11, 12, 13],
    scorecard: defaultScorecard(90),
    products: [
      { id: 'ml-1', productId: 'p5', name: 'Pallet Wrap Cutter', sku: 'SKU-PW-CT-009', supplierSku: 'ML-PWC9', unitCost: 38000, priceChangePct: 0, moq: 20, leadTimeDays: 5, unit: 'pcs' },
    ],
    contacts: [
      { id: 'c13', name: 'Eko Prasetyo', role: 'Owner', phone: '+62 22 6018 7732', email: 'eko@mitralogam.id', primary: true },
    ],
    documents: [],
  },
]

export const supplierStatusMeta: Record<SupplierStatus, { label: string; bg: string }> = {
  preferred: { label: 'Preferred', bg: 'bg-ok-bg' },
  active: { label: 'Active', bg: 'bg-info-bg' },
  on_hold: { label: 'On hold', bg: 'bg-warn-bg' },
  blocked: { label: 'Blocked', bg: 'bg-err-bg' },
}
