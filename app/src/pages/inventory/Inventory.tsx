import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button, IconCircle } from '../../components/ui/Button'
import { DemoSwitcher, demoViews, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { CountPill, FilterPill, SearchBar, TabPills, FilterBar } from '../../components/ui/Pills'
import { StatusBadge, StockBar, inventoryStatusOf } from '../../components/ui/Stock'
import { KpiValue } from '../../components/ui/KpiValue'
import { Cell, HeaderCell, Pagination, ProductCell, TableCheckbox } from '../../components/ui/Table'
import { Tag } from '../../components/ui/Tag'
import {
  categories,
  formatCompactIdr,
  formatIdr,
  warehouseNames,
  type CatalogProduct,
} from '../../data/inventory'
import { lastWeekFor, qtyIn, scopeProducts, trendOf } from '../../data/metrics'
import { icons } from '../../lib/assets'
import { fmt } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { easeSoft, spring, springSnappy, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { ProductQuickDrawer } from './ProductQuickDrawer'
import { useSyncedAgo } from '../../lib/hooks'

type InvTab = 'all' | 'low' | 'out' | 'overstock' | 'drafts'
type SortKey = 'name' | 'category' | 'warehouse' | 'onHand' | 'unitCost' | 'status'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 8
const whOptions = ['All', ...warehouseNames] as const
const catOptions = ['All categories', ...categories] as const
const typeFilters = ['All types', 'Stock item', 'In stock only', 'Has variants'] as const

const HATCH = Array.from({ length: 24 }, (_, i) => i)

const kpiTone = {
  brand: 'bg-brand-pressed',
  purple: 'bg-chart-1',
  warn: 'bg-warn',
  err: 'bg-err',
} as const

function KpiSparkCard({
  title,
  subtitle,
  value,
  unit,
  trend,
  higherIsBetter = true,
  lastWeek,
  ratio,
  tone,
  index,
  onClick,
}: {
  title: string
  subtitle: string
  value: string
  unit?: string
  trend: 'up' | 'down' | 'flat'
  higherIsBetter?: boolean
  lastWeek: string
  /** This week relative to last week, 0..1+ — drives the comparison bar beside the hatch. */
  ratio: number
  tone: keyof typeof kpiTone
  index: number
  onClick: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springSoft, delay: index * 0.05 }}
      className="group flex min-w-px flex-1 flex-col gap-4 overflow-hidden rounded-3xl bg-surface p-6"
    >
      <div className="flex items-start">
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <span className="t-xl text-ink">{title}</span>
          <span className="t-sm text-ink-3">{subtitle}</span>
        </div>
        <motion.button
          type="button"
          aria-label={`Show ${title.toLowerCase()}`}
          onClick={onClick}
          whileHover={{ scale: 1.08, rotate: 45 }}
          whileTap={{ scale: 0.92 }}
          transition={spring}
          className="size-8 shrink-0 rounded-full"
        >
          <img src={invIcons.kpiIconbtnArrow} alt="" className="size-8" />
        </motion.button>
      </div>

      <KpiValue value={value} unit={unit} trend={trend} higherIsBetter={higherIsBetter} />

      <div className="flex items-start justify-between t-sm whitespace-nowrap text-ink-3">
        <span>This week</span>
        <span className="tabular">Last week · {lastWeek}</span>
      </div>

      <div className="flex gap-2">
        <div className="relative h-14 min-w-px flex-1 overflow-hidden rounded-xl">
          {HATCH.map((i) => (
            <motion.span
              key={i}
              className={`absolute top-0 h-14 w-0.5 origin-bottom ${kpiTone[tone]}`}
              style={{ left: 4 + i * 6 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ ...springSoft, delay: 0.1 + index * 0.05 + i * 0.012 }}
            />
          ))}
        </div>
        <div
          className="relative flex h-14 min-w-px flex-1 flex-col justify-end overflow-hidden rounded-xl bg-canvas"
          title={`This week vs last week (${lastWeek})`}
        >
          <motion.span
            className={`block w-full origin-bottom opacity-35 ${kpiTone[tone]}`}
            style={{ height: `${Math.max(6, Math.min(100, ratio * 70))}%` }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ ...springSoft, delay: 0.2 + index * 0.05 }}
          />
          <span className="absolute top-[30%] right-0 left-0 border-t border-dashed border-ink-3/40" />
        </div>
      </div>
    </motion.div>
  )
}

/** Figma unit cost: compact above a million (IDR 4.2M), grouped below (IDR 42,500). */
const unitCost = (v: number) => (v >= 1_000_000 ? `IDR ${(v / 1_000_000).toFixed(1)}M` : formatIdr(v))

export function Inventory() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { products, archiveProducts, showToast, lastPublishedId, clearLastPublished } = useStore()
  const { openAdjust, open } = useUI()
  const synced = useSyncedAgo()

  const viewParam = params.get('state') as DemoView | null
  const view: DemoView = viewParam && demoViews.includes(viewParam) ? viewParam : 'default'
  const setView = (v: DemoView) => {
    const next = new URLSearchParams(params)
    if (v === 'default') next.delete('state')
    else next.set('state', v)
    setParams(next, { replace: true })
  }

  const [tab, setTab] = useState<InvTab>(() => {
    const t = params.get('tab') as InvTab | null
    return t && ['all', 'low', 'out', 'overstock', 'drafts'].includes(t) ? t : 'all'
  })
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All categories')
  const [warehouse, setWarehouse] = useState<string>(() => {
    const w = params.get('warehouse')
    return w && (warehouseNames as readonly string[]).includes(w) ? w : 'All'
  })
  const [typeFilter, setTypeFilter] = useState<string>('All types')
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>('list')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [quickId, setQuickId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (!lastPublishedId) return
    const t = window.setTimeout(() => clearLastPublished(), 1800)
    return () => window.clearTimeout(t)
  }, [lastPublishedId, clearLastPublished])

  const liveProducts = useMemo(
    () =>
      scopeProducts(products, warehouse).filter((p) => p.status !== 'archived'),
    [products, warehouse],
  )

  const activeProducts = useMemo(() => liveProducts.filter((p) => p.status === 'active'), [liveProducts])
  const draftProducts = useMemo(() => liveProducts.filter((p) => p.status === 'draft'), [liveProducts])

  const counts = useMemo(() => {
    let low = 0
    let out = 0
    let over = 0
    let value = 0
    for (const p of activeProducts) {
      const st = inventoryStatusOf(p)
      if (st === 'low') low++
      else if (st === 'out') out++
      else if (st === 'overstock') over++
      value += qtyIn(p, warehouse) * p.unitCost
    }
    return {
      all: activeProducts.length,
      low,
      out,
      over,
      drafts: draftProducts.length,
      value,
    }
  }, [activeProducts, draftProducts, warehouse])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = tab === 'drafts' ? draftProducts : activeProducts
    const res = base.filter((p) => {
      const st = inventoryStatusOf(p)
      if (tab === 'low' && st !== 'low') return false
      if (tab === 'out' && st !== 'out') return false
      if (tab === 'overstock' && st !== 'overstock') return false
      if (category !== 'All categories' && p.category !== category) return false
      if (typeFilter === 'Stock item' && p.productType !== 'stock') return false
      if (typeFilter === 'In stock only' && st !== 'in') return false
      if (typeFilter === 'Has variants' && p.variants.length === 0) return false
      if (q && !`${p.name} ${p.sku} ${p.barcode} ${p.warehouse} ${p.category}`.toLowerCase().includes(q)) return false
      return true
    })

    const rank: Record<string, number> = { out: 0, low: 1, in: 2, overstock: 3, incoming: 4 }
    return [...res].sort((a, b) => {
      if (a.id === lastPublishedId) return -1
      if (b.id === lastPublishedId) return 1
      let cmp = 0
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name)
      else if (sortKey === 'category') cmp = a.category.localeCompare(b.category)
      else if (sortKey === 'warehouse') cmp = a.warehouse.localeCompare(b.warehouse)
      else if (sortKey === 'onHand') cmp = a.onHand - b.onHand
      else if (sortKey === 'unitCost') cmp = a.unitCost - b.unitCost
      else cmp = (rank[inventoryStatusOf(a)] ?? 9) - (rank[inventoryStatusOf(b)] ?? 9)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [tab, activeProducts, draftProducts, category, typeFilter, query, sortKey, sortDir, lastPublishedId])

  // Every count is derived from the catalog itself (data.length), never a hand-written total.
  const scaledTotal = filtered.length
  const totalSkusDisplay = counts.all
  const lowStockDisplay = counts.low
  const valueDisplay = counts.value
  // Last week is a frozen per-warehouse snapshot, independent of products added this session.
  const lastWeek = lastWeekFor(warehouse)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  )

  const changeTab = (t: InvTab) => {
    setTab(t)
    setPage(1)
  }

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(k)
      setSortDir('asc')
    }
  }

  const allOnPageSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))
  const someOnPageSelected = pageRows.some((r) => selected.has(r.id))

  const toggleSelectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allOnPageSelected) pageRows.forEach((r) => next.delete(r.id))
      else pageRows.forEach((r) => next.add(r.id))
      return next
    })
  }

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleExport = () => {
    if (exporting) return
    setExporting(true)
    window.setTimeout(() => {
      setExporting(false)
      showToast({ message: `Exported ${filtered.length} products to inventory-export.csv` })
    }, 1050)
  }

  const handleArchiveSelected = () => {
    const ids = [...selected]
    if (!ids.length) return
    const undo = archiveProducts(ids)
    setSelected(new Set())
    showToast({
      message: `${ids.length} product${ids.length > 1 ? 's' : ''} archived`,
      action: { label: 'Undo', onClick: undo },
    })
  }

  const quickProduct: CatalogProduct | null = useMemo(
    () => products.find((p) => p.id === quickId) ?? null,
    [products, quickId],
  )

  const tabsList = useMemo(() => {
    const base: { key: InvTab; label: string; count?: number }[] = [
      { key: 'all', label: 'All products', count: totalSkusDisplay },
      { key: 'low', label: 'Low stock', count: lowStockDisplay },
      { key: 'out', label: 'Out of stock', count: counts.out },
      { key: 'overstock', label: 'Overstock', count: counts.over },
    ]
    if (counts.drafts > 0) base.push({ key: 'drafts', label: 'Drafts', count: counts.drafts })
    return base
  }, [counts, totalSkusDisplay, lowStockDisplay])

  return (
    <>
      <PageHeader
        section="Inventory"
        sectionIcon={invIcons.invSection}
        title="Inventory"
        description={
          warehouse === 'All'
            ? `Live stock across 5 warehouses · ${synced}`
            : `Stock in ${warehouse} Warehouse · ${synced}`
        }
        actions={
          <>
            <HeaderAction>
              <Button
 variant="surface"
 icon={invIcons.invImportBtn}
 onClick={() => showToast({ message: 'CSV importer ready — drag any template onto Inventory' })}
              >
                Import
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="surface"
 icon={icons.exportBtn}
 disabled={view === 'empty' || view === 'error'}
 onClick={handleExport}
>
                {exporting ? 'Exporting…' : 'Export'}
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="accent"
 accentIcon={icons.plus}
 onClick={() => navigate('/inventory/new?step=1')}
              >
                Add product
              </Button>
            </HeaderAction>
          </>
        }
      />

      <AnimatePresence mode="wait">
        {view === 'error' ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: easeSoft }}
            className="flex flex-col gap-4"
          >
            <AlertBanner
              title="ERP sync failed"
              text="Could not reach NetSuite warehouse feed. Data may be up to 15 min stale."
              action={
                <Button variant="surface" onClick={() => navigate('/settings?tab=integrations')}>
                  View details
                </Button>
              }
            />
            <div className="flex flex-col items-center justify-center rounded-3xl bg-surface py-16">
              <EmptyState
                icon={icons.dangerCircle}
                title="Couldn’t load data"
                text="Something went wrong while loading stock. Try again."
                actions={
                  <Button variant="dark" icon={icons.actRefresh} onClick={() => setView('default')}>
                    Try again
                  </Button>
                }
              />
            </div>
          </motion.div>
        ) : view === 'empty' ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: easeSoft }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col items-center gap-8 rounded-3xl bg-surface px-8 py-14">
              <EmptyState
                icon={icons.emptyBox}
                title="No products yet"
                text="Add your first product or import a CSV to start tracking stock across warehouses."
                actions={
                  <>
                    <Button
 variant="soft"
 icon={invIcons.invCsvIcon}
 onClick={() => {
                        setView('default')
                        showToast({ message: `${activeProducts.length} catalog products loaded from CSV` })
                      }}
                    >
                      Import CSV
                    </Button>
                    <Button
 variant="accent"
 accentIcon={icons.plus}
 onClick={() => navigate('/inventory/new?step=1')}
                    >
                      Add product
                    </Button>
                  </>
                }
              />
              <div className="grid w-full max-w-[920px] grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: invIcons.invCsvIcon,
                    title: 'Download CSV template',
                    desc: 'Pre-formatted columns for SKUs, bins and ROP',
                    run: () => showToast({ message: 'Downloaded stokara-inventory-template.csv' }),
                  },
                  {
                    icon: icons.barcode,
                    title: 'Scan to add',
                    desc: 'Use a handheld or webcam barcode reader',
                    run: () => open('scan'),
                  },
                  {
                    icon: icons.actRefresh,
                    title: 'Sync from ERP',
                    desc: 'Connect NetSuite, Odoo or Accurate Online',
                    run: () => navigate('/settings?tab=integrations'),
                  },
                ].map((tip) => (
                  <button
                    key={tip.title}
                    type="button"
                    onClick={tip.run}
                    className="flex items-start gap-3 rounded-2xl bg-canvas p-4 text-left transition-colors hover:bg-hover"
                  >
                    <IconCircle src={tip.icon} size={40} icon={18} bg="bg-surface" />
                    <div className="flex min-w-px flex-1 flex-col gap-0.5">
                      <span className="t-md font-medium text-ink">{tip.title}</span>
                      <span className="t-sm text-ink-3">{tip.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="default"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiSparkCard
                index={0}
                title="Total SKUs"
                subtitle="Active products"
                value={fmt(totalSkusDisplay)}
                trend={trendOf(totalSkusDisplay, lastWeek.total)}
                lastWeek={fmt(lastWeek.total)}
                ratio={lastWeek.total ? totalSkusDisplay / lastWeek.total : 1}
                tone="brand"
                onClick={() => changeTab('all')}
              />
              <KpiSparkCard
                index={1}
                title="Stock value"
                subtitle="This week"
                value={formatCompactIdr(valueDisplay).replace(/[BMK]$/, '')}
                unit={formatCompactIdr(valueDisplay).match(/[BMK]$/)?.[0]}
                trend={trendOf(Math.round(valueDisplay), Math.round(lastWeek.value))}
                lastWeek={formatCompactIdr(Math.round(lastWeek.value))}
                ratio={lastWeek.value ? valueDisplay / lastWeek.value : 1}
                tone="purple"
                onClick={() => {
                  setSortKey('unitCost')
                  setSortDir('desc')
                }}
              />
              <KpiSparkCard
                index={2}
                title="Low stock"
                subtitle="Below reorder point"
                value={fmt(lowStockDisplay)}
                trend={trendOf(lowStockDisplay, lastWeek.low)}
                higherIsBetter={false}
                lastWeek={fmt(lastWeek.low)}
                ratio={lastWeek.low ? lowStockDisplay / lastWeek.low : 1}
                tone="warn"
                onClick={() => changeTab('low')}
              />
              <KpiSparkCard
                index={3}
                title="Out of stock"
                subtitle="Needs action"
                value={fmt(counts.out)}
                trend={trendOf(counts.out, lastWeek.out)}
                higherIsBetter={false}
                lastWeek={fmt(lastWeek.out)}
                ratio={lastWeek.out ? counts.out / lastWeek.out : 1}
                tone="err"
                onClick={() => changeTab('out')}
              />
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex h-16 items-center justify-center">
                <TabPills value={tab} onChange={changeTab} tabs={tabsList} />
              </div>

              <FilterBar>
                <CountPill number={fmt(scaledTotal)} unit="Items" />
                <SearchBar
                  value={query}
                  onChange={(v) => {
                    setQuery(v)
                    setPage(1)
                  }}
                  placeholder="Search by product, SKU, warehouse…"
                  tone="surface"
                />
                <FilterPill
                  tone="surface"
                  label="Category"
                  value={category === 'All categories' ? 'All' : category}
                  options={catOptions}
                  onChange={(v) => {
                    setCategory(v)
                    setPage(1)
                  }}
                />
                <FilterPill
                  tone="surface"
                  label="Warehouse"
                  value={warehouse}
                  options={whOptions}
                  onChange={(v) => {
                    setWarehouse(v)
                    setPage(1)
                  }}
                />
                <FilterPill
                  tone="surface"
                  label={typeFilter === 'All types' ? 'Filters' : undefined}
                  value={typeFilter === 'All types' ? undefined : typeFilter}
                  options={typeFilters}
                  onChange={(v) => {
                    setTypeFilter(v)
                    setPage(1)
                  }}
                  icon={icons.filters}
                  align="right"
                />
                <div className="flex shrink-0 items-center gap-1 rounded-full bg-surface p-1">
                  <button
                    type="button"
                    aria-label="List view"
                    onClick={() => setLayoutMode('list')}
                    className={`relative flex size-10 items-center justify-center rounded-full transition-colors ${
                      layoutMode === 'list' ? 'bg-inverse' : 'hover:bg-canvas'
                    }`}
                  >
                    <img
                      src={invIcons.invViewList}
                      alt=""
                      className={`size-10 ${layoutMode === 'grid' ? 'invert opacity-70' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label="Grid view"
                    onClick={() => setLayoutMode('grid')}
                    className={`relative flex size-10 items-center justify-center rounded-full transition-colors ${
                      layoutMode === 'grid' ? 'bg-inverse' : 'hover:bg-canvas'
                    }`}
                  >
                    <img
                      src={invIcons.invViewGrid}
                      alt=""
                      className={`size-10 ${layoutMode === 'grid' ? 'brightness-0 invert' : ''}`}
                    />
                  </button>
                </div>
              </FilterBar>
            </div>

            {layoutMode === 'list' ? (
              <div className="flex flex-col overflow-hidden rounded-3xl bg-surface px-3 py-4 sm:px-6">
                {/* Wide table scrolls sideways on small screens instead of squashing columns. */}
                <div className="overflow-x-auto">
                <div className="min-w-[1260px] xl:min-w-[1080px]">
                <div className="flex items-center">
                  <div className="flex h-12 w-14 shrink-0 items-center justify-center">
                    <TableCheckbox
                      checked={allOnPageSelected}
                      indeterminate={!allOnPageSelected && someOnPageSelected}
                      onChange={toggleSelectAll}
                      label="Select all on page"
                    />
                  </div>
                  <HeaderCell onSort={() => toggleSort('name')} sortDir={sortKey === 'name' ? sortDir : null}>
                    Product
                  </HeaderCell>
                  <HeaderCell w={160} onSort={() => toggleSort('category')} sortDir={sortKey === 'category' ? sortDir : null} filter>
                    Category
                  </HeaderCell>
                  <HeaderCell w={192} onSort={() => toggleSort('warehouse')} sortDir={sortKey === 'warehouse' ? sortDir : null} filter>
                    Warehouse
                  </HeaderCell>
                  <HeaderCell w={192} onSort={() => toggleSort('onHand')} sortDir={sortKey === 'onHand' ? sortDir : null}>
                    On hand
                  </HeaderCell>
                  <HeaderCell w={136} right onSort={() => toggleSort('unitCost')} sortDir={sortKey === 'unitCost' ? sortDir : null}>
                    Unit cost
                  </HeaderCell>
                  <HeaderCell w={176} onSort={() => toggleSort('status')} sortDir={sortKey === 'status' ? sortDir : null} filter>
                    Status
                  </HeaderCell>
                  <div className="h-12 w-16 shrink-0" />
                </div>

                <div className="flex flex-col">
                  <AnimatePresence initial={false} mode="popLayout">
                    {pageRows.map((p, idx) => {
                      const st = inventoryStatusOf(p)
                      const isSel = selected.has(p.id)
                      const isJustPublished = p.id === lastPublishedId
                      return (
                        <motion.div
                          key={p.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -12, transition: { duration: 0.16 } }}
                          transition={{ ...springSoft, delay: idx * 0.025 }}
                          whileHover="hover"
                          onClick={() => setQuickId(p.id)}
                          className={`group relative flex cursor-pointer border-b-2 border-line-subtle transition-colors ${
                            isJustPublished
                              ? 'bg-brand-subtle/60'
                              : isSel
                                ? 'bg-canvas/80'
                                : ''
                          }`}
                        >
                          <span className="pointer-events-none absolute inset-x-0 inset-y-1 rounded-2xl bg-canvas opacity-0 transition-opacity duration-200 group-hover:opacity-60" />
                          <div className="relative flex h-[72px] w-14 shrink-0 items-center justify-center">
                            <TableCheckbox
                              checked={isSel}
                              onChange={() => toggleRow(p.id)}
                              label={`Select ${p.name}`}
                            />
                          </div>
                          <Cell className="relative">
                            <ProductCell name={p.name} meta={p.sku} image={p.image} />
                            {p.status === 'draft' && <Tag tone="warn">Draft</Tag>}
                          </Cell>
                          <Cell w={160} className="relative">
                            <span className="truncate t-md text-ink-2">{p.category}</span>
                          </Cell>
                          <Cell w={192} className="relative">
                            <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
                              <span className="truncate t-md text-ink">{p.warehouse} Warehouse</span>
                              <span className="t-sm text-ink-3">Zone {p.bin}</span>
                            </div>
                          </Cell>
                          <Cell w={192} className="relative">
                            <StockBar p={p} status={st} />
                          </Cell>
                          <Cell w={136} right className="relative">
                            <span className="t-md font-medium text-ink tabular">{unitCost(p.unitCost)}</span>
                          </Cell>
                          <Cell w={176} className="relative">
                            <StatusBadge status={st} />
                          </Cell>
                          <div className="relative flex h-[72px] w-16 shrink-0 items-center justify-center">
                            <motion.button
                              type="button"
                              aria-label={`Quick view ${p.name}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                setQuickId(p.id)
                              }}
                              variants={{ hover: { y: 2 } }}
                              whileTap={{ scale: 0.9 }}
                              transition={spring}
                              className="size-8 rounded-full"
                            >
                              <img src={invIcons.invRowChevron} alt="" className="size-8" />
                            </motion.button>
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>

                  {pageRows.length === 0 && (
                    <div className="flex w-full items-center justify-center py-12">
                      <EmptyState
                        icon={icons.emptyBox}
                        title="No matching products"
                        text="Try clearing your search or adjusting the category and warehouse filters."
                        actions={
                          <Button
                            variant="soft"
                            onClick={() => {
                              setQuery('')
                              setCategory('All categories')
                              setWarehouse('All')
                              setTypeFilter('All types')
                              setTab('all')
                            }}
                          >
                            Reset filters
                          </Button>
                        }
                      />
                    </div>
                  )}
                </div>

                </div>
                </div>

                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={scaledTotal}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            ) : pageRows.length === 0 ? (
              <div className="flex w-full items-center justify-center rounded-3xl bg-surface py-12">
                <EmptyState
                  icon={icons.emptyBox}
                  title="No matching products"
                  text="Try clearing your search or adjusting the category and warehouse filters."
                  actions={
                    <Button
                      variant="soft"
                      onClick={() => {
                        setQuery('')
                        setCategory('All categories')
                        setWarehouse('All')
                        setTypeFilter('All types')
                        setTab('all')
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pageRows.map((p) => {
                    const st = inventoryStatusOf(p)
                    return (
                      <motion.button
                        key={p.id}
                        type="button"
                        layout
                        onClick={() => setQuickId(p.id)}
                        whileHover={{ y: -2 }}
                        transition={springSoft}
                        className="flex flex-col gap-4 rounded-3xl bg-surface p-5 text-left transition-shadow hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-canvas">
                            {p.image ? (
                              <img src={p.image} alt="" className="size-full object-cover" />
                            ) : (
                              <img src={icons.productBox} alt="" className="size-5" />
                            )}
                          </div>
                          <StatusBadge status={st} />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="truncate t-lg font-medium text-ink">{p.name}</span>
                          <span className="t-code text-ink-3">{p.sku} · {p.category}</span>
                        </div>
                        <StockBar p={p} status={st} unit={p.unit} />
                        <div className="flex items-center justify-between pt-1">
                          <span className="t-sm text-ink-3">{p.warehouse} · {p.bin}</span>
                          <span className="t-md font-medium text-ink tabular">{formatIdr(p.unitCost)}</span>
                        </div>
                      </motion.button>
                    )
                  })}
                </div>
                <div className="rounded-3xl bg-surface p-3">
                  <Pagination
                    page={safePage}
                    totalPages={totalPages}
                    totalItems={filtered.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={springSnappy}
            className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-inverse py-2 pr-2 pl-5 text-white shadow-lg"
          >
            <span className="mr-2 t-md font-medium whitespace-nowrap tabular">
              {selected.size} selected
            </span>
            <button
              type="button"
              onClick={() => openAdjust([...selected][0])}
              className="rounded-full bg-white/15 px-3.5 py-1.5 t-sm font-medium transition-colors hover:bg-white/25"
            >
              Adjust
            </button>
            <button
              type="button"
              onClick={() => navigate(`/inventory/${[...selected][0]}?tab=stock&transfer=1`)}
              className="rounded-full bg-white/15 px-3.5 py-1.5 t-sm font-medium transition-colors hover:bg-white/25"
            >
              Transfer
            </button>
            <button
              type="button"
              onClick={handleArchiveSelected}
              className="rounded-full bg-err px-3.5 py-1.5 t-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="ml-1 flex size-8 items-center justify-center rounded-full bg-white/10 text-sm hover:bg-white/20"
              aria-label="Clear selection"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ProductQuickDrawer
        product={quickProduct}
        onClose={() => setQuickId(null)}
        onAdjust={(id) => openAdjust(id)}
      />

      <DemoSwitcher view={view} onChange={setView} layoutId="inv-demo-pill" />
    </>
  )
}
