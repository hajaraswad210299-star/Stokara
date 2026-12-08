import { AnimatePresence, motion } from 'motion/react'
import { type Product, type StockStatus } from '../../data/mock'
import { icons } from '../../lib/assets'
import { fmt } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { spring, springSoft } from '../../lib/motion'

export type InventoryStatus = StockStatus | 'overstock' | 'incoming'

export function inventoryStatusOf(p: Pick<Product, 'onHand' | 'rop' | 'max'> & { maxQty?: number }): InventoryStatus {
  const max = p.maxQty ?? p.max
  if (p.onHand <= 0) return 'out'
  if (p.onHand <= p.rop) return 'low'
  if (max > 0 && p.onHand > max) return 'overstock'
  return 'in'
}

export const statusMeta: Record<InventoryStatus, { label: string; bg: string; icon: string; fill: string }> = {
  low: { label: 'Low stock', bg: 'bg-warn-bg', icon: icons.statusWarning, fill: 'bg-warn' },
  out: { label: 'Out of stock', bg: 'bg-err-bg', icon: icons.statusError, fill: 'bg-err' },
  in: { label: 'In stock', bg: 'bg-ok-bg', icon: icons.statusCheck, fill: 'bg-ok' },
  overstock: { label: 'Overstock', bg: 'bg-overstock-bg', icon: invIcons.invLayersPurple, fill: 'bg-chart-1' },
  incoming: { label: 'Incoming', bg: 'bg-info-bg', icon: invIcons.invImportBlue, fill: 'bg-info' },
}

export function StatusBadge({ status, size = 'md' }: { status: InventoryStatus; size?: 'sm' | 'md' }) {
  const m = statusMeta[status]
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={status}
        className="flex items-center gap-2 whitespace-nowrap"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
        transition={spring}
      >
        <span className={`flex shrink-0 items-center justify-center rounded-full ${size === 'md' ? 'size-8' : 'size-6'} ${m.bg}`}>
          <img src={m.icon} alt="" className="size-4" />
        </span>
        <span className="t-md text-ink">{m.label}</span>
      </motion.span>
    </AnimatePresence>
  )
}

export function StockBar({
  p,
  status,
  unit,
  showMax = true,
  className = '',
}: {
  p: { onHand: number; max: number; rop: number; maxQty?: number }
  status?: InventoryStatus
  unit?: string
  showMax?: boolean
  className?: string
}) {
  const max = p.maxQty ?? p.max
  const s = status ?? inventoryStatusOf(p)
  const pct = max > 0 ? Math.min(100, (p.onHand / max) * 100) : p.onHand > 0 ? 100 : 0
  return (
    <div className={`flex min-w-px flex-1 flex-col gap-2 ${className}`}>
      <div className="flex items-baseline gap-1 whitespace-nowrap">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={p.onHand}
            className="t-md font-medium text-ink tabular"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={spring}
          >
            {fmt(p.onHand)}
          </motion.span>
        </AnimatePresence>
        {showMax && <span className="t-sm text-ink-3">/ {fmt(max)}{unit ? ` ${unit}` : ''}</span>}
        {!showMax && unit && <span className="t-sm text-ink-3">{unit}</span>}
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
        <motion.span
          className={`block h-full rounded-full transition-colors duration-500 ${statusMeta[s].fill}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ ...springSoft, delay: 0.08 }}
        />
      </div>
    </div>
  )
}

/** 40–60 vertical hairline capacity/utilization bar segments matching Figma KPI & Capacity cards. */
export function SegmentedBar({
  pct,
  segments = 48,
  heightClass = 'h-6',
  tone,
}: {
  pct: number
  segments?: number
  heightClass?: string
  tone?: 'ok' | 'warn' | 'err' | 'info' | 'purple' | 'muted'
}) {
  const filled = Math.max(0, Math.min(segments, Math.round((pct / 100) * segments)))
  const autoTone = pct >= 95 ? 'err' : pct >= 85 ? 'warn' : 'ok'
  const t = tone ?? autoTone
  const colorMap: Record<NonNullable<typeof tone>, string> = {
    ok: 'bg-ok',
    warn: 'bg-warn',
    err: 'bg-err',
    info: 'bg-info',
    purple: 'bg-chart-1',
    muted: 'bg-ink-3',
  }
  const activeColor = colorMap[t]
  return (
    <div className={`flex w-full items-start gap-[2px] overflow-hidden ${heightClass}`} role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className="relative h-full min-w-px flex-1 bg-line">
          <motion.span
            className={`absolute inset-0 origin-bottom ${activeColor}`}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: i < filled ? 1 : 0 }}
            transition={{ ...springSoft, delay: i * 0.008 }}
          />
        </span>
      ))}
    </div>
  )
}
