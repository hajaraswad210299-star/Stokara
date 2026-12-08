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
import { formatCompactIdr } from '../../data/inventory'
import { calcPoTotal, type POStatus, type PurchaseOrderRecord } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, spring, springSnappy, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { useStore } from '../../state/store'
import { ApprovePOModal } from './ApprovePOModal'
import { ReceiveGoodsDrawer } from './ReceiveGoodsDrawer'
import { RejectPOModal } from './RejectPOModal'

type TabId = 'all' | 'draft' | 'awaiting_approval' | 'approved' | 'partially_received' | 'received'
type SortKey = 'ref' | 'items' | 'total' | 'expected'

const exportFormats = ['CSV', 'XLSX', 'PDF'] as const
const expectedRanges = ['This month', 'This week', 'Any'] as const

export function poStatusMeta(status: POStatus) {
  switch (status) {
    case 'partially_received':
      return { label: 'Partially received', icon: poIcons.importPurple, iconBg: 'bg-chart-1' }
    case 'awaiting_approval':
      return { label: 'Awaiting approval', icon: poIcons.boxWarn, iconBg: 'bg-warn-bg' }
    case 'approved':
      return { label: 'Sent', icon: poIcons.deliveryBlue, iconBg: 'bg-info-bg' }
    case 'draft':
      return { label: 'Draft', icon: poIcons.fileTextGray, iconBg: 'bg-canvas' }
    case 'received':
      return { label: 'Received', icon: poIcons.checkLimeBadge, iconBg: 'bg-brand' }
    case 'rejected':
      return { label: 'Rejected', icon: poIcons.closeErr, iconBg: 'bg-err-bg' }
    case 'cancelled':
      return { label: 'Cancelled', icon: poIcons.closeErr, iconBg: 'bg-err-bg' }
  }
}

export function PurchaseOrders() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { purchaseOrders, lastPublishedId, clearLastPublished, showToast } = useStore()

  const stateParam = (searchParams.get('state') as DemoView | null) ?? 'default'
  const view: DemoView = ['default', 'empty', 'error'].includes(stateParam) ? stateParam : 'default'
  const initialTab = (searchParams.get('tab') as TabId | null) ?? 'all'

  const [tab, setTab] = useState<TabId>(initialTab)
  const [query, setQuery] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('All')
  const [shipToFilter, setShipToFilter] = useState('All')
  const [expectedFilter, setExpectedFilter] = useState<(typeof expectedRanges)[number]>('This month')
  const [exportFmt, setExportFmt] = useState<(typeof exportFormats)[number]>('CSV')
  const [sortBy, setSortBy] = useState<SortKey>('ref')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const [approveTarget, setApproveTarget] = useState<PurchaseOrderRecord | null>(null)
  const [rejectTarget, setRejectTarget] = useState<PurchaseOrderRecord | null>(null)
  const [receiveTarget, setReceiveTarget] = useState<PurchaseOrderRecord | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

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

  const awaitingSeedDelta = purchaseOrders.filter((p) => p.status === 'awaiting_approval').length - 3
  const draftDelta = purchaseOrders.filter((p) => p.status === 'draft').length - 2
  const sentDelta = purchaseOrders.filter((p) => p.status === 'approved').length - 4
  const partialDelta = purchaseOrders.filter((p) => p.status === 'partially_received').length - 3
  const receivedDelta = purchaseOrders.filter((p) => p.status === 'received').length - 4
  const openDelta =
    purchaseOrders.filter((p) => !['received', 'rejected', 'cancelled'].includes(p.status)).length - 12

  const displayCounts = {
    all: Math.max(0, 39 + openDelta),
    draft: Math.max(0, 4 + draftDelta),
    awaiting: Math.max(0, 5 + awaitingSeedDelta),
    sent: Math.max(0, 14 + sentDelta),
    partial: Math.max(0, 8 + partialDelta),
    received: Math.max(0, 212 + receivedDelta),
  }

  const tabs = [
    { key: 'all' as const, label: 'All open', count: displayCounts.all },
    { key: 'draft' as const, label: 'Draft', count: displayCounts.draft },
    { key: 'awaiting_approval' as const, label: 'Awaiting approval', count: displayCounts.awaiting },
    { key: 'approved' as const, label: 'Sent', count: displayCounts.sent },
    { key: 'partially_received' as const, label: 'Partially received', count: displayCounts.partial },
    { key: 'received' as const, label: 'Received', count: displayCounts.received },
  ]

  const supplierOptions = useMemo(
    () => ['All', ...Array.from(new Set(purchaseOrders.map((p) => p.supplierName)))],
    [purchaseOrders],
  )
  const warehouseOptions = useMemo(
    () => ['All', ...Array.from(new Set(purchaseOrders.map((p) => p.shipToWarehouse)))],
    [purchaseOrders],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = purchaseOrders.filter((po) => {
      if (tab === 'all') {
        if (po.status === 'received' && po.id !== lastPublishedId) return false
      } else if (po.status !== tab) {
        return false
      }
      if (supplierFilter !== 'All' && po.supplierName !== supplierFilter) return false
      if (shipToFilter !== 'All' && po.shipToWarehouse !== shipToFilter) return false
      if (expectedFilter === 'This week' && po.expectedSub === 'rejected') return false
      if (!q) return true
      return (
        po.ref.toLowerCase().includes(q) ||
        po.supplierName.toLowerCase().includes(q) ||
        po.shipToWarehouse.toLowerCase().includes(q) ||
        po.lines.some((l) => l.name.toLowerCase().includes(q) || l.sku.toLowerCase().includes(q))
      )
    })

    if (!q && sortBy === 'ref' && sortDir === 'desc') return list
    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'items') cmp = a.itemsCountDisplay - b.itemsCountDisplay
      else if (sortBy === 'total') cmp = calcPoTotal(a) - calcPoTotal(b)
      else if (sortBy === 'expected') cmp = a.expectedDate.localeCompare(b.expectedDate)
      else cmp = a.ref.localeCompare(b.ref)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [purchaseOrders, tab, supplierFilter, shipToFilter, expectedFilter, query, sortBy, sortDir, lastPublishedId])

  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))

  function toggleSort(key: SortKey) {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(key)
      setSortDir('desc')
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
    if (pageItems.length > 0 && pageItems.every((p) => selectedIds.has(p.id))) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(pageItems.map((p) => p.id)))
    }
  }

  return (
    <>
      <PageHeader
        section="Purchase Orders"
        sectionIcon={poIcons.sectionIcon}
        title="Purchase Orders"
        description={
          view === 'empty'
            ? 'No purchase orders yet'
            : `${displayCounts.all} open orders · IDR 284M committed`
        }
        actions={
          <>
            {view !== 'empty' && (
              <HeaderAction>
                <Button
 variant="surface"
 size="L"

 icon={poIcons.reorderIcon}
 onClick={() => navigate('/analytics')}
                >
                  Reorder suggestions
                </Button>
              </HeaderAction>
            )}
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => navigate('/purchase-orders/new')}
              >
                New purchase order
              </Button>
            </HeaderAction>
          </>
        }
      />

      {view === 'error' && !bannerDismissed && (
        <AlertBanner
          title="Couldn’t load purchase orders"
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
            onChange={(next) => {
              setTab(next)
              setPage(1)
            }}
          />
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {view === 'empty' ? (
          <motion.div
            key="po-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={poIcons.sectionIcon}
              title="No purchase orders yet"
              text="Create a PO manually or start from reorder suggestions — 14 products are below their reorder point."
              actions={
                <>
                  <Button
 variant="soft"
 size="L"

 icon={poIcons.reorderIcon}
 onClick={() => navigate('/analytics')}
                  >
                    View suggestions
                  </Button>
                  <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => navigate('/purchase-orders/new')}
                  >
                    New purchase order
                  </Button>
                </>
              }
            />
          </motion.div>
        ) : view === 'error' ? (
          <motion.div
            key="po-error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={icons.emptyBox}
              title="Couldn’t load purchase orders"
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
            key="po-default"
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
                  title: 'Open value',
                  sub: `${displayCounts.all} open orders`,
                  val: '284',
                  unit: 'M',
                  trend: 'up' as const,
                  pct: 62,
                  tone: 'purple' as const,
                  foot: 'IDR · +12% vs last month',
                  footCls: 'text-ink-3',
                  aria: 'Sort by order value',
                  onClick: () => toggleSort('total'),
                },
                {
                  title: 'Awaiting approval',
                  sub: 'Needs your review',
                  val: String(displayCounts.awaiting),
                  pct: 35,
                  tone: 'warn' as const,
                  foot: 'IDR 38.6M · oldest 2 days',
                  footCls: 'text-ink-3',
                  aria: 'Filter awaiting approval',
                  onClick: () => setTab('awaiting_approval'),
                },
                {
                  title: 'Due this week',
                  sub: 'Expected at docks',
                  val: '6',
                  pct: 32,
                  tone: 'info' as const,
                  foot: 'Next: PO-2207 on 24 Oct',
                  footCls: 'text-ink-3',
                  aria: 'Open PO-2207',
                  onClick: () => navigate('/purchase-orders/po-2207'),
                },
                {
                  title: 'Late',
                  sub: 'Past expected date',
                  val: '2',
                  trend: 'down' as const,
                  pct: 10,
                  tone: 'err' as const,
                  foot: 'CV Prima · PT Energi Forklift',
                  footCls: 'text-err-text',
                  aria: 'Open PO-2198',
                  onClick: () => navigate('/purchase-orders/po-2198'),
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
                number={String(tab === 'all' && !query && supplierFilter === 'All' && shipToFilter === 'All' ? displayCounts.all : filtered.length)}
                unit="Orders"
              />
              <SearchBar
                value={query}
                onChange={(v) => {
                  setQuery(v)
                  setPage(1)
                }}
                placeholder="Search PO number, supplier or SKU…"
                tone="surface"
              />
              <FilterPill
                label="Supplier"
                value={supplierFilter}
                options={supplierOptions}
                menuMaxHeightClass="max-h-52"
                onChange={(v) => {
                  setSupplierFilter(v)
                  setPage(1)
                }}
              />
              <FilterPill
                label="Ship to"
                value={shipToFilter}
                options={warehouseOptions}
                onChange={(v) => {
                  setShipToFilter(v)
                  setPage(1)
                }}
              />
              <FilterPill
                label="Expected"
                value={expectedFilter}
                options={expectedRanges}
                onChange={(v) => {
                  setExpectedFilter(v)
                  setPage(1)
                }}
                icon={icons.calendar}
              />
              <FilterPill
                label="Export"
                value={exportFmt}
                options={exportFormats}
                onChange={(fmt) => {
                  setExportFmt(fmt)
                  showToast({ message: `purchase-orders.${fmt.toLowerCase()} exported` })
                }}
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
                          checked={pageItems.length > 0 && pageItems.every((p) => selectedIds.has(p.id))}
                          indeterminate={
                            pageItems.some((p) => selectedIds.has(p.id)) &&
                            !pageItems.every((p) => selectedIds.has(p.id))
                          }
                          onChange={toggleSelectAll}
                          label="Select all purchase orders"
                        />
                      </th>
                      <th className="w-[144px]">
                        <HeaderCell filter={false} onSort={() => toggleSort('ref')}>
                          PO
                        </HeaderCell>
                      </th>
                      <th>
                        <HeaderCell filter onSort={() => toggleSort('ref')}>
                          Supplier
                        </HeaderCell>
                      </th>
                      <th className="w-[80px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('items')}>
                          Items
                        </HeaderCell>
                      </th>
                      <th className="w-[128px]">
                        <HeaderCell right filter={false} onSort={() => toggleSort('total')}>
                          Total
                        </HeaderCell>
                      </th>
                      <th className="w-[136px]">
                        <HeaderCell filter={false} onSort={() => toggleSort('expected')}>
                          Expected
                        </HeaderCell>
                      </th>
                      <th className="w-[168px]">
                        <HeaderCell filter={false}>Received</HeaderCell>
                      </th>
                      <th className="w-[200px]">
                        <HeaderCell sort={false} filter={false}>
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
                          No purchase orders match your filters.
                        </td>
                      </tr>
                    ) : (
                      pageItems.map((po, idx) => {
                        const st = poStatusMeta(po.status)
                        const recPct =
                          po.unitsOrderedDisplay > 0
                            ? Math.min(100, Math.round((po.unitsReceivedDisplay / po.unitsOrderedDisplay) * 100))
                            : 0
                        const recTone = recPct >= 100 ? 'bg-ok' : 'bg-warn'
                        const menuOpen = openMenuId === po.id

                        return (
                          <motion.tr
                            key={po.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...springSoft, delay: idx * 0.025 }}
                            onClick={() => {
                              setOpenMenuId(null)
                              navigate(`/purchase-orders/${po.id}`)
                            }}
                            className={`h-[72px] cursor-pointer border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/70 ${
                              po.id === lastPublishedId ? 'bg-brand-subtle/40' : ''
                            }`}
                          >
                            <td className="text-center" onClick={(e) => e.stopPropagation()}>
                              <TableCheckbox
                                checked={selectedIds.has(po.id)}
                                onChange={() => toggleSelect(po.id)}
                                label={`Select ${po.ref}`}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <p className="t-code font-medium text-ink">{po.ref}</p>
                              <p className="t-sm text-ink-3">{po.createdDate}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="truncate t-md font-medium text-ink">{po.supplierName}</p>
                              <p className="truncate t-sm text-ink-3">→ {po.shipToWarehouse} Warehouse</p>
                            </td>
                            <td className="px-4 text-right t-md font-medium text-ink tabular">
                              {po.itemsCountDisplay}
                            </td>
                            <td className="px-4 text-right t-md font-medium text-ink tabular">
                              IDR {formatCompactIdr(calcPoTotal(po))}
                            </td>
                            <td className="px-4 py-3">
                              <p className="t-md text-ink">{po.expectedDate}</p>
                              <p className={`t-sm ${po.late ? 'text-err-text' : 'text-ink-3'}`}>
                                {po.expectedSub}
                              </p>
                            </td>
                            <td className="px-4">
                              <div className="flex flex-col gap-1.5">
                                <div className="flex items-baseline gap-1 tabular">
                                  <span className="t-md font-medium text-ink">{po.unitsReceivedDisplay}</span>
                                  <span className="t-sm text-ink-3">/ {po.unitsOrderedDisplay} units</span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                                  {recPct > 0 && (
                                    <motion.div
                                      className={`h-full rounded-full ${recTone}`}
                                      initial={{ width: 0 }}
                                      animate={{ width: `${recPct}%` }}
                                      transition={{ duration: 0.7, delay: 0.08 + idx * 0.03, ease: easeSoft }}
                                    />
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4">
                              <div className="flex items-center gap-2">
                                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${st.iconBg}`}>
                                  <img src={st.icon} alt="" className="size-4" />
                                </span>
                                <span className="t-md text-ink whitespace-nowrap">{st.label}</span>
                              </div>
                            </td>
                            <td className="relative px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              {po.status === 'awaiting_approval' ? (
                                <motion.button
                                  type="button"
                                  aria-label={`Approve or review ${po.ref}`}
                                  whileHover={{ y: 2 }}
                                  whileTap={{ scale: 0.9 }}
                                  transition={spring}
                                  onClick={() => setApproveTarget(po)}
                                  className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
                                  title="Approve PO"
                                >
                                  <img src={icons.chevronDown} alt="" className="size-4" />
                                </motion.button>
                              ) : (
                                <motion.button
                                  type="button"
                                  aria-label={`Actions for ${po.ref}`}
                                  whileHover={{ y: 2 }}
                                  whileTap={{ scale: 0.9 }}
                                  transition={spring}
                                  onClick={() => setOpenMenuId(menuOpen ? null : po.id)}
                                  className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
                                >
                                  <img src={icons.chevronDown} alt="" className="size-4" />
                                </motion.button>
                              )}

                              <AnimatePresence>
                                {menuOpen && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                    transition={springSnappy}
                                    className="absolute top-14 right-3 z-20 w-44 rounded-2xl bg-surface p-1.5 text-left shadow-lg ring-1 ring-line"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        navigate(`/purchase-orders/${po.id}`)
                                      }}
                                      className="flex w-full items-center rounded-xl px-3 py-2 t-md text-ink hover:bg-canvas"
                                    >
                                      View PO detail
                                    </button>
                                    {(po.status === 'approved' || po.status === 'partially_received') && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null)
                                          setReceiveTarget(po)
                                        }}
                                        className="flex w-full items-center rounded-xl px-3 py-2 t-md text-ink hover:bg-canvas"
                                      >
                                        Receive goods
                                      </button>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </td>
                          </motion.tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 pb-1">
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={
                    tab === 'all' && !query && supplierFilter === 'All' && shipToFilter === 'All'
                      ? displayCounts.all
                      : filtered.length
                  }
                  pageSize={pageSize}
                  unitLabel="open orders"
                  onPageChange={setPage}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DemoSwitcher view={view} onChange={setDemoState} layoutId="po-demo" />

      <ApprovePOModal
        po={approveTarget}
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onOpenReject={(target) => setRejectTarget(target)}
      />

      <RejectPOModal
        po={rejectTarget}
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
      />

      <ReceiveGoodsDrawer
        key={receiveTarget?.id ?? 'none'}
        po={receiveTarget}
        open={Boolean(receiveTarget)}
        onClose={() => setReceiveTarget(null)}
      />
    </>
  )
}
