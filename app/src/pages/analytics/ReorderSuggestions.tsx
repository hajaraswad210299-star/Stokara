import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { NumberStepper } from '../../components/ui/Form'
import { FormActionBar } from '../../components/ui/FormActionBar'
import { CountPill, FilterPill, SearchBar, FilterBar } from '../../components/ui/Pills'
import { HeaderCell, TableCheckbox } from '../../components/ui/Table'
import { formatCompactIdr } from '../../data/inventory'
import { idrLabel } from '../../data/metrics'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { AnalyticsModuleTabs } from './AnalyticsTabs'
import { CreatePOsModal } from './CreatePOsModal'

export function ReorderSuggestions() {
  const navigate = useNavigate()
  const { reorderSuggestions, updateReorderQty, removeReorderItems, showToast } = useStore()

  const [query, setQuery] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [urgencyFilter, setUrgencyFilter] = useState('Order this week')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(reorderSuggestions.filter((r) => r.defaultChecked).map((r) => r.id)),
  )
  const [modalOpen, setModalOpen] = useState(false)

  const supplierOptions = useMemo(
    () => ['All', ...Array.from(new Set(reorderSuggestions.map((r) => r.supplierName)))],
    [reorderSuggestions],
  )
  const warehouseOptions = ['All', 'Semarang', 'Jakarta', 'Surabaya', 'Medan', 'Bandung']
  const urgencyOptions = ['Order this week', 'Urgent only', 'All']

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reorderSuggestions.filter((item) => {
      if (supplierFilter !== 'All' && item.supplierName !== supplierFilter) return false
      if (warehouseFilter !== 'All' && item.warehouse !== warehouseFilter) return false
      if (urgencyFilter === 'Urgent only' && item.urgency !== 'urgent') return false
      if (q && !item.name.toLowerCase().includes(q) && !item.supplierName.toLowerCase().includes(q) && !item.sku.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [reorderSuggestions, supplierFilter, warehouseFilter, urgencyFilter, query])

  const selectedItems = useMemo(
    () => reorderSuggestions.filter((r) => selectedIds.has(r.id)),
    [reorderSuggestions, selectedIds],
  )
  const supplierCount = useMemo(
    () => new Set(selectedItems.map((i) => i.supplierId)).size,
    [selectedItems],
  )
  const selectedTotal = useMemo(
    () => selectedItems.reduce((s, i) => s + i.suggestedQty * i.unitCost, 0),
    [selectedItems],
  )
  const suggestedTotal = useMemo(
    () => reorderSuggestions.reduce((s, i) => s + i.suggestedQty * i.unitCost, 0),
    [reorderSuggestions],
  )
  const selectedUnits = useMemo(
    () => selectedItems.reduce((s, i) => s + i.suggestedQty, 0),
    [selectedItems],
  )

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (filtered.length > 0 && filtered.every((r) => selectedIds.has(r.id))) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map((r) => r.id)))
    }
  }

  return (
    <>
      <PageHeader
        section="Analytics"
        sectionTo="/analytics"
        sectionIcon={p6Icons.analyticsSection}
        title="Reorder suggestions"
        description={`${reorderSuggestions.length} products below reorder point · ${idrLabel(suggestedTotal)} suggested`}
        actions={
          <HeaderAction>
            <Button
 variant="surface"
 size="L"

 icon={p6Icons.settingsSliders}
 onClick={() => navigate('/settings?tab=general')}
            >
              Rules
            </Button>
          </HeaderAction>
        }
      />

      <AnalyticsModuleTabs reorderCount={reorderSuggestions.length} />

      <motion.div variants={stagger(0.06, 0.04)} initial="hidden" animate="show" className="flex flex-col gap-4">
        <FilterBar variants={fadeUp}>
          <CountPill number={String(filtered.length)} unit="Suggestions" />
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search product or supplier…"
            tone="surface"
          />
          <FilterPill label="Supplier" value={supplierFilter} options={supplierOptions} onChange={setSupplierFilter} />
          <FilterPill label="Warehouse" value={warehouseFilter} options={warehouseOptions} onChange={setWarehouseFilter} />
          <FilterPill
            label="Urgency"
            value={urgencyFilter}
            options={urgencyOptions}
            tone="dark"
            onChange={setUrgencyFilter}
          />
        </FilterBar>

        <motion.div variants={fadeUp} className="overflow-hidden rounded-3xl bg-surface px-6 py-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="h-12 text-left">
                  <th className="w-12 text-center">
                    <TableCheckbox
                      checked={filtered.length > 0 && filtered.every((r) => selectedIds.has(r.id))}
                      onChange={toggleAll}
                      label="Select all reorder suggestions"
                    />
                  </th>
                  <th>
                    <HeaderCell filter={false}>Product</HeaderCell>
                  </th>
                  <th className="w-[180px]">
                    <HeaderCell>Supplier</HeaderCell>
                  </th>
                  <th className="w-[152px]">
                    <HeaderCell filter={false}>On hand</HeaderCell>
                  </th>
                  <th className="w-[80px]">
                    <HeaderCell right filter={false}>
                      Cover
                    </HeaderCell>
                  </th>
                  <th className="w-[184px]">
                    <HeaderCell filter={false}>Order qty</HeaderCell>
                  </th>
                  <th className="w-[100px]">
                    <HeaderCell right filter={false}>
                      Est. cost
                    </HeaderCell>
                  </th>
                  <th className="w-[104px]">
                    <HeaderCell filter={false}>Order by</HeaderCell>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center t-md text-ink-3">
                      No reorder suggestions match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => {
                    const selected = selectedIds.has(item.id)
                    const pct = item.rop > 0 ? Math.min(100, Math.round((item.onHand / item.rop) * 65)) : 0
                    const estCost = item.suggestedQty * item.unitCost
                    return (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(idx * 0.035, 0.28), ease: easeSoft }}
                        className={`h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 ${
                          selected ? 'bg-brand-subtle' : 'hover:bg-canvas/60'
                        }`}
                      >
                        <td className="text-center">
                          <TableCheckbox
                            checked={selected}
                            onChange={() => toggleSelect(item.id)}
                            label={`Select ${item.name}`}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface">
                              <img src={icons.productBox} alt="" className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate t-md font-medium text-ink">{item.name}</p>
                              <p className="truncate t-code text-ink-3">{item.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 t-md text-ink">{item.supplierName}</td>
                        <td className="px-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="t-md font-medium text-ink tabular">
                              {item.onHand} <span className="t-sm font-normal text-ink-3">/ ROP {item.rop}</span>
                            </span>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                              {pct > 0 && (
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.7, delay: 0.08 + Math.min(idx * 0.04, 0.3), ease: easeSoft }}
                                  className="h-full rounded-full bg-warn"
                                />
                              )}
                            </div>
                          </div>
                        </td>
                        <td
                          className={`px-4 text-right t-md font-medium tabular ${
                            item.coverDays <= 7 ? 'text-err-text' : 'text-ink'
                          }`}
                        >
                          {item.coverDays}d
                        </td>
                        <td className="px-3">
                          <NumberStepper
                            value={item.suggestedQty}
                            min={1}
                            max={9999}
                            step={8}
                            onChange={(qty) => updateReorderQty(item.id, qty)}
                          />
                        </td>
                        <td className="px-4 text-right t-md font-medium text-ink tabular">
                          {formatCompactIdr(estCost).replace(/^IDR\s*/, '')}
                        </td>
                        <td
                          className={`px-4 t-md font-medium ${
                            item.orderBy === 'Today' || item.coverDays <= 7 ? 'text-err-text' : 'text-ink'
                          }`}
                        >
                          {item.orderBy}
                        </td>
                      </motion.tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>

      <FormActionBar
        stackOnMobile
        stepLabel={`${selectedItems.length} selected · ${supplierCount} ${supplierCount === 1 ? 'supplier' : 'suppliers'}`}
        autosave={`${formatCompactIdr(selectedTotal)} · ${selectedUnits} units`}
        actions={
          <>
            <Button
 variant="ghost"
 size="L"
 disabled={selectedItems.length === 0}
 className="max-sm:px-4"
 onClick={() => {
                const ids = selectedItems.map((i) => i.id)
                removeReorderItems(ids)
                setSelectedIds(new Set())
                showToast({ message: `Dismissed ${ids.length} suggestions` })
              }}
            >
              Dismiss
            </Button>
            <Button
 variant="soft"
 size="L"
 disabled={selectedItems.length === 0}
 className="max-sm:px-4"
 onClick={() => {
                const ids = selectedItems.map((i) => i.id)
                removeReorderItems(ids)
                setSelectedIds(new Set())
                showToast({ message: `Snoozed ${ids.length} suggestions for 7 days` })
              }}
            >
              Snooze<span className="max-sm:hidden"> 7 days</span>
            </Button>
            <Button
 variant="accent"
 size="L"

 disabled={selectedItems.length === 0}
 accentIcon={p6Icons.poButtonIcon}
 onClick={() => setModalOpen(true)}
            >
              Create {supplierCount} PO{supplierCount === 1 ? '' : 's'}
            </Button>
          </>
        }
      />

      <CreatePOsModal
        open={modalOpen}
        items={selectedItems}
        onClose={() => setModalOpen(false)}
        onCreated={() => setSelectedIds(new Set())}
      />
    </>
  )
}
