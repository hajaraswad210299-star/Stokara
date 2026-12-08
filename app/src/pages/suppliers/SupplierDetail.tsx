import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/Feedback'
import { KpiValue } from '../../components/ui/KpiValue'
import { CountPill, FilterPill, SearchBar, TabPills } from '../../components/ui/Pills'
import { SegmentedBar } from '../../components/ui/Stock'
import { HeaderCell, Pagination } from '../../components/ui/Table'
import { formatCompactIdr, formatIdr } from '../../data/inventory'
import { calcPoTotal, type PurchaseOrderRecord } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, spring, springSnappy, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { supIcons } from '../../lib/supplierAssets'
import { useStore } from '../../state/store'

type TabKey = 'overview' | 'products' | 'orders' | 'documents' | 'contacts'
const validTabs: TabKey[] = ['overview', 'products', 'orders', 'documents', 'contacts']

const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const priceChangeOpts = ['Any', 'Increased', 'Decreased', 'Unchanged'] as const

function poStatusPill(status: PurchaseOrderRecord['status']) {
  if (status === 'partially_received') {
    return { label: 'Partially received', icon: poIcons.importPurple, bg: 'bg-chart-1 text-white', iconBg: 'bg-chart-1' }
  }
  if (status === 'awaiting_approval') {
    return { label: 'Awaiting approval', icon: poIcons.boxWarn, iconBg: 'bg-warn-bg' }
  }
  if (status === 'approved') {
    return { label: 'In transit', icon: supIcons.deliveryBlue, iconBg: 'bg-info-bg' }
  }
  if (status === 'received') {
    return { label: 'Received', icon: poIcons.checkLimeBadge, iconBg: 'bg-brand' }
  }
  if (status === 'draft') {
    return { label: 'Draft', icon: poIcons.fileTextGray, iconBg: 'bg-canvas' }
  }
  return { label: status === 'rejected' ? 'Rejected' : 'Cancelled', icon: poIcons.closeErr, iconBg: 'bg-err-bg' }
}

export function SupplierDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { suppliers, purchaseOrders, updateSupplierPrice, showToast } = useStore()

  const supplier = suppliers.find((s) => s.id === id) ?? suppliers[0]
  const rawTab = (searchParams.get('tab') as TabKey | null) ?? 'overview'
  const tab: TabKey = validTabs.includes(rawTab) ? rawTab : 'overview'

  const [spendYear, setSpendYear] = useState<'2026' | '2025'>('2026')
  const [prodQuery, setProdQuery] = useState('')
  const [priceFilter, setPriceFilter] = useState<(typeof priceChangeOpts)[number]>('Any')
  const [prodPage, setProdPage] = useState(1)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [draftCost, setDraftCost] = useState('')
  const [flashedId, setFlashedId] = useState<string | null>(null)

  const supplierPOs = useMemo(
    () => purchaseOrders.filter((po) => po.supplierId === supplier?.id),
    [purchaseOrders, supplier?.id],
  )

  const filteredProducts = useMemo(() => {
    if (!supplier) return []
    const q = prodQuery.trim().toLowerCase()
    return supplier.products.filter((item) => {
      if (priceFilter === 'Increased' && item.priceChangePct <= 0) return false
      if (priceFilter === 'Decreased' && item.priceChangePct >= 0) return false
      if (priceFilter === 'Unchanged' && item.priceChangePct !== 0) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.supplierSku.toLowerCase().includes(q)
      )
    })
  }, [supplier, prodQuery, priceFilter])

  if (!supplier) {
    return (
      <EmptyState
        icon={supIcons.buildings}
        title="Supplier not found"
        text="This supplier record may have been archived."
        actions={
          <Button variant="dark" size="L" onClick={() => navigate('/suppliers')}>
            Back to Suppliers
          </Button>
        }
      />
    )
  }

  function switchTab(next: TabKey) {
    if (next === 'overview') searchParams.delete('tab')
    else searchParams.set('tab', next)
    setSearchParams(searchParams, { replace: true })
  }

  const productDisplayCount = Math.max(supplier.products.length, supplier.id === 'sup-1' ? 38 : supplier.products.length)
  const poDisplayCount = Math.max(supplierPOs.length, supplier.id === 'sup-1' ? 126 : supplierPOs.length)
  const prodPageSize = 6
  const prodPageItems = filteredProducts.slice((prodPage - 1) * prodPageSize, prodPage * prodPageSize)
  const prodTotalPages = Math.max(1, Math.ceil(filteredProducts.length / prodPageSize), supplier.id === 'sup-1' && !prodQuery && priceFilter === 'Any' ? 7 : 1)

  const spendSeries = spendYear === '2026' ? supplier.monthlySpend2026 : supplier.monthlySpend2025
  const maxSpend = Math.max(1, ...spendSeries)

  function startInlineEdit(itemId: string, currentCost: number) {
    setEditingItemId(itemId)
    setDraftCost(String(currentCost))
  }

  function commitInlineEdit(itemId: string, itemName: string) {
    const parsed = Number(draftCost.replace(/\D/g, ''))
    setEditingItemId(null)
    if (!parsed || parsed <= 0) return
    updateSupplierPrice(supplier.id, itemId, parsed)
    setFlashedId(itemId)
    window.setTimeout(() => setFlashedId((cur) => (cur === itemId ? null : cur)), 1400)
    showToast({ message: `Unit cost updated for ${itemName} · ${formatIdr(parsed)}` })
  }

  const detailTabs = [
    { key: 'overview' as const, label: 'Overview' },
    { key: 'products' as const, label: 'Products & pricing', count: productDisplayCount },
    { key: 'orders' as const, label: 'Purchase orders', count: poDisplayCount },
    { key: 'documents' as const, label: 'Documents', count: supplier.id === 'sup-1' ? 8 : supplier.documents.length },
    { key: 'contacts' as const, label: 'Contacts', count: supplier.contacts.length },
  ]

  return (
    <>
      <PageHeader
        section="Suppliers"
        sectionTo="/suppliers"
        sectionIcon={supIcons.sectionIcon}
        title={supplier.name}
        description={`${supplier.category} · ${supplier.city} · supplier since ${supplier.sinceYear}`}
        actions={
          <>
            <HeaderAction>
              <button
                type="button"
                aria-label="Supplier options"
                onClick={() => showToast({ message: `${supplier.name} · contract active ${supplier.contractUntil}` })}
                className="flex size-10 items-center justify-center rounded-full bg-surface transition-colors hover:bg-hover"
              >
                <img src={supIcons.moreBtn} alt="" className="size-10" />
              </button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="surface"
 size="L"

 icon={supIcons.contactChat}
 onClick={() => showToast({ message: `Opening thread with ${supplier.email}` })}
              >
                Contact
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={supIcons.createPoIcon}
 onClick={() => navigate(`/purchase-orders/new?supplier=${supplier.id}`)}
              >
                Create PO
              </Button>
            </HeaderAction>
          </>
        }
      />

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        {/* Left Supplier Profile Sidebar */}
        <motion.aside
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springSoft}
          className="flex w-full shrink-0 flex-col gap-4 rounded-3xl bg-surface p-6 shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04] xl:w-[344px]"
        >
          <div className="flex items-center gap-4">
            <span className="flex size-[72px] shrink-0 items-center justify-center rounded-full bg-brand text-[24px] leading-8 font-normal text-ink">
              {supplier.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate t-h5 font-medium text-ink">{supplier.name}</p>
              <div className="mt-1 flex items-center gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <img key={i} src={supIcons.starFull} alt="" className="size-3.5" />
                ))}
                <img src={supplier.rating >= 4.9 ? supIcons.starFull : supIcons.starHalf} alt="" className="size-3.5" />
                <span className="ml-1 t-sm text-ink-3">
                  {supplier.rating.toFixed(1)} · {supplier.reviewsCount} reviews
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {supplier.status === 'preferred' && (
              <span className="inline-flex items-center rounded-full bg-brand px-3 py-1 t-sm font-medium text-ink">
                Preferred
              </span>
            )}
            {supplier.verifiedTax && (
              <span className="inline-flex items-center rounded-full bg-canvas px-3 py-1 t-sm text-ink-2">
                VAT-registered · Tax ID verified
              </span>
            )}
            {supplier.tags.map((tag) => (
              <span key={tag} className="inline-flex items-center rounded-full bg-canvas px-3 py-1 t-sm text-ink-2">
                {tag}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-canvas p-4">
            {[
              { icon: supIcons.user, text: supplier.contactName },
              { icon: supIcons.phone, text: supplier.phone },
              { icon: supIcons.mail, text: supplier.email },
              { icon: supIcons.mapPoint, text: supplier.address },
            ].map((row) => (
              <div key={row.text} className="flex items-center gap-3 t-sm text-ink">
                <img src={row.icon} alt="" className="size-4 shrink-0" />
                <span className="truncate">{row.text}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <h3 className="t-md font-medium text-ink">Terms</h3>
            {[
              { label: 'Payment', value: supplier.paymentTerms },
              { label: 'Currency', value: supplier.currency },
              { label: 'Lead time', value: `${supplier.leadTimeDays} days` },
              { label: 'Minimum order', value: formatIdr(supplier.minOrder) },
              { label: 'Tax ID (NPWP)', value: supplier.taxId, mono: true },
              { label: 'Contract', value: supplier.contractUntil },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 t-md">
                <span className="text-ink-3">{row.label}</span>
                <span className={`font-medium text-ink ${row.mono ? 't-code' : ''}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </motion.aside>

        {/* Right Detail Column */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex justify-start overflow-x-auto">
            <TabPills tabs={detailTabs} value={tab} onChange={switchTab} />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {tab === 'overview' && (
              <motion.div
                key="sup-tab-overview"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: easeSoft }}
                className="flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: 'On-time delivery', val: String(supplier.onTimePct), unit: '%', trend: 'up' as const, sub: '+3 pts · 90 days' },
                    { label: 'Fill rate', val: String(supplier.fillRatePct), unit: '%', trend: 'up' as const, sub: '2 short deliveries' },
                    { label: 'Avg lead time', val: supplier.avgLeadDays.toFixed(1), unit: 'd', trend: 'down' as const, sub: `target ${supplier.targetLeadDays} days` },
                    { label: 'Spend YTD', val: '1.2', unit: 'B', trend: 'up' as const, sub: `${supplier.currency} · ${supplier.openPos} open POs` },
                  ].map((k, idx) => (
                    <motion.div
                      key={k.label}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                      transition={{ ...springSoft, delay: idx * 0.05 }}
                      className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                    >
                      <Card className="w-full">
                        <p className="t-md text-ink-3">{k.label}</p>
                        <KpiValue value={k.val} unit={k.unit} trend={k.trend} animateCount />
                        <p className="t-sm text-ink-3">{k.sub}</p>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4, boxShadow: '0 14px 36px -4px rgb(18 22 20 / 0.10)' }}
                    transition={{ ...springSoft, delay: 0.12 }}
                    onClick={() => switchTab('products')}
                    className="group flex cursor-pointer rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                  >
                    <Card className="w-full">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="t-xl text-ink">Scorecard</h2>
                          <p className="mt-1 t-sm text-ink-3">Last 90 days vs target</p>
                        </div>
                        <motion.button
                          type="button"
                          aria-label="Open products and pricing"
                          whileHover={{ scale: 1.08, rotate: 45 }}
                          whileTap={{ scale: 0.92 }}
                          transition={spring}
                          onClick={(e) => {
                            e.stopPropagation()
                            switchTab('products')
                          }}
                          className="flex size-8 items-center justify-center rounded-full bg-canvas transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#eefac0]"
                        >
                          <img src={icons.arrowRightUp} alt="" className="size-4" />
                        </motion.button>
                      </div>
                      <div className="flex flex-col gap-3.5">
                        {supplier.scorecard.map((m) => (
                          <div key={m.label} className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between t-sm">
                              <span className="text-ink-2">{m.label}</span>
                              <span className={m.tone === 'warn' ? 'font-medium text-warn-text' : 'font-medium text-ok-text'}>
                                {m.pct}% · target {m.targetPct}%
                              </span>
                            </div>
                            <SegmentedBar
                              pct={m.pct}
                              segments={44}
                              tone={m.tone === 'warn' ? 'warn' : 'ok'}
                              heightClass="h-2.5"
                            />
                          </div>
                        ))}
                      </div>
                    </Card>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -3, boxShadow: '0 12px 32px -4px rgb(18 22 20 / 0.08)' }}
                    transition={{ ...springSoft, delay: 0.18 }}
                    className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                  >
                    <Card className="w-full">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="t-xl text-ink">Spend by month</h2>
                          <p className="mt-1 t-sm text-ink-3">{spendYear} · IDR million</p>
                        </div>
                        <div className="flex items-center gap-1 rounded-full border border-line-subtle bg-canvas p-1">
                          {(['2026', '2025'] as const).map((y) => (
                            <button
                              key={y}
                              type="button"
                              onClick={() => setSpendYear(y)}
                              className={`relative rounded-full px-3 py-1 t-sm font-medium transition-colors ${
                                spendYear === y ? 'text-ink' : 'text-ink-3 hover:text-ink'
                              }`}
                            >
                              {spendYear === y && (
                                <motion.span
                                  layoutId="sup-spend-year"
                                  transition={springSnappy}
                                  className="absolute inset-0 rounded-full border border-line-subtle bg-surface shadow-xs"
                                />
                              )}
                              <span className="relative">{y}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2 grid h-[196px] grid-cols-12 items-end gap-2 pt-4">
                        {spendSeries.map((val, idx) => {
                          const hPct = val > 0 ? Math.max(12, Math.round((val / maxSpend) * 100)) : 2
                          const highlight = spendYear === '2026' && idx === 9
                          return (
                            <div key={`${spendYear}-${months[idx]}-${idx}`} className="flex h-full flex-col items-center justify-end gap-2">
                              <motion.div
                                title={`${months[idx]} ${spendYear}: IDR ${val}M`}
                                initial={{ scaleY: 0 }}
                                animate={{ scaleY: 1 }}
                                whileHover={{ scaleY: 1.06 }}
                                transition={{ ...springSoft, delay: 0.05 + idx * 0.025 }}
                                style={{ height: `${hPct}%`, transformOrigin: 'bottom' }}
                                className={`w-full rounded-xl transition-colors duration-200 ${
                                  val === 0 ? 'bg-hover' : highlight ? 'bg-chart-1' : 'bg-hover hover:bg-line-strong'
                                }`}
                              />
                              <span className="t-sm text-ink-3">{months[idx]}</span>
                            </div>
                          )
                        })}
                      </div>
                    </Card>
                  </motion.div>
                </div>

                <Card>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="t-xl text-ink">Open purchase orders</h2>
                      <p className="mt-1 t-sm text-ink-3">
                        {supplier.openPos} open · {formatCompactIdr(284000000)}
                      </p>
                    </div>
                    <Button
 variant="soft"
 size="M"
 trailingIcon={icons.arrowRight}
 onClick={() => switchTab('orders')}
                    >
                      View all
                    </Button>
                  </div>

                  {supplierPOs.length === 0 ? (
                    <p className="py-6 text-center t-md text-ink-3">No open purchase orders for {supplier.name}.</p>
                  ) : (
                    <div className="flex flex-col divide-y-2 divide-line-subtle">
                      {supplierPOs.slice(0, 4).map((po) => {
                        const badge = poStatusPill(po.status)
                        return (
                          <div
                            key={po.id}
                            onClick={() => navigate(`/purchase-orders/${po.id}`)}
                            className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-canvas/70"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info-bg">
                                <img src={badge.icon} alt="" className="size-4" />
                              </span>
                              <span className="min-w-[84px] t-md text-ink-2">{badge.label}</span>
                              <div>
                                <p className="t-code font-medium text-ink">{po.ref}</p>
                                <p className="t-sm text-ink-3">
                                  {po.itemsCountDisplay} items · {po.lines.map((l) => l.name.split(' ·')[0]).slice(0, 2).join(', ')}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="t-md font-medium text-ink tabular">{formatCompactIdr(calcPoTotal(po))}</p>
                              <p className="t-sm text-ink-3">ETA {po.expectedDate}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </Card>
              </motion.div>
            )}

            {tab === 'products' && (
              <motion.div
                key="sup-tab-products"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: easeSoft }}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <CountPill number={String(productDisplayCount)} unit="Products" />
                  <SearchBar
                    value={prodQuery}
                    onChange={(v) => {
                      setProdQuery(v)
                      setProdPage(1)
                    }}
                    placeholder="Search product or supplier SKU…"
                    tone="surface"
                  />
                  <FilterPill
                    label="Price change"
                    value={priceFilter}
                    options={priceChangeOpts}
                    onChange={(v) => {
                      setPriceFilter(v)
                      setProdPage(1)
                    }}
                  />
                  <Button
 variant="dark"
 size="M"
 icon={supIcons.uploadPriceList}
 onClick={() => showToast({ message: `Click any unit cost cell to edit price inline, or import .xlsx` })}
                  >
                    Update price list
                  </Button>
                </div>

                <div className="overflow-hidden rounded-3xl bg-surface px-6 py-4">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] border-collapse">
                      <thead>
                        <tr className="h-12 text-left">
                          <th>
                            <HeaderCell filter={false}>Product</HeaderCell>
                          </th>
                          <th className="w-[140px]">
                            <HeaderCell filter={false}>Supplier SKU</HeaderCell>
                          </th>
                          <th className="w-[120px]">
                            <HeaderCell right filter={false}>
                              Unit cost
                            </HeaderCell>
                          </th>
                          <th className="w-[96px]">
                            <HeaderCell right filter={false}>
                              Change
                            </HeaderCell>
                          </th>
                          <th className="w-[76px]">
                            <HeaderCell right filter={false}>
                              MOQ
                            </HeaderCell>
                          </th>
                          <th className="w-[76px]">
                            <HeaderCell right filter={false}>
                              Lead
                            </HeaderCell>
                          </th>
                          <th className="w-12" />
                        </tr>
                      </thead>
                      <tbody>
                        {prodPageItems.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center t-md text-ink-3">
                              No supplier catalog items match your search.
                            </td>
                          </tr>
                        ) : (
                          prodPageItems.map((item, idx) => {
                            const isEditing = editingItemId === item.id
                            const isFlashed = flashedId === item.id
                            return (
                              <motion.tr
                                key={item.id}
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...springSoft, delay: idx * 0.025 }}
                                className={`h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 ${
                                  isFlashed ? 'bg-ok-bg/60' : 'hover:bg-canvas/50'
                                }`}
                              >
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas">
                                      <img src={icons.productBox} alt="" className="size-5" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate t-md font-medium text-ink">{item.name}</p>
                                      <p className="truncate t-code text-ink-3">{item.sku}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 t-code text-ink-2">{item.supplierSku}</td>
                                <td className="px-4 text-right">
                                  {isEditing ? (
                                    <input
                                      type="number"
                                      autoFocus
                                      value={draftCost}
                                      onChange={(e) => setDraftCost(e.target.value)}
                                      onBlur={() => commitInlineEdit(item.id, item.name)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') commitInlineEdit(item.id, item.name)
                                        if (e.key === 'Escape') setEditingItemId(null)
                                      }}
                                      className="w-24 rounded-xl bg-surface px-2 py-1 text-right t-md font-medium text-ink tabular ring-2 ring-ink outline-none"
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      title="Click to edit unit cost"
                                      onClick={() => startInlineEdit(item.id, item.unitCost)}
                                      className="rounded-lg px-2 py-1 text-right t-md font-medium text-ink tabular transition-colors hover:bg-canvas"
                                    >
                                      {item.unitCost.toLocaleString('en-US')}
                                    </button>
                                  )}
                                </td>
                                <td
                                  className={`px-4 text-right t-md font-medium tabular ${
                                    item.priceChangePct > 0
                                      ? 'text-err-text'
                                      : item.priceChangePct < 0
                                        ? 'text-ok-text'
                                        : 'text-ink-3'
                                  }`}
                                >
                                  {item.priceChangePct > 0
                                    ? `+${item.priceChangePct}%`
                                    : item.priceChangePct < 0
                                      ? `${item.priceChangePct}%`
                                      : '0%'}
                                </td>
                                <td className="px-4 text-right t-md text-ink tabular">{item.moq}</td>
                                <td className="px-4 text-right t-md text-ink tabular">{item.leadTimeDays}d</td>
                                <td className="px-2 text-center">
                                  <button
                                    type="button"
                                    aria-label={`Create PO with ${item.name}`}
                                    onClick={() =>
                                      navigate(
                                        `/purchase-orders/new?supplier=${supplier.id}&product=${item.productId ?? ''}&qty=${item.moq}`,
                                      )
                                    }
                                    className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
                                  >
                                    <img src={supIcons.moreBtn} alt="" className="size-8" />
                                  </button>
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
                      page={prodPage}
                      totalPages={prodTotalPages}
                      totalItems={productDisplayCount}
                      pageSize={prodPageSize}
                      unitLabel="products"
                      onPageChange={setProdPage}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {tab === 'orders' && (
              <motion.div
                key="sup-tab-orders"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: easeSoft }}
              >
                <Card>
                  <div className="flex items-center justify-between">
                    <h2 className="t-xl text-ink">Purchase orders with {supplier.name}</h2>
                    <Button
 variant="dark"
 size="M"
 onClick={() => navigate(`/purchase-orders/new?supplier=${supplier.id}`)}
                    >
                      New PO
                    </Button>
                  </div>
                  {supplierPOs.length === 0 ? (
                    <p className="py-8 text-center t-md text-ink-3">No purchase orders recorded yet.</p>
                  ) : (
                    <motion.div variants={stagger(0.04, 0.02)} initial="hidden" animate="show" className="divide-y-2 divide-line-subtle">
                      {supplierPOs.map((po) => {
                        const badge = poStatusPill(po.status)
                        return (
                          <motion.div
                            key={po.id}
                            variants={fadeUp}
                            onClick={() => navigate(`/purchase-orders/${po.id}`)}
                            className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-canvas/70"
                          >
                            <div className="flex items-center gap-3">
                              <span className={`flex size-8 items-center justify-center rounded-full ${badge.iconBg}`}>
                                <img src={badge.icon} alt="" className="size-4" />
                              </span>
                              <div>
                                <p className="t-code font-medium text-ink">{po.ref}</p>
                                <p className="t-sm text-ink-3">
                                  {po.shipToWarehouse} Warehouse · {po.createdDate}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="t-md font-medium text-ink tabular">{formatCompactIdr(calcPoTotal(po))}</p>
                              <p className="t-sm text-ink-3">{badge.label}</p>
                            </div>
                          </motion.div>
                        )
                      })}
                    </motion.div>
                  )}
                </Card>
              </motion.div>
            )}

            {tab === 'documents' && (
              <motion.div
                key="sup-tab-docs"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: easeSoft }}
              >
                <Card>
                  <h2 className="t-xl text-ink">Contracts & compliance documents</h2>
                  {supplier.documents.length === 0 ? (
                    <p className="py-8 text-center t-md text-ink-3">No documents uploaded yet.</p>
                  ) : (
                    <motion.div variants={stagger(0.04, 0.02)} initial="hidden" animate="show" className="flex flex-col gap-3">
                      {supplier.documents.map((doc) => (
                        <motion.div
                          key={doc.id}
                          variants={fadeUp}
                          whileHover={{ y: -2 }}
                          transition={springSoft}
                          className="flex items-center gap-3 rounded-2xl bg-canvas p-3"
                        >
                          <span className="flex size-12 items-center justify-center rounded-xl bg-surface">
                            <img src={poIcons.gallery} alt="" className="size-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate t-md font-medium text-ink">{doc.name}</p>
                            <p className="truncate t-sm text-ink-3">{doc.meta}</p>
                          </div>
                          <Button
                            variant="surface"
                            size="M"
                            onClick={() => showToast({ message: `Downloaded ${doc.name}` })}
                          >
                            Download
                          </Button>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </Card>
              </motion.div>
            )}

            {tab === 'contacts' && (
              <motion.div
                key="sup-tab-contacts"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: easeSoft }}
              >
                <Card>
                  <h2 className="t-xl text-ink">Supplier contacts</h2>
                  <motion.div variants={stagger(0.05, 0.02)} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {supplier.contacts.map((c) => (
                      <motion.div
                        key={c.id}
                        variants={fadeUp}
                        whileHover={{ y: -2 }}
                        transition={springSoft}
                        className="flex flex-col gap-1.5 rounded-2xl bg-canvas p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="t-md font-medium text-ink">{c.name}</p>
                          {c.primary && (
                            <span className="rounded-full bg-brand px-2.5 py-0.5 t-sm font-medium text-ink">
                              Primary
                            </span>
                          )}
                        </div>
                        <p className="t-sm text-ink-3">{c.role}</p>
                        <p className="mt-1 t-sm text-ink">{c.phone}</p>
                        <p className="t-sm text-ink-2">{c.email}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  )
}
