import { weekAxis } from '../../lib/dates'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { KpiValue } from '../../components/ui/KpiValue'
import { SearchBar } from '../../components/ui/Pills'
import { forecastSkuProfiles } from '../../data/phase6'
import { easeSoft, fadeUp, spring, springSnappy, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { AnalyticsModuleTabs } from './AnalyticsTabs'

export function DemandForecast() {
  const navigate = useNavigate()
  const { reorderSuggestions, showToast } = useStore()

  const [query, setQuery] = useState('')
  const [riskTab, setRiskTab] = useState<'at_risk' | 'all'>('at_risk')
  const [selectedId, setSelectedId] = useState(forecastSkuProfiles[0].productId)
  const [granularity, setGranularity] = useState<'Weekly' | 'Daily'>('Weekly')

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase()
    return forecastSkuProfiles.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q) && !item.sku.toLowerCase().includes(q)) return false
      if (riskTab === 'at_risk') return item.daysLeft <= 14
      return true
    })
  }, [query, riskTab])

  const atRiskCount = forecastSkuProfiles.filter((f) => f.daysLeft <= 14).length

  const active =
    forecastSkuProfiles.find((f) => f.productId === selectedId) ?? forecastSkuProfiles[0]

  // Build SVG path shapes based on selected SKU & granularity so switching SKU morphs smoothly.
  const mult = granularity === 'Daily' ? 0.25 : 1
  const historyY = useMemo(() => {
    const base = active.forecast30d > 200 ? 105 : active.forecast30d > 100 ? 115 : 124
    const d = Math.round((active.daysLeft % 7) * 4)
    return [base + 8, base - 4 + d, base + 12, base - 10, base + 2 + d, base - 6, base - 2]
  }, [active])

  const forecastY = useMemo(() => {
    const base = historyY[historyY.length - 1]
    return [base, base - 6, base - 12, base - 4, base - 16, base - 20, base - 10, base - 18]
  }, [historyY])

  const weeksLabels =
    granularity === 'Weekly'
      ? // 7 weeks of history, the current week, then 8 forecast weeks (matches "Next 8 weeks").
        weekAxis(-7, 16)
      : ['D1', 'D3', 'D5', 'D7', 'D9', 'D11', 'D13', 'D15', 'D17', 'D19', 'D21', 'D23', 'D25', 'D27', 'D29', 'D31']

  const histPath = historyY
    .map((y, i) => `${i === 0 ? 'M' : 'L'} ${i * 58} ${y}`)
    .join(' ')
  const fcPath = forecastY
    .map((y, i) => `${i === 0 ? 'M' : 'L'} ${348 + i * 58} ${y}`)
    .join(' ')

  const bandUpper = forecastY.map((y, i) => `${348 + i * 58},${y - 20}`).join(' ')
  const bandLower = [...forecastY].reverse().map((y, idx) => `${348 + (forecastY.length - 1 - idx) * 58},${y + 20}`).join(' ')

  return (
    <>
      <PageHeader
        section="Analytics"
        sectionTo="/analytics"
        sectionIcon={p6Icons.analyticsSection}
        title="Demand forecast"
        description="Next 8 weeks · model updated today 06:00 · seasonality + open POs"
        actions={
          <>
            <HeaderAction>
              <Button
 variant="surface"
 size="L"

 icon={p6Icons.settingsSliders}
 onClick={() => navigate('/settings?tab=general')}
              >
                Model settings
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={p6Icons.poButtonIcon}
 onClick={() =>
                  navigate(`/purchase-orders/new?product=${active.productId}&qty=${active.suggestedOrder}`)
                }
              >
                Create PO
              </Button>
            </HeaderAction>
          </>
        }
      />

      <AnalyticsModuleTabs reorderCount={reorderSuggestions.length} />

      <motion.div
        variants={stagger(0.06, 0.04)}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4 xl:flex-row xl:items-start"
      >
        {/* Left SKU Selector Sidebar */}
        <motion.div variants={fadeUp} className="w-full shrink-0 xl:w-[300px]">
          <Card className="w-full">
            <SearchBar value={query} onChange={setQuery} placeholder="Search product…" tone="soft" />

            <div className="flex items-center gap-4 px-1 t-sm">
              <button
                type="button"
                onClick={() => setRiskTab('at_risk')}
                className={riskTab === 'at_risk' ? 'font-medium text-ink' : 'text-ink-3 hover:text-ink'}
              >
                At risk <span className="ml-1 tabular">{atRiskCount}</span>
              </button>
              <button
                type="button"
                onClick={() => setRiskTab('all')}
                className={riskTab === 'all' ? 'font-medium text-ink' : 'text-ink-3 hover:text-ink'}
              >
                All <span className="ml-1 tabular">{forecastSkuProfiles.length}</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {filteredList.map((item) => {
                const selected = item.productId === active.productId
                return (
                  <motion.button
                    key={item.productId}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedId(item.productId)}
                    className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl p-3.5 text-left transition-colors ${
                      selected ? 'text-white' : 'bg-canvas text-ink hover:bg-hover'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="forecast-sku-active"
                        transition={springSnappy}
                        className="absolute inset-0 rounded-2xl bg-inverse"
                      />
                    )}
                    <div className="relative min-w-0 flex-1">
                      <p className="truncate t-md font-medium">{item.name}</p>
                      <p
                        className={`mt-0.5 truncate t-sm ${
                          selected
                            ? 'text-white/75'
                            : item.urgency === 'err'
                              ? 'text-err-text'
                              : 'text-warn-text'
                        }`}
                      >
                        {item.stockoutLabel}
                      </p>
                    </div>
                    <span
                      className={`relative shrink-0 rounded-full px-2.5 py-0.5 t-sm font-medium tabular transition-colors ${
                        selected ? 'bg-brand text-ink' : 'bg-surface text-ink'
                      }`}
                    >
                      {item.daysLeft}d
                    </span>
                  </motion.button>
                )
              })}
            </div>
          </Card>
        </motion.div>

        {/* Right Forecast Detail Area */}
        <motion.div variants={fadeUp} className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Forecast · 30 days',
                value: String(Math.round(active.forecast30d * mult)),
                trend: 'up' as const,
                sub: `${active.unit} · +${active.deltaPct}% vs last 30`,
                subCls: 'text-ink-3',
              },
              {
                label: 'Projected stockout',
                value: active.projectedDate,
                trend: 'down' as const,
                sub: `in ${active.daysLeft} days at current rate`,
                subCls: 'text-err-text',
              },
              {
                label: 'Forecast accuracy',
                value: `${active.accuracyPct}`,
                unit: '%',
                trend: 'up' as const,
                sub: `MAPE ${active.mapePct}% · last 8 weeks`,
                subCls: 'text-ink-3',
              },
              {
                label: 'Suggested order',
                value: String(active.suggestedOrder),
                sub: `${active.unit} · order by ${active.orderBy}`,
                subCls: 'text-ink-3',
              },
            ].map((k, idx) => (
              <motion.div
                key={k.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: easeSoft }}
                className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
              >
                <Card className="w-full">
                  <p className="t-md text-ink-3">{k.label}</p>
                  <KpiValue value={k.value} unit={k.unit} trend={k.trend} animateCount />
                  <p className={`t-sm ${k.subCls}`}>{k.sub}</p>
                </Card>
              </motion.div>
            ))}
          </div>

          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">{active.name}</h2>
                <p className="mt-1 t-sm text-ink-3">
                  {granularity} demand · actual vs forecast with 80% confidence
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-line-subtle bg-canvas p-1">
                {(['Weekly', 'Daily'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`relative rounded-full px-3 py-1 t-sm font-medium transition-colors ${
                      granularity === g ? 'text-ink' : 'text-ink-3 hover:text-ink'
                    }`}
                  >
                    {granularity === g && (
                      <motion.span
                        layoutId="forecast-granularity"
                        transition={springSnappy}
                        className="absolute inset-0 rounded-full bg-surface shadow-xs"
                      />
                    )}
                    <span className="relative">{g}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 t-sm text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-ink" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-chart-1" /> Forecast
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-overstock-bg" /> 80% range
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-ok" /> Projected stock
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dotted border-warn" /> ROP {active.rop}
              </span>
            </div>

            {/* Chart */}
            <AnimatePresence mode="wait">
              <motion.div
                key={active.productId + granularity}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.25 }}
                className="relative pt-4"
              >
                <div className="relative h-[200px] w-full">
                  <svg viewBox="0 0 760 190" className="size-full overflow-visible">
                    {/* Horizontal gridlines */}
                    {[35, 80, 125, 165].map((y) => (
                      <line key={y} x1="0" y1={y} x2="760" y2={y} stroke="#eef0ef" strokeWidth="1" />
                    ))}
                    {/* ROP dotted threshold */}
                    <line x1="0" y1="138" x2="760" y2="138" stroke="#c97a06" strokeWidth="2" strokeDasharray="3 4" />
                    {/* Confidence band fades in after lines draw */}
                    <motion.polygon
                      points={`${bandUpper} ${bandLower}`}
                      fill="#e9deff"
                      initial={{ fillOpacity: 0 }}
                      animate={{ fillOpacity: 0.65 }}
                      transition={{ duration: 0.45, delay: 0.48, ease: easeSoft }}
                    />
                    {/* Today vertical divider */}
                    <line x1="348" y1="10" x2="348" y2="180" stroke="#cdd2cf" strokeWidth="1.5" />
                    {/* Actual line */}
                    <motion.path
                      d={histPath}
                      fill="none"
                      stroke="#121614"
                      strokeWidth="2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0.4 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.7, ease: easeSoft }}
                    />
                    {/* Forecast dashed line */}
                    <motion.path
                      d={fcPath}
                      fill="none"
                      stroke="#8548ee"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                      initial={{ pathLength: 0, opacity: 0.35 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.75, delay: 0.2, ease: easeSoft }}
                    />
                    {/* Projected stock depletion line */}
                    <motion.path
                      d="M 348 84 L 600 180"
                      fill="none"
                      stroke="#178c4a"
                      strokeWidth="2"
                      initial={{ pathLength: 0, opacity: 0.35 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.7, delay: 0.26, ease: easeSoft }}
                    />
                  </svg>

                  <motion.span
                    initial={{ opacity: 0, y: -4, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...spring, delay: 0.3 }}
                    className="pointer-events-none absolute top-0 left-[44%] rounded-full bg-inverse px-2.5 py-0.5 t-sm font-medium text-white"
                  >
                    Today
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...spring, delay: 0.42 }}
                    className="pointer-events-none absolute right-[18%] bottom-6 inline-flex items-center gap-1.5 rounded-full bg-err-bg px-3 py-1 t-sm font-medium text-err-text"
                  >
                    <img src={p6Icons.dangerTriangle} alt="" className="size-3.5" />
                    {active.stockoutLabel}
                  </motion.span>
                </div>

                <div className="mt-2 flex items-center justify-between t-sm text-ink-3 tabular">
                  {weeksLabels.map((w, i) => (
                    <span key={w} className={i % 2 ? 'max-sm:hidden' : ''}>
                      {w}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="t-xl text-ink">Next 8 weeks</h2>
              <Button
                variant="soft"
                size="M"
                icon={p6Icons.exportSm}
                onClick={() => showToast({ message: `Exported forecast table for ${active.sku}` })}
              >
                Export
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse">
                <thead>
                  <tr className="h-12 text-left t-md text-ink-3">
                    <th className="px-4 font-normal">Week</th>
                    <th className="w-[110px] px-4 text-right font-normal">Forecast</th>
                    <th className="w-[130px] px-4 text-right font-normal">Range (80%)</th>
                    <th className="w-[168px] px-4 font-normal">Projected stock</th>
                    <th className="w-[190px] px-4 font-normal">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {active.weeklyDemand.map((row, idx) => {
                    const pct = Math.min(100, Math.round((row.projectedStock / active.maxCap) * 100))
                    const barCls =
                      row.projectedStock === 0
                        ? 'bg-hover'
                        : row.projectedStock < active.rop
                          ? 'bg-warn'
                          : 'bg-ok'
                    return (
                      <motion.tr
                        key={`${active.productId}-${row.week}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.03, ease: easeSoft }}
                        className="h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/40"
                      >
                        <td className="px-4 t-md text-ink">{row.dateRange}</td>
                        <td className="px-4 text-right t-md font-medium text-ink tabular">{row.forecast}</td>
                        <td className="px-4 text-right t-md text-ink-2 tabular">
                          {row.low}–{row.high}
                        </td>
                        <td className="px-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="t-md font-medium text-ink tabular">
                              {row.projectedStock}{' '}
                              <span className="t-sm font-normal text-ink-3">/ {active.maxCap}</span>
                            </span>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                              {pct > 0 && (
                                <motion.div
                                  key={`${active.productId}-${row.week}-bar`}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.7, delay: 0.06 * idx, ease: easeSoft }}
                                  className={`h-full rounded-full ${barCls}`}
                                />
                              )}
                            </div>
                          </div>
                        </td>
                        <td
                          className={`px-4 t-md ${
                            row.tone === 'err'
                              ? 'font-medium text-err-text'
                              : row.tone === 'warn'
                                ? 'font-medium text-warn-text'
                                : 'text-ink-2'
                          }`}
                        >
                          {row.action}
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </>
  )
}
