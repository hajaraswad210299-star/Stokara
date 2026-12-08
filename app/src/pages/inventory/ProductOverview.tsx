import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { KpiValue } from '../../components/ui/KpiValue'
import { statusMeta, type InventoryStatus } from '../../components/ui/Stock'
import type { CatalogProduct, ProductMovement } from '../../data/inventory'
import { fmt } from '../../lib/format'
import { easeSoft, spring, springSoft } from '../../lib/motion'
import { pdo } from '../../lib/productAssets'

/** "rolls" → "roll" (Figma uses the singular unit next to numbers). */
export const unitOne = (u: string) => (u.endsWith('s') && u !== 'pcs' ? u.slice(0, -1) : u)
const unitMany = (u: string) => (u.endsWith('s') ? u : `${u}s`)

/** Splits a rupiah amount into Figma's "IDR 3.57" + "M" pair. */
export function splitIdr(v: number): [string, string] {
  if (v >= 1_000_000_000) return [`IDR ${(v / 1_000_000_000).toFixed(2)}`, 'B']
  if (v >= 1_000_000) return [`IDR ${(v / 1_000_000).toFixed(2)}`, 'M']
  if (v >= 1_000) return [`IDR ${(v / 1_000).toFixed(1)}`, 'K']
  return [`IDR ${v}`, '']
}

/** Demand model shared by the tiles, reorder suggestion and forecast cards. */
export function demandOf(p: CatalogProduct) {
  const daily = Math.max(0.2, (p.max * 0.65) / 30)
  const next30 = Math.round(daily * 30)
  const daysSupply = Math.round(p.onHand / (daily * 1.1))
  return {
    daily,
    next30,
    last30: Math.round(next30 * 0.853),
    growth: 17,
    daysSupply,
    turnover: ((daily * 365) / (p.max * 1.23)).toFixed(1),
    reorderQty: Math.round(daily * 40),
  }
}

const TODAY = new Date(2025, 9, 21)
const dayLabel = (offset: number) => {
  const d = new Date(TODAY)
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/* ───────────────────────── Left column ───────────────────────── */

function Tile({ icon, label, value, unit, dark, index }: { icon: string; label: string; value: string; unit: string; dark?: boolean; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springSoft, delay: 0.08 + index * 0.03 }}
      className="flex min-w-px flex-1 flex-col gap-3 p-4"
    >
      <div className="flex items-center gap-2">
        <img src={icon} alt="" className="size-3.5 shrink-0" />
        <span className={`t-sm whitespace-nowrap ${dark ? 'text-white' : 'text-ink-2'}`}>{label}</span>
      </div>
      <div className={`flex items-baseline gap-1 whitespace-nowrap ${dark ? 'text-white' : ''}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={spring}
            className={`t-h4 font-light tabular ${dark ? '' : 'text-ink'}`}
          >
            {value}
          </motion.span>
        </AnimatePresence>
        <span className={`t-sm ${dark ? '' : 'text-ink-3'}`}>{unit}</span>
      </div>
    </motion.div>
  )
}

export function ProductAside({
  product,
  status,
  photos,
  activePhoto,
  onPickPhoto,
  onAddPhoto,
  supplierName,
  leadTime,
  moq,
  margin,
}: {
  product: CatalogProduct
  status: InventoryStatus
  photos: string[]
  activePhoto: number
  onPickPhoto: (i: number) => void
  onAddPhoto: () => void
  supplierName: string
  leadTime: number
  moq: number
  margin: string
}) {
  const unit = unitOne(product.unit)
  const d = demandOf(product)
  const sm = statusMeta[status]
  const [costN, costU] = splitIdr(product.unitCost)
  const [valN, valU] = splitIdr(product.onHand * product.unitCost)
  const photo = photos[activePhoto]

  const stock = [
    { icon: pdo.box, label: 'On hand', value: fmt(product.onHand), unit },
    { icon: pdo.checkCircle, label: 'Available', value: fmt(Math.max(0, product.onHand - product.reserved)), unit },
    { icon: pdo.lock, label: 'Reserved', value: fmt(product.reserved), unit },
    { icon: pdo.importIcon, label: 'Incoming', value: fmt(product.incoming), unit },
    { icon: pdo.calendar, label: 'Days of supply', value: String(d.daysSupply), unit: 'days' },
    { icon: pdo.refresh, label: 'Turnover', value: d.turnover, unit: '×' },
  ]

  return (
    <aside className="flex w-[432px] shrink-0 flex-col gap-4 overflow-hidden rounded-3xl bg-surface p-4">
      <div className="relative flex h-[280px] items-center justify-center overflow-hidden rounded-2xl bg-canvas">
        <AnimatePresence mode="popLayout" initial={false}>
          {photo ? (
            <motion.img
              key={photo + activePhoto}
              src={photo}
              alt={product.name}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: easeSoft }}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <motion.img
              key="placeholder"
              src={pdo.boxLarge}
              alt=""
              className="size-[72px]"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1, y: [0, -4, 0] }}
              transition={{ opacity: { duration: 0.3 }, scale: spring, y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } }}
            />
          )}
        </AnimatePresence>
        <div className="absolute top-4 left-4 flex items-center gap-2">
          <span className={`flex size-8 items-center justify-center rounded-full ${sm.bg}`}>
            <img src={status === 'low' ? pdo.danger : sm.icon} alt="" className="size-4" />
          </span>
          <span className="t-md whitespace-nowrap text-ink">{sm.label}</span>
        </div>
      </div>

      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, i) => {
          const img = photos[i]
          const on = i === activePhoto
          return (
            <motion.button
              key={i}
              type="button"
              aria-label={`Photo ${i + 1}`}
              onClick={() => onPickPhoto(i)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={spring}
              className={`relative flex size-16 items-center justify-center overflow-hidden rounded-xl bg-canvas border-2 transition-colors duration-200 ${on ? 'border-inverse' : 'border-transparent hover:border-line'}`}
            >
              {img ? <img src={img} alt="" className="size-full object-cover" /> : <img src={pdo.gallery} alt="" className="size-[18px]" />}
            </motion.button>
          )
        })}
        <motion.button
          type="button"
          aria-label="Add product photo"
          onClick={onAddPhoto}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={spring}
          className="group flex size-16 items-center justify-center rounded-xl bg-canvas transition-colors hover:bg-hover"
        >
          <img src={pdo.add} alt="" className="size-[18px] transition-transform duration-300 group-hover:rotate-90" />
        </motion.button>
      </div>

      <div className="flex flex-col overflow-hidden rounded-2xl bg-canvas">
        {[stock.slice(0, 3), stock.slice(3)].map((row, r) => (
          <div key={r} className={`flex ${r === 0 ? 'border-b-2 border-line' : ''}`}>
            {row.map((t, i) => (
              <div key={t.label} className={`flex min-w-px flex-1 ${i < 2 ? 'border-r-2 border-line' : ''}`}>
                <Tile index={r * 3 + i} {...t} />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex overflow-hidden rounded-2xl bg-inverse">
        {[
          { icon: pdo.wallet, label: 'Unit cost', value: costN, unit: costU },
          { icon: pdo.chart, label: 'Stock value', value: valN, unit: valU },
          { icon: pdo.tag, label: 'Margin', value: margin.replace('%', ''), unit: '%' },
        ].map((t, i) => (
          <div key={t.label} className={`flex min-w-px flex-1 ${i < 2 ? 'border-r-2 border-ink-2' : ''}`}>
            <Tile index={6 + i} dark {...t} />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 p-2">
        {[
          { k: 'Barcode', v: product.barcode, mono: true },
          { k: 'Category', v: product.category },
          { k: 'Default supplier', v: supplierName },
          { k: 'Lead time', v: `${leadTime} days · MOQ ${moq}` },
          { k: 'Tracking', v: product.tracking },
          { k: 'Dimensions', v: product.dimensions },
        ].map((row) => (
          <div key={row.k} className="flex items-center justify-between gap-4 whitespace-nowrap">
            <span className="t-md text-ink-3">{row.k}</span>
            <span className={`truncate text-ink ${row.mono ? 't-code' : 't-md font-medium'}`}>{row.v}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}

/* ───────────────────────── Stock level ───────────────────────── */

type Horizon = '12W' | '6M' | '1Y'
const AXIS: Record<Horizon, string[]> = {
  '12W': ['W31', 'W32', 'W33', 'W34', 'W35', 'W36', 'W37', 'W38', 'W39', 'W40', 'W41', 'W42'],
  '6M': ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
  '1Y': ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
}
const TICK_H = [24, 80, 48, 104, 72, 40, 96, 64, 32, 88, 56]
/** Plot is 880 wide in Figma; positions below are expressed against that. */
const PW = 880
const pct = (x: number) => `${(x / PW) * 100}%`

export function StockLevelCard({ product, status, onExpand }: { product: CatalogProduct; status: InventoryStatus; onExpand: () => void }) {
  const [horizon, setHorizon] = useState<Horizon>('12W')
  const unit = unitOne(product.unit)
  const s = product.series12W
  const prev = s[Math.max(0, s.length - 5)] || 1
  const delta = Math.round(((product.onHand - prev) / prev) * 100)
  const below = product.rop - product.onHand
  const fill = product.max > 0 ? Math.min(100, (product.onHand / product.max) * 100) : 0
  const showEvents = Boolean(product.events12W) && horizon === '12W'

  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-3xl bg-surface p-6">
      <div className="flex items-center gap-2">
        <div className="flex min-w-px flex-1 flex-col gap-1 whitespace-nowrap">
          <span className="t-xl text-ink">Stock level</span>
          <span className="t-sm text-ink-3">{horizon === '12W' ? 'Last 12 weeks' : horizon === '6M' ? 'Last 6 months' : 'Last 12 months'} · all locations</span>
        </div>
        {(['12W', '6M', '1Y'] as const).map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHorizon(h)}
            className={`relative flex min-h-10 items-center rounded-full px-5 py-2 t-md transition-colors duration-200 ${horizon === h ? 'font-medium text-ink' : 'text-ink-3 hover:text-ink'}`}
          >
            {horizon === h && <motion.span layoutId="pd-horizon" className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-ink" transition={spring} />}
            <span className="relative">{h}</span>
          </button>
        ))}
        <IconButton src={pdo.iconbtnExpand} label="Open analytics" onClick={onExpand} />
      </div>

      <div className="flex items-end gap-6">
        <KpiValue size="hero" value={fmt(product.onHand)} trend={delta < 0 ? 'down' : 'up'} />
        <div className="flex min-w-px flex-1 flex-col gap-2 pb-2">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className={`rounded-full px-2 py-0.5 t-sm font-medium tabular ${delta < 0 ? 'bg-err-bg text-err-text' : 'bg-ok-bg text-ok-text'}`}>
              {delta < 0 ? `−${Math.abs(delta)}%` : `+${delta}%`}
            </span>
            <span className="t-md text-ink-2">
              vs. 4 weeks ago{below > 0 ? ` · ${below} ${unitMany(unit)} below ROP` : ''}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline gap-1 whitespace-nowrap">
              <span className="t-md font-medium text-ink tabular">{fmt(product.onHand)}</span>
              <span className="t-sm text-ink-3">
                / {fmt(product.max)} max · ROP {product.rop} · min {product.minQty}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
              <motion.span
                className={`block h-full rounded-full ${statusMeta[status].fill}`}
                initial={{ width: 0 }}
                animate={{ width: `${fill}%` }}
                transition={{ ...springSoft, delay: 0.15 }}
              />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 pb-2">
          {[
            { label: 'On hand', cls: 'h-1 bg-chart-1' },
            { label: 'Reorder point', cls: 'h-0.5 bg-warn' },
            { label: 'Received', cls: 'h-1 bg-brand-pressed' },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-2">
              <span className={`w-4 rounded-[2px] ${l.cls}`} />
              <span className="t-sm whitespace-nowrap text-ink-2">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative h-[200px] w-full">
        {Array.from({ length: 147 }, (_, i) => (
          <motion.span
            key={i}
            className="absolute bottom-0 w-0.5 origin-bottom bg-line opacity-60"
            style={{ left: pct(i * 6), height: TICK_H[i % TICK_H.length] }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ ...springSoft, delay: i * 0.003 }}
          />
        ))}
        <motion.div
          key={horizon}
          className="absolute inset-0"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={{ duration: 1.1, ease: easeSoft }}
        >
          <div className="absolute top-[34px] left-0 h-[170.282px]" style={{ width: pct(872) }}>
            <img src={pdo.area} alt="" className="absolute inset-0 block size-full max-w-none" />
          </div>
          <div className="absolute top-[34px] left-0 h-[121.282px]" style={{ width: pct(872) }}>
            <div className="absolute inset-[-0.82%_0_-0.81%_0]">
              <img src={pdo.onHandLine} alt="" className="block size-full max-w-none" />
            </div>
          </div>
        </motion.div>
        <motion.div
          className="absolute top-[135px] left-0 h-0.5 w-full origin-left bg-warn"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, ease: easeSoft, delay: 0.2 }}
        />
        <span className="absolute top-[111px] rounded-full bg-warn-bg px-2 py-0.5 t-sm font-medium whitespace-nowrap text-warn-text" style={{ left: pct(813) }}>
          ROP {product.rop}
        </span>
        <AnimatePresence>
          {showEvents && (
            <motion.div key="events" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <motion.img
                src={pdo.dotLime}
                alt=""
                className="absolute top-[28px] size-3"
                style={{ left: pct(343) }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: 0.7 }}
              />
              <motion.span
                className="absolute top-[-6px] flex items-center gap-1 rounded-full bg-surface px-2 py-1 shadow-[0_2px_4px_0_rgb(18_22_20/0.06)] whitespace-nowrap"
                style={{ left: pct(281.5) }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springSoft, delay: 0.8 }}
              >
                <img src={pdo.import12} alt="" className="size-3" />
                <span className="t-sm font-medium text-ink">{product.events12W?.[0]?.label}</span>
              </motion.span>
              <motion.img
                src={pdo.dotRed}
                alt=""
                className="absolute top-[145px] size-3"
                style={{ left: pct(866) }}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1] }}
                transition={{ duration: 0.5, delay: 1.1 }}
              />
              <motion.span
                className="absolute top-[111px] flex items-center gap-1 rounded-full bg-surface px-2 py-1 shadow-[0_2px_4px_0_rgb(18_22_20/0.06)] whitespace-nowrap"
                style={{ left: pct(788) }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springSoft, delay: 1.15 }}
              >
                <img src={pdo.danger12} alt="" className="size-3" />
                <span className="t-sm font-medium text-ink">Below ROP</span>
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={horizon}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: easeSoft }}
          className="flex items-start justify-between t-sm whitespace-nowrap text-ink-3"
        >
          {AXIS[horizon].map((l) => (
            <span key={l}>{l}</span>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ───────────────────────── Reorder + forecast ───────────────────────── */

export function ReorderCard({
  product,
  leadTime,
  onCreatePO,
  onAdjust,
  onAuto,
}: {
  product: CatalogProduct
  leadTime: number
  onCreatePO: (qty: number) => void
  onAdjust: () => void
  onAuto: () => void
}) {
  const d = demandOf(product)
  const unit = unitOne(product.unit)
  const stockoutIn = Math.max(1, Math.round(product.onHand / d.daily))
  return (
    <div className="flex min-w-px flex-1 flex-col gap-4 self-stretch overflow-hidden rounded-3xl bg-brand-subtle p-6">
      <div className="flex items-center">
        <p className="min-w-px flex-1 t-xl text-ink">Reorder suggestion</p>
        <motion.button
          type="button"
          aria-label="Auto-reorder settings"
          onClick={onAuto}
          whileHover={{ rotate: -15, scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          transition={spring}
          className="size-10 shrink-0 rounded-full"
        >
          <img src={pdo.iconbtnMagic} alt="" className="size-10" />
        </motion.button>
      </div>
      <div className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="t-display font-light text-ink tabular">{fmt(d.reorderQty)}</span>
        <span className="t-xl text-ink-2">{unit}</span>
      </div>
      <p className="t-md text-ink-2">
        Order by {dayLabel(Math.max(0, stockoutIn - leadTime))} to avoid a stockout on {dayLabel(stockoutIn)}. Covers 30 days at {d.daily.toFixed(1)}{' '}
        {unitMany(unit)}/day plus safety stock.
      </p>
      <div className="mt-auto flex gap-2">
        <Button variant="dark" size="M" icon={pdo.createPo} onClick={() => onCreatePO(d.reorderQty)}>
          Create PO
        </Button>
        <Button variant="surface" size="M" onClick={onAdjust}>
          Adjust qty
        </Button>
      </div>
    </div>
  )
}

export function ForecastCard({ product, onOpen }: { product: CatalogProduct; onOpen: () => void }) {
  const d = demandOf(product)
  const unit = unitOne(product.unit)
  return (
    <div className="flex min-w-px flex-1 flex-col gap-4 self-stretch overflow-hidden rounded-3xl bg-surface p-6">
      <div className="flex items-center gap-2">
        <div className="flex min-w-px flex-1 flex-col gap-1 whitespace-nowrap">
          <span className="t-xl text-ink">Demand forecast</span>
          <span className="t-sm text-ink-3">Next 30 days</span>
        </div>
        <motion.button type="button" aria-label="Open forecast" onClick={onOpen} whileHover={{ rotate: 45, scale: 1.08 }} whileTap={{ scale: 0.92 }} transition={spring} className="size-8 shrink-0 rounded-full">
          <img src={pdo.iconbtnArrow} alt="" className="size-8" />
        </motion.button>
      </div>
      <div className="flex items-end gap-4">
        <KpiValue value={String(d.growth)} unit="%" trend="up" />
        <div className="flex min-w-px flex-1 flex-col items-end whitespace-nowrap">
          <span className="t-h4 font-light text-ink tabular">
            {fmt(d.next30)} {unitMany(unit)}
          </span>
          <span className="t-sm text-ink-3">vs. {fmt(d.last30)} last 30 days</span>
        </div>
      </div>
      <div className="mt-auto flex items-end gap-0.5 overflow-hidden">
        {Array.from({ length: 75 }, (_, i) => {
          const future = i >= 50
          return (
            <motion.span
              key={i}
              className={`w-0.5 shrink-0 origin-bottom ${future ? 'h-16 bg-ok' : 'h-10 bg-line-strong'}`}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ ...springSoft, delay: 0.1 + i * 0.006 + (future ? 0.15 : 0) }}
            />
          )
        })}
      </div>
    </div>
  )
}

/* ───────────────────────── Recent movements ───────────────────────── */

export const movStyle: Record<ProductMovement['type'], { label: string; bg: string; icon: string; qtyCls: string }> = {
  pick: { label: 'Outbound pick', bg: 'bg-err-bg', icon: pdo.movExport, qtyCls: 'text-err-text' },
  receive: { label: 'Receipt', bg: 'bg-brand-subtle', icon: pdo.movImport, qtyCls: 'text-ok-text' },
  transfer: { label: 'Transfer', bg: 'bg-info-bg', icon: pdo.movTransfer, qtyCls: 'text-ink-2' },
  adjust: { label: 'Adjustment', bg: 'bg-canvas', icon: pdo.pen, qtyCls: 'text-ink-2' },
}

export function RecentMovements({ product, onViewAll }: { product: CatalogProduct; onViewAll: () => void }) {
  const unit = unitMany(unitOne(product.unit))
  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-3xl bg-surface p-6">
      <div className="flex items-center gap-2">
        <div className="flex min-w-px flex-1 flex-col gap-1 whitespace-nowrap">
          <span className="t-xl text-ink">Recent movements</span>
          <span className="t-sm text-ink-3">{product.id === 'p1' ? 128 : product.movements.length} movements since created</span>
        </div>
        <Button variant="soft" size="M" trailingIcon={pdo.arrowRight} onClick={onViewAll}>
          View all
        </Button>
      </div>
      <div className="flex flex-col">
        {product.movements.slice(0, 4).map((m, i) => {
          const ms = movStyle[m.type]
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...springSoft, delay: 0.1 + i * 0.05 }}
              className="group -mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors duration-200 hover:bg-canvas"
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105 ${ms.bg}`}>
                <img src={ms.icon} alt="" className="size-[18px]" />
              </span>
              <div className="flex min-w-px flex-1 flex-col gap-0.5 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <span className="t-md font-medium text-ink">{m.title}</span>
                  <span className="t-code text-ink-3">{m.ref}</span>
                </div>
                <span className="truncate t-sm text-ink-3">
                  {m.location} · {m.user} · {m.date}
                </span>
              </div>
              <span className={`t-md font-medium whitespace-nowrap tabular ${ms.qtyCls}`}>
                {m.qty > 0 ? '+' : '−'}
                {fmt(Math.abs(m.qty))} {unit}
              </span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
