import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { KpiValue } from '../../components/ui/KpiValue'
import { CountPill, FilterPill, SearchBar, TabPills } from '../../components/ui/Pills'
import { SegmentedBar } from '../../components/ui/Stock'
import { HeaderCell, Pagination, TableCheckbox } from '../../components/ui/Table'
import { supplierStatusMeta, type SupplierRecord, type SupplierStatus } from '../../data/suppliers'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, spring, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { supIcons } from '../../lib/supplierAssets'
import { useStore } from '../../state/store'
import { AddSupplierDrawer } from './AddSupplierDrawer'

type TabId = 'all' | 'preferred' | 'active' | 'on_hold' | 'blocked'
type SortKey = 'spend' | 'onTime' | 'leadTime' | 'rating'

const sortOptions = ['Spend', 'On-time', 'Lead time', 'Rating'] as const
type SortLabel = (typeof sortOptions)[number]

const sortMap: Record<SortLabel, SortKey> = {
  Spend: 'spend',
  'On-time': 'onTime',
  'Lead time': 'leadTime',
  Rating: 'rating',
}

function statusIconFor(status: SupplierStatus) {
  if (status === 'preferred') return supIcons.statusPreferred
  if (status === 'active') return supIcons.statusActive
  if (status === 'on_hold') return supIcons.statusOnHold
  return supIcons.statusBlocked
}

export function Suppliers() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { suppliers, purchaseOrders, lastPublishedId, clearLastPublished, showToast } = useStore()

  const stateParam = (searchParams.get('state') as DemoView | null) ?? 'default'
  const view: DemoView = ['default', 'empty', 'error'].includes(stateParam) ? stateParam : 'default'

  const [tab, setTab] = useState<TabId>('all')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [cityFilter, setCityFilter] = useState('All')
  const [sortLabel, setSortLabel] = useState<SortLabel>('Spend')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const pageSize = 8

  useEffect(() => {
    if (!lastPublishedId) return
    const t = window.setTimeout(() => clearLastPublished(), 3200)
    return () => window.clearTimeout(t)
  }, [lastPublishedId, clearLastPublished])

  function setDemoState(next: DemoView) {
    setBannerDismissed(false)
    if (next === 'default') searchParams.delete('state')
    else searchParams.set('state', next)
    setSearchParams(searchParams, { replace: true })
  }

  const extraCount = Math.max(0, suppliers.length - 10)
  const counts = {
    all: 42 + extraCount,
    preferred: 12 + suppliers.filter((s) => s.status === 'preferred').length - 3,
    active: 26 + suppliers.filter((s) => s.status === 'active').length - 5,
    on_hold: 3 + suppliers.filter((s) => s.status === 'on_hold').length - 1,
    blocked: 1 + suppliers.filter((s) => s.status === 'blocked').length - 1,
  }

  const tabs = [
    { key: 'all' as const, label: 'All', count: counts.all },
    { key: 'preferred' as const, label: 'Preferred', count: counts.preferred },
    { key: 'active' as const, label: 'Active', count: counts.active },
    { key: 'on_hold' as const, label: 'On hold', count: counts.on_hold },
    { key: 'blocked' as const, label: 'Blocked', count: counts.blocked },
  ]

  const categoryOptions = useMemo(
    () => ['All', ...Array.from(new Set(suppliers.map((s) => s.category)))],
    [suppliers],
  )
  const cityOptions = useMemo(
    () => ['All', ...Array.from(new Set(suppliers.map((s) => s.city)))],
    [suppliers],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = suppliers.filter((s) => {
      if (tab !== 'all' && s.status !== tab) return false
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false
      if (cityFilter !== 'All' && s.city !== cityFilter) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.contactName.toLowerCase().includes(q)
      )
    })

    const key = sortMap[sortLabel]
    return [...list].sort((a, b) => {
      const av =
        key === 'spend' ? a.spendYtd : key === 'onTime' ? a.onTimePct : key === 'leadTime' ? a.leadTimeDays : a.rating
      const bv =
        key === 'spend' ? b.spendYtd : key === 'onTime' ? b.onTimePct : key === 'leadTime' ? b.leadTimeDays : b.rating
      return sortDir === 'asc' ? av - bv : bv - av
    })
  }, [suppliers, tab, categoryFilter, cityFilter, query, sortLabel, sortDir])

  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const openOrdersTotal = 39 + Math.max(0, purchaseOrders.length - 18)

  function toggleSort(nextLabel: SortLabel) {
    if (sortLabel === nextLabel) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortLabel(nextLabel)
      setSortDir(nextLabel === 'Lead time' ? 'asc' : 'desc')
    }
    setPage(1)
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    if (pageItems.length > 0 && pageItems.every((s) => selectedIds.has(s.id))) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(pageItems.map((s) => s.id)))
    }
  }

  return (
    <>
      <PageHeader
        section="Suppliers"
        sectionIcon={supIcons.sectionIcon}
        title="Suppliers"
        description={
          view === 'empty'
            ? 'No suppliers yet'
            : `${counts.all} suppliers · ${openOrdersTotal} open purchase orders`
        }
        actions={
          <>
            <HeaderAction>
              <Button
 variant="surface"
 size="L"

 icon={view === 'empty' ? icons.exportDisabled : poIcons.exportIcon}
 disabled={view === 'empty'}
 onClick={() => showToast({ message: 'Supplier CSV import ready — 42 records synced' })}
              >
                {view === 'empty' ? 'Import CSV' : 'Import'}
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => setDrawerOpen(true)}
              >
                Add supplier
              </Button>
            </HeaderAction>
          </>
        }
      />

      {view === 'error' && !bannerDismissed && (
        <AlertBanner
          title="Couldn’t load suppliers"
          text="The server didn’t respond in time. Your data is safe — try again in a moment."
          action={
            <Button variant="surface" size="M" onClick={() => setDemoState('default')}>
              Status page
            </Button>
          }
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      {view !== 'empty' && (
        <div className="flex justify-start overflow-x-auto">
          <TabPills
            tabs={tabs}
            value={tab}
            onChange={(t) => {
              setTab(t)
              setPage(1)
            }}
          />
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {view === 'empty' ? (
          <motion.div
            key="sup-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={supIcons.buildings}
              title="Add your first supplier"
              text="Suppliers are used for purchase orders, reorder suggestions and lead-time forecasts."
              actions={
                <>
                  <Button
 variant="soft"
 size="L"

 onClick={() => {
                      setDemoState('default')
                      showToast({ message: '42 suppliers imported from CSV' })
                    }}
                  >
                    Import CSV
                  </Button>
                  <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => setDrawerOpen(true)}
                  >
                    Add supplier
                  </Button>
                </>
              }
            />
          </motion.div>
        ) : view === 'error' ? (
          <motion.div
            key="sup-error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={icons.emptyBox}
              title="Couldn’t load suppliers"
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
            key="sup-default"
            variants={stagger(0.06, 0.03)}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* KPI Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: 'On-time delivery',
                  sub: 'Last 90 days',
                  val: '91',
                  unit: '%',
                  trend: 'up' as const,
                  pct: 91,
                  tone: 'ok' as const,
                  foot: '+2 pts vs last quarter',
                  footCls: 'text-ink-3',
                  aria: 'Filter preferred suppliers',
                  onClick: () => setTab('preferred'),
                },
                {
                  title: 'Average lead time',
                  sub: 'Order → received',
                  val: '5.2',
                  unit: 'd',
                  trend: 'down' as const,
                  pct: 52,
                  tone: 'purple' as const,
                  foot: '-0.6 days vs last quarter',
                  footCls: 'text-ink-3',
                  aria: 'Sort by lead time',
                  onClick: () => toggleSort('Lead time'),
                },
                {
                  title: 'Open PO value',
                  sub: `${openOrdersTotal} open orders`,
                  val: '284',
                  unit: 'M',
                  pct: 60,
                  tone: 'info' as const,
                  foot: 'IDR · 6 POs due this week',
                  footCls: 'text-ink-3',
                  aria: 'View open purchase orders',
                  onClick: () => navigate('/purchase-orders'),
                },
                {
                  title: 'At risk',
                  sub: 'Late or low score',
                  val: '4',
                  trend: 'down' as const,
                  pct: 12,
                  tone: 'err' as const,
                  foot: '2 late POs · 1 on hold',
                  footCls: 'text-err-text',
                  aria: 'Filter on-hold suppliers',
                  onClick: () => setTab('on_hold'),
                },
              ].map((k, idx) => (
                <motion.div
                  key={k.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ ...springSoft, delay: idx * 0.05 }}
                  onClick={k.onClick}
                  className="group flex cursor-pointer rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                >
                  <Card className="w-full">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="t-xl text-ink">{k.title}</h2>
                        <p className="mt-1 t-sm text-ink-3">{k.sub}</p>
                      </div>
                      <motion.button
                        type="button"
                        aria-label={k.aria}
                        onClick={(e) => {
                          e.stopPropagation()
                          k.onClick()
                        }}
                        whileHover={{ scale: 1.08, rotate: 45 }}
                        whileTap={{ scale: 0.92 }}
                        transition={spring}
                        className="flex size-8 items-center justify-center rounded-full bg-canvas transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#eefac0]"
                      >
                        <img src={icons.arrowRightUp} alt="" className="size-4" />
                      </motion.button>
                    </div>
                    <KpiValue value={k.val} unit={k.unit} trend={k.trend} animateCount />
                    <SegmentedBar pct={k.pct} segments={40} tone={k.tone} />
                    <p className={`t-sm ${k.footCls}`}>{k.foot}</p>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Toolbar */}
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
              <CountPill
                number={String(tab === 'all' && !query && categoryFilter === 'All' && cityFilter === 'All' ? counts.all : filtered.length)}
                unit="Suppliers"
              />
              <SearchBar
                value={query}
                onChange={(v) => {
                  setQuery(v)
                  setPage(1)
                }}
                placeholder="Search supplier, category or city…"
                tone="surface"
              />
              <FilterPill
                label="Category"
                value={categoryFilter}
                options={categoryOptions}
                onChange={(v) => {
                  setCategoryFilter(v)
                  setPage(1)
                }}
              />
              <FilterPill
                label="City"
                value={cityFilter}
                options={cityOptions}
                onChange={(v) => {
                  setCityFilter(v)
                  setPage(1)
                }}
              />
              <FilterPill
                label="Sort"
                value={sortLabel}
                options={sortOptions}
                onChange={(v) => toggleSort(v)}
                align="right"
              />
            </motion.div>

            {/* Table */}
            <motion.div variants={fadeUp} className="overflow-hidden rounded-3xl bg-surface px-6 py-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1020px] border-collapse">
                  <thead>
                    <tr className="h-12 text-left">
                      <th className="w-14 text-center">
                        <TableCheckbox
                          checked={pageItems.length > 0 && pageItems.every((s) => selectedIds.has(s.id))}
                          indeterminate={
                            pageItems.some((s) => selectedIds.has(s.id)) &&
                            !pageItems.every((s) => selectedIds.has(s.id))
                          }
                          onChange={toggleSelectAll}
                          label="Select all suppliers"
                        />
                      </th>
                      <th>
                        <HeaderCell filter={false} onSort={() => toggleSort('Spend')}>
                          Supplier
                        </HeaderCell>
                      </th>
                      <th className="w-[112px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('Lead time')}>
                          Lead time
                        </HeaderCell>
                      </th>
                      <th className="w-[176px]">
                        <HeaderCell filter={false} onSort={() => toggleSort('On-time')}>
                          On-time
                        </HeaderCell>
                      </th>
                      <th className="w-[104px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('Spend')}>
                          Open POs
                        </HeaderCell>
                      </th>
                      <th className="w-[136px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('Spend')}>
                          Spend YTD
                        </HeaderCell>
                      </th>
                      <th className="w-[96px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('Rating')}>
                          Rating
                        </HeaderCell>
                      </th>
                      <th className="w-[152px]">
                        <HeaderCell filter onSort={() => setTab('all')}>
                          Status
                        </HeaderCell>
                      </th>
                      <th className="w-16" />
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center t-md text-ink-3">
                          No suppliers match your filters.
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((s, idx) => (
                        <SupplierRow
                          key={s.id}
                          index={idx}
                          supplier={s}
                          checked={selectedIds.has(s.id)}
                          highlighted={s.id === lastPublishedId}
                          onCheck={() => toggleSelect(s.id)}
                          onOpen={() => navigate(`/suppliers/${s.id}`)}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 pb-1">
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={
                    tab === 'all' && !query && categoryFilter === 'All' && cityFilter === 'All'
                      ? counts.all
                      : filtered.length
                  }
                  pageSize={pageSize}
                  unitLabel="suppliers"
                  onPageChange={setPage}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DemoSwitcher view={view} onChange={setDemoState} layoutId="sup-demo" />

      <AddSupplierDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreated={(id) => navigate(`/suppliers/${id}`)}
      />
    </>
  )
}

function SupplierRow({
  index,
  supplier,
  checked,
  highlighted,
  onCheck,
  onOpen,
}: {
  index: number
  supplier: SupplierRecord
  checked: boolean
  highlighted: boolean
  onCheck: () => void
  onOpen: () => void
}) {
  const stMeta = supplierStatusMeta[supplier.status]
  const barTone =
    supplier.onTimePct >= 90 ? 'bg-ok' : supplier.onTimePct >= 75 ? 'bg-warn' : 'bg-err'

  return (
    <motion.tr
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ ...springSoft, delay: index * 0.025 }}
      onClick={onOpen}
      className={`group h-[72px] cursor-pointer border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/70 ${
        highlighted ? 'bg-brand-subtle/40' : ''
      }`}
    >
      <td className="text-center" onClick={(e) => e.stopPropagation()}>
        <TableCheckbox checked={checked} onChange={onCheck} label={`Select ${supplier.name}`} />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-full ${
              supplier.status === 'preferred' ? 'bg-brand-subtle' : 'bg-canvas'
            }`}
          >
            <img src={supIcons.buildings} alt="" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate t-md font-medium text-ink">{supplier.name}</p>
            <p className="truncate t-sm text-ink-3">
              {supplier.category} · {supplier.city}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 text-right t-md font-medium text-ink tabular">{supplier.leadTimeDays} days</td>
      <td className="px-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-1">
            <span className="t-md font-medium text-ink tabular">{supplier.onTimePct}%</span>
            <span className="t-sm text-ink-3">on time</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
            <motion.div
              className={`h-full rounded-full ${barTone}`}
              initial={{ width: 0 }}
              animate={{ width: `${supplier.onTimePct}%` }}
              transition={{ duration: 0.7, delay: 0.08 + index * 0.03, ease: easeSoft }}
            />
          </div>
        </div>
      </td>
      <td className="px-4 text-right t-md font-medium text-ink tabular">{supplier.openPos}</td>
      <td className="px-4 text-right t-md font-medium text-ink tabular">{supplier.spendLabel}</td>
      <td className="px-4 text-right t-md font-medium text-ink tabular">
        <span className="inline-flex items-center justify-end gap-1.5">
          <img src={supIcons.starFull} alt="" className="size-3.5" />
          <span>{supplier.rating.toFixed(1)}</span>
        </span>
      </td>
      <td className="px-4">
        <div className="flex items-center gap-2">
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${stMeta.bg}`}>
            <img src={statusIconFor(supplier.status)} alt="" className="size-4" />
          </span>
          <span className="t-md text-ink whitespace-nowrap">{stMeta.label}</span>
        </div>
      </td>
      <td className="px-3 text-center">
        <motion.button
          type="button"
          aria-label={`Open ${supplier.name}`}
          whileHover={{ y: 2 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={(e) => {
            e.stopPropagation()
            onOpen()
          }}
          className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
        >
          <img src={icons.chevronDown} alt="" className="size-4" />
        </motion.button>
      </td>
    </motion.tr>
  )
}
