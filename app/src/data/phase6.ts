import { TODAY, addDays, isoWeek, rd } from '../lib/dates'

/** ISO week number n weeks from the current one. */
const wk = (n: number) => isoWeek(addDays(TODAY, n * 7))
export type AnalyticsScenario = 'Q3 replenishment review' | 'Peak season surge (+25%)' | 'Supplier delay contingency'

export interface ForecastSkuProfile {
  productId: string
  name: string
  sku: string
  stockoutLabel: string
  daysLeft: number
  urgency: 'err' | 'warn' | 'ok'
  forecast30d: number
  unit: string
  deltaPct: number
  projectedDate: string
  accuracyPct: number
  mapePct: number
  suggestedOrder: number
  orderBy: string
  rop: number
  maxCap: number
  onHandNow: number
  incomingDay?: { date: string; qty: number }
  weeklyDemand: { week: string; dateRange: string; actual?: number; forecast: number; low: number; high: number; projectedStock: number; action: string; tone: 'warn' | 'err' | 'ok' | 'neutral' }[]
}

export const forecastSkuProfiles: ForecastSkuProfile[] = [
  {
    productId: 'p1',
    name: 'Stretch Film 500mm · 23µm',
    sku: 'SKU-SF-500-014',
    stockoutLabel: `Stockout ${rd(7)}`,
    daysLeft: 7,
    urgency: 'err',
    forecast30d: 312,
    unit: 'roll',
    deltaPct: 17,
    projectedDate: `${rd(7)}`,
    accuracyPct: 87,
    mapePct: 13,
    suggestedOrder: 416,
    orderBy: `${rd(2)}`,
    rop: 120,
    maxCap: 500,
    onHandNow: 84,
    incomingDay: { date: `${rd(7)}`, qty: 416 },
    weeklyDemand: [
      { week: `W${wk(0)}`, dateRange: `W${wk(0)} · ${rd(-3)}–${rd(3)}`, forecast: 74, low: 61, high: 87, projectedStock: 70, action: `Order by ${rd(2)}`, tone: 'warn' },
      { week: `W${wk(1)}`, dateRange: `W${wk(1)} · ${rd(4)}–${rd(10)}`, forecast: 78, low: 64, high: 92, projectedStock: 0, action: `Stockout ${rd(7)}`, tone: 'err' },
      { week: `W${wk(2)}`, dateRange: `W${wk(2)} · ${rd(11)}–${rd(17)}`, forecast: 82, low: 67, high: 97, projectedStock: 0, action: `PO arrives ${rd(7)} → 416`, tone: 'neutral' },
      { week: `W${wk(3)}`, dateRange: `W${wk(3)} · ${rd(18)}–${rd(24)}`, forecast: 76, low: 62, high: 90, projectedStock: 340, action: '—', tone: 'ok' },
      { week: `W${wk(4)}`, dateRange: `W${wk(4)} · ${rd(25)}–${rd(31)}`, forecast: 80, low: 66, high: 94, projectedStock: 260, action: 'Healthy cover', tone: 'ok' },
      { week: `W${wk(5)}`, dateRange: `W${wk(5)} · ${rd(32)}–${rd(38)}`, forecast: 85, low: 70, high: 100, projectedStock: 175, action: '—', tone: 'ok' },
    ],
  },
  {
    productId: 'p4',
    name: 'Pallet Wrap Cutter',
    sku: 'SKU-PW-CT-009',
    stockoutLabel: `Stockout ${rd(4)}`,
    daysLeft: 4,
    urgency: 'err',
    forecast30d: 48,
    unit: 'pcs',
    deltaPct: 24,
    projectedDate: `${rd(4)}`,
    accuracyPct: 84,
    mapePct: 16,
    suggestedOrder: 24,
    orderBy: `${rd(1)}`,
    rop: 12,
    maxCap: 40,
    onHandNow: 6,
    weeklyDemand: [
      { week: `W${wk(0)}`, dateRange: `W${wk(0)} · ${rd(-3)}–${rd(3)}`, forecast: 12, low: 9, high: 15, projectedStock: 3, action: `Order by ${rd(1)}`, tone: 'err' },
      { week: `W${wk(1)}`, dateRange: `W${wk(1)} · ${rd(4)}–${rd(10)}`, forecast: 14, low: 11, high: 17, projectedStock: 0, action: `Stockout ${rd(4)}`, tone: 'err' },
      { week: `W${wk(2)}`, dateRange: `W${wk(2)} · ${rd(11)}–${rd(17)}`, forecast: 11, low: 8, high: 14, projectedStock: 13, action: 'Reorder 24 pcs arrives', tone: 'neutral' },
      { week: `W${wk(3)}`, dateRange: `W${wk(3)} · ${rd(18)}–${rd(24)}`, forecast: 12, low: 9, high: 15, projectedStock: 19, action: '—', tone: 'ok' },
    ],
  },
  {
    productId: 'p9',
    name: 'Hand Truck Foldable',
    sku: 'SKU-HT-FD-022',
    stockoutLabel: 'Out of stock',
    daysLeft: 0,
    urgency: 'err',
    forecast30d: 64,
    unit: 'unit',
    deltaPct: 31,
    projectedDate: 'Today',
    accuracyPct: 91,
    mapePct: 9,
    suggestedOrder: 40,
    orderBy: 'Today',
    rop: 20,
    maxCap: 60,
    onHandNow: 0,
    weeklyDemand: [
      { week: `W${wk(0)}`, dateRange: `W${wk(0)} · ${rd(-3)}–${rd(3)}`, forecast: 16, low: 13, high: 19, projectedStock: 0, action: 'Out of stock · order today', tone: 'err' },
      { week: `W${wk(1)}`, dateRange: `W${wk(1)} · ${rd(4)}–${rd(10)}`, forecast: 18, low: 14, high: 22, projectedStock: 22, action: `PO arrives ${rd(14)}`, tone: 'neutral' },
      { week: `W${wk(2)}`, dateRange: `W${wk(2)} · ${rd(11)}–${rd(17)}`, forecast: 15, low: 12, high: 18, projectedStock: 32, action: '—', tone: 'ok' },
      { week: `W${wk(3)}`, dateRange: `W${wk(3)} · ${rd(18)}–${rd(24)}`, forecast: 15, low: 11, high: 19, projectedStock: 20, action: 'Watch ROP 20', tone: 'warn' },
    ],
  },
  {
    productId: 'p5',
    name: 'Safety Helmet Class E',
    sku: 'SKU-SH-CE-051',
    stockoutLabel: `Below ROP ${rd(12)}`,
    daysLeft: 12,
    urgency: 'warn',
    forecast30d: 180,
    unit: 'pcs',
    deltaPct: 12,
    projectedDate: `${rd(12)}`,
    accuracyPct: 89,
    mapePct: 11,
    suggestedOrder: 120,
    orderBy: `${rd(6)}`,
    rop: 60,
    maxCap: 200,
    onHandNow: 48,
    weeklyDemand: [
      { week: `W${wk(0)}`, dateRange: `W${wk(0)} · ${rd(-3)}–${rd(3)}`, forecast: 42, low: 35, high: 49, projectedStock: 36, action: `Order by ${rd(6)}`, tone: 'warn' },
      { week: `W${wk(1)}`, dateRange: `W${wk(1)} · ${rd(4)}–${rd(10)}`, forecast: 45, low: 38, high: 52, projectedStock: 18, action: 'Below ROP', tone: 'warn' },
      { week: `W${wk(2)}`, dateRange: `W${wk(2)} · ${rd(11)}–${rd(17)}`, forecast: 48, low: 40, high: 56, projectedStock: 90, action: 'Replenishment lands', tone: 'ok' },
      { week: `W${wk(3)}`, dateRange: `W${wk(3)} · ${rd(18)}–${rd(24)}`, forecast: 45, low: 37, high: 53, projectedStock: 115, action: '—', tone: 'ok' },
    ],
  },
  {
    productId: 'p3',
    name: 'Packing Tape 48mm',
    sku: 'SKU-PT-48-020',
    stockoutLabel: `Below ROP ${rd(10)}`,
    daysLeft: 10,
    urgency: 'warn',
    forecast30d: 132,
    unit: 'roll',
    deltaPct: 14,
    projectedDate: `${rd(10)}`,
    accuracyPct: 86,
    mapePct: 14,
    suggestedOrder: 72,
    orderBy: `${rd(5)}`,
    rop: 40,
    maxCap: 160,
    onHandNow: 30,
    weeklyDemand: [
      { week: `W${wk(0)}`, dateRange: `W${wk(0)} · ${rd(-3)}–${rd(3)}`, forecast: 30, low: 25, high: 35, projectedStock: 21, action: `Order by ${rd(5)}`, tone: 'warn' },
      { week: `W${wk(1)}`, dateRange: `W${wk(1)} · ${rd(4)}–${rd(10)}`, forecast: 34, low: 28, high: 40, projectedStock: 6, action: 'Below ROP', tone: 'err' },
      { week: `W${wk(2)}`, dateRange: `W${wk(2)} · ${rd(11)}–${rd(17)}`, forecast: 34, low: 29, high: 39, projectedStock: 56, action: 'Stock healthy', tone: 'ok' },
      { week: `W${wk(3)}`, dateRange: `W${wk(3)} · ${rd(18)}–${rd(24)}`, forecast: 34, low: 28, high: 40, projectedStock: 88, action: '—', tone: 'ok' },
    ],
  },
]

export interface ReorderSuggestionItem {
  id: string
  productId: string
  name: string
  sku: string
  supplierId: string
  supplierName: string
  warehouse: 'Semarang' | 'Jakarta' | 'Surabaya' | 'Medan' | 'Bandung'
  onHand: number
  rop: number
  coverDays: number
  suggestedQty: number
  unitCost: number
  orderBy: string
  etaLabel: string
  urgency: 'this_week' | 'urgent' | 'next_month'
  defaultChecked: boolean
}

export const initialReorderSuggestions: ReorderSuggestionItem[] = [
  {
    id: 'rs-1',
    productId: 'p1',
    name: 'Stretch Film 500mm · 23µm',
    sku: 'SKU-SF-500-014',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    warehouse: 'Semarang',
    onHand: 84,
    rop: 120,
    coverDays: 7,
    suggestedQty: 416,
    unitCost: 42500,
    orderBy: `${rd(2)}`,
    etaLabel: `ETA ${rd(7)}`,
    urgency: 'urgent',
    defaultChecked: true,
  },
  {
    id: 'rs-2',
    productId: 'p4',
    name: 'Pallet Wrap Cutter',
    sku: 'SKU-PW-CT-009',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    warehouse: 'Semarang',
    onHand: 6,
    rop: 12,
    coverDays: 4,
    suggestedQty: 24,
    unitCost: 62500,
    orderBy: `${rd(1)}`,
    etaLabel: `ETA ${rd(7)}`,
    urgency: 'urgent',
    defaultChecked: true,
  },
  {
    id: 'rs-3',
    productId: 'p9',
    name: 'Hand Truck Foldable',
    sku: 'SKU-HT-FD-022',
    supplierId: 'sup-3',
    supplierName: 'PT Baja Hidrolik Nusantara',
    warehouse: 'Surabaya',
    onHand: 0,
    rop: 20,
    coverDays: 0,
    suggestedQty: 40,
    unitCost: 1100000,
    orderBy: 'Today',
    etaLabel: `ETA ${rd(14)}`,
    urgency: 'urgent',
    defaultChecked: true,
  },
  {
    id: 'rs-4',
    productId: 'p5',
    name: 'Safety Helmet Class E',
    sku: 'SKU-SH-CE-051',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    warehouse: 'Jakarta',
    onHand: 48,
    rop: 60,
    coverDays: 12,
    suggestedQty: 120,
    unitCost: 185000,
    orderBy: `${rd(6)}`,
    etaLabel: `ETA ${rd(5)}`,
    urgency: 'this_week',
    defaultChecked: true,
  },
  {
    id: 'rs-5',
    productId: 'p3',
    name: 'Packing Tape 48mm',
    sku: 'SKU-PT-48-020',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    warehouse: 'Semarang',
    onHand: 30,
    rop: 40,
    coverDays: 10,
    suggestedQty: 72,
    unitCost: 11500,
    orderBy: `${rd(5)}`,
    etaLabel: `ETA ${rd(7)}`,
    urgency: 'this_week',
    defaultChecked: true,
  },
  {
    id: 'rs-6',
    productId: 'p6',
    name: 'Label Printer Ribbon',
    sku: 'SKU-LP-RB-210',
    supplierId: 'sup-6',
    supplierName: 'CV Label Mandiri',
    warehouse: 'Jakarta',
    onHand: 60,
    rop: 64,
    coverDays: 18,
    suggestedQty: 96,
    unitCost: 95833,
    orderBy: `${rd(11)}`,
    etaLabel: `ETA ${rd(17)}`,
    urgency: 'next_month',
    defaultChecked: false,
  },
  {
    id: 'rs-7',
    productId: 'p2',
    name: 'Stretch Film 300mm · 23µm',
    sku: 'SKU-SF-300-012',
    supplierId: 'sup-1',
    supplierName: 'PT Sinar Logistik',
    warehouse: 'Surabaya',
    onHand: 96,
    rop: 100,
    coverDays: 14,
    suggestedQty: 140,
    unitCost: 33500,
    orderBy: `${rd(9)}`,
    etaLabel: `ETA ${rd(13)}`,
    urgency: 'next_month',
    defaultChecked: false,
  },
  {
    id: 'rs-8',
    productId: 'p8',
    name: 'Safety Vest High-Vis L',
    sku: 'SKU-SV-HV-044',
    supplierId: 'sup-4',
    supplierName: 'UD Safety First',
    warehouse: 'Medan',
    onHand: 22,
    rop: 30,
    coverDays: 11,
    suggestedQty: 60,
    unitCost: 78000,
    orderBy: `${rd(7)}`,
    etaLabel: `ETA ${rd(12)}`,
    urgency: 'this_week',
    defaultChecked: false,
  },
]

export interface ReportTemplate {
  id: string
  title: string
  description: string
  iconBg: string
  iconKey: 'wallet' | 'aging' | 'movement' | 'lowStock' | 'supplier' | 'poSummary' | 'transferLead' | 'abc'
  route?: string
}

export const reportTemplates: ReportTemplate[] = [
  { id: 'tpl-val', title: 'Stock valuation', description: 'Value on hand by warehouse and category', iconBg: 'bg-brand-subtle', iconKey: 'wallet', route: '/reports/stock-valuation' },
  { id: 'tpl-age', title: 'Inventory aging', description: 'How long stock has been sitting', iconBg: 'bg-warn-bg', iconKey: 'aging' },
  { id: 'tpl-mov', title: 'Stock movement', description: 'In, out and adjustments per period', iconBg: 'bg-info-bg', iconKey: 'movement' },
  { id: 'tpl-low', title: 'Low & out of stock', description: 'Items below ROP with cover days', iconBg: 'bg-err-bg', iconKey: 'lowStock' },
  { id: 'tpl-sup', title: 'Supplier performance', description: 'On-time, fill rate, lead time', iconBg: 'bg-chart-1', iconKey: 'supplier' },
  { id: 'tpl-po', title: 'PO summary', description: 'Spend, open and received POs', iconBg: 'bg-canvas', iconKey: 'poSummary' },
  { id: 'tpl-tr', title: 'Transfer lead time', description: 'Ship → receive by route', iconBg: 'bg-info-bg', iconKey: 'transferLead' },
  { id: 'tpl-abc', title: 'ABC analysis', description: 'Value share by A / B / C class', iconBg: 'bg-brand-subtle', iconKey: 'abc' },
]

export interface SavedReportRecord {
  id: string
  title: string
  subtitle: string
  template: string
  schedule: string
  lastRun: string
  format: 'PDF' | 'XLSX' | 'CSV'
  owner: 'Claire' | 'Dewi' | 'Finance'
  scheduled: boolean
}

export const initialSavedReports: SavedReportRecord[] = [
  { id: 'rep-1', title: 'Monthly stock valuation', subtitle: 'All warehouses · by category', template: 'Stock valuation', schedule: 'Monthly · 1st, 07:00', lastRun: `${rd(-21)}, 07:00`, format: 'PDF', owner: 'Claire', scheduled: true },
  { id: 'rep-2', title: 'Weekly low stock', subtitle: 'Semarang + Surabaya', template: 'Low & out of stock', schedule: 'Weekly · Mon 08:00', lastRun: `${rd(-2)}, 08:00`, format: 'XLSX', owner: 'Dewi', scheduled: true },
  { id: 'rep-3', title: 'Supplier scorecard Q3', subtitle: 'Preferred suppliers', template: 'Supplier performance', schedule: '—', lastRun: `${rd(-10)}, 14:22`, format: 'PDF', owner: 'Claire', scheduled: false },
  { id: 'rep-4', title: 'Q4 PO cash commitment', subtitle: 'Open + Awaiting approval POs', template: 'PO summary', schedule: 'Weekly · Fri 16:00', lastRun: `${rd(-4)}, 16:00`, format: 'XLSX', owner: 'Finance', scheduled: true },
  { id: 'rep-5', title: 'Slow-moving SKUs (>90 days)', subtitle: 'Jakarta + Bandung hubs', template: 'Inventory aging', schedule: 'Monthly · 15th, 09:00', lastRun: `${rd(-7)}, 09:00`, format: 'CSV', owner: 'Dewi', scheduled: true },
  { id: 'rep-6', title: 'Inter-site transfer SLA audit', subtitle: 'All corridor routes', template: 'Transfer lead time', schedule: '—', lastRun: `${rd(-12)}, 11:40`, format: 'PDF', owner: 'Claire', scheduled: false },
]

export const valuationWarehouses = [
  { warehouse: 'Jakarta', a: 1020, b: 270, c: 110, totalM: 1400, totalLabel: 'IDR 1.4B', units: 12840 },
  { warehouse: 'Surabaya', a: 860, b: 240, c: 100, totalM: 1200, totalLabel: 'IDR 1.2B', units: 10420 },
  { warehouse: 'Semarang', a: 710, b: 190, c: 80, totalM: 980, totalLabel: 'IDR 980M', units: 8910 },
  { warehouse: 'Medan', a: 290, b: 86, c: 44, totalM: 420, totalLabel: 'IDR 420M', units: 4180 },
  { warehouse: 'Bandung', a: 148, b: 44, c: 18, totalM: 210, totalLabel: 'IDR 210M', units: 2070 },
]

export const valuationCategories = [
  { category: 'Material Handling', skus: 86, units: 1240, avgCost: 'IDR 1.02M', value: 'IDR 1.27B', sharePct: 30 },
  { category: 'Packaging', skus: 218, units: 14820, avgCost: 'IDR 66K', value: 'IDR 982M', sharePct: 23 },
  { category: 'Safety & PPE', skus: 142, units: 4160, avgCost: 'IDR 188K', value: 'IDR 782M', sharePct: 18 },
  { category: 'Racking & Storage', skus: 64, units: 620, avgCost: 'IDR 948K', value: 'IDR 588M', sharePct: 14 },
  { category: 'Consumables & Labels', skus: 412, units: 14220, avgCost: 'IDR 26K', value: 'IDR 378M', sharePct: 9 },
  { category: 'Spare Parts', skus: 326, units: 3360, avgCost: 'IDR 62K', value: 'IDR 210M', sharePct: 5 },
]

export interface WorkspaceSettings {
  workspaceName: string
  legalName: string
  taxId: string
  billingEmail: string
  timezone: string
  currency: string
  dateFormat: string
  numberFormat: string
  costingMethod: 'FIFO' | 'Weighted average' | 'FEFO'
  safetyStockDays: number
  defaultLeadTimeDays: number
  approvalAboveM: number
  allowNegativeStock: boolean
  requireReasonForAdjustments: boolean
}

export const initialWorkspaceSettings: WorkspaceSettings = {
  workspaceName: 'Stokara Indonesia',
  legalName: 'PT Stokara Teknologi Indonesia',
  taxId: '03.112.448.7-021.000',
  billingEmail: 'finance@stokara.id',
  timezone: 'Asia/Jakarta (WIB, UTC+7)',
  currency: 'IDR · Rupiah',
  dateFormat: `${rd(0, { year: true })}`,
  numberFormat: '1,234.56',
  costingMethod: 'FIFO',
  safetyStockDays: 7,
  defaultLeadTimeDays: 5,
  approvalAboveM: 10,
  allowNegativeStock: false,
  requireReasonForAdjustments: true,
}

export type TeamRole = 'Admin' | 'Warehouse manager' | 'Staff' | 'Viewer'

export interface TeamMember {
  id: string
  name: string
  email: string
  role: TeamRole
  warehouses: string
  lastActive: string
  status: 'Active' | 'Invited' | 'Deactivated'
}

export const initialTeamMembers: TeamMember[] = [
  { id: 'u-1', name: 'Claire Nakamura', email: 'claire@stokara.id', role: 'Admin', warehouses: 'All', lastActive: 'Now', status: 'Active' },
  { id: 'u-2', name: 'Dewi Kartika', email: 'dewi@stokara.id', role: 'Warehouse manager', warehouses: 'Semarang', lastActive: '12 min ago', status: 'Active' },
  { id: 'u-3', name: 'Budi Santoso', email: 'budi@stokara.id', role: 'Staff', warehouses: 'Surabaya', lastActive: '1 h ago', status: 'Active' },
  { id: 'u-4', name: 'Rina Anggraini', email: 'rina@stokara.id', role: 'Warehouse manager', warehouses: 'Surabaya, Jakarta', lastActive: 'Yesterday', status: 'Active' },
  { id: 'u-5', name: 'Andi Rahman', email: 'andi@stokara.id', role: 'Staff', warehouses: 'Medan', lastActive: '—', status: 'Invited' },
  { id: 'u-6', name: 'Joko Prasetyo', email: 'joko@stokara.id', role: 'Viewer', warehouses: 'All', lastActive: '3 months ago', status: 'Deactivated' },
]

export interface IntegrationItem {
  id: string
  initials: string
  name: string
  description: string
  connected: boolean
  meta: string
  hasSyncIssue?: boolean
}

export const initialIntegrations: IntegrationItem[] = [
  { id: 'int-1', initials: 'AC', name: 'Accurate Online', description: 'ERP · items, POs, invoices', connected: true, meta: 'Sync issue · 2h stale', hasSyncIssue: true },
  { id: 'int-2', initials: 'JR', name: 'Jurnal by Mekari', description: 'Accounting · journals & COGS', connected: false, meta: 'Not connected' },
  { id: 'int-3', initials: 'SB', name: 'SAP Business One', description: 'ERP · enterprise', connected: false, meta: 'Not connected' },
  { id: 'int-4', initials: 'TP', name: 'Tokopedia', description: 'Marketplace · stock sync', connected: true, meta: '214 SKUs linked' },
  { id: 'int-5', initials: 'SH', name: 'Shopee', description: 'Marketplace · stock sync', connected: false, meta: 'Not connected' },
  { id: 'int-6', initials: 'SL', name: 'Slack', description: 'Alerts to #warehouse-ops', connected: true, meta: '3 channels' },
  { id: 'int-7', initials: 'GS', name: 'Google Sheets', description: 'Scheduled report export', connected: false, meta: 'Not connected' },
  { id: 'int-8', initials: 'WA', name: 'WhatsApp Business', description: 'Low-stock & PO alerts', connected: false, meta: 'Not connected' },
  { id: 'int-9', initials: 'ZP', name: 'Zapier', description: 'Custom automations', connected: false, meta: 'Not connected' },
]

export interface NotificationPreference {
  id: string
  group: 'Stock' | 'Purchasing' | 'Transfers'
  label: string
  description: string
  inApp: boolean
  email: boolean
  whatsapp: boolean
  slack: boolean
}

export const initialNotificationMatrix: NotificationPreference[] = [
  { id: 'np-1', group: 'Stock', label: 'Low stock', description: 'Item drops below reorder point', inApp: true, email: true, whatsapp: true, slack: false },
  { id: 'np-2', group: 'Stock', label: 'Stockout', description: 'On hand reaches zero', inApp: true, email: true, whatsapp: true, slack: true },
  { id: 'np-3', group: 'Stock', label: 'Expiry soon', description: 'Batch expires within 30 days', inApp: true, email: true, whatsapp: false, slack: false },
  { id: 'np-4', group: 'Purchasing', label: 'PO needs approval', description: 'You are the approver', inApp: true, email: true, whatsapp: true, slack: false },
  { id: 'np-5', group: 'Purchasing', label: 'PO late', description: 'Past expected date', inApp: true, email: true, whatsapp: false, slack: true },
  { id: 'np-6', group: 'Purchasing', label: 'Goods received', description: 'GRN created', inApp: true, email: false, whatsapp: false, slack: false },
  { id: 'np-7', group: 'Transfers', label: 'Transfer arrived', description: 'At destination dock', inApp: true, email: false, whatsapp: false, slack: true },
  { id: 'np-8', group: 'Transfers', label: 'Transfer delayed', description: 'Behind transit ETA', inApp: true, email: true, whatsapp: false, slack: true },
]
