import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button, IconButton } from '../../components/ui/Button'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { EmptyState } from '../../components/ui/Feedback'
import { FilterPill, SearchBar, TabPills, FilterBar } from '../../components/ui/Pills'
import { StatusBadge, StockBar, inventoryStatusOf } from '../../components/ui/Stock'
import { Cell, HeaderCell, Pagination } from '../../components/ui/Table'
import { Tag } from '../../components/ui/Tag'
import { formatIdr, type WarehouseName } from '../../data/inventory'
import { icons } from '../../lib/assets'
import { fmt, fmtSigned } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { easeSoft } from '../../lib/motion'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { pdo } from '../../lib/productAssets'
import { ForecastCard, ProductAside, RecentMovements, ReorderCard, StockLevelCard, movStyle, unitOne } from './ProductOverview'
import { TransferStockDrawer } from './TransferStockDrawer'

type DetailTab = 'overview' | 'stock' | 'movements' | 'variants' | 'suppliers'
export function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { products, updateProduct, setPreferredSupplier, showToast } = useStore()
  const { openAdjust } = useUI()

  const product = products.find((p) => p.id === id)
  const tabParam = params.get('tab') as DetailTab | null
  const tab: DetailTab =
    tabParam && ['overview', 'stock', 'movements', 'variants', 'suppliers'].includes(tabParam)
      ? tabParam
      : 'overview'

  const setTab = (next: DetailTab) => {
    const nextParams = new URLSearchParams(params)
    nextParams.set('tab', next)
    setParams(nextParams, { replace: true })
  }

  const demoParam = params.get('state') as 'default' | 'empty' | null
  const [transferState, setTransferState] = useState<{
    open: boolean
    from?: WarehouseName
    bin?: string
  }>({ open: false })

  const [movSearch, setMovSearch] = useState('')
  const [movType, setMovType] = useState('All')
  const [movPage, setMovPage] = useState(1)
  const [activePhoto, setActivePhoto] = useState(0)

  const filteredMovements = useMemo(() => {
    const list = product?.movements ?? []
    const q = movSearch.trim().toLowerCase()
    return list.filter((m) => {
      if (movType !== 'All' && movStyle[m.type].label !== movType) return false
      if (q && !`${m.title} ${m.ref} ${m.location} ${m.user}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [product, movType, movSearch])

  const transferOpen = transferState.open || params.get('transfer') === '1'

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl bg-surface py-20">
        <EmptyState
          icon={icons.emptyBox}
          title="Product not found"
          text="This product may have been removed or archived."
          actions={
            <Button variant="dark" onClick={() => navigate('/inventory')}>
              Back to Inventory
            </Button>
          }
        />
      </div>
    )
  }

  const isEmptyState =
    demoParam === 'empty' ||
    (product.onHand === 0 && product.movements.length === 0 && product.locations.every((l) => l.qty === 0))

  const setDemoView = (v: DemoView) => {
    const next = new URLSearchParams(params)
    if (v === 'empty') next.set('state', 'empty')
    else next.delete('state')
    setParams(next, { replace: true })
  }

  const st = inventoryStatusOf(product)
  const marginPct =
    product.sellingPrice > 0
      ? `${(((product.sellingPrice - product.unitCost) / product.sellingPrice) * 100).toFixed(1)}%`
      : '22.7%'
  const prefSup = product.suppliers.find((s) => s.preferred) ?? product.suppliers[0]

  const movPageRows = filteredMovements.slice((movPage - 1) * 6, movPage * 6)
  const photos = product.images.length > 0 ? product.images : product.image ? [product.image] : []

  return (
    <>
      <PageHeader
        section="Inventory"
        sectionIcon={invIcons.invSection}
        sectionTo="/inventory"
        trail={product.category}
        title={product.name}
        description={`${product.sku} · ${unitOne(product.unit)} · ${product.updatedAt}`}
        actions={
          <>
            <HeaderAction>
              <IconButton
                src={pdo.print}
                label="Print barcode label"
                onClick={() => showToast({ message: `Label for ${product.sku} sent to Zebra ZD421` })}
              />
            </HeaderAction>
            <HeaderAction>
              <IconButton
                src={pdo.more}
                label="Edit product"
                onClick={() => navigate(`/inventory/new?step=1&edit=${product.id}`)}
              />
            </HeaderAction>
            <HeaderAction>
              <Button variant="surface" size="L" icon={pdo.transfer} onClick={() => setTransferState({ open: true })}>
                Transfer
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button variant="accent" size="L" accentIcon={pdo.penDark} onClick={() => openAdjust(product.id)}>
                Adjust stock
              </Button>
            </HeaderAction>
          </>
        }
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <ProductAside
          product={product}
          status={st}
          photos={photos}
          activePhoto={activePhoto}
          onPickPhoto={setActivePhoto}
          onAddPhoto={() => {
            updateProduct(product.id, {
              image: invIcons.apSampleProduct,
              images: [invIcons.apSampleProduct, ...product.images],
            })
            setActivePhoto(0)
            showToast({ message: 'Product photo attached' })
          }}
          supplierName={prefSup?.name ?? 'PT Sinar Logistik'}
          leadTime={prefSup?.leadTime ?? 5}
          moq={prefSup?.moq ?? 24}
          margin={marginPct}
        />

        <div className="flex min-w-px flex-1 flex-col gap-4">
          <TabPills
            value={tab}
            onChange={setTab}
            tabs={[
              { key: 'overview', label: 'Overview' },
              { key: 'stock', label: 'Stock by location', count: product.locations.length },
              { key: 'movements', label: 'Movements', count: product.movements.length },
              { key: 'variants', label: 'Variants', count: product.variants.length },
              { key: 'suppliers', label: 'Suppliers', count: product.suppliers.length },
            ]}
          />

          <AnimatePresence mode="wait" initial={false}>
            {isEmptyState ? (
              <motion.div
                key="empty-detail"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: easeSoft }}
                className="flex flex-col items-center gap-8 rounded-3xl bg-surface p-12"
              >
                <EmptyState
                  icon={icons.emptyBox}
                  title="No stock yet"
                  text="This SKU has zero units across warehouses and no movement history yet."
                  actions={
                    <>
                      <Button variant="soft" onClick={() => openAdjust(product.id)}>
                        Set opening stock
                      </Button>
                      <Button
 variant="accent"
 accentIcon={icons.arrowRight}
 onClick={() => openAdjust(product.id)}
                      >
                        Receive stock
                      </Button>
                    </>
                  }
                />
                <div className="grid w-full max-w-[560px] grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/purchase-orders/new?product=${product.id}`)}
                    className="flex items-center gap-3 rounded-2xl bg-canvas p-4 text-left hover:bg-hover"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-surface">
                      <img src={invIcons.pdImport} alt="" className="size-4" />
                    </span>
                    <div className="flex flex-col">
                      <span className="t-md font-medium text-ink">Create a purchase order</span>
                      <span className="t-sm text-ink-3">{prefSup?.name ?? 'PT Sinar Logistik'}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('stock')}
                    className="flex items-center gap-3 rounded-2xl bg-canvas p-4 text-left hover:bg-hover"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-surface">
                      <img src={invIcons.invTransferH} alt="" className="size-4" />
                    </span>
                    <div className="flex flex-col">
                      <span className="t-md font-medium text-ink">Assign bins</span>
                      <span className="t-sm text-ink-3">
                        {product.warehouse} Warehouse · {product.bin}
                      </span>
                    </div>
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                transition={{ duration: 0.28, ease: easeSoft }}
                className="flex flex-col gap-4"
              >
                {tab === 'overview' && (
                  <>
                    <StockLevelCard product={product} status={st} onExpand={() => navigate('/analytics')} />
                    <div className="flex items-stretch gap-4">
                      <ReorderCard
                        product={product}
                        leadTime={prefSup?.leadTime ?? 5}
                        onCreatePO={(qty) =>
                          showToast({
                            message: `Draft PO created for ${fmt(qty)} ${unitOne(product.unit)}s`,
                            action: { label: 'Open', onClick: () => navigate('/purchase-orders') },
                          })
                        }
                        onAdjust={() => openAdjust(product.id)}
                        onAuto={() => showToast({ message: 'Auto-reorder enabled for this SKU' })}
                      />
                      <ForecastCard product={product} onOpen={() => navigate('/analytics')} />
                    </div>
                    <RecentMovements product={product} onViewAll={() => setTab('movements')} />
                  </>
                )}

                {tab === 'stock' && (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      {product.locations.map((loc) => (
                        <div key={loc.id} className="flex flex-col gap-3 rounded-3xl bg-surface p-5">
                          <div className="flex items-center justify-between">
                            <span className="t-md font-medium text-ink">{loc.warehouse}</span>
                            <Tag tone="neutral">{loc.zone}</Tag>
                          </div>
                          <span className="t-h4 text-ink tabular">
                            {fmt(loc.qty)} <span className="t-sm text-ink-3">{product.unit}s</span>
                          </span>
                          <StockBar p={{ onHand: loc.qty, max: loc.max, rop: Math.round(loc.max * 0.25) }} />
                          <span className="t-sm text-ink-3">
                            Bin {loc.bin} · Reserved {fmt(loc.reserved)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4">
                      <div className="flex items-center justify-between px-2">
                        <h3 className="t-xl text-ink">Bins & batches</h3>
                        <Button
 variant="soft"
 icon={invIcons.invTransferH}
 onClick={() => setTransferState({ open: true })}
                        >
                          Transfer between bins
                        </Button>
                      </div>
                      <div className="flex items-center">
                        <HeaderCell sort={false}>Warehouse</HeaderCell>
                        <HeaderCell w={120} sort={false}>
                          Bin
                        </HeaderCell>
                        <HeaderCell w={136} sort={false}>
                          Batch
                        </HeaderCell>
                        <HeaderCell w={110} sort={false}>
                          Expiry
                        </HeaderCell>
                        <HeaderCell w={140} sort={false}>
                          On hand
                        </HeaderCell>
                        <div className="h-12 w-14 shrink-0" />
                      </div>
                      {product.locations.map((loc) => (
                        <div
                          key={loc.id}
                          onClick={() =>
                            setTransferState({
                              open: true,
                              from: loc.warehouse,
                              bin: loc.bin,
                            })
                          }
                          className="flex cursor-pointer items-center border-b-2 border-line-subtle transition-colors hover:bg-canvas/60"
                        >
                          <Cell>
                            <div className="flex items-center gap-2.5">
                              <img src={invIcons.pdBuildings} alt="" className="size-5" />
                              <span className="t-md font-medium text-ink">{loc.warehouse} Warehouse</span>
                            </div>
                          </Cell>
                          <Cell w={120}>
                            <span className="t-code text-ink">{loc.bin}</span>
                          </Cell>
                          <Cell w={136}>
                            <span className="t-code text-ink-2">{loc.batch}</span>
                          </Cell>
                          <Cell w={110}>
                            <span className="t-sm text-ink-3 tabular">{loc.expiry}</span>
                          </Cell>
                          <Cell w={140}>
                            <StockBar p={{ onHand: loc.qty, max: loc.max, rop: Math.round(loc.max * 0.25) }} />
                          </Cell>
                          <div className="flex h-[72px] w-14 shrink-0 items-center justify-center">
                            <span className="flex size-8 items-center justify-center rounded-full border border-line bg-surface">
                              <img src={invIcons.invTransferH} alt="" className="size-4" />
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {tab === 'movements' && (
                  <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4">
                    <FilterBar>
                      <span className="flex h-10 items-center rounded-full bg-canvas px-4 t-md font-medium text-ink tabular">
                        {filteredMovements.length} Movements
                      </span>
                      <SearchBar
                        value={movSearch}
                        onChange={setMovSearch}
                        placeholder="Search ref, bin, user…"
                        tone="soft"
                      />
                      <FilterPill
                        tone="soft"
                        label="Type"
                        value={movType}
                        options={['All', 'Outbound pick', 'Receipt', 'Transfer', 'Adjustment']}
                        onChange={setMovType}
                        align="right"
                      />
                    </FilterBar>
                    <div className="flex items-center">
                      <HeaderCell w={110} sort={false}>
                        Date
                      </HeaderCell>
                      <HeaderCell sort={false}>Movement</HeaderCell>
                      <HeaderCell w={120} sort={false}>
                        Reference
                      </HeaderCell>
                      <HeaderCell w={170} sort={false}>
                        Location
                      </HeaderCell>
                      <HeaderCell w={96} right sort={false}>
                        Qty
                      </HeaderCell>
                      <HeaderCell w={90} right sort={false}>
                        Balance
                      </HeaderCell>
                    </div>
                    {movPageRows.map((m) => {
                      const ms = movStyle[m.type]
                      return (
                        <div key={m.id} className="flex items-center border-b-2 border-line-subtle">
                          <Cell w={110}>
                            <span className="t-sm text-ink-3 tabular">{m.date}</span>
                          </Cell>
                          <Cell>
                            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${ms.bg}`}>
                              <img src={ms.icon} alt="" className="size-4" />
                            </span>
                            <div className="flex min-w-px flex-1 flex-col">
                              <span className="truncate t-md font-medium text-ink">{m.title}</span>
                              <span className="t-sm text-ink-3">{m.user}</span>
                            </div>
                          </Cell>
                          <Cell w={120}>
                            <span className="t-code text-ink-2">{m.ref}</span>
                          </Cell>
                          <Cell w={170}>
                            <span className="truncate t-sm text-ink-2">{m.location}</span>
                          </Cell>
                          <Cell w={96} right>
                            <span className={`t-md font-medium tabular ${ms.qtyCls}`}>{fmtSigned(m.qty)}</span>
                          </Cell>
                          <Cell w={90} right>
                            <span className="t-md font-medium text-ink tabular">{fmt(m.balance)}</span>
                          </Cell>
                        </div>
                      )
                    })}
                    <Pagination
                      page={movPage}
                      totalPages={Math.max(1, Math.ceil(filteredMovements.length / 6))}
                      totalItems={filteredMovements.length}
                      pageSize={6}
                      onPageChange={setMovPage}
                      unitLabel="movements"
                    />
                  </div>
                )}

                {tab === 'variants' && (
                  <div className="flex flex-col gap-3 rounded-3xl bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col gap-0.5">
                        <h3 className="t-xl text-ink">Variants</h3>
                        <span className="t-sm text-ink-3">
                          {product.variants.length > 0
                            ? `${product.variants.length} active SKUs generated from options`
                            : 'Single SKU item — no variants configured'}
                        </span>
                      </div>
                      <Button
 variant="soft"
 icon={icons.actPen}
 onClick={() => navigate(`/inventory/new?step=4&edit=${product.id}`)}
                      >
                        {product.variants.length > 0 ? 'Edit options' : 'Add variants'}
                      </Button>
                    </div>
                    {product.variants.length === 0 ? (
                      <div className="py-10">
                        <EmptyState
                          icon={icons.emptyBox}
                          title="No variants configured"
                          text="Split this item by size, thickness, or pack size to track individual SKUs."
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        <div className="flex items-center">
                          <HeaderCell sort={false}>Variant</HeaderCell>
                          <HeaderCell w={156} sort={false}>
                            Barcode
                          </HeaderCell>
                          <HeaderCell w={152} sort={false}>
                            On hand
                          </HeaderCell>
                          <HeaderCell w={120} right sort={false}>
                            Unit cost
                          </HeaderCell>
                          <HeaderCell w={140} sort={false}>
                            Status
                          </HeaderCell>
                        </div>
                        {product.variants.map((v) => {
                          const vst = inventoryStatusOf(v)
                          return (
                            <div key={v.id} className="flex items-center border-b-2 border-line-subtle">
                              <Cell>
                                <div className="flex flex-col">
                                  <span className="t-md font-medium text-ink">{v.name}</span>
                                  <span className="t-code text-ink-3">{v.sku}</span>
                                </div>
                              </Cell>
                              <Cell w={156}>
                                <span className="t-code text-ink-2">{v.barcode}</span>
                              </Cell>
                              <Cell w={152}>
                                <StockBar p={v} status={vst} />
                              </Cell>
                              <Cell w={120} right>
                                <span className="t-md font-medium text-ink tabular">
                                  {formatIdr(v.unitCost)}
                                </span>
                              </Cell>
                              <Cell w={140}>
                                <StatusBadge status={vst} size="sm" />
                              </Cell>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'suppliers' && (
                  <div className="flex flex-col gap-3 rounded-3xl bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col gap-0.5">
                        <h3 className="t-xl text-ink">Suppliers</h3>
                        <span className="t-sm text-ink-3">Click Role badge to switch the preferred vendor</span>
                      </div>
                      <Button
 variant="soft"
 icon={icons.plus}
 onClick={() => navigate(`/inventory/new?step=2&edit=${product.id}`)}
                      >
                        Link supplier
                      </Button>
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center">
                        <HeaderCell sort={false}>Supplier</HeaderCell>
                        <HeaderCell w={148} sort={false}>
                          Supplier SKU
                        </HeaderCell>
                        <HeaderCell w={116} right sort={false}>
                          Unit cost
                        </HeaderCell>
                        <HeaderCell w={72} right sort={false}>
                          Lead
                        </HeaderCell>
                        <HeaderCell w={72} right sort={false}>
                          MOQ
                        </HeaderCell>
                        <HeaderCell w={110} sort={false}>
                          Role
                        </HeaderCell>
                      </div>
                      {product.suppliers.map((s) => (
                        <div key={s.id} className="flex items-center border-b-2 border-line-subtle">
                          <Cell>
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas t-sm font-medium text-ink">
                              {s.initials}
                            </span>
                            <div className="flex min-w-px flex-1 flex-col">
                              <span className="truncate t-md font-medium text-ink">{s.name}</span>
                              <span className="t-sm text-ink-3">Last PO: {s.lastPo}</span>
                            </div>
                          </Cell>
                          <Cell w={148}>
                            <span className="t-code text-ink-2">{s.sku}</span>
                          </Cell>
                          <Cell w={116} right>
                            <span className="t-md font-medium text-ink tabular">
                              {formatIdr(s.unitCost)}
                            </span>
                          </Cell>
                          <Cell w={72} right>
                            <span className="t-md text-ink-2 tabular">{s.leadTime}d</span>
                          </Cell>
                          <Cell w={72} right>
                            <span className="t-md text-ink-2 tabular">{s.moq}</span>
                          </Cell>
                          <Cell w={110}>
                            <button
                              type="button"
                              onClick={() => {
                                setPreferredSupplier(product.id, s.id)
                                showToast({ message: `${s.name} set as preferred supplier` })
                              }}
                            >
                              <Tag tone={s.preferred ? 'brand' : 'neutral'}>
                                {s.preferred ? 'Preferred' : 'Alternate'}
                              </Tag>
                            </button>
                          </Cell>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <TransferStockDrawer
        open={transferOpen}
        product={product}
        initialFrom={transferState.from}
        initialBin={transferState.bin}
        onClose={() => {
          setTransferState({ open: false })
          if (params.get('transfer')) {
            const next = new URLSearchParams(params)
            next.delete('transfer')
            setParams(next, { replace: true })
          }
        }}
      />

      <DemoSwitcher
        view={isEmptyState ? 'empty' : 'default'}
        options={['default', 'empty'] as const}
        onChange={setDemoView}
        layoutId="pd-demo-pill"
      />
    </>
  )
}
