import { inventoryStatusOf } from '../components/ui/Stock'
import { initialCatalog, type CatalogProduct } from './inventory'

/**
 * Single source for inventory KPIs. Every page derives counts from the live catalog with these helpers,
 * so Home, Inventory and alerts always agree. Replace with an aggregate endpoint once the backend exists.
 */
export type InventorySummary = {
  total: number
  low: number
  out: number
  overstock: number
  alerts: number
  value: number
}

/** Units of a product held in one warehouse (bin quantities), or its full on-hand for the network. */
export function qtyIn(p: CatalogProduct, warehouse: string): number {
  if (warehouse === 'All') return p.onHand
  const binned = p.locations.filter((l) => l.warehouse === warehouse)
  if (binned.length) return binned.reduce((n, l) => n + l.qty, 0)
  return p.warehouse === warehouse ? p.onHand : 0
}

export function summarizeInventory(products: readonly CatalogProduct[], warehouse = 'All'): InventorySummary {
  const s: InventorySummary = { total: 0, low: 0, out: 0, overstock: 0, alerts: 0, value: 0 }
  for (const p of products) {
    if (p.status !== 'active') continue
    s.total++
    s.value += qtyIn(p, warehouse) * p.unitCost
    const st = inventoryStatusOf(p)
    if (st === 'low') s.low++
    else if (st === 'out') s.out++
    else if (st === 'overstock') s.overstock++
  }
  s.alerts = s.low + s.out
  return s
}

/** Units on hand for a set of products (used for warehouse-scoped figures). */
export const unitsOnHand = (products: readonly CatalogProduct[], warehouse = 'All') =>
  products.reduce((n, p) => n + (p.status === 'active' ? qtyIn(p, warehouse) : 0), 0)

/** Same warehouse scoping everywhere: a product belongs to a warehouse if it is homed or binned there. */
export function scopeProducts<T extends CatalogProduct>(products: readonly T[], warehouse: string): T[] {
  if (warehouse === 'All') return [...products]
  return products.filter((p) => p.warehouse === warehouse || p.locations.some((l) => l.warehouse === warehouse))
}

/** Per-warehouse drift applied to the seed so each warehouse has its own week-over-week story. */
const drift: Record<string, { total: number; low: number; out: number; value: number }> = {
  All: { total: -2, low: 3, out: -1, value: 0.931 },
  Jakarta: { total: -1, low: 1, out: 0, value: 0.912 },
  Surabaya: { total: 0, low: -1, out: -1, value: 0.968 },
  Semarang: { total: -1, low: 2, out: 1, value: 1.024 },
  Bandung: { total: 0, low: 0, out: -1, value: 0.947 },
  Medan: { total: -1, low: 1, out: 0, value: 0.889 },
}

/**
 * Frozen "last week" snapshot. It is computed once from the seed catalog (never from live state),
 * so adding or editing products changes "this week" only. Backend: stock_snapshots table.
 */
const snapshots = new Map<string, Readonly<InventorySummary>>()
export function lastWeekFor(warehouse: string): Readonly<InventorySummary> {
  const hit = snapshots.get(warehouse)
  if (hit) return hit
  const seed = summarizeInventory(scopeProducts(initialCatalog, warehouse), warehouse)
  const d = drift[warehouse] ?? drift.All
  const low = Math.max(0, seed.low + d.low)
  const out = Math.max(0, seed.out + d.out)
  const snap = Object.freeze({
    total: Math.max(0, seed.total + d.total),
    low,
    out,
    overstock: seed.overstock,
    alerts: low + out,
    value: Math.round(seed.value * d.value),
  })
  snapshots.set(warehouse, snap)
  return snap
}
export const lastWeekSnapshot = lastWeekFor('All')

export const trendOf = (now: number, before: number): 'up' | 'down' | 'flat' =>
  now > before ? 'up' : now < before ? 'down' : 'flat'

export const pctChange = (now: number, before: number) => (before === 0 ? 0 : ((now - before) / before) * 100)

/** Rounded percentage change, for delta chips. */
export const pctDelta = (now: number, before: number) => Math.round(pctChange(now, before))

export const WAREHOUSE_NAMES = ['Jakarta', 'Surabaya', 'Semarang', 'Medan', 'Bandung'] as const

/** IDR label like "IDR 166.8M" / "IDR 1.20B". */
export function idrLabel(value: number): string {
  if (value >= 1_000_000_000) return `IDR ${(value / 1_000_000_000).toFixed(2)}B`
  if (value >= 1_000_000) return `IDR ${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `IDR ${Math.round(value / 1_000)}K`
  return `IDR ${Math.round(value)}`
}

export type WarehouseValuation = {
  warehouse: string
  /** ABC split of value (IDR): A = top ~80% of value, B = next 15%, C = the rest. */
  a: number
  b: number
  c: number
  value: number
  units: number
}

export type AbcSplit = { a: number; b: number; c: number; na: number; nb: number; nc: number; value: number; units: number }

/** ABC classification by stock value: A = top ~80% of value, B = next 15%, C = the rest. */
export function abcSplit(products: readonly CatalogProduct[], warehouse = 'All', factor = 1): AbcSplit {
  const lines = products
    .filter((p) => p.status === 'active')
    .map((p) => ({ qty: qtyIn(p, warehouse), v: qtyIn(p, warehouse) * p.unitCost * factor }))
    .filter((l) => l.qty > 0)
    .sort((x, y) => y.v - x.v)
  const value = lines.reduce((n, l) => n + l.v, 0)
  const out: AbcSplit = { a: 0, b: 0, c: 0, na: 0, nb: 0, nc: 0, value, units: 0 }
  let run = 0
  for (const l of lines) {
    const share = value ? run / value : 1
    if (share < 0.8) {
      out.a += l.v
      out.na++
    } else if (share < 0.95) {
      out.b += l.v
      out.nb++
    } else {
      out.c += l.v
      out.nc++
    }
    run += l.v
    out.units += l.qty
  }
  return out
}

/** Stock value per warehouse with an ABC split, from the live catalog. */
export function valuationByWarehouse(products: readonly CatalogProduct[], factor = 1): WarehouseValuation[] {
  return WAREHOUSE_NAMES.map((warehouse) => {
    const { a, b, c, value, units } = abcSplit(products, warehouse, factor)
    return { warehouse, a, b, c, value, units }
  })
}

export type CategoryValuation = { category: string; skus: number; units: number; avgCost: number; value: number; sharePct: number }

/** Value per product category for one warehouse (or the network), from the live catalog. */
export function valuationByCategory(products: readonly CatalogProduct[], warehouse = 'All', factor = 1): CategoryValuation[] {
  const map = new Map<string, { skus: number; units: number; value: number }>()
  for (const p of products) {
    if (p.status !== 'active') continue
    const qty = qtyIn(p, warehouse)
    if (warehouse !== 'All' && qty === 0) continue
    const row = map.get(p.category) ?? { skus: 0, units: 0, value: 0 }
    row.skus++
    row.units += qty
    row.value += qty * p.unitCost * factor
    map.set(p.category, row)
  }
  const total = [...map.values()].reduce((n, r) => n + r.value, 0)
  return [...map.entries()]
    .map(([category, r]) => ({
      category,
      ...r,
      avgCost: r.units ? r.value / r.units : 0,
      sharePct: total ? Math.round((r.value / total) * 100) : 0,
    }))
    .sort((x, y) => y.value - x.value)
}
