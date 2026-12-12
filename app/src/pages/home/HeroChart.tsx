import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { Delta } from '../../components/ui/Pills'
import type { InventorySummary } from '../../data/metrics'
import { pctDelta } from '../../data/metrics'
import { axisMonths, barHeights, ranges, seriesTotals, type RangeKey, type Series } from '../../data/mock'
import { icons } from '../../lib/assets'
import { TODAY, addDays, fmtDay, monthLabel } from '../../lib/dates'
import { fmt, fmtIdrBillions, fmtPct, noise } from '../../lib/format'
import { useWidth } from '../../lib/hooks'
import { easeSoft, spring, springSnappy, springSoft } from '../../lib/motion'

const N = barHeights.length

const seriesTabs: { key: Series; label: string; icon: string }[] = [
  { key: 'onhand', label: 'On hand', icon: icons.seriesBox },
  { key: 'inbound', label: 'Inbound', icon: icons.seriesImport },
  { key: 'outbound', label: 'Outbound', icon: icons.seriesExport },
]

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function indicesIn(start: number, width: number) {
  const out: number[] = []
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1)
    if (f >= start && f <= start + width) out.push(i)
  }
  return out
}


/** Timeline runs from the first day of the first axis month to today. */
const TIMELINE_START = new Date(TODAY.getFullYear(), TODAY.getMonth() - (axisMonths.length - 1), 1)
const TIMELINE_DAYS = Math.round((TODAY.getTime() - TIMELINE_START.getTime()) / 86_400_000)
const dateAt = (f: number) => addDays(TIMELINE_START, Math.round(f * TIMELINE_DAYS))

/** Range presets select the last N days, ending today. */
const rangeDays: Record<RangeKey, number> = { '1W': 7, '1M': 30, '3M': 91, '6M': 182, '1Y': 365, MAX: Infinity }
const widthFor = (key: RangeKey) => Math.min(1, rangeDays[key] / TIMELINE_DAYS)
const DEFAULT_WIDTH = widthFor('1M')
const DEFAULT_START = 1 - DEFAULT_WIDTH
const defaultMean = mean(indicesIn(DEFAULT_START, DEFAULT_WIDTH).map((i) => barHeights[i]))

export function HeroChart({
  share,
  seed,
  summary,
  lastWeek,
  unitsOnHand,
}: {
  share: number
  seed: number
  summary: InventorySummary
  lastWeek: InventorySummary
  unitsOnHand: number
}) {
  const [series, setSeries] = useState<Series>('onhand')
  const [range, setRange] = useState<RangeKey | null>('1M')
  const [sel, setSel] = useState({ start: DEFAULT_START, width: DEFAULT_WIDTH })
  const [dragging, setDragging] = useState(false)
  const [plotRef, plotW] = useWidth<HTMLDivElement>()
  const trackRef = useRef<HTMLDivElement>(null)

  const heights = useMemo(
    () => barHeights.map((h, i) => (seed === 0 ? h : clamp(Math.round(h * (0.62 + 0.7 * noise(i, seed))), 28, 228))),
    [seed],
  )

  const selected = useMemo(() => new Set(indicesIn(sel.start, sel.width)), [sel])
  const selMean = mean([...selected].map((i) => heights[i]))
  const ratio = defaultMean ? selMean / defaultMean : 1
  // Each warehouse gets its own flow volume and trend instead of a straight scale of the network total.
  const flowFactor = seed === 0 ? 1 : 0.8 + 0.4 * noise(7, seed)
  const deltaShift = seed === 0 ? 0 : Math.round((noise(11, seed) - 0.5) * 16)
  const base = seriesTotals[series]
  const total = {
    caption: base.caption,
    value: series === 'onhand' ? unitsOnHand : base.value * share * flowFactor,
    delta: base.delta + deltaShift,
  }
  const tooltipValue = total.value * ratio
  const tooltipDelta = Math.round(total.delta + (ratio - 1) * 40)
  const [tipRef, tipW] = useWidth<HTMLDivElement>()

  // ---- brush interactions -------------------------------------------------
  const startDrag = (mode: 'move' | 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const track = trackRef.current
    if (!track) return
    const w = track.getBoundingClientRect().width
    const x0 = e.clientX
    const s0 = sel
    setDragging(true)
    setRange(null)
    const onMove = (ev: PointerEvent) => {
      const d = (ev.clientX - x0) / w
      if (mode === 'move') setSel({ start: clamp(s0.start + d, 0, 1 - s0.width), width: s0.width })
      if (mode === 'left') {
        const start = clamp(s0.start + d, 0, s0.start + s0.width - 0.03)
        setSel({ start, width: s0.start + s0.width - start })
      }
      if (mode === 'right') setSel({ start: s0.start, width: clamp(s0.width + d, 0.03, 1 - s0.start) })
    }
    const onUp = () => {
      setDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const jumpTo = (e: React.PointerEvent) => {
    const r = trackRef.current?.getBoundingClientRect()
    if (!r) return
    const f = (e.clientX - r.left) / r.width
    setRange(null)
    setSel((s) => ({ start: clamp(f - s.width / 2, 0, 1 - s.width), width: s.width }))
  }

  const pickRange = (key: RangeKey) => {
    const width = widthFor(key)
    setRange(key)
    setSel({ start: 1 - width, width })
  }

  const selEnd = sel.start + sel.width
  // Keep the tooltip inside the plot: flip to the left of the selection when it would overflow the right edge.
  // useWidth reports the content box; add the tooltip's padding (p-3) and border (2px) on both sides.
  const tipWidth = (tipW || 212) + 28
  const anchorX = selEnd * plotW
  const tooltipLeft =
    anchorX - 38 + tipWidth > plotW
      ? clamp(sel.start * plotW - tipWidth + 38, 0, Math.max(0, plotW - tipWidth))
      : clamp(anchorX - 38, 0, Math.max(0, plotW - tipWidth))
  const selLabel = `${fmtDay(dateAt(sel.start))} – ${fmtDay(dateAt(selEnd), { year: true })}`
  const tooltipTop = 112 // as placed in Figma: floats over the selected bars

  return (
    <section className="flex min-w-0 flex-col gap-6 overflow-hidden rounded-3xl bg-surface p-5 sm:p-6 2xl:p-8">
      {/* Summary: stacked on phones/tablets, three columns from lg */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-4">
        <motion.div
          className="flex min-w-0 flex-1 flex-wrap items-start gap-x-5 gap-y-3 2xl:gap-8"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
        >
          <Kpi label="Stock value" value={summary.value} format={fmtIdrCompact} delta={pctDelta(summary.value, lastWeek.value)} />
          <Kpi label="Active SKUs" value={summary.total} delta={pctDelta(summary.total, lastWeek.total)} />
          <Kpi label="Below reorder" value={summary.alerts} delta={pctDelta(summary.alerts, lastWeek.alerts)} higherIsBetter={false} />
        </motion.div>

        <div className="order-first flex shrink-0 flex-col items-start gap-1 whitespace-nowrap lg:order-none lg:items-center">
          <AnimatedNumber value={total.value * share} className="t-display font-light text-ink" duration={1.4} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={series}
              className="t-md text-ink-3"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
            >
              {total.caption} · {monthLabel()}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex min-w-px flex-1 items-start justify-start gap-6 lg:justify-end" role="tablist" aria-label="Series">
          {seriesTabs.map((t) => {
            const active = t.key === series
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSeries(t.key)}
                className="group relative flex items-center gap-1 pb-1"
              >
                <motion.img src={t.icon} alt="" className="size-4" animate={{ y: active ? 0 : 0 }} whileHover={{ y: -1 }} />
                <span className={`t-md transition-colors duration-200 ${active ? 'font-medium text-ink' : 'text-ink-3 group-hover:text-ink-2'}`}>{t.label}</span>
                {active && <motion.span layoutId="series-underline" className="absolute inset-x-0 -bottom-0 h-0.5 rounded-full bg-inverse" transition={springSnappy} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Plot */}
      <div ref={plotRef} className="relative h-[240px] w-full select-none">
        <div className="absolute inset-0 flex items-end justify-between">
          {heights.map((h, i) => (
            <motion.span
              key={i}
              className={`block w-0.5 origin-bottom rounded-t-[1px] transition-colors duration-300 ${selected.has(i) ? 'bg-chart-1' : 'bg-line'}`}
              initial={{ scaleY: 0, height: h }}
              animate={{ scaleY: 1, height: h }}
              transition={{ scaleY: { ...springSoft, delay: 0.25 + i * 0.004 }, height: springSoft }}
            />
          ))}
        </div>

        {/* Lines (Figma vectors), revealed left → right */}
        <motion.div
          className="pointer-events-none absolute inset-[43.33%_0_31.48%_0]"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)', opacity: series === 'outbound' ? 1 : 0.9 }}
          transition={{ clipPath: { duration: 1.6, ease: easeSoft, delay: 0.5 }, opacity: { duration: 0.3 } }}
        >
          <div className="absolute inset-[-1.65%_0]">
            <img src={icons.lineOutbound} alt="" className="block size-full max-w-none" />
          </div>
        </motion.div>
        <motion.div
          className="pointer-events-none absolute inset-[24.17%_0_31.38%_0]"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)', opacity: series === 'outbound' ? 0.35 : 1 }}
          transition={{ clipPath: { duration: 1.6, ease: easeSoft, delay: 0.35 }, opacity: { duration: 0.3 } }}
        >
          <div className="absolute inset-[-0.94%_0]">
            <img src={icons.lineOnhand} alt="" className="block size-full max-w-none" />
          </div>
        </motion.div>

        <Marker left={182 / 1312} top={16} dotTop={60} bg="bg-chart-1" icon={icons.markerDanger} dot={icons.dotPurple} delay={1.2} note={`Stockout risk · ${fmtDay(dateAt(182 / 1312))}`} />
        <Marker left={686 / 1312} top={186} dotTop={166} bg="bg-inverse" icon={icons.markerBolt} dot={icons.dotDark} delay={1.4} note={`Peak inbound · ${fmtDay(dateAt(686 / 1312))}`} below />

        {/* Tooltip follows the brush selection */}
        <motion.div
          ref={tipRef}
          className="pointer-events-none absolute z-10 flex flex-col gap-1 rounded-3xl border-2 border-line-subtle bg-surface p-3 shadow-md"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1, left: tooltipLeft, top: tooltipTop }}
          transition={{
            opacity: { delay: 1.1, duration: 0.4 },
            scale: { ...spring, delay: 1.1 },
            left: dragging ? { type: 'spring', stiffness: 700, damping: 45 } : springSoft,
            top: springSoft,
          }}
          style={{ left: tooltipLeft, top: tooltipTop }}
        >
          <div className="flex items-center gap-2">
            <span className="t-h4 whitespace-nowrap text-ink tabular">{fmt(tooltipValue)}</span>
            <Delta tone={tooltipDelta >= 0 ? 'pos' : 'neg'}>{fmtPct(tooltipDelta)}</Delta>
          </div>
          <span className="t-sm whitespace-nowrap text-ink-3">
            Selected period avg · {tooltipDelta >= 0 ? 'above' : 'below'} baseline
          </span>
        </motion.div>
      </div>

      {/* Range brush */}
      <div ref={trackRef} onPointerDown={jumpTo} className="relative h-8 w-full cursor-pointer overflow-hidden rounded-full bg-canvas">
        <motion.div
          onPointerDown={startDrag('move')}
          className={`absolute top-0 bottom-0 rounded-full border-2 border-line bg-hover ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          animate={{ left: `${sel.start * 100}%`, width: `${sel.width * 100}%` }}
          transition={dragging ? { duration: 0 } : springSoft}
          whileHover={{ backgroundColor: '#e7eae8' }}
        >
          <span onPointerDown={startDrag('left')} className="absolute top-0 bottom-0 left-0 flex w-4 cursor-ew-resize items-center justify-center">
            <span className="h-4 w-1 rounded-full bg-line-strong" />
          </span>
          <span onPointerDown={startDrag('right')} className="absolute top-0 right-0 bottom-0 flex w-4 cursor-ew-resize items-center justify-center">
            <span className="h-4 w-1 rounded-full bg-line-strong" />
          </span>
        </motion.div>
      </div>

      <div className="flex items-start justify-between gap-2 text-[11px] xl:text-[12px] xl:leading-[16px] whitespace-nowrap text-ink-3">
        {axisMonths.map((m, i) => (
          <span key={m} className={i % 2 === 1 ? 'max-sm:hidden' : undefined}>
            {m}
          </span>
        ))}
      </div>

      <div className="relative flex flex-wrap items-center justify-center gap-1">
        <span className="absolute left-0 hidden t-sm text-ink-3 tabular md:block" aria-live="polite">
          Selected · {selLabel}
        </span>
        {ranges.map((r) => {
          const active = range === r.key
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => pickRange(r.key)}
              className="relative flex size-10 items-center justify-center rounded-full transition-colors hover:bg-canvas"
            >
              {active && <motion.span layoutId="range-pill" className="absolute inset-0 rounded-full bg-inverse" transition={springSnappy} />}
              <span className={`relative t-sm transition-colors duration-200 ${active ? 'font-medium text-white' : 'text-ink-3'}`}>{r.key}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

const fmtIdrCompact = (n: number) => (n >= 1e9 ? fmtIdrBillions(n) : `IDR ${(n / 1e6).toFixed(1)}M`)

function Kpi({
  label,
  value,
  format,
  delta,
  higherIsBetter = true,
}: {
  label: string
  value: number
  format?: (n: number) => string
  delta: number
  higherIsBetter?: boolean
}) {
  const good = delta === 0 || (delta > 0) === higherIsBetter
  return (
    <motion.div
      className="flex shrink-0 flex-col gap-1"
      variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeSoft } } }}
    >
      <span className="t-md whitespace-nowrap text-ink-2">{label}</span>
      <div className="flex items-center gap-2">
        <AnimatedNumber value={value} format={format} className="t-h4 whitespace-nowrap text-ink" />
        <span title="vs last week" aria-label={`${fmtPct(delta)} vs last week`}>
          <Delta tone={good ? 'pos' : 'neg'}>{fmtPct(delta)}</Delta>
        </span>
      </div>
    </motion.div>
  )
}

function Marker({
  left,
  top,
  dotTop,
  bg,
  icon,
  dot,
  delay,
  note,
  below,
}: {
  left: number
  top: number
  dotTop: number
  bg: string
  icon: string
  dot: string
  delay: number
  note: string
  below?: boolean
}) {
  const [hover, setHover] = useState(false)
  return (
    <>
      <motion.img
        src={dot}
        alt=""
        className="absolute size-2"
        style={{ left: `calc(${left * 100}% + 16px)`, top: dotTop }}
        initial={{ scale: 0 }}
        animate={{ scale: hover ? 1.6 : 1 }}
        transition={{ ...spring, delay: hover ? 0 : delay }}
      />
      <motion.button
        type="button"
        aria-label={note}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className={`absolute z-10 flex h-8 w-10 items-center justify-center rounded-full ${bg}`}
        style={{ left: `${left * 100}%`, top }}
        initial={{ scale: 0, y: below ? -8 : 8 }}
        animate={{ scale: 1, y: 0 }}
        whileHover={{ scale: 1.08 }}
        transition={{ ...spring, delay }}
      >
        <img src={icon} alt="" className="size-4" />
        <AnimatePresence>
          {hover && (
            <motion.span
              initial={{ opacity: 0, y: below ? -4 : 4, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={spring}
              className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-inverse px-3 py-1.5 t-sm font-medium whitespace-nowrap text-white ${
                below ? 'top-full mt-2' : 'bottom-full mb-2'
              }`}
            >
              {note}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  )
}
