import { animate, motion, useInView, useMotionTemplate, useMotionValue } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { insights, statusOf } from '../../data/mock'
import { computeNetworkMetrics } from '../../data/warehouses'
import { icons } from '../../lib/assets'
import { easeSoft, spring, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'

function InsightCard({ title, subtitle, to, children, index }: { title: string; subtitle: string; to: string; children: ReactNode; index: number }) {
  const navigate = useNavigate()
  return (
    <motion.article
      role="link"
      tabIndex={0}
      onClick={() => navigate(to)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(to)}
      className="flex min-w-0 cursor-pointer flex-col justify-between gap-5 self-stretch overflow-hidden rounded-3xl bg-surface p-5 2xl:gap-6 2xl:p-6"
      initial={{ opacity: 0, y: 24, boxShadow: '0 0px 0px 0 rgb(18 22 20 / 0)' }}
      whileInView={{ opacity: 1, y: 0, transition: { ...springSoft, delay: index * 0.07 } }}
      viewport={{ once: true, margin: '-60px' }}
      whileHover="hover"
      whileTap={{ scale: 0.99 }}
      variants={{ hover: { y: -4, boxShadow: '0 12px 32px 0 rgb(18 22 20 / 0.08)' } }}
      transition={springSoft}
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate t-xl text-ink">{title}</p>
          <p className="truncate t-sm text-ink-3">{subtitle}</p>
        </div>
        <motion.span
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas"
          variants={{ hover: { backgroundColor: '#eefac0', rotate: 45 } }}
          transition={spring}
        >
          <img src={icons.arrowRightUp} alt="" className="size-4" />
        </motion.span>
      </div>
      {children}
    </motion.article>
  )
}

function Grow({ flex, className, delay }: { flex: number; className: string; delay: number }) {
  return (
    <motion.span
      className={`h-full min-w-px origin-left rounded-full ${className}`}
      style={{ flex: `${flex} 0 0` }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: easeSoft, delay }}
    />
  )
}

function Count({ dot, value, label }: { dot: string; value: number; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1">
        <img src={dot} alt="" className="size-2" />
        <AnimatedNumber value={value} className="t-h4 text-ink" />
      </div>
      <span className="t-sm whitespace-nowrap text-ink-3">{label}</span>
    </div>
  )
}

function FlowRow({ value, label, pct, fill }: { value: number; label: string; pct: number; fill: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between whitespace-nowrap">
        <AnimatedNumber value={value} className="t-h4 text-ink" />
        <span className="t-sm text-ink-3">{label}</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-hover">
        <motion.span
          className={`block h-full rounded-full ${fill}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: easeSoft, delay: 0.3 }}
        />
      </div>
    </div>
  )
}

/** Semi-circle gauge; the Figma arc is swept in with a conic mask. */
function Gauge({ pct }: { pct: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true })
  const sweep = useMotionValue(0)
  const mask = useMotionTemplate`conic-gradient(from 270deg at 50% 100%, #000 ${sweep}deg, transparent ${sweep}deg)`
  useEffect(() => {
    if (!inView) return
    const c = animate(sweep, 181, { duration: 1.4, ease: easeSoft, delay: 0.25 })
    return () => c.stop()
  }, [inView, sweep])
  return (
    <div ref={ref} className="flex flex-col items-center">
      <div className="relative h-[100px] w-[200px] overflow-hidden 2xl:h-[112px] 2xl:w-[224px]">
        <div className="absolute inset-x-0 top-0 h-full">
          <img src={icons.gaugeTrack} alt="" className="block size-full max-w-none" />
        </div>
        <motion.div className="absolute top-0 left-0 h-full w-[88.53%]" style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', maskRepeat: 'no-repeat' }}>
          <img src={icons.gaugeFill} alt="" className="block size-full max-w-none" />
        </motion.div>
        <AnimatedNumber value={pct} format={(n) => `${Math.round(n)}%`} className="absolute top-12 left-1/2 -translate-x-1/2 t-h1 font-light whitespace-nowrap text-ink 2xl:top-14" duration={1.4} />
      </div>
    </div>
  )
}

const MATRIX_ROWS = 7
const MATRIX_COLS = 12
const dotColor = (r: number, c: number) => {
  if (c === 8 && r >= 1) return 'bg-chart-1'
  if (r >= 2 && c < 8) return 'bg-brand-pressed'
  return 'bg-hover'
}

export function Insights({
  outCount,
  belowRopCount,
  warehouseScope = 'All',
}: {
  outCount?: number
  belowRopCount?: number
  warehouseScope?: string
}) {
  const { products, warehouses } = useStore()
  const { alerts, flow, reorder } = insights
  const activeProducts = products.filter(
    (p) => p.status === 'active' && (warehouseScope === 'All' || p.warehouse === warehouseScope),
  )
  const resolvedOut = outCount ?? activeProducts.filter((p) => statusOf(p) === 'out').length
  const resolvedBelow = belowRopCount ?? activeProducts.filter((p) => statusOf(p) === 'low').length
  const totalAttention = resolvedOut + resolvedBelow
  const { networkPct, highest, lowest } = computeNetworkMetrics(warehouses)

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <InsightCard
        title="Stock alerts"
        subtitle={warehouseScope === 'All' ? 'Across all warehouses' : `${warehouseScope} Warehouse`}
        to={`/inventory?tab=${resolvedOut > 0 && resolvedBelow === 0 ? 'out' : 'low'}${warehouseScope === 'All' ? '' : `&warehouse=${warehouseScope}`}`}
        index={0}
      >
        <div className="flex items-start justify-between gap-2">
          <Count dot={icons.dotRed} value={resolvedOut} label="Out of stock" />
          <Count dot={icons.dotOrange} value={resolvedBelow} label="Below ROP" />
          <Count dot={icons.dotBlue} value={alerts.expiring} label="Expiring" />
        </div>
        <div className="flex h-1 gap-1">
          <Grow flex={Math.max(1, resolvedOut)} className="bg-oos-dot" delay={0.2} />
          <Grow flex={Math.max(1, resolvedBelow)} className="bg-low-dot" delay={0.3} />
          <Grow flex={alerts.expiring} className="bg-info" delay={0.4} />
        </div>
        <div className="flex items-start justify-between gap-1 t-sm whitespace-nowrap text-ink-3">
          {alerts.ticks.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </InsightCard>

      <InsightCard title="Inbound vs outbound" subtitle="8,780 units moved · this month" to="/transfers" index={1}>
        <FlowRow value={flow.inbound} label={`(Inbound · ${flow.inboundPct}%)`} pct={flow.inboundPct} fill="bg-chart-2" />
        <FlowRow value={flow.outbound} label={`(Outbound · ${flow.outboundPct}%)`} pct={flow.outboundPct} fill="bg-chart-1" />
      </InsightCard>

      <InsightCard title="Warehouse capacity" subtitle="Weighted network average" to="/warehouses" index={2}>
        <Gauge pct={networkPct} />
        <div className="flex items-start justify-between gap-2 whitespace-nowrap">
          <div className="flex min-w-0 flex-col">
            <span className="t-sm text-ink-3">Highest</span>
            <span className="truncate t-md font-medium text-ink">
              {highest ? `${highest.shortName} ${highest.utilization}%` : '—'}
            </span>
          </div>
          <div className="flex min-w-0 flex-col text-right">
            <span className="t-sm text-ink-3">Lowest</span>
            <span className="truncate t-md font-medium text-ink">
              {lowest ? `${lowest.shortName} ${lowest.utilization}%` : '—'}
            </span>
          </div>
        </div>
      </InsightCard>

      <InsightCard title="Reorder suggestions" subtitle="Below ROP & out of stock" to="/analytics/reorder" index={3}>
        <div className="flex items-end justify-between gap-3">
          <div className="flex min-w-0 shrink-0 flex-col gap-1">
            <AnimatedNumber value={totalAttention} className="t-h1 font-light text-ink" />
            <div className="flex items-center gap-1">
              <img src={icons.arrowUp} alt="" className="size-4" />
              <span className="t-sm whitespace-nowrap text-ink-2">{resolvedOut} urgent</span>
            </div>
            <span className="t-sm whitespace-nowrap text-ink-3">Items to reorder</span>
          </div>
          <div className="flex min-w-0 flex-col items-end gap-[3px]">
            <span className="rounded-full bg-ok-bg px-1.5 py-0.5 t-sm font-medium text-ok-text">{reorder.coverage}%</span>
            {Array.from({ length: MATRIX_ROWS }, (_, r) => (
              <div key={r} className="flex gap-[3px]">
                {Array.from({ length: MATRIX_COLS }, (_, c) => (
                  <motion.span
                    key={c}
                    className={`size-1.5 rounded-[2px] ${dotColor(r, c)}`}
                    initial={{ opacity: 0, scale: 0.2 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ ...spring, delay: 0.3 + (c + r) * 0.025 }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </InsightCard>
    </section>
  )
}
