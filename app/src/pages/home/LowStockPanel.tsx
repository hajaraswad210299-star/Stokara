import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilterPill, SearchBar, TabPills } from '../../components/ui/Pills'
import { StatusBadge, StockBar, statusMeta } from '../../components/ui/Stock'
import { Cell, HeaderCell, ProductCell } from '../../components/ui/Table'
import { scopeProducts } from '../../data/metrics'
import { movements, pendingPOs, statusOf, type Product } from '../../data/mock'
import { icons } from '../../lib/assets'
import { fmt, fmtSigned } from '../../lib/format'
import { easeSoft, spring, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'

export { StatusBadge, statusMeta }

type Tab = 'low' | 'movements' | 'pos'
const statusFilters = ['All statuses', 'Low stock', 'Out of stock', 'In stock'] as const
type StatusFilter = (typeof statusFilters)[number]

function ReorderButton({ product }: { product: Product }) {
  const { reordered, toggleReorder, showToast } = useStore()
  const navigate = useNavigate()
  const done = reordered.has(product.id)
  return (
    <motion.button
      type="button"
      layout
      onClick={(e) => {
        e.stopPropagation()
        toggleReorder(product.id)
        if (!done)
          showToast({
            message: `${fmt(product.suggest)} × ${product.name} added to draft PO`,
            action: {
              label: 'Create PO →',
              onClick: () => navigate(`/purchase-orders/new?product=${product.id}&qty=${product.suggest}`),
            },
          })
      }}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap={{ scale: 0.95 }}
      transition={spring}
      className={`flex h-10 items-center gap-2 rounded-full px-4 t-md font-medium whitespace-nowrap transition-colors duration-300 ${
        done ? 'bg-brand-subtle text-ink' : 'bg-canvas text-ink hover:bg-hover'
      }`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {done ? (
          <motion.span key="done" className="flex items-center gap-2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            <img src={icons.statusCheck} alt="" className="size-4" />
            Added
          </motion.span>
        ) : (
          <motion.span key="todo" className="flex items-center gap-2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            Reorder
            <motion.img src={icons.reorderArrow} alt="" className="size-4" variants={{ rest: { x: 0 }, hover: { x: 2 } }} transition={spring} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

const rowMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -12, transition: { duration: 0.18 } },
}

export function LowStockPanel({
  onOpenProduct,
  warehouseFilter = 'All',
}: {
  onOpenProduct: (id: string) => void
  warehouseFilter?: string
}) {
  const { products } = useStore()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('low')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('All statuses')

  const activeProducts = useMemo(
    () => scopeProducts(products, warehouseFilter).filter((p) => p.status === 'active'),
    [products, warehouseFilter],
  )
  const attention = activeProducts.filter((p) => statusOf(p) !== 'in').length
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return activeProducts.filter((p) => {
      const matches = !q || `${p.name} ${p.sku} ${p.warehouse}`.toLowerCase().includes(q)
      const st = statusOf(p)
      const okDefault = q || status !== 'All statuses' ? true : st !== 'in'
      const okStatus = status === 'All statuses' || statusMeta[st].label === status
      return matches && okDefault && okStatus
    })
  }, [activeProducts, query, status])

  return (
    <motion.section
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-hidden rounded-3xl bg-surface px-6 py-4"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={springSoft}
    >
      <TabPills
        value={tab}
        onChange={setTab}
        tone="canvas"
        tabs={[
          { key: 'low', label: 'Low stock', count: attention },
          { key: 'movements', label: 'Recent movements' },
          { key: 'pos', label: 'Pending POs', count: pendingPOs.length },
        ]}
      />
      <div className="flex items-center gap-2">
        <SearchBar value={query} onChange={setQuery} placeholder="Search by product, SKU, warehouse…" />
        <FilterPill
          tone="soft"
          label={status === 'All statuses' ? 'Filters' : undefined}
          value={status === 'All statuses' ? undefined : status}
          options={statusFilters}
          onChange={setStatus}
          icon={icons.filters}
          align="right"
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
          transition={{ duration: 0.35, ease: easeSoft }}
          className="flex flex-col"
        >
          {tab === 'low' && (
            <div className="w-full overflow-x-auto">
              <div className="min-w-[740px]">
                <div className="flex">
                  <HeaderCell>Product</HeaderCell>
                  <HeaderCell w={156}>On hand</HeaderCell>
                  <HeaderCell w={72} right>
                    ROP
                  </HeaderCell>
                  <HeaderCell w={140} filter>
                    Status
                  </HeaderCell>
                  <HeaderCell w={80} right>
                    Suggest
                  </HeaderCell>
                  <div className="h-12 w-32 shrink-0" />
                </div>
                <motion.div layout className="relative flex flex-col">
                  <AnimatePresence initial={false} mode="popLayout">
                    {rows.map((p, i) => (
                      <motion.div
                        key={p.id}
                        layout
                        {...rowMotion}
                        transition={{ ...springSoft, delay: i * 0.03 }}
                        whileHover="hover"
                        onClick={() => onOpenProduct(p.id)}
                        className="group relative flex cursor-pointer border-b-2 border-line-subtle"
                      >
                        <span className="pointer-events-none absolute inset-x-0 inset-y-1 rounded-2xl bg-canvas opacity-0 transition-opacity duration-200 group-hover:opacity-60" />
                        <Cell className="relative">
                          <ProductCell name={p.name} meta={`${p.sku} · ${p.warehouse}`} />
                        </Cell>
                        <Cell w={156} className="relative">
                          <StockBar p={p} />
                        </Cell>
                        <Cell w={72} right className="relative">
                          <span className="t-md font-medium text-ink tabular">{fmt(p.rop)}</span>
                        </Cell>
                        <Cell w={140} className="relative">
                          <StatusBadge size="md" status={statusOf(p)} />
                        </Cell>
                        <Cell w={80} right className="relative">
                          <span className="t-md font-medium text-ink tabular">{fmt(p.suggest)}</span>
                        </Cell>
                        <div className="relative flex h-[72px] w-32 shrink-0 items-center justify-end pr-2">
                          <ReorderButton product={p} />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <AnimatePresence>
                    {rows.length === 0 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex h-[216px] flex-col items-center justify-center gap-2 text-center"
                      >
                        <span className="flex size-12 items-center justify-center rounded-full bg-canvas">
                          <img src={icons.magnifier} alt="" className="size-5" />
                        </span>
                        <p className="t-md font-medium text-ink">No products match</p>
                        <p className="t-sm text-ink-3">Try another name, SKU or warehouse.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>
          )}

          {tab === 'movements' && (
            <div className="w-full overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="flex">
                  <HeaderCell>Product</HeaderCell>
                  <HeaderCell w={160}>Type</HeaderCell>
                  <HeaderCell w={100} right>
                    Qty
                  </HeaderCell>
                  <HeaderCell w={180}>When</HeaderCell>
                </div>
                {movements
                  .filter((m) => !query || `${m.name} ${m.sku}`.toLowerCase().includes(query.toLowerCase()))
                  .map((m, i) => (
                    <motion.div key={m.id} {...rowMotion} transition={{ ...springSoft, delay: i * 0.04 }} whileHover="hover" className="flex border-b-2 border-line-subtle">
                      <Cell>
                        <ProductCell name={m.name} meta={m.sku} />
                      </Cell>
                      <Cell w={160}>
                        <span className="rounded-full bg-canvas px-3 py-1.5 t-sm font-medium text-ink-2">{m.type}</span>
                      </Cell>
                      <Cell w={100} right>
                        <span className={`t-md font-medium tabular ${m.qty > 0 ? 'text-ok-text' : 'text-ink-2'}`}>{fmtSigned(m.qty)}</span>
                      </Cell>
                      <Cell w={180}>
                        <span className="t-md text-ink-3">{m.when}</span>
                      </Cell>
                    </motion.div>
                  ))}
              </div>
            </div>
          )}

          {tab === 'pos' && (
            <div className="w-full overflow-x-auto">
              <div className="min-w-[700px]">
                <div className="flex">
                  <HeaderCell>Purchase order</HeaderCell>
                  <HeaderCell w={100} right>
                    Items
                  </HeaderCell>
                  <HeaderCell w={140} right>
                    Total
                  </HeaderCell>
                  <HeaderCell w={100}>ETA</HeaderCell>
                  <div className="h-12 w-32 shrink-0" />
                </div>
                {pendingPOs.map((po, i) => (
                  <motion.div key={po.id} {...rowMotion} transition={{ ...springSoft, delay: i * 0.04 }} whileHover="hover" className="flex border-b-2 border-line-subtle">
                    <Cell>
                      <ProductCell name={po.supplier} meta={po.id} />
                    </Cell>
                    <Cell w={100} right>
                      <span className="t-md font-medium text-ink tabular">{po.items}</span>
                    </Cell>
                    <Cell w={140} right>
                      <span className="t-md font-medium whitespace-nowrap text-ink">{po.total}</span>
                    </Cell>
                    <Cell w={100}>
                      <span className="t-md text-ink-3">{po.eta}</span>
                    </Cell>
                    <div className="flex h-[72px] w-32 shrink-0 items-center justify-end pr-2">
                      <motion.button
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        transition={spring}
                        onClick={() => navigate('/purchase-orders')}
                        className="flex h-10 items-center gap-2 rounded-full bg-canvas px-4 t-md font-medium text-ink transition-colors hover:bg-hover"
                      >
                        Review
                        <img src={icons.reorderArrow} alt="" className="size-4" />
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.section>
  )
}
