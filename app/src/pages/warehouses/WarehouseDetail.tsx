import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button, IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/Feedback'
import { SearchBar, TabPills } from '../../components/ui/Pills'
import { KpiValue } from '../../components/ui/KpiValue'
import { inventoryStatusOf, SegmentedBar, StatusBadge, StockBar } from '../../components/ui/Stock'
import { Tag } from '../../components/ui/Tag'
import { defaultWarehouseTeam, type WarehouseBin, type WarehouseZone } from '../../data/warehouses'
import { icons } from '../../lib/assets'
import { easeSoft, spring, springSnappy } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { whIcons } from '../../lib/warehouseAssets'
import { useStore } from '../../state/store'
import { AddWarehouseDrawer } from './AddWarehouseDrawer'
import { BinDetailDrawer } from './BinDetailDrawer'
import { rd } from '../../lib/dates'

type DetailTab = 'overview' | 'zones' | 'inventory' | 'docks' | 'team'
type BinFilterMode = 'all' | 'empty' | 'partial' | 'full' | 'hold'

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function WarehouseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { warehouses, products, toggleBinHold, showToast } = useStore()

  const warehouse = warehouses.find((w) => w.id === id) ?? warehouses[0]
  const tabParam = searchParams.get('tab') as DetailTab | null
  const tab: DetailTab = ['overview', 'zones', 'inventory', 'docks', 'team'].includes(tabParam ?? '')
    ? (tabParam as DetailTab)
    : 'overview'

  const [selectedZoneId, setSelectedZoneId] = useState<string>(warehouse?.zones[0]?.id ?? 'zone-a')
  const [selectedBinCode, setSelectedBinCode] = useState<string>('A-14')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [binQuery, setBinQuery] = useState('')
  const [binFilter, setBinFilter] = useState<BinFilterMode>('all')
  const [invQuery, setInvQuery] = useState('')
  const [teamQuery, setTeamQuery] = useState('')
  const [hoveredHeat, setHoveredHeat] = useState<{ day: string; hour: number; lvl: number } | null>(null)

  const roster = useMemo(() => {
    if (!warehouse) return defaultWarehouseTeam
    return (
      warehouse.team ??
      defaultWarehouseTeam.map((m, idx) =>
        idx === 0 ? { ...m, name: warehouse.manager, initials: warehouse.manager.split(' ').map((n) => n[0]).join('').slice(0, 2) } : m,
      )
    )
  }, [warehouse])

  const detailTabs = useMemo(
    () => [
      { key: 'overview' as const, label: 'Overview' },
      { key: 'zones' as const, label: 'Zones & bins', count: warehouse?.zones.length ?? 6 },
      { key: 'inventory' as const, label: 'Inventory', count: warehouse?.skus ?? 0 },
      { key: 'docks' as const, label: 'Docks & schedule', count: warehouse?.docks ?? 0 },
      { key: 'team' as const, label: 'Team', count: roster.length },
    ],
    [warehouse, roster],
  )

  const activeZone: WarehouseZone | undefined = useMemo(
    () => warehouse?.zones.find((z) => z.id === selectedZoneId) ?? warehouse?.zones[0],
    [warehouse, selectedZoneId],
  )

  const activeBin: WarehouseBin | null = useMemo(() => {
    if (!activeZone) return null
    return activeZone.bins.find((b) => b.code === selectedBinCode) ?? activeZone.bins[0] ?? null
  }, [activeZone, selectedBinCode])

  const rackRows = useMemo(() => {
    if (!activeZone) return []
    const q = binQuery.trim().toLowerCase()
    const rows = new Map<string, WarehouseBin[]>()
    activeZone.bins.forEach((b) => {
      if (binFilter !== 'all' && b.state !== binFilter) return
      if (q) {
        const hitBin = b.code.toLowerCase().includes(q)
        const hitSku = b.skus.some((s) => `${s.name} ${s.sku}`.toLowerCase().includes(q))
        if (!hitBin && !hitSku) return
      }
      const list = rows.get(b.rack) ?? []
      list.push(b)
      rows.set(b.rack, list)
    })
    return Array.from(rows.entries())
  }, [activeZone, binQuery, binFilter])

  const warehouseProducts = useMemo(() => {
    if (!warehouse) return []
    const q = invQuery.trim().toLowerCase()
    return products
      .filter((p) => {
        const inLoc = p.locations.some((l) => l.warehouse === warehouse.shortName)
        const matchPrimary = p.warehouse === warehouse.shortName
        if (!inLoc && !matchPrimary) return false
        if (!q) return true
        return `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q)
      })
      .map((p) => {
        const loc = p.locations.find((l) => l.warehouse === warehouse.shortName)
        return {
          product: p,
          qty: loc ? loc.qty : p.onHand,
          bin: loc ? loc.bin : p.bin,
          zone: loc ? loc.zone : p.zone,
          max: loc ? loc.max : p.max,
        }
      })
  }, [products, warehouse, invQuery])

  const teamMembers = useMemo(() => {
    const q = teamQuery.trim().toLowerCase()
    if (!q) return roster
    return roster.filter((m) => `${m.name} ${m.role} ${m.zone} ${m.shift}`.toLowerCase().includes(q))
  }, [roster, teamQuery])

  if (!warehouse) {
    return (
      <main className="flex flex-col items-center py-20">
        <EmptyState
          icon={whIcons.emptyWarehouse}
          title="Warehouse not found"
          text="This location is unavailable or was removed."
          actions={
            <Button variant="dark" size="L" onClick={() => navigate('/warehouses')}>
              Back to warehouses
            </Button>
          }
        />
      </main>
    )
  }

  function switchTab(next: DetailTab) {
    if (next === 'overview') {
      searchParams.delete('tab')
    } else {
      searchParams.set('tab', next)
    }
    setSearchParams(searchParams, { replace: true })
  }

  function cycleBinFilter() {
    const order: BinFilterMode[] = ['all', 'empty', 'partial', 'full', 'hold']
    const next = order[(order.indexOf(binFilter) + 1) % order.length]
    setBinFilter(next)
    showToast({ message: next === 'all' ? 'Showing all bins' : `Filtered bins: ${next}` })
  }

  const isMaint = warehouse.status === 'Maintenance'
  const isNear = !isMaint && warehouse.utilization >= 90
  const capTone = isMaint ? 'muted' : isNear ? 'warn' : 'ok'

  return (
    <>
      <PageHeader
        section="Warehouses"
        sectionTo="/warehouses"
        trail={warehouse.code}
        sectionIcon={icons.navWarehouses}
        title={warehouse.name}
        description={`${warehouse.code} · ${warehouse.city} · open ${warehouse.hours} · manager ${warehouse.manager}`}
        actions={
          <>
            <motion.button
              type="button"
              aria-label={`Print ${warehouse.code} report`}
              onClick={() => showToast({ message: `${warehouse.code}-overview.pdf downloaded` })}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={spring}
              className="size-10 shrink-0 rounded-full"
            >
              <img src={trIcons.printBtn} alt="" className="size-10" />
            </motion.button>
            <Button variant="surface" size="L" icon={trIcons.pen} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            <Button
 variant="accent"
 size="L"
 accentIcon={trIcons.receiveIcon}

 onClick={() => navigate(`/transfers/new?to=${encodeURIComponent(warehouse.shortName)}`)}
            >
              Receive stock
            </Button>
          </>
        }
      />

      <div className="flex justify-start overflow-x-auto">
        <TabPills tabs={detailTabs} value={tab} onChange={switchTab} />
      </div>

      {tab === 'overview' ? (
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-4 xl:flex-row">
            <Card className="flex-1 justify-between gap-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-2 rounded-full px-2 py-1 t-sm font-medium text-ink">
                  <span className={`size-2 rounded-full ${isMaint ? 'bg-ink-3' : isNear ? 'bg-warn' : 'bg-ok'}`} />
                  {isMaint ? 'Maintenance' : isNear ? 'Near capacity' : 'Active'}
                </span>
                <span className="rounded-full px-2 py-1 t-sm font-medium text-ink">
                  {warehouse.type}
                </span>
                <span className="rounded-full px-2 py-1 t-sm font-medium text-ink">
                  {warehouse.hours}
                </span>
              </div>

              <div className="relative h-[304px] w-full overflow-hidden rounded-2xl bg-brand-subtle">
                <img
                  src={warehouse.heroPhoto ?? warehouse.photo ?? whIcons.photoHero}
                  alt={warehouse.name}
                  className="size-full scale-[1.02] object-cover transition-transform duration-700 ease-out hover:scale-[1.05]"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border-2 border-line bg-surface">
                <div className="grid grid-cols-2 sm:grid-cols-4">
                  <div className="flex flex-col gap-3 border-r border-b border-line p-4 sm:border-b-0">
                    <span className="flex items-center gap-2 t-sm text-ink-2">
                      <img src={whIcons.ruler} alt="" className="size-3.5" />
                      Floor area
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h4 font-light text-ink tabular">{warehouse.floorArea.toLocaleString('en-US')}</span>
                      <span className="t-sm text-ink-3">m²</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 border-b border-line p-4 sm:border-r sm:border-b-0">
                    <span className="flex items-center gap-2 t-sm text-ink-2">
                      <img src={whIcons.widget} alt="" className="size-3.5" />
                      Zones
                    </span>
                    <span className="t-h4 font-light text-ink tabular">{warehouse.zones.length}</span>
                  </div>
                  <div className="flex flex-col gap-3 border-r border-line p-4">
                    <span className="flex items-center gap-2 t-sm text-ink-2">
                      <img src={whIcons.box} alt="" className="size-3.5" />
                      Bins
                    </span>
                    <span className="t-h4 font-light text-ink tabular">{warehouse.binsTotal}</span>
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <span className="flex items-center gap-2 t-sm text-ink-2">
                      <img src={whIcons.delivery} alt="" className="size-3.5" />
                      Docks
                    </span>
                    <span className="t-h4 font-light text-ink tabular">{warehouse.docks}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 bg-ink text-white sm:grid-cols-4">
                  <div className="flex flex-col gap-3 border-r border-b border-ink-2/60 p-4 sm:border-b-0">
                    <span className="flex items-center gap-2 t-sm text-white/80">
                      <img src={whIcons.chart} alt="" className="size-3.5" />
                      Utilization
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h4 font-light tabular">{warehouse.utilization}</span>
                      <span className="t-sm text-white/75">%</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 border-b border-ink-2/60 p-4 sm:border-r sm:border-b-0">
                    <span className="flex items-center gap-2 t-sm text-white/80">
                      <img src={whIcons.layers} alt="" className="size-3.5" />
                      SKUs
                    </span>
                    <span className="t-h4 font-light tabular">{warehouse.skus}</span>
                  </div>
                  <div className="flex flex-col gap-3 border-r border-ink-2/60 p-4">
                    <span className="flex items-center gap-2 t-sm text-white/80">
                      <img src={whIcons.wallet} alt="" className="size-3.5" />
                      Stock value
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h4 font-light tabular">{warehouse.valueShort}</span>
                      <span className="t-sm text-white/75">{warehouse.valueUnit}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <span className="flex items-center gap-2 t-sm text-white/80">
                      <img src={whIcons.clockCircle} alt="" className="size-3.5" />
                      Dock-to-stock
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="t-h4 font-light tabular">{warehouse.dockToStock}</span>
                      <span className="t-sm text-white/75">h</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <div className="flex w-full shrink-0 flex-col gap-4 xl:w-[480px]">
              <Card>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="t-xl text-ink">Capacity</h2>
                    <p className="mt-1 t-sm text-ink-3">Pallet positions · {warehouse.binsTotal} bins</p>
                  </div>
                  <IconButton src={whIcons.openFull} label="Open zones & bins" onClick={() => switchTab('zones')} />
                </div>

                <div className="flex items-end justify-between gap-4">
                  <KpiValue value={String(warehouse.utilization)} unit="%" trend="up" />
                  <div className="text-right">
                    <p className="t-md font-medium text-ink tabular">
                      {warehouse.binsUsed} / {warehouse.binsTotal} bins
                    </p>
                    <p className="t-sm text-ink-3">
                      {Math.max(0, warehouse.binsTotal - warehouse.binsUsed)} free · +6% vs last week
                    </p>
                  </div>
                </div>

                <SegmentedBar pct={warehouse.utilization} segments={48} heightClass="h-10" tone={capTone} />

                {warehouse.utilization >= 85 && (
                  <div className="flex items-center gap-3 rounded-2xl bg-warn-bg p-3">
                    <img src={whIcons.dangerTriangle} alt="" className="size-[18px] shrink-0" />
                    <p className="t-sm text-ink">
                      Zone B is full. Move slow movers to Medan or schedule outbound first.
                    </p>
                  </div>
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="t-xl text-ink">Docks today</h2>
                    <p className="mt-1 t-sm text-ink-3">{rd(0, { weekday: true })} · {warehouse.docks} docks</p>
                  </div>
                  <Button variant="soft" size="M" onClick={() => switchTab('docks')}>
                    Schedule
                  </Button>
                </div>

                <div className="flex flex-col gap-3">
                  {warehouse.docksToday.map((d) => {
                    const iconSrc =
                      d.kind === 'in'
                        ? whIcons.importIcon
                        : d.kind === 'transfer'
                          ? whIcons.arrowLeftDown
                          : whIcons.exportIcon
                    const iconBg =
                      d.kind === 'in' ? 'bg-brand-subtle' : d.kind === 'transfer' ? 'bg-info-bg' : 'bg-err-bg'
                    return (
                      <div key={d.id} className="flex items-center gap-3">
                        <span className="w-11 shrink-0 font-mono text-[12px] text-ink-2 tabular">{d.time}</span>
                        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${iconBg}`}>
                          <img src={iconSrc} alt="" className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate t-md font-medium text-ink">{d.ref}</p>
                          <p className="truncate t-sm text-ink-3">{d.meta}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-canvas px-2.5 py-0.5 t-sm font-medium text-ink-2">
                          {d.dock}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>
          </section>

          <section className="flex flex-col gap-4 xl:flex-row">
            <Card className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="t-xl text-ink">Zone map</h2>
                  <p className="mt-1 t-sm text-ink-3">Utilization by zone</p>
                </div>
                <Button variant="soft" size="M" icon={whIcons.arrowRightUp} onClick={() => switchTab('zones')}>
                  Open layout
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {warehouse.zones.map((z) => (
                  <ZoneTile
                    key={z.id}
                    zone={z}
                    heightClass="h-[136px]"
                    onClick={() => {
                      setSelectedZoneId(z.id)
                      setSelectedBinCode(z.bins[0]?.code ?? 'A-01')
                      switchTab('zones')
                    }}
                  />
                ))}
              </div>
            </Card>

            <Card className="w-full shrink-0 justify-between xl:w-[480px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="t-xl text-ink">Activity by hour</h2>
                  <p className="mt-1 t-sm text-ink-3">Picks + receipts · last 7 days</p>
                </div>
                {hoveredHeat && (
                  <span className="rounded-full bg-canvas px-2.5 py-1 t-sm font-medium text-ink-2">
                    {hoveredHeat.day} {String(6 + hoveredHeat.hour).padStart(2, '0')}:00 ·{' '}
                    {hoveredHeat.lvl === 2 ? 'Peak' : hoveredHeat.lvl === 1 ? 'Moderate' : 'Quiet'}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {warehouse.heatmap.map((row, rIdx) => (
                  <div key={dayNames[rIdx]} className="flex items-center gap-2">
                    <span className="w-8 shrink-0 t-sm text-ink-3">{dayNames[rIdx]}</span>
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-[3px] sm:gap-1">
                      {row.map((lvl, hIdx) => (
                        <button
                          key={hIdx}
                          type="button"
                          aria-label={`${dayNames[rIdx]} ${6 + hIdx}:00`}
                          onMouseEnter={() => setHoveredHeat({ day: dayNames[rIdx], hour: hIdx, lvl })}
                          onMouseLeave={() => setHoveredHeat(null)}
                          className={`aspect-square max-w-4 min-w-0 flex-1 rounded-full transition-transform hover:scale-125 sm:size-4 sm:flex-none ${
                            lvl === 2 ? 'bg-brand' : lvl === 1 ? 'bg-brand-subtle' : 'bg-canvas'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between pl-10 t-sm text-ink-3">
                  <span>06</span>
                  <span>10</span>
                  <span>14</span>
                  <span>18</span>
                  <span>21</span>
                </div>
              </div>

              <div className="flex items-center gap-2 t-sm text-ink-3">
                <span>Less</span>
                <span className="size-3 rounded-full bg-canvas" />
                <span className="size-3 rounded-full bg-brand-subtle" />
                <span className="size-3 rounded-full bg-brand" />
                <span>More</span>
              </div>
            </Card>
          </section>
        </div>
      ) : tab === 'zones' ? (
        <section className="flex flex-col gap-4 xl:flex-row">
          <div className="flex w-full shrink-0 flex-col gap-2 rounded-3xl bg-surface p-3 xl:w-[272px]">
            <p className="px-2 pt-1 t-lg font-medium text-ink">{warehouse.zones.length} zones</p>
            {warehouse.zones.map((z) => (
              <ZoneTile
                key={z.id}
                zone={z}
                selected={activeZone?.id === z.id}
                heightClass="h-[88px]"
                onClick={() => {
                  setSelectedZoneId(z.id)
                  setSelectedBinCode(z.bins[0]?.code ?? 'A-01')
                }}
              />
            ))}
          </div>

          <Card className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">
                  {activeZone?.name} · {activeZone?.kind}
                </h2>
                <p className="mt-1 t-sm text-ink-3">
                  {activeZone?.binsCount} bins in {activeZone?.racks} racks · {activeZone?.pct}% used
                  {binFilter !== 'all' ? ` · showing ${binFilter}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <SearchBar
                  value={binQuery}
                  onChange={setBinQuery}
                  placeholder="Find bin or SKU…"
                  shortcut={false}
                  tone="soft"
                  className="w-[240px]"
                />
                <IconButton
                  src={trIcons.filter}
                  label="Filter bins by state"
                  size={40}
                  className={
                    binFilter !== 'all'
                      ? 'bg-ink p-3 [&>img]:brightness-0 [&>img]:invert'
                      : 'bg-canvas p-3 hover:bg-hover'
                  }
                  onClick={cycleBinFilter}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 t-sm text-ink-2">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-[4px] bg-canvas" /> Empty
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-[4px] bg-warn-bg" /> Partly used
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-[4px] bg-err-bg" /> Full
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-[4px] bg-ink" /> Selected
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-[4px] border border-dashed border-line-strong bg-hover" /> On hold
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {rackRows.length === 0 ? (
                <div className="rounded-2xl bg-canvas p-8 text-center t-md text-ink-3">
                  No bins match the current filter.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setBinFilter('all')
                      setBinQuery('')
                    }}
                    className="font-medium text-ink underline"
                  >
                    Reset filter
                  </button>
                </div>
              ) : (
                rackRows.map(([rack, bins]) => (
                  <div key={rack} className="flex items-center gap-2">
                    <span className="flex h-16 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas t-sm font-medium text-ink-2">
                      {rack}
                    </span>
                    <div className="grid flex-1 grid-cols-4 gap-2 sm:grid-cols-8">
                      {bins.map((b) => {
                        const isSel = activeBin?.code === b.code
                        const style = isSel
                          ? 'bg-ink text-white'
                          : b.state === 'hold'
                            ? 'border-2 border-dashed border-line-strong bg-hover text-ink-disabled'
                            : b.state === 'full'
                              ? 'bg-err-bg text-ink'
                              : b.state === 'partial'
                                ? 'bg-warn-bg text-ink'
                                : 'bg-canvas text-ink'
                        return (
                          <motion.button
                            key={b.code}
                            type="button"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.96 }}
                            transition={springSnappy}
                            onClick={() => setSelectedBinCode(b.code)}
                            onDoubleClick={() => {
                              setSelectedBinCode(b.code)
                              setDrawerOpen(true)
                            }}
                            className={`flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl px-1 t-sm ${style}`}
                          >
                            <span className="font-medium tabular">{b.code}</span>
                            <span className={`tabular ${isSel ? 'text-white/80' : b.state === 'hold' ? 'text-ink-disabled' : 'text-ink-2'}`}>
                              {b.state === 'hold' ? 'Hold' : `${b.pct}%`}
                            </span>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="w-full shrink-0 xl:w-[352px]">
            {activeBin && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="t-h4 text-ink tabular">Bin {activeBin.code}</h2>
                    <p className="mt-1 t-sm text-ink-3">
                      {activeZone?.name} · {activeBin.level}
                    </p>
                  </div>
                  <IconButton
                    src={whIcons.openFull}
                    label="Open full bin detail"
                    onClick={() => setDrawerOpen(true)}
                  />
                </div>

                <StockBar
                  p={{ onHand: activeBin.pct, max: 100, rop: 10 }}
                  status={activeBin.pct >= 95 ? 'out' : activeBin.pct >= 40 ? 'low' : 'in'}
                  unit={`% used · ${activeBin.volumeUsed} of ${activeBin.volumeMax} m³`}
                  showMax={false}
                />

                <p className="t-md font-medium text-ink">
                  {activeBin.skus.length} {activeBin.skus.length === 1 ? 'SKU' : 'SKUs'} in this bin
                </p>

                <div className="flex flex-1 flex-col gap-2">
                  {activeBin.skus.length === 0 ? (
                    <div className="rounded-2xl bg-canvas p-3 t-sm text-ink-3">
                      {activeBin.state === 'hold' ? 'Bin on hold for inspection.' : 'Empty bin ready for put-away.'}
                    </div>
                  ) : (
                    activeBin.skus.map((item) => (
                      <div
                        key={item.sku}
                        onClick={() => navigate(`/inventory/${item.productId}`)}
                        className="flex cursor-pointer items-center gap-3 rounded-2xl bg-canvas p-3 transition-colors hover:bg-hover"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface">
                          <img src={whIcons.box} alt="" className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate t-sm font-medium text-ink">{item.name}</p>
                          <p className="truncate font-mono text-[12px] text-ink-3">{item.sku}</p>
                        </div>
                        <span className="shrink-0 t-sm font-medium text-ink tabular">
                          {item.qty} {item.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
 variant="soft"
 size="M"
 className="flex-1"
 onClick={() => {
                      if (!activeZone || !activeBin) return
                      toggleBinHold(warehouse.id, activeZone.id, activeBin.code)
                      showToast({
                        message:
                          activeBin.state === 'hold'
                            ? `Bin ${activeBin.code} released from hold`
                            : `Bin ${activeBin.code} put on hold`,
                      })
                    }}
                  >
                    {activeBin.state === 'hold' ? 'Release hold' : 'Put on hold'}
                  </Button>
                  <Button
 variant="dark"
 size="M"
 className="flex-1 [&>img]:brightness-0 [&>img]:invert"
                    icon={whIcons.transferH}
                    onClick={() => navigate(`/transfers/new?from=${encodeURIComponent(warehouse.shortName)}`)}
                  >
                    Move items
                  </Button>
                </div>
              </>
            )}
          </Card>
        </section>
      ) : tab === 'inventory' ? (
        <Card className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="t-xl text-ink">Inventory at {warehouse.shortName}</h2>
              <p className="mt-1 t-sm text-ink-3">
                Showing {warehouseProducts.length} active tracked SKUs ({warehouse.skus} catalog SKUs in {warehouse.code})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SearchBar
                value={invQuery}
                onChange={setInvQuery}
                placeholder="Filter product or SKU…"
                shortcut={false}
                tone="soft"
                className="w-[240px]"
              />
              <Button variant="dark" size="M" onClick={() => navigate(`/transfers/new?from=${encodeURIComponent(warehouse.shortName)}`)}>
                Transfer stock
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse">
              <thead>
                <tr className="h-12 text-left t-md text-ink-3">
                  <th className="px-4 font-normal">Product</th>
                  <th className="px-4 font-normal">Zone · Bin</th>
                  <th className="px-4 font-normal">Stock</th>
                  <th className="px-4 font-normal">Status</th>
                  <th className="px-4 text-right font-normal">Action</th>
                </tr>
              </thead>
              <tbody>
                {warehouseProducts.map(({ product, qty, bin, zone, max }) => {
                  const status = inventoryStatusOf({ onHand: qty, rop: product.rop, max })
                  return (
                    <tr
                      key={product.id}
                      onClick={() => navigate(`/inventory/${product.id}`)}
                      className="h-[68px] cursor-pointer border-t-2 border-line-subtle transition-colors hover:bg-canvas"
                    >
                      <td className="px-4">
                        <p className="t-md font-medium text-ink">{product.name}</p>
                        <p className="font-mono text-[12px] text-ink-3">{product.sku} · {product.category}</p>
                      </td>
                      <td className="px-4">
                        <span className="rounded-full bg-canvas px-2.5 py-1 font-mono text-[12px] text-ink">
                          {zone} · {bin}
                        </span>
                      </td>
                      <td className="w-52 px-4">
                        <StockBar p={{ onHand: qty, rop: product.rop, max }} status={status} unit={product.unit} />
                      </td>
                      <td className="px-4">
                        <StatusBadge status={status} />
                      </td>
                      <td className="px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
 variant="soft"
 size="M"
 onClick={() => navigate(`/inventory/${product.id}?tab=stock`)}
                        >
                          View SKU
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'docks' ? (
        <div className="flex flex-col gap-4">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: warehouse.docks }, (_, i) => {
              const dockName = `Dock ${i + 1}`
              const slot = warehouse.docksToday.find((d) => d.dock === dockName)
              return (
                <Card key={dockName} className="gap-3">
                  <div className="flex items-center justify-between">
                    <span className="t-lg font-medium text-ink">{dockName}</span>
                    <Tag tone={slot ? (slot.kind === 'out' ? 'err' : slot.kind === 'transfer' ? 'info' : 'ok') : 'neutral'}>
                      {slot ? (slot.kind === 'in' ? 'Receiving' : slot.kind === 'transfer' ? 'Transfer' : 'Dispatch') : 'Available'}
                    </Tag>
                  </div>
                  <p className="t-md text-ink">{slot ? slot.ref : 'No active slot'}</p>
                  <p className="t-sm text-ink-3">{slot ? `${slot.time} · ${slot.meta}` : 'Ready for inbound or outbound truck'}</p>
                </Card>
              )
            })}
          </section>

          <Card className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">Today’s dock schedule</h2>
                <p className="mt-1 t-sm text-ink-3">{rd(0, { weekday: true })} · {warehouse.docksToday.length} scheduled movements</p>
              </div>
              <Button
 variant="dark"
 size="M"
 onClick={() => navigate(`/transfers/new?to=${encodeURIComponent(warehouse.shortName)}`)}
              >
                Schedule inbound
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {warehouse.docksToday.map((d) => {
                const iconSrc =
                  d.kind === 'in'
                    ? whIcons.importIcon
                    : d.kind === 'transfer'
                      ? whIcons.arrowLeftDown
                      : whIcons.exportIcon
                const iconBg =
                  d.kind === 'in' ? 'bg-brand-subtle' : d.kind === 'transfer' ? 'bg-info-bg' : 'bg-err-bg'
                return (
                  <div key={d.id} className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
                    <span className="w-14 shrink-0 font-mono text-[13px] text-ink-2 tabular">{d.time}</span>
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${iconBg}`}>
                      <img src={iconSrc} alt="" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="t-md font-medium text-ink">{d.ref}</p>
                      <p className="t-sm text-ink-3">{d.meta}</p>
                    </div>
                    <span className="rounded-full bg-surface px-3 py-1 t-sm font-medium text-ink-2">{d.dock}</span>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="t-xl text-ink">{warehouse.shortName} team · {roster.length} {roster.length === 1 ? 'member' : 'members'}</h2>
              <p className="mt-1 t-sm text-ink-3">Lead manager: {warehouse.manager} · {warehouse.hours}</p>
            </div>
            <SearchBar
              value={teamQuery}
              onChange={setTeamQuery}
              placeholder="Search operator or shift…"
              shortcut={false}
              tone="soft"
              className="w-[240px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {teamMembers.map((m) => (
              <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-canvas p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle t-md font-medium text-ink">
                  {m.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate t-md font-medium text-ink">{m.name}</p>
                    <Tag tone={m.onDuty ? 'ok' : 'neutral'}>{m.onDuty ? 'On shift' : 'Off shift'}</Tag>
                  </div>
                  <p className="t-sm text-ink-2">{m.role}</p>
                  <p className="mt-0.5 t-sm text-ink-3">{m.zone} · {m.shift}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <BinDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        warehouseId={warehouse.id}
        warehouseName={warehouse.name}
        warehouseShortName={warehouse.shortName}
        zoneId={activeZone?.id ?? 'zone-a'}
        zoneName={activeZone?.name ?? 'Zone A'}
        bin={activeBin}
      />

      <AddWarehouseDrawer
        key={`edit-${warehouse.id}-${editOpen ? 'open' : 'closed'}`}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editWarehouse={warehouse}
      />
    </>
  )
}

function ZoneTile({
  zone,
  selected = false,
  heightClass = 'h-[136px]',
  onClick,
}: {
  zone: WarehouseZone
  selected?: boolean
  heightClass?: string
  onClick: () => void
}) {
  const fillClass =
    zone.pct >= 98
      ? 'bg-err-bg'
      : zone.pct >= 80
        ? 'bg-warn-bg'
        : zone.pct >= 50
          ? 'bg-ok-bg'
          : 'bg-brand-subtle'

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={spring}
      className={`relative w-full overflow-hidden rounded-2xl bg-canvas p-4 text-left ${heightClass} ${
        selected ? 'ring-2 ring-ink' : ''
      }`}
    >
      <motion.span
        aria-hidden
        initial={{ height: 0 }}
        animate={{ height: `${zone.pct}%` }}
        transition={{ duration: 0.6, ease: easeSoft }}
        className={`absolute inset-x-0 bottom-0 ${fillClass}`}
      />
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div>
          <p className="t-lg font-medium text-ink">{zone.name}</p>
          <p className="t-sm text-ink-2">
            {zone.kind} · {zone.binsCount} bins
          </p>
        </div>
        <div className="flex items-baseline justify-end gap-0.5">
          <span className="t-h4 font-light text-ink tabular">{zone.pct}</span>
          <span className="t-sm text-ink-2">%</span>
        </div>
      </div>
    </motion.button>
  )
}
