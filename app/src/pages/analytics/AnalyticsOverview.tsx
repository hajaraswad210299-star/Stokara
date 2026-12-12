import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { FilterPill } from '../../components/ui/Pills'
import { SegmentedBar } from '../../components/ui/Stock'
import type { AnalyticsScenario } from '../../data/phase6'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, pressable, spring, springSnappy, springSoft, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { whIcons } from '../../lib/warehouseAssets'
import { useStore } from '../../state/store'
import { abcSplit, idrLabel, scopeProducts, summarizeInventory } from '../../data/metrics'
import { AnalyticsModuleTabs } from './AnalyticsTabs'
import { TODAY, addDays, isoWeek, rd } from '../../lib/dates'
import { useSyncedAgo } from '../../lib/hooks'

const scenarioOptions: readonly AnalyticsScenario[] = [
  'Q3 replenishment review',
  'Peak season surge (+25%)',
  'Supplier delay contingency',
]

const periods = [`${rd(-174)} – ${rd(0)}`, 'Last 90 days', 'This quarter'] as const

// Dense hairline timeline pulses (165 slots matching Figma Overview timeline 161:14694, null = seasonal gap)
const PEAK_IDX = 33
const peakPct = Math.round((PEAK_IDX / 167) * 100)
const timelinePulses: (number | null)[] = Array.from({ length: 168 }, (_, i) => {
  if ((i >= 15 && i <= 19) || (i >= 38 && i <= 42) || (i >= 117 && i <= 121) || (i >= 131 && i <= 143) || (i >= 151 && i <= 155)) {
    return null
  }
  if (i === PEAK_IDX) return 68
  const base = 26 + ((i * 19 + (i % 7) * 11) % 34) + (i % 5 === 0 ? 12 : 0)
  return Math.min(64, base)
})
const LAST_PULSE = [...timelinePulses].reverse().find((h): h is number => h !== null) ?? 1

// Exact Figma 24-column heights for 3 stacked Stock Flow bands (On hand / Inbound / Outbound)
const figmaBarCols = [
  { date: `${rd(-113)}`, onHand: 40, inbound: 68, outbound: 28, ohVal: 512, inVal: 184, outVal: 68 },
  { date: `${rd(-110)}`, onHand: 34, inbound: 50, outbound: 36, ohVal: 468, inVal: 142, outVal: 86 },
  { date: `${rd(-107)}`, onHand: 68, inbound: 32, outbound: 46, ohVal: 718, inVal: 112, outVal: 108 },
  { date: `${rd(-104)}`, onHand: 42, inbound: 32, outbound: 58, ohVal: 540, inVal: 108, outVal: 134 },
  { date: `${rd(-100)}`, onHand: 56, inbound: 66, outbound: 48, ohVal: 642, inVal: 178, outVal: 114 },
  { date: `${rd(-97)}`, onHand: 36, inbound: 32, outbound: 58, ohVal: 492, inVal: 116, outVal: 132 },
  { date: `${rd(-93)}`, onHand: 70, inbound: 56, outbound: 68, ohVal: 760, inVal: 162, outVal: 158 },
  { date: `${rd(-89)}`, onHand: 44, inbound: 52, outbound: 64, ohVal: 576, inVal: 150, outVal: 148 },
  { date: `${rd(-84)}`, onHand: 42, inbound: 40, outbound: 32, ohVal: 560, inVal: 134, outVal: 82 },
  { date: `03 – ${rd(-74)}`, onHand: 48, inbound: 62, outbound: 30, ohVal: 742, inVal: 128, outVal: 96 },
  { date: `${rd(-71)}`, onHand: 70, inbound: 26, outbound: 54, ohVal: 790, inVal: 94, outVal: 124 },
  { date: `${rd(-67)}`, onHand: 58, inbound: 28, outbound: 36, ohVal: 684, inVal: 98, outVal: 90 },
  { date: `${rd(-63)}`, onHand: 42, inbound: 70, outbound: 60, ohVal: 548, inVal: 186, outVal: 138 },
  { date: `${rd(-59)}`, onHand: 54, inbound: 56, outbound: 38, ohVal: 636, inVal: 158, outVal: 94 },
  { date: `${rd(-55)}`, onHand: 58, inbound: 62, outbound: 40, ohVal: 668, inVal: 168, outVal: 98 },
  { date: `${rd(-50)}`, onHand: 24, inbound: 52, outbound: 32, ohVal: 410, inVal: 148, outVal: 80 },
  { date: `${rd(-46)}`, onHand: 68, inbound: 70, outbound: 36, ohVal: 754, inVal: 192, outVal: 88 },
  { date: `${rd(-42)}`, onHand: 60, inbound: 70, outbound: 66, ohVal: 696, inVal: 190, outVal: 152 },
  { date: `${rd(-38)}`, onHand: 66, inbound: 30, outbound: 66, ohVal: 734, inVal: 102, outVal: 150 },
  { date: `${rd(-34)}`, onHand: 32, inbound: 34, outbound: 68, ohVal: 454, inVal: 118, outVal: 156 },
  { date: `${rd(-30)}`, onHand: 36, inbound: 68, outbound: 36, ohVal: 486, inVal: 182, outVal: 86 },
  { date: `${rd(-26)}`, onHand: 40, inbound: 70, outbound: 36, ohVal: 528, inVal: 188, outVal: 88 },
  { date: `${rd(-22)}`, onHand: 64, inbound: 70, outbound: 60, ohVal: 720, inVal: 194, outVal: 136 },
  { date: `${rd(-18)}`, onHand: 54, inbound: 32, outbound: 68, ohVal: 648, inVal: 106, outVal: 154 },
] as const

// One label per two stock-flow columns, taken from that column's own date.
const STOCK_FLOW_OFFSETS = [-113, -110, -107, -104, -100, -97, -93, -89, -84, -71, -67, -63, -59, -55, -50, -46, -42, -38, -34, -30, -26, -22, -18]
const weekAxisLabels = Array.from({ length: 12 }, (_, i) => `W${isoWeek(addDays(TODAY, STOCK_FLOW_OFFSETS[i * 2]))}`)

const skuTreeItems = [
  'SKU-SF-500-014',
  'SKU-CB-403-108',
  'SKU-PW-CT-009',
  'SKU-LP-RB-210',
  'SKU-SH-CE-051',
] as const

type SeriesKey = 'onHand' | 'inbound' | 'outbound' | 'adjust'

interface SeriesRowMeta {
  key: SeriesKey
  color: string
  seriesId: string
  seriesName: string
  variable: string
  description: string
}

const seriesRowsMeta: SeriesRowMeta[] = [
  {
    key: 'onHand',
    color: '#c93628',
    seriesId: 'STK-SMG-A03-ONHAND-7f3a9c',
    seriesName: 'Zone A-03 · On hand',
    variable: 'On hand units',
    description: 'Physical stock at end of interval',
  },
  {
    key: 'inbound',
    color: '#afd020',
    seriesId: 'STK-SMG-A03-INBND-2b81e0',
    seriesName: 'Zone A-03 · Inbound',
    variable: 'Inbound units',
    description: 'GRN posted to zone',
  },
  {
    key: 'outbound',
    color: '#2d7a9c',
    seriesId: 'STK-SMG-A03-OUTBD-c04d17',
    seriesName: 'Zone A-03 · Outbound',
    variable: 'Outbound units',
    description: 'Picked + transferred out',
  },
  {
    key: 'adjust',
    color: '#8c948f',
    seriesId: 'STK-SMG-A03-ADJ-91ee42',
    seriesName: 'Zone A-03 · Adjust',
    variable: 'Adjustments',
    description: 'Counts, damage, returns',
  },
]

export function AnalyticsOverview() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { reorderSuggestions, showToast, products } = useStore()
  const scenarioSectionRef = useRef<HTMLDivElement>(null)
  const zoomDropdownRef = useRef<HTMLDivElement>(null)
  const zoomMenuRef = useRef<HTMLDivElement>(null)
  const [zoomMenuPos, setZoomMenuPos] = useState<CSSProperties>({})
  const timelineTrackRef = useRef<HTMLDivElement>(null)
  const [timelineDragging, setTimelineDragging] = useState(false)

  const stateParam = searchParams.get('state')
  const view: DemoView = stateParam === 'empty' || stateParam === 'error' ? stateParam : 'default'
  const focusScenarios = searchParams.get('focus') === 'scenarios'

  const [scenario, setScenario] = useState<AnalyticsScenario>(scenarioOptions[0])
  const [period, setPeriod] = useState<string>(periods[0])
  const synced = useSyncedAgo()
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [timelineExpanded, setTimelineExpanded] = useState(true)
  const [treeWarehouse, setTreeWarehouse] = useState('All warehouses')
  // Stock value figures come from the same catalog as Home/Inventory, scoped to the selected warehouse.
  const valueScope = treeWarehouse === 'All warehouses' ? 'All' : treeWarehouse.replace(/ Warehouse$/, '')
  const stockValue = useMemo(
    () => summarizeInventory(scopeProducts(products, valueScope), valueScope).value,
    [products, valueScope],
  )
  const abc = useMemo(() => {
    const split = abcSplit(products, valueScope)
    const t = split.value || 1
    const pa = Math.round((split.a / t) * 100)
    const pb = Math.round((split.b / t) * 100)
    return { ...split, pa, pb, pc: Math.max(0, 100 - pa - pb) }
  }, [products, valueScope])
  // Peak bar vs the latest bar in the pulse series scales today's value into the window's peak.
  const peakValue = stockValue * (timelinePulses[PEAK_IDX]! / LAST_PULSE)
  const [treeSearch, setTreeSearch] = useState('')
  const [selectedNode, setSelectedNode] = useState<'A-01' | 'A-02' | 'A-03'>('A-03')
  const [semarangOpen, setSemarangOpen] = useState(true)
  const [zoneAOpen, setZoneAOpen] = useState(true)
  const [activeColIdx, setActiveColIdx] = useState(9) // 03 – 09 Aug (Figma Cursor x=372/948)
  const [chartType, setChartType] = useState<'Line chart' | 'Bar view'>('Line chart')
  const [intervalOpt, setIntervalOpt] = useState<'2w · Interval' | '1w · Interval'>('2w · Interval')
  const [stackedMode, setStackedMode] = useState(false)
  const [markerPinned, setMarkerPinned] = useState(true)
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false)
  const [enabledSeries, setEnabledSeries] = useState<Record<SeriesKey, boolean>>({
    onHand: true,
    inbound: true,
    outbound: true,
    adjust: false,
  })
  const [rangeStart, setRangeStart] = useState(8)
  const [rangeEnd, setRangeEnd] = useState(84)
  const [leadTimeDriver, setLeadTimeDriver] = useState(7)
  const [demandBoostPct, setDemandBoostPct] = useState(10)
  const [safetyStockDays, setSafetyStockDays] = useState(14)
  const [serviceLevelPct, setServiceLevelPct] = useState(97)

  useEffect(() => {
    if (focusScenarios && scenarioSectionRef.current) {
      scenarioSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [focusScenarios])

  // Zoom menu is portalled with fixed positioning so the sideways-scrolling
  // toolbar can't clip it; anchor it under the trigger's right edge.
  useLayoutEffect(() => {
    if (!zoomMenuOpen || !zoomDropdownRef.current) return
    const r = zoomDropdownRef.current.getBoundingClientRect()
    const right = Math.min(window.innerWidth - r.right, window.innerWidth - 192 - 16)
    setZoomMenuPos({ top: r.bottom + 8, right: Math.max(16, right) })
  }, [zoomMenuOpen])

  useEffect(() => {
    if (!zoomMenuOpen) return
    const inside = (t: EventTarget | null) =>
      !!t && (zoomDropdownRef.current?.contains(t as Node) || zoomMenuRef.current?.contains(t as Node))
    function onPointerDown(e: MouseEvent) {
      if (!inside(e.target)) setZoomMenuOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setZoomMenuOpen(false)
    }
    const onScroll = (e: Event) => !inside(e.target) && setZoomMenuOpen(false)
    const onResize = () => setZoomMenuOpen(false)
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [zoomMenuOpen])

  function setDemoState(next: DemoView) {
    setBannerDismissed(false)
    if (next === 'default') searchParams.delete('state')
    else searchParams.set('state', next)
    setSearchParams(searchParams, { replace: true })
  }

  function toggleSeries(key: SeriesKey) {
    setEnabledSeries((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const startTimelineDrag = (mode: 'move' | 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const track = timelineTrackRef.current
    if (!track) return
    const w = track.getBoundingClientRect().width
    if (!w) return
    const x0 = e.clientX
    const s0 = rangeStart
    const e0 = rangeEnd
    const span = e0 - s0
    setTimelineDragging(true)

    const onMove = (ev: PointerEvent) => {
      const dp = ((ev.clientX - x0) / w) * 100
      if (mode === 'move') {
        const nextStart = Math.max(0, Math.min(100 - span, s0 + dp))
        setRangeStart(nextStart)
        setRangeEnd(nextStart + span)
      } else if (mode === 'left') {
        setRangeStart(Math.max(0, Math.min(e0 - 8, s0 + dp)))
      } else {
        setRangeEnd(Math.min(100, Math.max(s0 + 8, e0 + dp)))
      }
    }

    const onUp = () => {
      setTimelineDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const jumpTimelineTo = (e: React.PointerEvent) => {
    const rect = timelineTrackRef.current?.getBoundingClientRect()
    if (!rect || !rect.width) return
    const f = ((e.clientX - rect.left) / rect.width) * 100
    const span = Math.max(8, rangeEnd - rangeStart)
    const nextStart = Math.max(0, Math.min(100 - span, f - span / 2))
    setRangeStart(nextStart)
    setRangeEnd(nextStart + span)
  }

  const mult = scenario === 'Peak season surge (+25%)' ? 1.22 : scenario === 'Supplier delay contingency' ? 1.12 : 1
  const nodeOffset = selectedNode === 'A-01' ? 0.92 : selectedNode === 'A-02' ? 1.06 : 1
  const activeCol = figmaBarCols[activeColIdx] ?? figmaBarCols[9]
  const cursorX = 19.3 + activeColIdx * 38.65
  const cursorLeftPct = (cursorX / 948) * 100

  const whatIfStockBn = (
    2.48 *
    (1 + demandBoostPct / 100) *
    (1 + (leadTimeDriver - 7) * 0.025) *
    (1 + (safetyStockDays - 14) * 0.012) *
    (1 + (serviceLevelPct - 97) * 0.015) *
    mult
  ).toFixed(2)
  const whatIfDeltaPct = ((Number(whatIfStockBn) / 2.48 - 1) * 100).toFixed(1)

  const bins = useMemo(
    () =>
      [
        { id: 'A-01' as const, count: 48 },
        { id: 'A-02' as const, count: 52 },
        { id: 'A-03' as const, count: 38 },
      ].filter((b) => !treeSearch.trim() || b.id.toLowerCase().includes(treeSearch.toLowerCase())),
    [treeSearch],
  )

  const filteredSkus = useMemo(
    () =>
      skuTreeItems.filter(
        (s) => !treeSearch.trim() || s.toLowerCase().includes(treeSearch.toLowerCase()),
      ),
    [treeSearch],
  )

  return (
    <>
      <PageHeader
        section="Analytics"
        sectionIcon={p6Icons.analyticsSection}
        title="Analytics"
        description={
          view === 'empty'
            ? 'Not enough history yet'
            : `All warehouses · ${period} ${TODAY.getFullYear()} · ${synced}`
        }
        actions={
          view === 'empty' ? null : (
            <>
              <HeaderAction>
                <FilterPill
                  label=""
                  value={scenario}
                  options={scenarioOptions}
                  icon={p6Icons.settingsSliders}
                  onChange={setScenario}
                />
              </HeaderAction>
              <HeaderAction>
                <FilterPill
                  label=""
                  value={period}
                  options={periods}
                  icon={icons.calendar}
                  onChange={setPeriod}
                />
              </HeaderAction>
              <HeaderAction>
                <Button
                  variant="accent"
                  size="L"
                  accentIcon={p6Icons.exportSm}
                  onClick={() => showToast({ message: `Exported Analytics snapshot (${period}) as PDF` })}
                >
                  Export
                </Button>
              </HeaderAction>
            </>
          )
        }
      />

      {view === 'error' && !bannerDismissed && (
        <AlertBanner
          title="Couldn’t load analytics"
          text="The server didn’t respond in time. Your data is safe — try again in a moment."
          action={
            <Button variant="surface" size="M" onClick={() => setDemoState('default')}>
              Status page
            </Button>
          }
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      <AnalyticsModuleTabs
        reorderCount={reorderSuggestions.length}
        scenarioActive={focusScenarios}
        onSelectScenarioTab={() => scenarioSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
      />

      <AnimatePresence mode="wait" initial={false}>
        {view === 'empty' ? (
          <motion.div
            key="analytics-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] flex-col items-center justify-center gap-8 rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={p6Icons.analyticsSection}
              title="Analytics need a few weeks of data"
              text="Forecasts and trends unlock after 4 weeks of stock movements. You have 9 days so far."
              actions={
                <Button
                  variant="soft"
                  size="L"
                  icon={p6Icons.exportSm}
                  onClick={() => {
                    setDemoState('default')
                    showToast({ message: 'Historical CSV movements imported — analytics unlocked' })
                  }}
                >
                  Import history (CSV)
                </Button>
              }
            />
            <div className="flex w-full max-w-[440px] flex-col gap-2">
              <div className="flex items-center justify-between t-sm">
                <span className="font-medium text-ink">Data collected</span>
                <span className="text-ink-3 tabular">9 of 28 days</span>
              </div>
              <SegmentedBar pct={32} segments={28} tone="ok" heightClass="h-4" />
            </div>
          </motion.div>
        ) : view === 'error' ? (
          <motion.div
            key="analytics-error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[440px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={icons.productBox}
              title="Couldn’t load analytics"
              text="Check your connection and try again. If it keeps happening, contact your admin."
              actions={
                <Button variant="dark" size="L" icon={icons.actRefresh} onClick={() => setDemoState('default')}>
                  Try again
                </Button>
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="analytics-default"
            variants={stagger(0.06, 0.04)}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            className="flex flex-col gap-4"
          >
            {/* Overview Timeline Pulse Card (Figma 161:14690) */}
            <motion.div variants={fadeUp}>
              <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="t-h5 font-normal text-ink">
                      Stokara · {treeWarehouse} · Stock value
                    </h2>

                    <div className="relative mt-4 pt-9">
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.92, x: `-${peakPct}%` }}
                        animate={{ opacity: 1, y: 0, scale: 1, x: `-${peakPct}%` }}
                        transition={{ ...spring, delay: 0.25 }}
                        /* Shifted by the same % as its position so the pill stays inside the card. */
                        className="pointer-events-none absolute top-0 rounded-full bg-inverse px-3.5 py-1 t-sm font-medium whitespace-nowrap text-white shadow-sm"
                        style={{ left: `${peakPct}%` }}
                      >
                        {rd(Math.round(-174 + (peakPct / 100) * 174))} · peak {idrLabel(peakValue)}
                      </motion.div>

                      <motion.div
                        animate={{ height: timelineExpanded ? 88 : 56 }}
                        transition={springSoft}
                        className="flex w-full items-end gap-px overflow-hidden sm:gap-[2px]"
                      >
                        {timelinePulses.map((h, i) => {
                          if (h === null) {
                            return <span key={i} className="min-w-0 flex-1 sm:min-w-[2px]" aria-hidden="true" />
                          }
                          const pct = (i / (timelinePulses.length - 1)) * 100
                          const inRange = pct >= rangeStart && pct <= rangeEnd
                          const isPeak = i === PEAK_IDX
                          const barPx = timelineExpanded ? Math.round(h * 1.15) : Math.round(h * 0.72)
                          return (
                            <motion.span
                              key={i}
                              initial={{ scaleY: 0 }}
                              animate={{ scaleY: 1, height: `${barPx}px` }}
                              transition={{
                                scaleY: { duration: 0.35, delay: 0.015 + i * 0.0025, ease: easeSoft },
                                height: springSoft,
                              }}
                              style={{ transformOrigin: 'bottom' }}
                              className={`min-w-0 flex-1 rounded-full transition-colors duration-200 sm:min-w-[2px] ${
                                isPeak ? 'bg-ink' : inRange ? 'bg-[#a8afaa]' : 'bg-[#e3e6e4]'
                              }`}
                            />
                          )
                        })}
                      </motion.div>

                      {/* Interactive Draggable Range Brush Track (matches Home HeroChart) */}
                      <div
                        ref={timelineTrackRef}
                        onPointerDown={jumpTimelineTo}
                        className="relative mt-2.5 flex h-6 cursor-pointer items-center select-none"
                      >
                        <div className="h-[2px] w-full rounded-full bg-line" />
                        <motion.div
                          role="slider"
                          aria-label="Selected stock value window"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(rangeStart)}
                          onPointerDown={startTimelineDrag('move')}
                          className={`absolute flex h-5 items-center ${timelineDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                          animate={{ left: `${rangeStart}%`, width: `${Math.max(8, rangeEnd - rangeStart)}%` }}
                          transition={timelineDragging ? { duration: 0 } : springSnappy}
                        >
                          <span className="block h-[2px] w-full bg-ink" />
                        </motion.div>
                        <motion.button
                          type="button"
                          aria-label="Drag start range"
                          onPointerDown={startTimelineDrag('left')}
                          animate={{ left: `${rangeStart}%` }}
                          transition={timelineDragging ? { duration: 0 } : springSnappy}
                          whileHover={{ scale: 1.25 }}
                          whileTap={{ scale: 0.92 }}
                          className="absolute z-10 flex size-6 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-full"
                        >
                          <span className="size-3.5 rounded-full border-2 border-ink bg-brand shadow-xs" />
                        </motion.button>
                        <motion.button
                          type="button"
                          aria-label="Drag end range"
                          onPointerDown={startTimelineDrag('right')}
                          animate={{ left: `${rangeEnd}%` }}
                          transition={timelineDragging ? { duration: 0 } : springSnappy}
                          whileHover={{ scale: 1.25 }}
                          whileTap={{ scale: 0.92 }}
                          className="absolute z-10 flex size-6 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-full"
                        >
                          <span className="size-3.5 rounded-full border-2 border-ink bg-brand shadow-xs" />
                        </motion.button>
                      </div>

                      <div className="mt-2 flex items-center justify-between t-sm text-ink-3 tabular">
                        {[`${rd(-174, { year: true })}`, `${rd(-143)}`, `${rd(-113)}`, `${rd(-82)}`, `${rd(-51)}`, `${rd(-21)}`, `${rd(0, { year: true })}`].map((d, i) => (
                          <span key={d} className={i % 3 ? 'max-sm:hidden' : ''}>
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right vertical controls: +, -, chevron collapse */}
                  <div className="flex shrink-0 flex-col gap-2 pt-1">
                    <motion.button
                      type="button"
                      aria-label="Zoom in timeline"
                      {...pressable}
                      onClick={() => {
                        setRangeStart((s) => Math.min(s + 5, 35))
                        setRangeEnd((e) => Math.max(e - 5, 65))
                      }}
                      className="flex size-10 items-center justify-center rounded-full bg-canvas hover:bg-hover"
                    >
                      <img src={icons.plus} alt="" className="size-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      aria-label="Zoom out timeline"
                      {...pressable}
                      onClick={() => {
                        setRangeStart(4)
                        setRangeEnd(96)
                      }}
                      className="flex size-10 items-center justify-center rounded-full bg-canvas hover:bg-hover"
                    >
                      <img src={icons.modalMinus} alt="" className="size-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      aria-label={timelineExpanded ? 'Collapse timeline height' : 'Expand timeline height'}
                      {...pressable}
                      onClick={() => setTimelineExpanded((v) => !v)}
                      className="flex size-10 items-center justify-center rounded-full bg-canvas hover:bg-hover"
                    >
                      <motion.img
                        src={icons.chevronDown}
                        alt=""
                        animate={{ rotate: timelineExpanded ? 0 : 180 }}
                        transition={springSnappy}
                        className="size-4 opacity-70"
                      />
                    </motion.button>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* Main Split Area: Filter Tree Sidebar (161:14975) + Stock Flow 3-Band Chart & Series Table (161:15039) */}
            <motion.div variants={fadeUp} className="flex flex-col gap-4 xl:flex-row">
              <Card className="w-full shrink-0 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)] xl:w-[296px]">
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-2">
                    <FilterPill
                      label=""
                      value={treeWarehouse}
                      options={['All warehouses', 'Semarang Warehouse', 'Surabaya Warehouse', 'Jakarta Warehouse', 'Medan Warehouse']}
                      onChange={setTreeWarehouse}
                    />
                  </div>
                  <motion.button
                    type="button"
                    aria-label="Filter site tree"
                    {...pressable}
                    onClick={() => setTreeSearch((q) => (q ? '' : 'A-03'))}
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas hover:bg-hover"
                  >
                    <img src={icons.magnifier} alt="" className="size-4" />
                  </motion.button>
                </div>

                <div className="flex flex-col gap-1 t-md">
                  <div className="flex items-center gap-2 px-2 py-1.5 font-medium text-ink">
                    <img src={icons.chevronDown} alt="" className="size-3.5 shrink-0 opacity-60" />
                    <span>Indonesia</span>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTreeWarehouse('Surabaya Warehouse')}
                    className="flex items-center gap-2 rounded-xl px-4 py-1.5 text-left text-ink transition-colors hover:bg-canvas"
                  >
                    <img src={icons.chevronDown} alt="" className="size-3.5 shrink-0 -rotate-90 opacity-60" />
                    <span>Surabaya Warehouse</span>
                    <span className="t-sm text-ink-3 tabular">486</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSemarangOpen((o) => !o)}
                    className="flex items-center gap-2 rounded-xl px-4 py-1.5 text-left text-ink transition-colors hover:bg-canvas"
                  >
                    <motion.img
                      src={icons.chevronDown}
                      alt=""
                      animate={{ rotate: semarangOpen ? 0 : -90 }}
                      transition={springSnappy}
                      className="size-3.5 shrink-0 opacity-60"
                    />
                    <span>Semarang Warehouse</span>
                    <span className="t-sm text-ink-3 tabular">512</span>
                  </motion.button>

                  <AnimatePresence initial={false}>
                    {semarangOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={springSoft}
                        className="flex flex-col gap-1 overflow-hidden pl-4"
                      >
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setZoneAOpen((o) => !o)}
                          className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-left text-ink transition-colors hover:bg-canvas"
                        >
                          <motion.img
                            src={icons.chevronDown}
                            alt=""
                            animate={{ rotate: zoneAOpen ? 0 : -90 }}
                            transition={springSnappy}
                            className="size-3.5 shrink-0 opacity-60"
                          />
                          <span>Zone A · Racking</span>
                          <span className="t-sm text-ink-3 tabular">6</span>
                        </motion.button>

                        <AnimatePresence initial={false}>
                          {zoneAOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={springSoft}
                              className="flex flex-col gap-1 overflow-hidden pl-4"
                            >
                              {bins.map((b) => {
                                const selected = b.id === selectedNode
                                return (
                                  <div key={b.id} className="flex flex-col gap-0.5">
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.98 }}
                                      onClick={() => setSelectedNode(b.id)}
                                      className={`relative flex items-center gap-2 rounded-xl px-3 py-1.5 text-left transition-colors ${
                                        selected ? 'font-medium text-ink' : 'text-ink-2 hover:bg-canvas'
                                      }`}
                                    >
                                      {selected && (
                                        <motion.span
                                          layoutId="analytics-tree-bin"
                                          transition={springSnappy}
                                          className="absolute inset-0 rounded-xl bg-brand-subtle"
                                        />
                                      )}
                                      <motion.img
                                        src={icons.chevronDown}
                                        alt=""
                                        animate={{ rotate: selected ? 0 : -90 }}
                                        transition={springSnappy}
                                        className="relative size-3.5 shrink-0 opacity-60"
                                      />
                                      <span className="relative">{b.id}</span>
                                      <span className="relative t-sm text-ink-3 tabular">{b.count}</span>
                                    </motion.button>

                                    {selected && (
                                      <div className="flex flex-col gap-0.5 py-1 pl-4">
                                        {filteredSkus.map((sku) => (
                                          <button
                                            key={sku}
                                            type="button"
                                            onClick={() => navigate('/inventory/p1')}
                                            className="flex items-center gap-2 rounded-xl px-2 py-1 text-left t-code text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
                                          >
                                            <img src={icons.productBox} alt="" className="size-3.5 shrink-0 opacity-75" />
                                            <span className="truncate">{sku}</span>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setZoneAOpen(true)}
                          className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-left text-ink-2 transition-colors hover:bg-canvas"
                        >
                          <img src={icons.chevronDown} alt="" className="size-3.5 shrink-0 -rotate-90 opacity-60" />
                          <span>Zone B · Bulk</span>
                          <span className="t-sm text-ink-3 tabular">4</span>
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTreeWarehouse('Jakarta Warehouse')}
                    className="flex items-center gap-2 rounded-xl px-4 py-1.5 text-left text-ink transition-colors hover:bg-canvas"
                  >
                    <img src={icons.chevronDown} alt="" className="size-3.5 shrink-0 -rotate-90 opacity-60" />
                    <span>Jakarta Warehouse</span>
                    <span className="t-sm text-ink-3 tabular">398</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTreeWarehouse('Medan Warehouse')}
                    className="flex items-center gap-2 rounded-xl px-4 py-1.5 text-left text-ink transition-colors hover:bg-canvas"
                  >
                    <img src={icons.chevronDown} alt="" className="size-3.5 shrink-0 -rotate-90 opacity-60" />
                    <span>Medan Warehouse</span>
                    <span className="t-sm text-ink-3 tabular">214</span>
                  </motion.button>
                </div>
              </Card>

              <Card className="min-w-0 flex-1 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
                {/* Stock flow Header Toolbar (161:15040) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="t-h5 font-normal text-ink">Stock flow</h2>
                  {/* Mobile: one row that scrolls sideways. sm+: wraps as before. */}
                  <div className="no-scrollbar -my-1 flex w-full min-w-0 items-center gap-2 overflow-x-auto py-1 whitespace-nowrap *:shrink-0 sm:my-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:py-0">
                    <FilterPill
                      label=""
                      value={chartType}
                      options={['Line chart', 'Bar view']}
                      icon={icons.navAnalytics}
                      tone="soft"
                      size="M"
                      onChange={setChartType}
                    />
                    <FilterPill
                      label=""
                      value={intervalOpt}
                      options={['2w · Interval', '1w · Interval']}
                      tone="soft"
                      size="M"
                      onChange={setIntervalOpt}
                    />

                    {/* Anchored Zoom + Pan dropdown directly beneath trigger */}
                    <div ref={zoomDropdownRef} className="relative shrink-0">
                      <motion.button
                        type="button"
                        {...pressable}
                        aria-expanded={zoomMenuOpen}
                        onClick={() => setZoomMenuOpen((z) => !z)}
                        className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 t-sm font-medium transition-colors ${
                          zoomMenuOpen
                            ? 'border-ink bg-surface text-ink'
                            : 'border-transparent bg-canvas text-ink hover:bg-hover'
                        }`}
                      >
                        <img src={icons.magnifier} alt="" className="size-4 opacity-75" />
                        <span>Zoom + Pan</span>
                        <motion.img
                          src={icons.chevronDown}
                          alt=""
                          animate={{ rotate: zoomMenuOpen ? 180 : 0 }}
                          transition={springSnappy}
                          className="size-3.5 opacity-75"
                        />
                      </motion.button>

                      {createPortal(
                      <AnimatePresence>
                        {zoomMenuOpen && (
                          <motion.div
                            ref={zoomMenuRef}
                            style={{ ...zoomMenuPos, transformOrigin: 'top right' }}
                            initial={{ opacity: 0, scale: 0.96, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -4 }}
                            transition={springSnappy}
                            className="fixed z-[60] flex w-48 flex-col gap-1 rounded-2xl border border-line-subtle bg-surface p-1.5 shadow-[0_14px_36px_-4px_rgb(18_22_20/0.16)] ring-1 ring-black/[0.04]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setZoomMenuOpen(false)
                                showToast({ message: `Zoomed into ${activeCol.date} · ${selectedNode}` })
                              }}
                              className="flex items-center gap-2.5 rounded-xl bg-canvas px-3 py-2 text-left t-sm font-medium text-ink transition-colors hover:bg-hover"
                            >
                              <img src={icons.magnifier} alt="" className="size-4 opacity-75" />
                              <span>Zoom to range</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setZoomMenuOpen(false)
                                navigate('/analytics/forecast')
                              }}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left t-sm text-ink transition-colors hover:bg-canvas"
                            >
                              <img src={icons.markerBolt} alt="" className="size-4 opacity-75" />
                              <span>Explore events</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setZoomMenuOpen(false)
                                showToast({ message: 'Comparing current period vs prior 2w window' })
                              }}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left t-sm text-ink transition-colors hover:bg-canvas"
                            >
                              <img src={icons.navTransfers} alt="" className="size-4 opacity-75" />
                              <span>Compare period</span>
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>,
                        document.body,
                      )}
                    </div>

                    <motion.button
                      type="button"
                      {...pressable}
                      onClick={() => {
                        setStackedMode((s) => !s)
                        showToast({ message: !stackedMode ? 'Stacked comparison enabled' : 'Standard band overlay restored' })
                      }}
                      className={`inline-flex h-10 items-center gap-2 rounded-full px-4 t-sm font-medium transition-colors ${
                        stackedMode ? 'bg-brand-subtle text-ink' : 'bg-canvas text-ink hover:bg-hover'
                      }`}
                    >
                      <img src={whIcons.layers} alt="" className="size-4 opacity-75" />
                      <span>Stacked</span>
                      <img src={icons.chevronDown} alt="" className="size-3.5 opacity-75" />
                    </motion.button>

                    <motion.button
                      type="button"
                      {...pressable}
                      onClick={() => {
                        setMarkerPinned((m) => !m)
                        showToast({ message: `Bin ${selectedNode} event marker ${!markerPinned ? 'pinned' : 'hidden'}` })
                      }}
                      className={`inline-flex h-10 items-center gap-2 rounded-full px-4 t-sm font-medium transition-colors ${
                        markerPinned ? 'bg-canvas text-ink hover:bg-hover' : 'bg-canvas/70 text-ink-3 hover:bg-hover'
                      }`}
                    >
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 opacity-75">
                        <path d="M3.5 14V2.5M3.5 3h8l-1.5 3 1.5 3h-8" />
                      </svg>
                      <span>Marker</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      {...pressable}
                      onClick={() => showToast({ message: 'Stock flow CSV downloaded' })}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-canvas px-4 t-sm font-medium text-ink hover:bg-hover"
                    >
                      <img src={p6Icons.downloadIcon} alt="" className="size-4 opacity-75" />
                      <span>Download</span>
                    </motion.button>
                  </div>
                </div>

                {/* Figma 3-Band Stock Flow Plot (161:15063) */}
                <div className="relative mt-14">
                  <div className="relative grid grid-cols-[36px_minmax(0,1fr)] gap-3">
                    {/* 3 Stacked Y-axis bands matching 900/0, 400/0, 200/0 */}
                    <div className="flex h-[336px] flex-col justify-between py-1 text-right t-sm text-ink-3 tabular">
                      <div className="flex h-[94px] flex-col justify-between">
                        <span>900</span>
                        <span>0</span>
                      </div>
                      <div className="flex h-[94px] flex-col justify-between">
                        <span>400</span>
                        <span>0</span>
                      </div>
                      <div className="flex h-[94px] flex-col justify-between">
                        <span>200</span>
                        <span>0</span>
                      </div>
                    </div>

                    {/* Plot Canvas */}
                    <div className="relative h-[336px]">
                      {/* Top Floating Range Pill anchored above active cursor */}
                      <motion.div
                        initial={false}
                        animate={{ left: `${cursorLeftPct}%` }}
                        transition={spring}
                        className="pointer-events-auto absolute -top-11 z-10 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-info bg-surface px-3.5 py-1.5 t-sm font-medium whitespace-nowrap text-ink shadow-xs"
                      >
                        <span>{activeCol.date}</span>
                        <button
                          type="button"
                          aria-label="Reset interval cursor"
                          onClick={() => setActiveColIdx(9)}
                          className="rounded-full p-0.5 text-ink-3 transition-colors hover:bg-canvas hover:text-ink"
                        >
                          <img src={icons.close} alt="" className="size-3" />
                        </button>
                      </motion.div>

                      {/* Selection Duration Pill & Diagonal Hatched Band (W35 / x=65%..75%) */}
                      {markerPinned && (
                        <>
                          <div
                            style={{ left: '70%' }}
                            className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2 rounded-full bg-info px-3 py-1 t-sm font-medium whitespace-nowrap text-white shadow-xs"
                          >
                            11d 4h
                          </div>
                          <motion.div
                            initial={{ opacity: 0, scaleY: 0.7 }}
                            animate={{ opacity: 1, scaleY: 1 }}
                            transition={{ duration: 0.55, delay: 0.2, ease: easeSoft }}
                            style={{
                              left: '65%',
                              width: '10%',
                              transformOrigin: 'bottom',
                              backgroundImage:
                                'repeating-linear-gradient(135deg, transparent, transparent 5px, rgba(31,93,209,0.14) 5px, rgba(31,93,209,0.14) 9px)',
                            }}
                            className="pointer-events-none absolute top-0 bottom-0 rounded-lg bg-info-bg/45"
                          />
                        </>
                      )}

                      <svg viewBox="0 0 948 336" preserveAspectRatio="none" className="size-full overflow-visible">
                        {/* Band 1: Gridlines + Bars + Curve (y: 8..94) */}
                        <line x1="0" y1="8" x2="948" y2="8" stroke="#eef0ef" strokeWidth="1.5" />
                        <line x1="0" y1="94" x2="948" y2="94" stroke="#eef0ef" strokeWidth="1.5" />
                        {enabledSeries.onHand && (
                          <>
                            {figmaBarCols.map((col, i) => {
                              const x = 4 + i * 38.65
                              const barH = Math.min(84, Math.round(col.onHand * mult * nodeOffset * (stackedMode ? 1.08 : 1)))
                              return (
                                <motion.rect
                                  key={`oh-${i}`}
                                  x={x}
                                  width="30.5"
                                  rx="5"
                                  fill="#c93628"
                                  initial={{ y: 94, height: 0, fillOpacity: 0.12 }}
                                  animate={{ y: 94 - barH, height: barH, fillOpacity: i === activeColIdx ? 0.28 : 0.16 }}
                                  whileHover={{ fillOpacity: 0.34 }}
                                  transition={{ duration: 0.4, delay: 0.015 * i, ease: easeSoft }}
                                  className="cursor-pointer"
                                  onClick={() => setActiveColIdx(i)}
                                />
                              )
                            })}
                            {chartType === 'Line chart' && (
                              <motion.path
                                key={`oh-curve-${scenario}-${treeWarehouse}-${selectedNode}-${intervalOpt}`}
                                d="M 4 56 C 90 18, 165 48, 250 34 C 335 20, 415 52, 495 30 C 575 18, 650 56, 730 32 C 810 14, 880 38, 944 48"
                                fill="none"
                                stroke="#c93628"
                                strokeWidth="2"
                                strokeLinecap="round"
                                initial={{ pathLength: 0, opacity: 0.35 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.85, ease: easeSoft }}
                              />
                            )}
                          </>
                        )}

                        {/* Band 2: Gridlines + Bars + Curve (y: 128..214) */}
                        <line x1="0" y1="128" x2="948" y2="128" stroke="#eef0ef" strokeWidth="1.5" />
                        <line x1="0" y1="214" x2="948" y2="214" stroke="#eef0ef" strokeWidth="1.5" />
                        {enabledSeries.inbound && (
                          <>
                            {figmaBarCols.map((col, i) => {
                              const x = 4 + i * 38.65
                              const barH = Math.min(82, Math.round(col.inbound * mult * nodeOffset))
                              return (
                                <motion.rect
                                  key={`in-${i}`}
                                  x={x}
                                  width="30.5"
                                  rx="5"
                                  fill="#c4e43a"
                                  initial={{ y: 214, height: 0, fillOpacity: 0.22 }}
                                  animate={{ y: 214 - barH, height: barH, fillOpacity: i === activeColIdx ? 0.52 : 0.3 }}
                                  whileHover={{ fillOpacity: 0.6 }}
                                  transition={{ duration: 0.4, delay: 0.04 + 0.015 * i, ease: easeSoft }}
                                  className="cursor-pointer"
                                  onClick={() => setActiveColIdx(i)}
                                />
                              )
                            })}
                            {chartType === 'Line chart' && (
                              <motion.path
                                key={`in-curve-${scenario}-${treeWarehouse}-${selectedNode}-${intervalOpt}`}
                                d="M 4 176 C 95 148, 175 142, 260 162 C 345 140, 425 136, 505 166 C 585 144, 665 152, 745 168 C 825 148, 885 164, 944 182"
                                fill="none"
                                stroke="#afd020"
                                strokeWidth="2"
                                strokeLinecap="round"
                                initial={{ pathLength: 0, opacity: 0.35 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.85, delay: 0.1, ease: easeSoft }}
                              />
                            )}
                          </>
                        )}

                        {/* Band 3: Gridlines + Bars + Curve (y: 240..326) */}
                        <line x1="0" y1="240" x2="948" y2="240" stroke="#eef0ef" strokeWidth="1.5" />
                        <line x1="0" y1="326" x2="948" y2="326" stroke="#eef0ef" strokeWidth="1.5" />
                        {enabledSeries.outbound && (
                          <>
                            {figmaBarCols.map((col, i) => {
                              const x = 4 + i * 38.65
                              const barH = Math.min(82, Math.round(col.outbound * mult * nodeOffset))
                              return (
                                <motion.rect
                                  key={`out-${i}`}
                                  x={x}
                                  width="30.5"
                                  rx="5"
                                  fill="#2d7a9c"
                                  initial={{ y: 326, height: 0, fillOpacity: 0.12 }}
                                  animate={{ y: 326 - barH, height: barH, fillOpacity: i === activeColIdx ? 0.3 : 0.16 }}
                                  whileHover={{ fillOpacity: 0.38 }}
                                  transition={{ duration: 0.4, delay: 0.08 + 0.015 * i, ease: easeSoft }}
                                  className="cursor-pointer"
                                  onClick={() => setActiveColIdx(i)}
                                />
                              )
                            })}
                            {chartType === 'Line chart' && (
                              <motion.path
                                key={`out-curve-${scenario}-${treeWarehouse}-${selectedNode}-${intervalOpt}`}
                                d="M 4 294 C 95 276, 175 262, 260 282 C 345 274, 425 260, 505 288 C 585 268, 665 276, 745 292 C 825 274, 885 284, 944 268"
                                fill="none"
                                stroke="#2d7a9c"
                                strokeWidth="2"
                                strokeLinecap="round"
                                initial={{ pathLength: 0, opacity: 0.35 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.85, delay: 0.16, ease: easeSoft }}
                              />
                            )}
                          </>
                        )}

                        {/* Optional Series 4 overlay (Adjustments) when user checks row 4 */}
                        {enabledSeries.adjust && (
                          <motion.path
                            d="M 4 316 L 120 310 L 236 318 L 367 306 L 495 314 L 635 304 L 775 316 L 944 308"
                            fill="none"
                            stroke="#8c948f"
                            strokeWidth="1.8"
                            strokeDasharray="4 4"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.6, ease: easeSoft }}
                          />
                        )}

                        {/* Active Blue Cursor Line + Bottom Handle */}
                        <motion.line
                          initial={false}
                          animate={{ x1: cursorX, x2: cursorX }}
                          transition={spring}
                          y1="0"
                          y2="332"
                          stroke="#1f5dd1"
                          strokeWidth="2"
                        />
                        <motion.circle
                          initial={false}
                          animate={{ cx: cursorX }}
                          transition={spring}
                          cy="332"
                          r="5.5"
                          fill="#1f5dd1"
                        />
                      </svg>

                      {/* 3 Value Callout Pills along cursor (742 units, 128 in, 96 out) */}
                      {enabledSeries.onHand && (
                        <motion.div
                          initial={false}
                          animate={{ left: `${cursorLeftPct}%` }}
                          transition={spring}
                          style={{ top: '24px' }}
                          className="pointer-events-none absolute -translate-x-1/2 rounded-full border-2 border-err bg-surface px-2.5 py-0.5 t-sm font-medium whitespace-nowrap text-ink shadow-xs tabular"
                        >
                          <AnimatedNumber value={Math.round(activeCol.ohVal * mult * nodeOffset)} format={(n) => `${Math.round(n)}`} /> units
                        </motion.div>
                      )}
                      {enabledSeries.inbound && (
                        <motion.div
                          initial={false}
                          animate={{ left: `${cursorLeftPct}%` }}
                          transition={spring}
                          style={{ top: '146px' }}
                          className="pointer-events-none absolute -translate-x-1/2 rounded-full border-2 border-brand-pressed bg-surface px-2.5 py-0.5 t-sm font-medium whitespace-nowrap text-ink shadow-xs tabular"
                        >
                          <AnimatedNumber value={Math.round(activeCol.inVal * mult * nodeOffset)} format={(n) => `${Math.round(n)}`} /> in
                        </motion.div>
                      )}
                      {enabledSeries.outbound && (
                        <motion.div
                          initial={false}
                          animate={{ left: `${cursorLeftPct}%` }}
                          transition={spring}
                          style={{ top: '258px' }}
                          className="pointer-events-none absolute -translate-x-1/2 rounded-full border-2 border-[#2d7a9c] bg-surface px-2.5 py-0.5 t-sm font-medium whitespace-nowrap text-ink shadow-xs tabular"
                        >
                          <AnimatedNumber value={Math.round(activeCol.outVal * mult * nodeOffset)} format={(n) => `${Math.round(n)}`} /> out
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* X-axis Week Labels (W27 .. W38) */}
                  <div className="mt-3 grid grid-cols-[36px_minmax(0,1fr)] gap-3">
                    <span />
                    <div className="flex min-w-0 items-center justify-between px-0 t-sm text-ink-3 tabular sm:px-2">
                      {weekAxisLabels.map((w, i) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setActiveColIdx(Math.min(23, i * 2))}
                          className={`rounded-md px-0.5 py-0.5 transition-colors hover:bg-canvas hover:text-ink sm:px-1.5 ${
                            Math.floor(activeColIdx / 2) === i ? 'font-medium text-ink' : i % 2 ? 'max-sm:hidden' : ''
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Figma Series Table inside Stock flow card (161:15233) */}
                <div className="mt-4 overflow-x-auto border-t border-line-subtle pt-2">
                  <div className="min-w-[680px]">
                    <div className="grid grid-cols-[112px_230px_165px_130px_1fr] items-center gap-3 px-1 py-2.5 t-sm text-ink-3">
                      <span />
                      <span>Series ID</span>
                      <span>Series</span>
                      <span>Variable</span>
                      <span>Description</span>
                    </div>
                    <div className="flex flex-col divide-y divide-line-subtle">
                      {seriesRowsMeta.map((row) => {
                        const checked = enabledSeries[row.key]
                        return (
                          <div
                            key={row.key}
                            onClick={() => toggleSeries(row.key)}
                            className="grid cursor-pointer grid-cols-[112px_230px_165px_130px_1fr] items-center gap-3 rounded-xl px-1 py-3.5 transition-colors hover:bg-canvas/70"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex size-5 items-center justify-center rounded-md border transition-colors ${
                                  checked ? 'border-ink bg-ink' : 'border-line bg-surface'
                                }`}
                              >
                                {checked && <img src={icons.checkWhite} alt="" className="size-3" />}
                              </span>
                              <img src={p6Icons.settingsGear} alt="" className="size-4 opacity-55" />
                              <img src={icons.markerBolt} alt="" className="size-4 opacity-55" />
                              <span
                                className="size-2.5 rounded-full"
                                style={{ backgroundColor: row.color }}
                              />
                            </div>
                            <span className="truncate t-code text-ink-2 tabular">{row.seriesId}</span>
                            <span className="truncate t-sm font-medium text-ink">
                              {row.seriesName.replace('A-03', selectedNode)}
                            </span>
                            <span className="truncate t-sm text-ink-2">{row.variable}</span>
                            <span className="truncate t-sm text-ink-3">{row.description}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* Row A: Supplier Risk Rating · Inventory Turnover · Days of Supply (Figma 161:15303) */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04] xl:col-span-6"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img src={p6Icons.roleShield} alt="" className="size-[18px] opacity-75" />
                      <div>
                        <h3 className="t-xl text-ink">Supplier risk rating</h3>
                        <p className="mt-0.5 t-sm text-ink-3">PT Sinar Logistik · 38 POs</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Inspect supplier risk"
                      onClick={() => navigate('/suppliers')}
                      className="group/btn flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas transition-colors duration-300 hover:bg-[#eefac0]"
                    >
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover/btn:rotate-45" />
                    </button>
                  </div>

                  <div className="my-2 grid grid-cols-1 items-center gap-6 sm:grid-cols-[260px_1fr]">
                    <div className="flex flex-col items-center">
                      <svg viewBox="0 0 260 220" className="h-[200px] w-full max-w-[260px]">
                        {/* 3 Concentric Circles + 5 Axis Spokes matching Figma 161:15313 */}
                        <circle cx="130" cy="112" r="76" fill="none" stroke="#e4e7e5" strokeWidth="1" />
                        <circle cx="130" cy="112" r="50" fill="none" stroke="#eceeed" strokeWidth="1" />
                        <circle cx="130" cy="112" r="25" fill="none" stroke="#eceeed" strokeWidth="1" />
                        <line x1="130" y1="36" x2="130" y2="112" stroke="#e4e7e5" strokeWidth="1" />
                        <line x1="130" y1="112" x2="202" y2="89" stroke="#e4e7e5" strokeWidth="1" />
                        <line x1="130" y1="112" x2="175" y2="173" stroke="#e4e7e5" strokeWidth="1" />
                        <line x1="130" y1="112" x2="85" y2="173" stroke="#e4e7e5" strokeWidth="1" />
                        <line x1="130" y1="112" x2="58" y2="89" stroke="#e4e7e5" strokeWidth="1" />

                        {/* Base scenario polygon */}
                        <motion.polygon
                          points="130,52 190,93 166,162 96,158 72,93"
                          fill="#afd020"
                          fillOpacity="0.22"
                          stroke="#afd020"
                          strokeWidth="2"
                          initial={{ scale: 0.35, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true }}
                          transition={{ ...spring, delay: 0.14 }}
                          style={{ transformOrigin: '130px 112px' }}
                        />
                        {/* Stress scenario polygon */}
                        <motion.polygon
                          points="130,66 172,99 156,149 104,145 86,98"
                          fill="#d9822b"
                          fillOpacity="0.18"
                          stroke="#c93628"
                          strokeWidth="2"
                          initial={{ scale: 0.35, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true }}
                          transition={{ ...spring, delay: 0.24 }}
                          style={{ transformOrigin: '130px 112px' }}
                        />

                        <text x="130" y="22" textAnchor="middle" className="fill-ink-3 text-[11px]">On-time</text>
                        <text x="210" y="92" textAnchor="start" className="fill-ink-3 text-[11px]">Fill rate</text>
                        <text x="178" y="192" textAnchor="middle" className="fill-ink-3 text-[11px]">Quality</text>
                        <text x="82" y="192" textAnchor="middle" className="fill-ink-3 text-[11px]">Price</text>
                        <text x="50" y="92" textAnchor="end" className="fill-ink-3 text-[11px]">Lead time</text>
                      </svg>

                      <div className="mt-1 flex items-center gap-4 t-sm text-ink-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-full bg-brand-pressed" />
                          Base
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-full bg-err" />
                          Stress
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-6">
                      <div className="flex items-end gap-5">
                        <div>
                          <p className="t-sm text-ink-3">Base scenario</p>
                          <p className="t-h1 leading-none font-light text-warn-text tabular">5</p>
                          <p className="mt-1 t-sm font-medium text-ink">Average</p>
                        </div>
                        <div className="flex flex-1 gap-4 pb-0.5">
                          <div>
                            <p className="t-sm text-ink-3">Risk rating</p>
                            <p className="mt-0.5 t-sm font-medium text-ink">4 · Low</p>
                          </div>
                          <div>
                            <p className="t-sm text-ink-3">Expected loss</p>
                            <p className="mt-0.5 t-sm font-medium text-ink tabular">1.3% · {idrLabel(stockValue * 0.013).replace('IDR ', '')}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-end gap-5">
                        <div>
                          <p className="t-sm text-ink-3">Stress scenario</p>
                          <p className="t-h1 leading-none font-light text-warn-text tabular">6</p>
                          <p className="mt-1 t-sm font-medium text-ink">Average</p>
                        </div>
                        <div className="flex flex-1 gap-4 pb-0.5">
                          <div>
                            <p className="t-sm text-ink-3">Risk rating</p>
                            <p className="mt-0.5 t-sm font-medium text-ink">5 · Average</p>
                          </div>
                          <div>
                            <p className="t-sm text-ink-3">Expected loss</p>
                            <p className="mt-0.5 t-sm font-medium text-ink tabular">3.2% · {idrLabel(stockValue * 0.032).replace('IDR ', '')}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0.06, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04] xl:col-span-3"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img src={icons.actRefresh} alt="" className="size-[18px] opacity-75" />
                      <h3 className="t-xl text-ink">Inventory turnover</h3>
                    </div>
                    <button
                      type="button"
                      aria-label="Inspect turnover"
                      onClick={() => navigate('/reports/stock-valuation')}
                      className="group/btn flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas transition-colors duration-300 hover:bg-[#eefac0]"
                    >
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover/btn:rotate-45" />
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-2 tabular">
                    <div>
                      <p className="t-sm text-ink-3">Initial</p>
                      <p className="t-sm font-medium text-ink-2">5.8×</p>
                    </div>
                    <div className="text-center">
                      <p className="t-sm text-ink-2">Current</p>
                      <p className="flex items-baseline justify-center gap-0.5">
                        <span className="t-h1 leading-none font-light text-ink">
                          <AnimatedNumber value={6.4} format={(n) => n.toFixed(1)} />
                        </span>
                        <span className="t-sm text-ink-2">×</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="t-sm text-ink-3">Market</p>
                      <p className="t-sm font-medium text-ink-2">6.1×</p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 t-sm text-ink">
                    <span className="size-2 rounded-full bg-err" />
                    <span>Average risk</span>
                  </div>

                  <div className="h-[88px] w-full">
                    <svg viewBox="0 0 300 96" className="size-full overflow-visible">
                      <defs>
                        <linearGradient id="turnoverGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#c93628" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#c93628" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>
                      <motion.path
                        d="M 0 58 C 45 48, 85 28, 130 40 C 175 52, 200 32, 230 38 L 230 92 L 0 92 Z"
                        fill="url(#turnoverGrad)"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                      />
                      <motion.path
                        d="M 0 58 C 45 48, 85 28, 130 40 C 175 52, 200 32, 230 38"
                        fill="none"
                        stroke="#c93628"
                        strokeWidth="2"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.85, ease: easeSoft }}
                      />
                      <line x1="230" y1="38" x2="298" y2="38" stroke="#9ea6a0" strokeWidth="1.5" strokeDasharray="4 4" />
                    </svg>
                  </div>

                  <div className="text-center">
                    <p className="t-sm text-ink-3">Portfolio threshold</p>
                    <p className="t-h5 font-normal text-ink tabular">6.0×</p>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0.12, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04] xl:col-span-3"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img src={icons.calendar} alt="" className="size-[18px] opacity-75" />
                      <h3 className="t-xl text-ink">Days of supply</h3>
                    </div>
                    <button
                      type="button"
                      aria-label="Inspect days of supply"
                      onClick={() => navigate('/analytics/forecast')}
                      className="group/btn flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas transition-colors duration-300 hover:bg-[#eefac0]"
                    >
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover/btn:rotate-45" />
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-2 tabular">
                    <div>
                      <p className="t-sm text-ink-3">Initial</p>
                      <p className="t-sm font-medium text-ink-2">48d</p>
                    </div>
                    <div className="text-center">
                      <p className="t-sm text-ink-2">Current</p>
                      <p className="flex items-baseline justify-center gap-1">
                        <span className="t-h1 leading-none font-light text-ink">
                          <AnimatedNumber value={Math.round(42 / mult)} format={(n) => `${Math.round(n)}`} />
                        </span>
                        <span className="t-sm text-ink-2">days</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="t-sm text-ink-3">Market</p>
                      <p className="t-sm font-medium text-ink-2">38d</p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 t-sm text-ink">
                    <span className="size-2 rounded-full bg-ok" />
                    <span>Low risk</span>
                  </div>

                  <div className="h-[88px] w-full">
                    <svg viewBox="0 0 300 96" className="size-full overflow-visible">
                      <defs>
                        <linearGradient id="supplyGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1e8e5a" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#1e8e5a" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>
                      <motion.path
                        d="M 0 66 C 45 58, 95 44, 145 52 C 175 56, 195 42, 210 42 L 210 92 L 0 92 Z"
                        fill="url(#supplyGrad)"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                      />
                      <motion.path
                        d="M 0 66 C 45 58, 95 44, 145 52 C 175 56, 195 42, 210 42"
                        fill="none"
                        stroke="#1e8e5a"
                        strokeWidth="2"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.85, ease: easeSoft }}
                      />
                      <line x1="210" y1="42" x2="298" y2="34" stroke="#9ea6a0" strokeWidth="1.5" strokeDasharray="4 4" />
                    </svg>
                  </div>

                  <div className="text-center">
                    <p className="t-sm text-ink-3">Safety threshold</p>
                    <p className="t-h5 font-normal text-ink tabular">30 days</p>
                  </div>
                </Card>
              </motion.div>
            </div>

            {/* Row B: ABC Analysis · Forecast Accuracy · Scenario What-If (Figma 161:15417) */}
            <div ref={scenarioSectionRef} className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              {/* ABC Analysis (161:15418) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img src={icons.navReports} alt="" className="size-[18px] opacity-75" />
                      <div>
                        <h3 className="t-xl text-ink">ABC analysis</h3>
                        <p className="mt-0.5 t-sm text-ink-3">Share of stock value · this month</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Inspect ABC analysis"
                      onClick={() => navigate('/reports/stock-valuation')}
                      className="group/btn flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas transition-colors duration-300 hover:bg-[#eefac0]"
                    >
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover/btn:rotate-45" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 tabular">
                    <div className="flex items-baseline gap-1.5">
                      <span className="t-h1 font-light text-ink">
                        <AnimatedNumber value={abc.na} format={(n) => `${Math.round(n)}`} />
                      </span>
                      <span className="t-sm text-ink-3">A-items</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="t-h1 font-light text-ink">
                        <AnimatedNumber value={abc.nb} format={(n) => `${Math.round(n)}`} />
                      </span>
                      <span className="t-sm text-ink-3">B-items</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="t-h1 font-light text-ink">
                        <AnimatedNumber value={abc.nc} format={(n) => `${Math.round(n)}`} />
                      </span>
                      <span className="t-sm text-ink-3">C-items</span>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center t-sm text-ink-3 tabular">
                      <span style={{ width: `${abc.pa}%` }}>A {abc.pa}%</span>
                      <span style={{ width: `${abc.pb}%` }}>B {abc.pb}%</span>
                      <span style={{ width: `${abc.pc}%` }}>C {abc.pc}%</span>
                    </div>
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.85, ease: easeSoft }}
                      style={{ transformOrigin: 'left' }}
                      className="flex h-1.5 gap-1 overflow-hidden rounded-full"
                    >
                      <span className="rounded-full bg-ink" style={{ width: `${abc.pa}%` }} />
                      <span className="rounded-full bg-brand-pressed" style={{ width: `${abc.pb}%` }} />
                      <span className="rounded-full bg-line-strong" style={{ width: `${abc.pc}%` }} />
                    </motion.div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: idrLabel(abc.a), sub: 'A · fast movers', dot: 'bg-ink' },
                      { val: idrLabel(abc.b), sub: 'B · steady movers', dot: 'bg-brand-pressed' },
                      { val: idrLabel(abc.c), sub: 'C · slow movers', dot: 'bg-line-strong' },
                    ].map((b) => (
                      <div key={b.sub} className="rounded-2xl bg-canvas p-3">
                        <div className="flex items-center justify-between gap-1">
                          <span className="t-sm font-medium text-ink tabular">{b.val}</span>
                          <span className={`size-2 shrink-0 rounded-full ${b.dot}`} />
                        </div>
                        <p className="mt-1 truncate t-sm text-ink-3">{b.sub}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </motion.div>

              {/* Forecast Accuracy radial tick gauge (161:15460) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0.06, ease: easeSoft }}
                onClick={() => navigate('/analytics/forecast')}
                className="group flex cursor-pointer rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img src={icons.navAnalytics} alt="" className="size-[18px] opacity-75" />
                      <div>
                        <h3 className="t-xl text-ink">Forecast accuracy</h3>
                        <p className="mt-0.5 t-sm text-ink-3">Last 8 weeks · all SKUs</p>
                      </div>
                    </div>
                    <span className="flex size-10 items-center justify-center rounded-full bg-canvas transition-colors duration-300 group-hover:bg-[#eefac0]">
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover:rotate-45" />
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-3 tabular">
                    <div className="flex items-baseline gap-1.5">
                      <span className="t-h1 font-light text-ink">
                        <AnimatedNumber value={87} format={(n) => `${Math.round(n)}%`} />
                      </span>
                      <span className="t-sm text-ink-3">MAPE-based</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h1 font-light text-ink">14</span>
                      <span className="t-sm text-ink-3">Over</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h1 font-light text-ink">9</span>
                      <span className="t-sm text-ink-3">Under</span>
                    </div>
                  </div>

                  {/* Radial semi-circle tick gauge matching Figma 161:15478 */}
                  <div className="relative flex flex-col items-center pt-1">
                    <svg viewBox="0 0 288 152" className="h-[138px] w-full max-w-[270px]">
                      {Array.from({ length: 33 }, (_, i) => {
                        const t = i / 32
                        const angle = Math.PI - t * Math.PI
                        const isMajor = i >= 18 && i <= 25
                        const rOuter = 128
                        const rInner = isMajor ? 102 : 114
                        const x1 = 144 + Math.cos(angle) * rOuter
                        const y1 = 140 - Math.sin(angle) * rOuter
                        const x2 = 144 + Math.cos(angle) * rInner
                        const y2 = 140 - Math.sin(angle) * rInner
                        const active = t <= 0.87
                        return (
                          <motion.line
                            key={i}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={isMajor ? '#1f5dd1' : active ? '#121614' : '#d5d9d6'}
                            strokeWidth={isMajor ? 2.5 : 2}
                            strokeLinecap="round"
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.25, delay: 0.015 * i }}
                          />
                        )
                      })}
                    </svg>
                    <div className="-mt-12 flex flex-col items-center gap-1">
                      <span className="rounded-full bg-ok-bg px-2.5 py-0.5 t-sm font-medium text-ok-text">
                        +4 pts
                      </span>
                      <span className="t-sm text-ink-3">vs. previous period</span>
                    </div>
                  </div>
                </Card>
              </motion.div>

              {/* Scenario What-If with Minus/Add Steppers (161:15532) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.45, delay: 0.12, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
              >
                <Card className="w-full justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img src={p6Icons.settingsSliders} alt="" className="size-[18px] opacity-75" />
                      <div>
                        <h3 className="t-xl text-ink">Scenario · what-if</h3>
                        <p className="mt-0.5 t-sm text-ink-3">Adjust drivers to update the forecast</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Inspect forecast scenarios"
                      onClick={() => navigate('/analytics/forecast')}
                      className="group/btn flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas transition-colors duration-300 hover:bg-[#eefac0]"
                    >
                      <img src={icons.arrowRightUp} alt="" className="size-4 transition-transform duration-300 group-hover/btn:rotate-45" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="t-h1 leading-none font-light text-ink tabular">
                      <AnimatedNumber value={Number(whatIfStockBn)} format={(n) => `IDR ${n.toFixed(2)}B`} />
                    </span>
                    <span className="rounded-full bg-ok-bg px-2.5 py-0.5 t-sm font-medium text-ok-text tabular">
                      <AnimatedNumber value={Number(whatIfDeltaPct)} format={(n) => `+${n.toFixed(1)}% stock value`} />
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {[
                      {
                        label: 'Supplier lead time',
                        val: `${leadTimeDriver}`,
                        unit: 'days',
                        onDec: () => setLeadTimeDriver((v) => Math.max(3, v - 1)),
                        onInc: () => setLeadTimeDriver((v) => Math.min(14, v + 1)),
                      },
                      {
                        label: 'Demand growth',
                        val: `+${demandBoostPct}`,
                        unit: '%',
                        onDec: () => setDemandBoostPct((v) => Math.max(0, v - 5)),
                        onInc: () => setDemandBoostPct((v) => Math.min(35, v + 5)),
                      },
                      {
                        label: 'Safety stock',
                        val: `${safetyStockDays}`,
                        unit: 'days',
                        onDec: () => setSafetyStockDays((v) => Math.max(5, v - 2)),
                        onInc: () => setSafetyStockDays((v) => Math.min(30, v + 2)),
                      },
                      {
                        label: 'Service level',
                        val: `${serviceLevelPct}`,
                        unit: '%',
                        onDec: () => setServiceLevelPct((v) => Math.max(90, v - 1)),
                        onInc: () => setServiceLevelPct((v) => Math.min(99, v + 1)),
                      },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-2 rounded-2xl bg-canvas px-4 py-2">
                        <span className="t-sm text-ink-2">{row.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="mr-1 text-right tabular">
                            <span className="t-lg font-normal text-ink">{row.val}</span>{' '}
                            <span className="t-sm text-ink-3">{row.unit}</span>
                          </span>
                          <motion.button
                            type="button"
                            aria-label={`Decrease ${row.label}`}
                            {...pressable}
                            onClick={row.onDec}
                            className="flex size-8 items-center justify-center rounded-full bg-surface shadow-xs hover:bg-hover"
                          >
                            <img src={icons.modalMinus} alt="" className="size-3.5" />
                          </motion.button>
                          <motion.button
                            type="button"
                            aria-label={`Increase ${row.label}`}
                            {...pressable}
                            onClick={row.onInc}
                            className="flex size-8 items-center justify-center rounded-full bg-surface shadow-xs hover:bg-hover"
                          >
                            <img src={icons.plus} alt="" className="size-3.5" />
                          </motion.button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DemoSwitcher view={view} onChange={setDemoState} />
    </>
  )
}
