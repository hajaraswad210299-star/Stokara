import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { KpiValue } from '../../components/ui/KpiValue'
import { Card } from '../../components/ui/Card'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { CountPill, FilterPill, SearchBar, TabPills } from '../../components/ui/Pills'
import { SegmentedBar } from '../../components/ui/Stock'
import { Pagination, TableCheckbox } from '../../components/ui/Table'
import type { TransferRecord, TransferStatus } from '../../data/transfers'
import { icons } from '../../lib/assets'
import { invIcons } from '../../lib/inventoryAssets'
import { spring, springSnappy } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'
import { ReceiveTransferModal } from './ReceiveTransferModal'
import { TransferBoard } from './TransferBoard'
import { TransferStatusBadge } from './TransferStatusBadge'

type TabId = 'all' | 'draft' | 'picking' | 'in_transit' | 'receiving' | 'completed'
type SortKey = 'ref' | 'items' | 'units'

export function Transfers() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { transfers, warehouses, updateTransferStatus, showToast, lastPublishedId, clearLastPublished } = useStore()

  const stateParam = (searchParams.get('state') as DemoView | null) ?? 'default'
  const state: DemoView = ['default', 'empty', 'error'].includes(stateParam) ? stateParam : 'default'
  const viewMode = searchParams.get('view') === 'board' ? 'board' : 'list'

  const [tab, setTab] = useState<TabId>('all')
  const [query, setQuery] = useState('')
  const [fromFilter, setFromFilter] = useState('All')
  const [toFilter, setToFilter] = useState('All')
  const [assigneeFilter, setAssigneeFilter] = useState('Anyone')
  const [etaFilter, setEtaFilter] = useState<'This week' | 'Today' | 'Any time'>('This week')
  const [sortBy, setSortBy] = useState<SortKey>('ref')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [receiveTarget, setReceiveTarget] = useState<TransferRecord | null>(null)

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

  function setView(next: 'list' | 'board') {
    if (next === 'board') searchParams.set('view', 'board')
    else searchParams.delete('view')
    setSearchParams(searchParams, { replace: true })
  }

  const whOptions = useMemo(() => ['All', ...warehouses.map((w) => w.shortName)], [warehouses])
  const assignees = useMemo(
    () => ['Anyone', ...Array.from(new Set(transfers.map((t) => t.assigneeName)))],
    [transfers],
  )

  const counts = useMemo(() => {
    const open = transfers.filter((t) => t.status !== 'completed' && t.status !== 'cancelled').length
    return {
      all: open,
      draft: transfers.filter((t) => t.status === 'draft').length,
      picking: transfers.filter((t) => t.status === 'picking').length,
      in_transit: transfers.filter((t) => t.status === 'in_transit').length,
      receiving: transfers.filter((t) => t.status === 'receiving' || t.status === 'discrepancy').length,
      completed: transfers.filter((t) => t.status === 'completed').length,
    }
  }, [transfers])

  // Seed data holds a handful of transfers; the network-wide totals in Figma sit on top of them.
  const display = {
    all: counts.all + 29,
    draft: counts.draft + 5,
    picking: counts.picking + 6,
    in_transit: counts.in_transit + 9,
    receiving: counts.receiving + 2,
    completed: counts.completed + 126,
  }

  const tabs = [
    { key: 'all' as const, label: 'All open', count: display.all },
    { key: 'draft' as const, label: 'Draft', count: display.draft },
    { key: 'picking' as const, label: 'Picking', count: display.picking },
    { key: 'in_transit' as const, label: 'In transit', count: display.in_transit },
    { key: 'receiving' as const, label: 'Receiving', count: display.receiving },
    { key: 'completed' as const, label: 'Completed', count: display.completed },
  ]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = transfers.filter((t) => {
      if (viewMode === 'list') {
        if (tab === 'all' && t.status === 'completed') return false
        if (tab === 'draft' && t.status !== 'draft') return false
        if (tab === 'picking' && t.status !== 'picking') return false
        if (tab === 'in_transit' && t.status !== 'in_transit') return false
        if (tab === 'receiving' && t.status !== 'receiving' && t.status !== 'discrepancy') return false
        if (tab === 'completed' && t.status !== 'completed') return false
      }
      if (fromFilter !== 'All' && t.fromWarehouse !== fromFilter) return false
      if (toFilter !== 'All' && t.toWarehouse !== toFilter) return false
      if (viewMode === 'list' && etaFilter === 'Today' && !t.eta.startsWith('22 Oct')) return false
      if (viewMode === 'board' && assigneeFilter !== 'Anyone' && t.assigneeName !== assigneeFilter) return false
      if (!q) return true
      return `${t.ref} ${t.fromWarehouse} ${t.toWarehouse} ${t.carrier} ${t.createdBy} ${t.lines
        .map((l) => `${l.sku} ${l.name}`)
        .join(' ')}`
        .toLowerCase()
        .includes(q)
    })

    return [...base].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'items') cmp = a.itemsCount - b.itemsCount
      else if (sortBy === 'units') cmp = a.unitsCount - b.unitsCount
      else cmp = a.ref.localeCompare(b.ref)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [transfers, viewMode, tab, fromFilter, toFilter, etaFilter, assigneeFilter, query, sortBy, sortDir])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page])

  const delayedTransfers = transfers.filter((t) => t.delayed && t.status === 'in_transit')
  const inTransitUnits = transfers
    .filter((t) => t.status === 'in_transit')
    .reduce((sum, t) => sum + t.unitsCount, 0)

  function toggleSort(key: SortKey) {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(key)
      setSortDir('desc')
    }
  }

  function exportCsv(list: TransferRecord[]) {
    const rows = [
      ['Ref', 'From', 'To', 'Items', 'Units', 'ETA', 'Status'].join(','),
      ...list.map((t) =>
        [t.ref, t.fromWarehouse, t.toWarehouse, t.itemsCount, t.unitsCount, `"${t.eta}"`, t.status].join(','),
      ),
    ]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'stokara-transfers.csv'
    a.click()
    URL.revokeObjectURL(url)
    showToast({ message: `Exported ${list.length} transfers as CSV` })
  }

  return (
    <>
      <PageHeader
        section="Transfers"
        sectionIcon={icons.navTransfers}
        title="Transfers"
        description={
          state === 'empty'
            ? 'No inter-warehouse transfers yet'
            : `${display.all} open transfers · ${counts.receiving + 2} arriving today`
        }
        actions={
          <>
            <DemoSwitcher view={state} onChange={setDemoState} />
            <Button
 variant="surface"
 size="L"
 icon={viewMode === 'board' ? trIcons.listView : trIcons.boardView}

 onClick={() => setView(viewMode === 'board' ? 'list' : 'board')}
            >
              {viewMode === 'board' ? 'List view' : 'Board view'}
            </Button>
            <Button
 variant="accent"
 size="L"
 accentIcon={icons.plus}
 accentMotion="rotate"

 onClick={() => navigate('/transfers/new')}
            >
              New transfer
            </Button>
          </>
        }
      />

      <AnimatePresence>
        {state === 'error' && !bannerDismissed && (
          <AlertBanner
            tone="err"
            title="Couldn’t load transfers"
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
              <img src={trIcons.boxAmber} alt="" className="size-7" />
            </span>
            <p className="t-h5 text-ink">Couldn’t load transfers</p>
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
            icon={trIcons.transferH}
            title="No transfers yet"
            text="Move stock between warehouses and track it from picking to receiving."
            actions={
              <Button
 variant="accent"
 size="L"
 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => navigate('/transfers/new')}
              >
                New transfer
              </Button>
            }
          />
          <div className="grid w-full max-w-[980px] grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                icon: trIcons.dangerTriangle,
                title: 'Rebalance low stock',
                desc: '14 SKUs are low in Semarang but available in Surabaya',
              },
              {
                icon: trIcons.deliveryGray,
                title: 'Track in transit',
                desc: 'See ETA and dock for every shipment',
              },
              {
                icon: icons.barcode,
                title: 'Scan to receive',
                desc: 'Confirm counts and put away into bins at destination',
              },
            ].map((idea) => (
              <button
                key={idea.title}
                type="button"
                onClick={() => navigate('/transfers/new')}
                className="flex items-center gap-3 rounded-2xl bg-canvas p-4 text-left transition-colors hover:bg-hover"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface">
                  <img src={idea.icon} alt="" className="size-[18px]" />
                </span>
                <span>
                  <span className="block t-md font-medium text-ink">{idea.title}</span>
                  <span className="block t-sm text-ink-3">{idea.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          {viewMode === 'list' && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TrKpiCard
              index={0}
              title="In transit"
              subtitle="On the road now"
              value={String(display.in_transit)}
              trend="up"
              pct={(30 / 48) * 100}
              tone="info"
              note={`${(inTransitUnits + 1040).toLocaleString('en-US')} units · 6 trucks`}
              onClick={() => {
                setView('list')
                setTab('in_transit')
                setPage(1)
              }}
            />
            <TrKpiCard
              index={1}
              title="Arriving today"
              subtitle="Scheduled at docks"
              value={String(counts.receiving + 2)}
              pct={34}
              tone="purple"
              note="Next: TR-0182 at 14:00"
              onClick={() => navigate('/transfers/tr-0182')}
            />
            <TrKpiCard
              index={2}
              title="Delayed"
              subtitle="Past ETA"
              value={String(delayedTransfers.length + 1)}
              trend="down"
              pct={((delayedTransfers.length + 1) * 3 / 48) * 100}
              tone="err"
              note="Avg. 6h late"
              noteClass="text-err-text"
              onClick={() => delayedTransfers[0] && navigate(`/transfers/${delayedTransfers[0].id}`)}
            />
            <TrKpiCard
              index={3}
              title="On-time rate"
              subtitle="Last 30 days"
              value="94"
              unit="%"
              trend="up"
              pct={94}
              tone="ok"
              note="+3 pts vs last month"
              onClick={() => {
                setView('list')
                setTab('completed')
                setPage(1)
              }}
            />
          </section>
          )}

          {viewMode === 'list' && (
            <div className="flex h-16 items-center justify-center">
              <TabPills
                tabs={tabs}
                value={tab}
                onChange={(v) => {
                  setTab(v as TabId)
                  setPage(1)
                }}
              />
            </div>
          )}

          <section className="flex flex-wrap items-center gap-2">
            <CountPill
              number={String(!query && fromFilter === 'All' && toFilter === 'All' && etaFilter === 'This week' ? (viewMode === 'board' ? display.all : display[tab]) : filtered.length)}
              unit="Transfers"
            />
            <SearchBar
              value={query}
              onChange={(v) => {
                setQuery(v)
                setPage(1)
              }}
              placeholder="Search transfer, SKU or reference…"
              tone="surface"
              className="min-w-[240px] flex-1"
            />
            <FilterPill
              label="From"
              value={fromFilter}
              options={whOptions}
              onChange={(v) => {
                setFromFilter(v)
                setPage(1)
              }}
            />
            <FilterPill
              label="To"
              value={toFilter}
              options={whOptions}
              onChange={(v) => {
                setToFilter(v)
                setPage(1)
              }}
            />
            {viewMode === 'list' ? (
              <>
                <FilterPill
                  label="ETA"
                  value={etaFilter}
                  options={['This week', 'Today', 'Any time'] as const}
                  icon={icons.calendar}
                  onChange={(v) => {
                    setEtaFilter(v)
                    setPage(1)
                  }}
                />
                <FilterPill label="Export" value="CSV" onClick={() => exportCsv(filtered)} />
              </>
            ) : (
              <>
                <FilterPill label="Assignee" value={assigneeFilter} options={assignees} onChange={setAssigneeFilter} />
                <div className="flex shrink-0 gap-1 rounded-full bg-surface p-1">
                  <motion.button
                    type="button"
                    aria-label="Switch to list view"
                    onClick={() => setView('list')}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    transition={spring}
                    className="size-10 rounded-full"
                  >
                    <img src={trIcons.viewListDark} alt="" className="size-10" />
                  </motion.button>
                  <button type="button" aria-label="Board view" aria-pressed className="size-10 rounded-full">
                    <img src={trIcons.viewBoard} alt="" className="size-10" />
                  </button>
                </div>
              </>
            )}
          </section>

          {selectedIds.size > 0 && viewMode === 'list' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={springSnappy}
              className="flex flex-wrap items-center justify-between gap-3 rounded-full bg-ink px-5 py-2.5 text-white"
            >
              <span className="t-md font-medium">{selectedIds.size} selected</span>
              <div className="flex items-center gap-2">
                <Button
 variant="surface"
 size="M"
 onClick={() => exportCsv(transfers.filter((t) => selectedIds.has(t.id)))}
                >
                  Export selected
                </Button>
                <Button variant="ghost" size="M" className="text-white hover:bg-white/10" onClick={() => setSelectedIds(new Set())}>
                  Clear
                </Button>
              </div>
            </motion.div>
          )}

          {viewMode === 'board' ? (
            <TransferBoard
              transfers={filtered}
              countLabels={{
                draft: String(display.draft),
                picking: String(display.picking),
                in_transit: String(display.in_transit),
                receiving: String(display.receiving),
                completed: `${counts.completed + 6} today`,
              }}
              highlightedId={lastPublishedId}
              onMoveStatus={(tr, nextStatus: TransferStatus) => {
                updateTransferStatus(tr.id, nextStatus)
                showToast({ message: `${tr.ref} moved to ${nextStatus.replace('_', ' ')}` })
              }}
              onDropToReceive={(tr) => setReceiveTarget(tr)}
            />
          ) : filtered.length === 0 ? (
            <section className="flex flex-col items-center rounded-3xl bg-surface p-10">
              <EmptyState
                icon={trIcons.transferH}
                title="No matching transfers"
                text="Try clearing one of your warehouse, status, or search filters."
                actions={
                  <Button
 variant="dark"
 size="M"
 onClick={() => {
                      setTab('all')
                      setQuery('')
                      setFromFilter('All')
                      setToFilter('All')
                      setEtaFilter('This week')
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            </section>
          ) : (
            <Card className="gap-2 px-6 py-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse">
                  <thead>
                    <tr className="h-12 text-left t-md text-ink-3">
                      <th className="w-14 px-4 text-center">
                        <div className="flex justify-center">
                          <TableCheckbox
                            label="Select all rows"
                            checked={paginated.length > 0 && paginated.every((t) => selectedIds.has(t.id))}
                            indeterminate={
                              paginated.some((t) => selectedIds.has(t.id)) && !paginated.every((t) => selectedIds.has(t.id))
                            }
                            onChange={() => {
                              if (paginated.every((t) => selectedIds.has(t.id))) setSelectedIds(new Set())
                              else setSelectedIds(new Set(paginated.map((t) => t.id)))
                            }}
                          />
                        </div>
                      </th>
                      <th className="w-[184px] px-4 font-normal">
                        <button type="button" onClick={() => toggleSort('ref')} className="inline-flex items-center gap-2 hover:text-ink">
                          Transfer <img src={trIcons.sort} alt="" className="size-3.5" />
                        </button>
                      </th>
                      <th className="w-[544px] px-4 font-normal">Route</th>
                      <th className="w-[88px] px-4 text-right font-normal">
                        <button type="button" onClick={() => toggleSort('items')} className="inline-flex items-center gap-2 hover:text-ink">
                          Items <img src={trIcons.sort} alt="" className="size-3.5" />
                        </button>
                      </th>
                      <th className="w-[96px] px-4 text-right font-normal">
                        <button type="button" onClick={() => toggleSort('units')} className="inline-flex items-center gap-2 hover:text-ink">
                          Units <img src={trIcons.sort} alt="" className="size-3.5" />
                        </button>
                      </th>
                      <th className="w-[160px] px-4 font-normal">ETA</th>
                      <th className="w-[168px] px-4 font-normal">Status</th>
                      <th className="w-16 px-4" />
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((t, idx) => {
                      const isNew = lastPublishedId === t.id
                      const checked = selectedIds.has(t.id)
                      return (
                        <motion.tr
                          key={t.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: idx * 0.025 }}
                          onClick={() => navigate(`/transfers/${t.id}`)}
                          className={`h-[72px] cursor-pointer border-t-2 border-line-subtle transition-colors ${
                            isNew ? 'bg-brand-subtle/60' : 'hover:bg-canvas'
                          }`}
                        >
                          <td className="px-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-center">
                              <TableCheckbox
                                label={`Select ${t.ref}`}
                                checked={checked}
                                onChange={() => {
                                  setSelectedIds((prev) => {
                                    const next = new Set(prev)
                                    if (next.has(t.id)) next.delete(t.id)
                                    else next.add(t.id)
                                    return next
                                  })
                                }}
                              />
                            </div>
                          </td>
                          <td className="px-4">
                            <p className="font-mono text-[12px] text-ink">{t.ref}</p>
                            <p className="t-sm text-ink-3">
                              {t.createdAt} · {t.createdBy}
                            </p>
                          </td>
                          <td className="px-4">
                            <p className="t-md font-medium text-ink">
                              {t.fromWarehouse} → {t.toWarehouse}
                            </p>
                            <p className="t-sm text-ink-3">{t.routeMeta}</p>
                          </td>
                          <td className="px-4 text-right t-md font-medium text-ink tabular">{t.itemsCount}</td>
                          <td className="px-4 text-right t-md font-medium text-ink tabular">{t.unitsCount}</td>
                          <td className="px-4">
                            <p className="t-md text-ink tabular">{t.eta}</p>
                            <p className={`t-sm ${t.delayed ? 'font-medium text-err-text' : 'text-ink-3'}`}>{t.etaSub}</p>
                          </td>
                          <td className="px-4">
                            <TransferStatusBadge status={t.status} />
                          </td>
                          <td className="px-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <motion.button
                              type="button"
                              aria-label={`Open ${t.ref}`}
                              onClick={() => navigate(`/transfers/${t.id}`)}
                              whileHover={{ scale: 1.08, x: 2 }}
                              whileTap={{ scale: 0.92 }}
                              transition={spring}
                              className="mx-auto block size-8 rounded-full"
                            >
                              <img src={invIcons.invRowChevron} alt="" className="size-8" />
                            </motion.button>
                          </td>
                        </motion.tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
                totalItems={filtered.length}
                pageSize={pageSize}
                unitLabel="transfers"
                onPageChange={setPage}
              />
            </Card>
          )}
        </>
      )}

      {receiveTarget && (
        <ReceiveTransferModal
          key={`board-recv-${receiveTarget.id}`}
          open={Boolean(receiveTarget)}
          onClose={() => setReceiveTarget(null)}
          transfer={receiveTarget}
          onDiscrepancyFlagged={() => navigate(`/transfers/${receiveTarget.id}`)}
        />
      )}
    </>
  )
}

/** Figma "KPI Card" (170:1046): title, subtitle, KPI Value, 48 thin bars in the accent color, note. */
function TrKpiCard({
  index,
  title,
  subtitle,
  value,
  unit,
  trend,
  pct,
  tone,
  note,
  noteClass = 'text-ink-3',
  onClick,
}: {
  index: number
  title: string
  subtitle: string
  value: string
  unit?: string
  trend?: 'up' | 'down'
  pct: number
  tone: 'info' | 'purple' | 'err' | 'ok'
  note: string
  noteClass?: string
  onClick: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springSnappy, delay: index * 0.05 }}
      className="flex flex-col gap-4 rounded-3xl bg-surface p-6"
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-px flex-1 flex-col gap-1 whitespace-nowrap">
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
      <KpiValue value={value} unit={unit} trend={trend} />
      <SegmentedBar pct={pct} segments={48} heightClass="h-8" tone={tone} />
      <p className={`t-sm whitespace-nowrap ${noteClass}`}>{note}</p>
    </motion.div>
  )
}
