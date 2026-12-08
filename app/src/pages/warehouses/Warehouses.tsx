import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button, IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { CountPill, FilterPill, SearchBar } from '../../components/ui/Pills'
import { KpiValue } from '../../components/ui/KpiValue'
import { SegmentedBar } from '../../components/ui/Stock'
import { Tag } from '../../components/ui/Tag'
import { computeNetworkMetrics, type WarehouseRecord } from '../../data/warehouses'
import { icons } from '../../lib/assets'
import { invIcons } from '../../lib/inventoryAssets'
import { spring, springSnappy } from '../../lib/motion'
import { whIcons } from '../../lib/warehouseAssets'
import { useStore } from '../../state/store'
import { AddWarehouseDrawer } from './AddWarehouseDrawer'

type RegionFilter = 'All' | 'West Java' | 'Central Java' | 'East Java' | 'Sumatra' | 'Sulawesi'
type StatusFilter = 'All' | 'Active' | 'Near capacity' | 'Maintenance'
type SortOption = 'Capacity' | 'Name' | 'SKUs'

const MAP_PINS: Record<string, { x: string; y: string }> = {
  'wh-mdn': { x: '17%', y: '30%' },
  'wh-jkt': { x: '37%', y: '62%' },
  'wh-bdg': { x: '42%', y: '69%' },
  'wh-smg': { x: '52%', y: '65%' },
  'wh-sby': { x: '62%', y: '67%' },
}

export function Warehouses() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { warehouses, lastPublishedId, clearLastPublished } = useStore()

  const stateParam = (searchParams.get('state') as DemoView | null) ?? 'default'
  const state: DemoView = ['default', 'empty', 'error'].includes(stateParam) ? stateParam : 'default'

  const [query, setQuery] = useState('')
  const [region, setRegion] = useState<RegionFilter>('All')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [sortBy, setSortBy] = useState<SortOption>('Capacity')
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid')
  const [addOpen, setAddOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  useEffect(() => {
    if (!lastPublishedId) return
    const t = window.setTimeout(() => clearLastPublished(), 3200)
    return () => window.clearTimeout(t)
  }, [lastPublishedId, clearLastPublished])

  function setDemoState(next: DemoView) {
    setBannerDismissed(false)
    if (next === 'default') {
      searchParams.delete('state')
    } else {
      searchParams.set('state', next)
    }
    setSearchParams(searchParams, { replace: true })
  }

  const { totalBins, totalUsed, networkPct: avgUtilization } = useMemo(
    () => computeNetworkMetrics(warehouses),
    [warehouses],
  )

  const nearCapacity = useMemo(
    () => [...warehouses].filter((w) => w.utilization >= 90).sort((a, b) => b.utilization - a.utilization),
    [warehouses],
  )

  const sortedSummaryRows = useMemo(
    () => [...warehouses].sort((a, b) => b.utilization - a.utilization),
    [warehouses],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = warehouses.filter((w) => {
      if (region !== 'All' && w.region !== region) return false
      if (statusFilter === 'Near capacity' && w.utilization < 90) return false
      if (statusFilter === 'Active' && w.status !== 'Active') return false
      if (statusFilter === 'Maintenance' && w.status !== 'Maintenance') return false
      if (!q) return true
      return `${w.name} ${w.city} ${w.code} ${w.region} ${w.manager}`.toLowerCase().includes(q)
    })
    return [...base].sort((a, b) => {
      if (sortBy === 'Capacity') return b.utilization - a.utilization
      if (sortBy === 'Name') return a.name.localeCompare(b.name)
      if (sortBy === 'SKUs') return b.skus - a.skus
      return 0
    })
  }, [warehouses, region, statusFilter, query, sortBy])

  const topNear = nearCapacity[0]

  return (
    <>
      <PageHeader
        section="Warehouses"
        sectionIcon={icons.navWarehouses}
        title="Warehouses"
        description={
          state === 'empty'
            ? 'No warehouses set up yet'
            : `${warehouses.length} warehouses · ${totalBins.toLocaleString('en-US')} bins · network capacity ${avgUtilization}%`
        }
        actions={
          <>
            <DemoSwitcher view={state} onChange={setDemoState} />
            <Button
 variant="surface"
 size="L"
 icon={whIcons.mapView}

 onClick={() => setViewMode((v) => (v === 'map' ? 'grid' : 'map'))}
            >
              {viewMode === 'map' ? 'Grid view' : 'Map view'}
            </Button>
            <Button
 variant="accent"
 size="L"
 accentIcon={icons.plus}
 accentMotion="rotate"

 onClick={() => setAddOpen(true)}
            >
              Add warehouse
            </Button>
          </>
        }
      />

      <AnimatePresence>
        {state === 'error' && !bannerDismissed && (
          <AlertBanner
            tone="err"
            title="Couldn’t load warehouses"
            text="The server didn’t respond in time. Your data is safe — try again in a moment."
            action={
              <Button variant="surface" size="M" onClick={() => setDemoState('default')}>
                Status page
              </Button>
            }
            onDismiss={() => setBannerDismissed(true)}
          />
        )}
      </AnimatePresence>

      {state === 'error' ? (
        <section className="flex flex-col items-center rounded-3xl bg-surface px-6 py-16">
          <div className="flex w-[400px] flex-col items-center gap-4 p-8 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-err-bg">
              <img src={whIcons.emptyWarehouse} alt="" className="size-7" />
            </span>
            <p className="t-h5 text-ink">Couldn’t load warehouses</p>
            <p className="t-md text-ink-3">
              Check your connection and try again. If it keeps happening, contact your admin.
            </p>
            <div className="flex h-[100px] items-center justify-center">
              <Button variant="dark" size="L" icon={icons.actRefresh} onClick={() => setDemoState('default')}>
                Try again
              </Button>
            </div>
          </div>
        </section>
      ) : state === 'empty' ? (
        <section className="flex flex-col items-center gap-8 rounded-3xl bg-surface px-6 py-16">
          <EmptyState
            icon={whIcons.emptyWarehouse}
            title="Add your first warehouse"
            text="Warehouses hold zones and bins. Stock, transfers and capacity are tracked per warehouse."
            actions={
              <>
                <Button variant="soft" size="L" onClick={() => setDemoState('default')}>
                  Import locations
                </Button>
                <Button
 variant="accent"
 size="L"
 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => setAddOpen(true)}
                >
                  Add warehouse
                </Button>
              </>
            }
          />
          <div className="grid w-full max-w-[920px] grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { n: '1', title: 'Add a warehouse', desc: 'Name, address and operating hours' },
              { n: '2', title: 'Define zones & bins', desc: 'Racking, bulk, cold, staging' },
              { n: '3', title: 'Set capacity', desc: 'Max pallets or m³ per bin' },
            ].map((step) => (
              <div key={step.n} className="flex items-center gap-3 rounded-2xl bg-canvas p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface t-md font-medium text-ink">
                  {step.n}
                </span>
                <div>
                  <p className="t-md font-medium text-ink">{step.title}</p>
                  <p className="t-sm text-ink-3">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Card className="min-w-0 justify-between p-5 2xl:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="t-xl text-ink">Network capacity</h2>
                  <p className="mt-1 t-sm text-ink-3">
                    {totalUsed.toLocaleString('en-US')} / {totalBins.toLocaleString('en-US')} bins occupied
                  </p>
                </div>
                <IconButton
                  src={whIcons.openFull}
                  label="Inspect highest capacity warehouse"
                  onClick={() => sortedSummaryRows[0] && navigate(`/warehouses/${sortedSummaryRows[0].id}`)}
                />
              </div>
              <div className="mt-4 flex items-end gap-5 2xl:gap-8">
                <KpiValue size="hero" value={String(avgUtilization)} unit="%" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {sortedSummaryRows.slice(0, 5).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => navigate(`/warehouses/${w.id}`)}
                      className="group flex items-center gap-2.5 text-left"
                    >
                      <span className="w-[64px] 2xl:w-[72px] shrink-0 truncate t-sm text-ink-2 transition-colors group-hover:text-ink">
                        {w.shortName}
                      </span>
                      <SegmentedBar
                        pct={w.utilization}
                        segments={40}
                        heightClass="h-3"
                        tone={w.status === 'Maintenance' ? 'muted' : w.utilization >= 90 ? 'warn' : 'ok'}
                      />
                      <span className="w-10 shrink-0 text-right t-sm font-medium text-ink tabular">
                        {w.utilization}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="min-w-0 justify-between p-5 2xl:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="t-xl text-ink">Inbound today</h2>
                  <p className="mt-1 t-sm text-ink-3">Receiving docks</p>
                </div>
                <IconButton src={whIcons.openFull} label="Open inbound transfers" onClick={() => navigate('/transfers')} />
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="t-h1 text-ink tabular">12</span>
                <span className="t-md text-ink-3">trucks</span>
              </div>
              <p className="t-sm text-ink-2">3 arriving in the next hour</p>
            </Card>

            <Card className="min-w-0 justify-between p-5 2xl:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="t-xl text-ink">Outbound today</h2>
                  <p className="mt-1 t-sm text-ink-3">Picking &amp; dispatch</p>
                </div>
                <IconButton src={whIcons.openFull} label="Open outbound orders" onClick={() => navigate('/transfers?view=board')} />
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="t-h1 text-ink tabular">186</span>
                <span className="t-md text-ink-3">orders</span>
              </div>
              <p className="t-sm text-ink-2">92% picked on time</p>
            </Card>

            <Card className="min-w-0 justify-between p-5 2xl:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="t-xl text-ink">Near capacity</h2>
                  <p className="mt-1 t-sm text-ink-3">Above 90% used</p>
                </div>
                <IconButton
                  src={whIcons.openFull}
                  label="Inspect near capacity warehouse"
                  onClick={() => topNear && navigate(`/warehouses/${topNear.id}`)}
                />
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="t-h1 text-ink tabular">{nearCapacity.length}</span>
                <span className="t-md text-ink-3">
                  {nearCapacity.length === 1 ? 'warehouse' : 'warehouses'}
                </span>
              </div>
              {topNear ? (
                <Link to={`/warehouses/${topNear.id}`} className="t-sm font-medium text-warn-text hover:underline">
                  {topNear.shortName} · {Math.max(0, topNear.binsTotal - topNear.binsUsed)} bins left
                </Link>
              ) : (
                <p className="t-sm text-ok-text">All locations under 90%</p>
              )}
            </Card>
          </section>

          <section className="flex flex-wrap items-center gap-2">
            <CountPill number={String(filtered.length)} unit={filtered.length === 1 ? 'Warehouse' : 'Warehouses'} />
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search warehouse, city or code…"
              tone="surface"
              shortcut
              className="min-w-[240px] flex-1"
            />
            <FilterPill
              label="Region"
              value={region}
              options={['All', 'West Java', 'Central Java', 'East Java', 'Sumatra', 'Sulawesi'] as const}
              onChange={setRegion}
            />
            <FilterPill
              label="Status"
              value={statusFilter}
              options={['All', 'Active', 'Near capacity', 'Maintenance'] as const}
              onChange={setStatusFilter}
            />
            <FilterPill
              label="Sort"
              value={sortBy}
              options={['Capacity', 'Name', 'SKUs'] as const}
              onChange={setSortBy}
              icon={icons.sort}
              align="right"
            />
            <div className="flex items-center gap-1 rounded-full bg-surface p-1">
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`relative flex size-10 items-center justify-center rounded-full ${
                  viewMode === 'grid' ? 'bg-ink' : 'hover:bg-canvas'
                }`}
              >
                <img
                  src={invIcons.invViewGrid}
                  alt=""
                  className={`size-8 ${viewMode === 'grid' ? 'brightness-0 invert' : ''}`}
                />
              </button>
              <button
                type="button"
                aria-label="Table view"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`relative flex size-10 items-center justify-center rounded-full ${
                  viewMode === 'list' ? 'bg-ink text-white' : 'hover:bg-canvas'
                }`}
              >
                <img
                  src={whIcons.viewList}
                  alt=""
                  className={`size-8 ${viewMode === 'list' ? 'brightness-0 invert' : ''}`}
                />
              </button>
            </div>
          </section>

          {viewMode === 'map' ? (
            <Card className="gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="t-xl text-ink">Indonesia fulfillment network</h2>
                  <p className="mt-1 t-sm text-ink-3">Click any warehouse pin to open overview, zones &amp; docks</p>
                </div>
                <div className="flex items-center gap-4 t-sm text-ink-2">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-ok" /> Active
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-warn" /> Near capacity
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-ink-3" /> Maintenance
                  </span>
                </div>
              </div>
              <div className="relative h-[380px] w-full overflow-hidden rounded-2xl bg-canvas">
                <svg viewBox="0 0 1000 420" className="size-full opacity-55" aria-hidden="true">
                  <path
                    d="M95,115 C145,145 190,195 245,250 L290,260 L260,210 L170,115 Z"
                    fill="#e2e5e3"
                  />
                  <path
                    d="M295,270 C385,268 515,270 650,285 L665,305 C515,300 390,295 295,295 Z"
                    fill="#e2e5e3"
                  />
                  <path
                    d="M440,120 C490,95 570,110 595,175 L540,215 L455,200 Z"
                    fill="#e2e5e3"
                  />
                  <path
                    d="M655,145 C700,125 745,155 725,235 L680,245 L660,185 Z"
                    fill="#e2e5e3"
                  />
                  <line x1="170" y1="126" x2="370" y2="260" stroke="#cdd2cf" strokeDasharray="5 5" strokeWidth="2" />
                  <line x1="370" y1="260" x2="420" y2="288" stroke="#cdd2cf" strokeDasharray="5 5" strokeWidth="2" />
                  <line x1="370" y1="260" x2="520" y2="272" stroke="#178c4a" strokeDasharray="5 5" strokeWidth="2" />
                  <line x1="520" y1="272" x2="620" y2="280" stroke="#c97a06" strokeWidth="2.5" />
                </svg>
                {filtered.map((w) => {
                  const pos = MAP_PINS[w.id] ?? { x: '70%', y: '48%' }
                  const isMaint = w.status === 'Maintenance'
                  const isNear = w.utilization >= 90
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => navigate(`/warehouses/${w.id}`)}
                      style={{ left: pos.x, top: pos.y }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 shadow-md transition-transform hover:scale-105 hover:ring-2 hover:ring-ink"
                    >
                      <span
                        className={`size-2.5 rounded-full ${
                          isMaint ? 'bg-ink-3' : isNear ? 'bg-warn' : 'bg-ok'
                        }`}
                      />
                      <span className="t-sm font-medium text-ink">{w.shortName}</span>
                      <span className="font-mono text-[11px] text-ink-3 tabular">{w.utilization}%</span>
                    </button>
                  )
                })}
              </div>
            </Card>
          ) : filtered.length === 0 ? (
            <section className="flex flex-col items-center rounded-3xl bg-surface p-10">
              <EmptyState
                icon={whIcons.emptyWarehouse}
                title="No matching warehouses"
                text="Try clearing one of your region, status, or search filters."
                actions={
                  <Button
 variant="dark"
 size="M"
 onClick={() => {
                      setQuery('')
                      setRegion('All')
                      setStatusFilter('All')
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            </section>
          ) : viewMode === 'list' ? (
            <section className="overflow-x-auto rounded-3xl bg-surface px-6 py-4">
              <table className="w-full min-w-[780px] border-collapse">
                <thead>
                  <tr className="h-12 text-left t-md text-ink-3">
                    <th className="px-4 font-normal">Warehouse</th>
                    <th className="px-4 font-normal">Region</th>
                    <th className="px-4 font-normal">Manager</th>
                    <th className="px-4 text-right font-normal">SKUs</th>
                    <th className="px-4 text-right font-normal">Stock value</th>
                    <th className="px-4 text-right font-normal">Bins</th>
                    <th className="px-4 font-normal">Capacity</th>
                    <th className="px-4 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((w) => (
                    <tr
                      key={w.id}
                      onClick={() => navigate(`/warehouses/${w.id}`)}
                      className="h-[72px] cursor-pointer border-t-2 border-line-subtle transition-colors hover:bg-canvas"
                    >
                      <td className="px-4">
                        <p className="t-md font-medium text-ink">{w.name}</p>
                        <p className="font-mono text-[12px] text-ink-3">{w.code} · {w.city}</p>
                      </td>
                      <td className="px-4 t-md text-ink-2">{w.region}</td>
                      <td className="px-4 t-md text-ink-2">{w.manager}</td>
                      <td className="px-4 text-right t-md font-medium text-ink tabular">{w.skus}</td>
                      <td className="px-4 text-right t-md font-medium text-ink tabular">{w.valueFull}</td>
                      <td className="px-4 text-right t-md text-ink-2 tabular">{w.binsUsed} / {w.binsTotal}</td>
                      <td className="w-44 px-4">
                        <div className="flex items-center gap-2">
                          <SegmentedBar
                            pct={w.utilization}
                            segments={24}
                            heightClass="h-3"
                            tone={w.status === 'Maintenance' ? 'muted' : w.utilization >= 90 ? 'warn' : 'ok'}
                          />
                          <span className="t-sm font-medium text-ink tabular">{w.utilization}%</span>
                        </div>
                      </td>
                      <td className="px-4">
                        <Tag tone={w.status === 'Maintenance' ? 'neutral' : w.utilization >= 90 ? 'warn' : 'ok'}>
                          {w.status === 'Maintenance' ? 'Maintenance' : w.utilization >= 90 ? 'Near capacity' : 'Active'}
                        </Tag>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <motion.section
              layout
              className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
            >
              {filtered.map((w, idx) => (
                <WarehouseCard
                  key={w.id}
                  warehouse={w}
                  index={idx}
                  highlighted={lastPublishedId === w.id}
                  onOpen={() => navigate(`/warehouses/${w.id}`)}
                />
              ))}

              <motion.button
                type="button"
                onClick={() => setAddOpen(true)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                transition={spring}
                className="flex min-h-[406px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line-strong bg-transparent p-6 text-center transition-colors hover:border-ink hover:bg-surface/60"
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-surface">
                  <img src={icons.plus} alt="" className="size-6 brightness-0" />
                </span>
                <div>
                  <p className="t-lg font-medium text-ink">Add warehouse</p>
                  <p className="mt-1 t-sm text-ink-3">Set up zones, bins and capacity</p>
                </div>
              </motion.button>
            </motion.section>
          )}
        </>
      )}

      <AddWarehouseDrawer key={addOpen ? 'add-open' : 'add-closed'} open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  )
}

function WarehouseCard({
  warehouse: w,
  index,
  highlighted,
  onOpen,
}: {
  warehouse: WarehouseRecord
  index: number
  highlighted: boolean
  onOpen: () => void
}) {
  const isMaint = w.status === 'Maintenance'
  const isNear = !isMaint && w.utilization >= 90
  const statusLabel = isMaint ? 'Maintenance' : isNear ? 'Near capacity' : 'Active'
  const statusDotClass = isMaint ? 'bg-ink-3' : isNear ? 'bg-warn' : 'bg-ok'

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ ...springSnappy, delay: index * 0.03 }}
      onClick={onOpen}
      className={`group flex cursor-pointer flex-col gap-4 rounded-3xl p-3 transition-shadow hover:shadow-md ${
        highlighted ? 'bg-brand-subtle/70 ring-2 ring-brand' : 'bg-surface'
      }`}
    >
      <div
        className={`relative flex h-[152px] flex-col items-center justify-between overflow-hidden rounded-2xl p-3 ${
          w.photo ? 'bg-canvas' : isMaint ? 'bg-canvas' : 'bg-brand-subtle'
        }`}
      >
        {w.photo && (
          <img
            src={w.photo}
            alt={w.name}
            className="pointer-events-none absolute inset-0 size-full object-cover"
          />
        )}
        <div className="relative z-10 flex w-full items-center justify-between">
          <span className="flex items-center gap-2 rounded-full bg-surface px-3 py-1 t-sm font-medium text-ink">
            <span className={`size-2 rounded-full ${statusDotClass}`} />
            {statusLabel}
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-surface transition-transform group-hover:scale-105">
            <img src={icons.arrowRightUp} alt="" className="size-4" />
          </span>
        </div>
        {!w.photo && (
          <img
            src={isMaint ? whIcons.cardWarehouseMaint : whIcons.cardWarehouseActive}
            alt=""
            className={`relative z-10 size-14 ${isMaint ? 'brightness-0 opacity-40' : ''}`}
          />
        )}
        <span className="h-[13px]" aria-hidden />
      </div>

      <div className="flex flex-col gap-1 px-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate t-h5 text-ink">{w.name}</h3>
          <span className="shrink-0 font-mono text-[12px] text-ink-3">{w.code}</span>
        </div>
        <div className="flex items-center gap-1 text-ink-3">
          <img src={whIcons.mapPoint} alt="" className="size-3.5 shrink-0" />
          <span className="truncate t-sm">{w.city}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-1">
        <div className="flex items-baseline gap-1">
          <span className="t-h3 font-light text-ink tabular">{w.utilization}</span>
          <span className="t-md text-ink-2">%</span>
          <span className="flex-1 text-right t-sm text-ink-3">capacity used</span>
        </div>
        <SegmentedBar
          pct={w.utilization}
          segments={50}
          heightClass="h-6"
          tone={isMaint ? 'muted' : isNear ? 'warn' : 'ok'}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3">
        <div className="min-w-0">
          <span className="t-md font-medium text-ink tabular">{w.skus}</span>
          <span className="mt-0.5 block t-sm text-ink-3">SKUs</span>
        </div>
        <div className="min-w-0">
          <span className="truncate block t-md font-medium text-ink tabular">{w.valueFull}</span>
          <span className="mt-0.5 block t-sm text-ink-3">Stock value</span>
        </div>
        <div className="min-w-0">
          <span className="t-md font-medium text-ink tabular">{w.binsTotal}</span>
          <span className="mt-0.5 block t-sm text-ink-3">Bins</span>
        </div>
      </div>
    </motion.article>
  )
}
