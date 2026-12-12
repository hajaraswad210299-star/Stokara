import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { KpiValue } from '../../components/ui/KpiValue'
import { FilterBar, FilterPill } from '../../components/ui/Pills'
import { HeaderCell } from '../../components/ui/Table'
import { abcSplit, idrLabel, lastWeekFor, pctChange, valuationByCategory, valuationByWarehouse, WAREHOUSE_NAMES } from '../../data/metrics'
import { icons } from '../../lib/assets'
import { easeSoft, springSnappy, springSoft } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { ExportScheduleModal } from './ExportScheduleModal'
import { rd } from '../../lib/dates'

export function StockValuation() {
  const { addSavedReport, showToast, products } = useStore()
  const [asOf, setAsOf] = useState(`${rd(0, { year: true })}`)
  const [warehouse, setWarehouse] = useState('All 5')
  const [category, setCategory] = useState('All')
  const [costing, setCosting] = useState<'FIFO' | 'Weighted avg' | 'FEFO'>('FIFO')
  const [groupBy, setGroupBy] = useState<'Warehouse' | 'Category'>('Warehouse')
  const [chartMetric, setChartMetric] = useState<'Value' | 'Units'>('Value')
  const [exportOpen, setExportOpen] = useState(false)

  // Same catalog as Inventory/Home; costing method only nudges the unit cost basis.
  const factor = costing === 'Weighted avg' ? 0.97 : costing === 'FEFO' ? 1.02 : 1
  const scope = warehouse === 'All 5' ? 'All' : warehouse
  const allWh = useMemo(() => valuationByWarehouse(products, factor), [products, factor])
  const whFiltered = useMemo(
    () => (scope === 'All' ? allWh : allWh.filter((w) => w.warehouse === scope)),
    [allWh, scope],
  )
  const categories = useMemo(() => valuationByCategory(products, scope, factor), [products, scope, factor])
  const catFiltered = useMemo(
    () => (category === 'All' ? categories : categories.filter((c) => c.category === category)),
    [categories, category],
  )

  // KPIs use the same scoping as Inventory (network on-hand for "All"), so totals match that page.
  const scoped = useMemo(() => abcSplit(products, scope, factor), [products, scope, factor])
  const totalValue = scoped.value
  const totalUnits = scoped.units
  const skuCount = categories.reduce((n, c) => n + c.skus, 0)
  const valueDelta = pctChange(totalValue, lastWeekFor(scope).value * factor)
  const [valueNum, valueUnit] = idrLabel(totalValue).replace('IDR ', '').match(/^([\d.]+)(\D*)$/)!.slice(1)
  const maxValue = Math.max(1, ...allWh.map((w) => w.value))
  const maxUnits = Math.max(1, ...allWh.map((w) => w.units))

  return (
    <>
      <PageHeader
        section="Reports"
        sectionTo="/reports"
        sectionIcon={p6Icons.reportsSection}
        title="Stock valuation"
        description={`As of ${asOf} · ${warehouse === 'All 5' ? 'all warehouses' : `${warehouse} Warehouse`} · ${costing} cost`}
        actions={
          <>
            <HeaderAction>
              <button
                type="button"
                aria-label="Print valuation report"
                onClick={() => {
                  window.print?.()
                  showToast({ message: 'Prepared Stock valuation print view' })
                }}
                className="flex size-12 items-center justify-center rounded-full bg-surface transition-colors hover:bg-hover"
              >
                <img src={p6Icons.printBtn} alt="" className="size-10" />
              </button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="surface"
 size="L"

 icon={p6Icons.saveBookmark}
 onClick={() => {
                  addSavedReport({
                    title: `Stock valuation · ${costing}`,
                    subtitle: `${warehouse === 'All 5' ? 'All warehouses' : warehouse} · as of ${asOf}`,
                    template: 'Stock valuation',
                    schedule: '—',
                    lastRun: 'Just now',
                    format: 'PDF',
                    owner: 'Claire',
                    scheduled: false,
                  })
                  showToast({ message: 'Saved Stock valuation snapshot to Reports library' })
                }}
              >
                Save
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={p6Icons.exportSm}
 onClick={() => setExportOpen(true)}
              >
                Export &amp; schedule
              </Button>
            </HeaderAction>
          </>
        }
      />

      {/* Filter Bar */}
      <FilterBar>
        <FilterPill
          label="As of"
          value={asOf}
          icon={icons.calendar}
          options={[`${rd(0, { year: true })}`, `${rd(-22, { year: true })}`, `${rd(-52, { year: true })}`]}
          onChange={setAsOf}
        />
        <FilterPill
          label="Warehouse"
          value={warehouse}
          options={['All 5', ...WAREHOUSE_NAMES]}
          onChange={setWarehouse}
        />
        <FilterPill
          label="Category"
          value={category}
          options={['All', ...categories.map((c) => c.category)]}
          onChange={setCategory}
        />
        <FilterPill
          label="Costing"
          value={costing}
          options={['FIFO', 'Weighted avg', 'FEFO']}
          onChange={(v) => setCosting(v as typeof costing)}
        />
        <FilterPill
          label="Group by"
          value={groupBy}
          options={['Warehouse', 'Category']}
          onChange={(v) => setGroupBy(v as typeof groupBy)}
        />
      </FilterBar>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total stock value',
            value: valueNum,
            unit: valueUnit,
            trend: valueDelta >= 0 ? ('up' as const) : ('down' as const),
            sub: `IDR · ${valueDelta >= 0 ? '+' : ''}${valueDelta.toFixed(1)}% vs last week`,
          },
          { label: 'Units on hand', value: totalUnits.toLocaleString('en-US'), sub: `across ${skuCount} SKUs` },
          {
            label: 'Avg. unit cost',
            value: totalUnits ? String(Math.round(totalValue / totalUnits / 1000)) : '0',
            unit: 'K',
            sub: 'IDR per unit',
          },
          { label: 'Slow movers', value: '8.2', unit: '%', trend: 'down' as const, sub: 'of value · aged > 90 days' },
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
              <p className="t-sm text-ink-3">{k.sub}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Value by warehouse Stacked Bar Card */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="t-xl text-ink">Value by warehouse</h2>
            <p className="mt-1 t-sm text-ink-3">
              Stacked by ABC class · {chartMetric === 'Value' ? 'stock value' : 'total units'}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-line-subtle bg-canvas p-1">
            {(['Value', 'Units'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMetric(m)}
                className={`relative rounded-full px-3 py-1 t-sm font-medium transition-colors ${
                  chartMetric === m ? 'text-ink' : 'text-ink-3 hover:text-ink'
                }`}
              >
                {chartMetric === m && (
                  <motion.span
                    layoutId="valuation-metric"
                    transition={springSnappy}
                    className="absolute inset-0 rounded-full bg-surface shadow-xs"
                  />
                )}
                <span className="relative">{m}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 t-sm text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-chart-1" /> A class
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-brand-pressed" /> B class
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-line-strong" /> C class
          </span>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          {whFiltered.map((row, idx) => {
            const totalW = Math.max(
              12,
              Math.round(chartMetric === 'Value' ? (row.value / maxValue) * 100 : (row.units / maxUnits) * 100),
            )
            const aW = row.value ? Math.round((row.a / row.value) * 100) : 0
            const bW = row.value ? Math.round((row.b / row.value) * 100) : 0
            const cW = Math.max(4, 100 - aW - bW)
            return (
              <div key={row.warehouse} className="grid grid-cols-[88px_1fr_84px] items-center gap-3">
                <span className="t-md text-ink-2">{row.warehouse}</span>
                <motion.div
                  initial={{ width: '0%', opacity: 0.4 }}
                  animate={{ width: `${totalW}%`, opacity: 1 }}
                  transition={{ ...springSoft, delay: idx * 0.04 }}
                  className="flex h-6 items-center gap-1 overflow-hidden"
                >
                  <span className="h-full rounded-md bg-chart-1" style={{ width: `${aW}%` }} />
                  <span className="h-full rounded-md bg-brand-pressed" style={{ width: `${bW}%` }} />
                  <span className="h-full rounded-md bg-hover" style={{ width: `${cW}%` }} />
                </motion.div>
                <span className="text-right t-md font-medium text-ink tabular">
                  {chartMetric === 'Value' ? idrLabel(row.value) : `${row.units.toLocaleString('en-US')} u`}
                </span>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Breakdown Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse">
            <thead>
              <tr className="h-12 text-left">
                <th>
                  <HeaderCell filter={false}>{groupBy === 'Category' ? 'Category' : 'Category / Segment'}</HeaderCell>
                </th>
                <th className="w-[100px]">
                  <HeaderCell right filter={false}>
                    SKUs
                  </HeaderCell>
                </th>
                <th className="w-[120px]">
                  <HeaderCell right filter={false}>
                    Units
                  </HeaderCell>
                </th>
                <th className="w-[120px]">
                  <HeaderCell right filter={false}>
                    Avg cost
                  </HeaderCell>
                </th>
                <th className="w-[120px]">
                  <HeaderCell right filter={false}>
                    Value
                  </HeaderCell>
                </th>
                <th className="w-[180px]">
                  <HeaderCell filter={false}>Share</HeaderCell>
                </th>
              </tr>
            </thead>
            <tbody>
              {catFiltered.map((c, idx) => (
                <motion.tr
                  key={c.category}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springSoft, delay: idx * 0.03 }}
                  className="h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/40"
                >
                  <td className="px-4 t-md font-medium text-ink">{c.category}</td>
                  <td className="px-4 text-right t-md text-ink tabular">{c.skus}</td>
                  <td className="px-4 text-right t-md text-ink tabular">{c.units.toLocaleString('en-US')}</td>
                  <td className="px-4 text-right t-md text-ink tabular">{idrLabel(c.avgCost)}</td>
                  <td className="px-4 text-right t-md font-medium text-ink tabular">{idrLabel(c.value)}</td>
                  <td className="px-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="t-md font-medium text-ink tabular">
                        {c.sharePct}% <span className="t-sm font-normal text-ink-3">of total</span>
                      </span>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${c.sharePct}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.75, ease: easeSoft }}
                          className="h-full rounded-full bg-ok"
                        />
                      </div>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ExportScheduleModal
        open={exportOpen}
        reportName="Stock valuation"
        subtitle={`as of ${asOf}`}
        onClose={() => setExportOpen(false)}
      />
    </>
  )
}
