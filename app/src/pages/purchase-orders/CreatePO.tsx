import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DatePickerField, NumberStepper, SelectField, TextInput } from '../../components/ui/Form'
import { FormActionBar } from '../../components/ui/FormActionBar'
import { Modal } from '../../components/ui/Overlay'
import { SearchBar } from '../../components/ui/Pills'
import { formatCompactIdr, formatIdr } from '../../data/inventory'
import type { POLine } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { fadeUp, spring, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { supIcons } from '../../lib/supplierAssets'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'
import { rd } from '../../lib/dates'

export function CreatePO() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { suppliers, warehouses, products, purchaseOrders, createPO, showToast } = useStore()

  const nextNum = Math.max(2216, ...purchaseOrders.map((p) => Number(p.ref.replace(/\D/g, '')) || 0)) + 1
  const nextRef = `PO-${nextNum}`

  const paramSupId = searchParams.get('supplier')
  const paramProdId = searchParams.get('product')
  const paramQty = Number(searchParams.get('qty')) || 0

  const initialSupplier = useMemo(() => {
    if (paramSupId) {
      const exact = suppliers.find((s) => s.id === paramSupId)
      if (exact) return exact
    }
    if (paramProdId) {
      const byProd = suppliers.find((s) => s.products.some((sp) => sp.productId === paramProdId))
      if (byProd) return byProd
    }
    return suppliers[0]
  }, [suppliers, paramSupId, paramProdId])

  const [supplierId, setSupplierId] = useState(initialSupplier?.id ?? 'sup-1')
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === supplierId) ?? suppliers[0],
    [suppliers, supplierId],
  )

  const shipToOptions = useMemo(
    () => warehouses.map((w) => `${w.name} · Dock 2`),
    [warehouses],
  )
  const [shipTo, setShipTo] = useState(
    shipToOptions.find((o) => o.includes('Semarang')) ?? shipToOptions[0] ?? 'Semarang Warehouse · Dock 2',
  )
  const [expectedDate, setExpectedDate] = useState(`${rd(7, { year: true })}`)
  const [referenceNote, setReferenceNote] = useState('Reorder · Oct week 4')
  const [ropBannerOpen, setRopBannerOpen] = useState(true)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [formError, setFormError] = useState('')

  const [lines, setLines] = useState<POLine[]>(() => {
    if (paramProdId) {
      const cat = products.find((p) => p.id === paramProdId)
      const supItem = initialSupplier?.products.find((sp) => sp.productId === paramProdId)
      if (cat || supItem) {
        return [
          {
            id: `cpo-prefill-${paramProdId}`,
            productId: cat?.id ?? supItem?.productId,
            name: supItem?.name ?? cat?.name ?? 'Stretch Film 500mm · 23µm',
            sku: supItem?.sku ?? cat?.sku ?? 'SKU-SF-500-014',
            unit: supItem?.unit ?? cat?.unit ?? 'roll',
            unitCost: supItem?.unitCost ?? cat?.unitCost ?? 42500,
            ordered: paramQty > 0 ? paramQty : Math.max(24, cat?.suggest || 200),
            received: 0,
          },
        ]
      }
    }

    // Seed matching Figma Create PO 159:13770 (4 suggested items totaling ~26.5M).
    const sup = initialSupplier ?? suppliers[0]
    const defaults: POLine[] = [
      {
        id: 'cpo-1',
        productId: 'p1',
        name: sup.products[0]?.name ?? 'Stretch Film 500mm · 23µm',
        sku: sup.products[0]?.sku ?? 'SKU-SF-500-014',
        unit: 'roll',
        unitCost: sup.products[0]?.unitCost ?? 42500,
        ordered: 400,
        received: 0,
      },
      {
        id: 'cpo-2',
        productId: 'p1',
        name: sup.products[2]?.name ?? 'Stretch Film 300mm · 23µm',
        sku: sup.products[2]?.sku ?? 'SKU-SF-300-012',
        unit: 'roll',
        unitCost: sup.products[2]?.unitCost ?? 33500,
        ordered: 120,
        received: 0,
      },
      {
        id: 'cpo-3',
        productId: 'p6',
        name: sup.products[3]?.name ?? 'Carton Box 40×30×30',
        sku: sup.products[3]?.sku ?? 'SKU-CB-403-108',
        unit: 'pcs',
        unitCost: sup.products[3]?.unitCost ?? 6800,
        ordered: 200,
        received: 0,
      },
      {
        id: 'cpo-4',
        productId: 'p5',
        name: sup.products[4]?.name ?? 'Pallet Wrap Cutter',
        sku: sup.products[4]?.sku ?? 'SKU-PW-CT-009',
        unit: 'pcs',
        unitCost: sup.products[4]?.unitCost ?? 64000,
        ordered: 24,
        received: 0,
      },
    ]
    return defaults
  })

  function changeSupplier(nextId: string) {
    setSupplierId(nextId)
    const nextSup = suppliers.find((s) => s.id === nextId)
    if (nextSup && nextSup.products.length > 0 && !paramProdId) {
      setLines(
        nextSup.products.slice(0, 3).map((sp, i) => ({
          id: `cpo-s-${sp.id}-${i}`,
          productId: sp.productId,
          name: sp.name,
          sku: sp.sku,
          unit: sp.unit,
          unitCost: sp.unitCost,
          ordered: sp.moq,
          received: 0,
        })),
      )
    }
  }

  const missingRopItems = useMemo(() => {
    const inSkus = new Set(lines.map((l) => l.sku))
    const pTape = products.find((p) => p.id === 'p3')
    const pDisp = products.find((p) => p.id === 'p4')
    const raw = [
      pTape ? { productId: 'p3', name: 'Packing Tape 48mm', sku: 'SKU-PT-48-020', unit: 'roll', unitCost: 11500, qty: 120 } : null,
      pDisp ? { productId: 'p4', name: 'Film Dispenser Handle', sku: 'SKU-FD-HD-002', unit: 'pcs', unitCost: 145000, qty: 24 } : null,
    ]
    return raw.filter((x): x is NonNullable<typeof x> => x !== null && !inSkus.has(x.sku))
  }, [lines, products])

  function addSuggestedPair() {
    setLines((prev) => [
      ...prev,
      ...missingRopItems.map((it) => ({
        id: `cpo-add-${it.productId}`,
        productId: it.productId,
        name: it.name,
        sku: it.sku,
        unit: it.unit,
        unitCost: it.unitCost,
        ordered: it.qty,
        received: 0,
      })),
    ])
    setRopBannerOpen(false)
    showToast({ message: `Added ${missingRopItems.length} low-stock products to ${nextRef}` })
  }

  function addCatalogProduct(productId: string) {
    const p = products.find((item) => item.id === productId)
    if (!p) return
    const supMatch = selectedSupplier?.products.find((sp) => sp.productId === p.id)
    setLines((prev) => {
      if (prev.some((l) => l.sku === (supMatch?.sku ?? p.sku))) {
        return prev.map((l) =>
          l.sku === (supMatch?.sku ?? p.sku) ? { ...l, ordered: l.ordered + (supMatch?.moq ?? 12) } : l,
        )
      }
      return [
        ...prev,
        {
          id: `cpo-${p.id}-${prev.length + 1}`,
          productId: p.id,
          name: supMatch?.name ?? p.name,
          sku: supMatch?.sku ?? p.sku,
          unit: p.unit,
          unitCost: supMatch?.unitCost ?? p.unitCost,
          ordered: Math.max(p.suggest || 24, supMatch?.moq ?? 12),
          received: 0,
        },
      ]
    })
    setPickerOpen(false)
  }

  const subtotal = lines.reduce((s, l) => s + l.ordered * l.unitCost, 0)
  const vat = Math.round(subtotal * 0.11)
  const total = subtotal + vat
  const needsApproval = total > 10000000

  function submit(asDraft: boolean) {
    if (!selectedSupplier) {
      setFormError('Select a supplier first.')
      return
    }
    if (lines.length === 0 || lines.some((l) => l.ordered <= 0)) {
      setFormError('Add at least 1 item with order qty > 0.')
      return
    }
    setFormError('')
    const { id, ref, status } = createPO({
      supplierId: selectedSupplier.id,
      shipToWarehouse: shipTo,
      expectedDate,
      referenceNote,
      asDraft,
      lines,
    })

    showToast({
      message:
        status === 'draft'
          ? `${ref} saved to drafts`
          : status === 'awaiting_approval'
            ? `${ref} submitted for Admin approval`
            : `${ref} approved and sent to ${selectedSupplier.name}`,
      action: { label: 'Open PO', onClick: () => navigate(`/purchase-orders/${id}`) },
    })
    navigate(`/purchase-orders/${id}`)
  }

  const modalProducts = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase()
    return products
      .filter((p) => p.status === 'active')
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
  }, [products, pickerQuery])

  return (
    <>
      <PageHeader
        section="Purchase Orders"
        sectionTo="/purchase-orders"
        sectionIcon={poIcons.sectionIcon}
        title="New purchase order"
        description={`Draft · ${nextRef}`}
        actions={
          <Button variant="ghost" size="M" onClick={() => navigate('/purchase-orders')}>
            Cancel
          </Button>
        }
      />

      <motion.div
        variants={stagger(0.06, 0.04)}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4 xl:flex-row xl:items-start"
      >
        <motion.div variants={fadeUp} className="flex min-w-0 flex-1 flex-col gap-4">
          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <h2 className="t-xl text-ink">Supplier &amp; delivery</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Supplier"
                required
                leadingIcon={supIcons.buildings}
                value={supplierId}
                options={suppliers.map((s) => ({
                  value: s.id,
                  label: s.status === 'preferred' ? `${s.name} · Preferred` : s.name,
                }))}
                helper={
                  selectedSupplier
                    ? `${selectedSupplier.paymentTerms} · lead time ${selectedSupplier.leadTimeDays} days · min. order IDR ${formatCompactIdr(selectedSupplier.minOrder)}`
                    : undefined
                }
                onChange={changeSupplier}
              />
              <SelectField
                label="Ship to"
                required
                leadingIcon={poIcons.warehouseLead}
                value={shipTo}
                options={shipToOptions}
                onChange={setShipTo}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DatePickerField
                label="Expected date"
                required
                leadingIcon={poIcons.calendarLead}
                value={expectedDate}
                helper={`Order date + ${selectedSupplier?.leadTimeDays ?? 5} days lead time`}
                onChange={setExpectedDate}
              />
              <TextInput
                label="Reference"
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="Optional internal reference…"
              />
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">Items · {lines.length}</h2>
                <p className="mt-1 t-sm text-ink-3">Suggested from reorder points</p>
              </div>
              <Button variant="soft" size="M" icon={icons.plus} onClick={() => setPickerOpen(true)}>
                Add product
              </Button>
            </div>

            <AnimatePresence>
              {ropBannerOpen && missingRopItems.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap items-center gap-3 rounded-2xl bg-info-bg px-4 py-3"
                >
                  <img src={poIcons.infoBlue} alt="" className="size-4 shrink-0" />
                  <p className="min-w-0 flex-1 t-sm text-ink">
                    <span className="font-medium text-info-text">
                      {missingRopItems.length} more products from this supplier are below ROP
                    </span>{' '}
                    <span className="text-ink-2">
                      {missingRopItems.map((m) => m.name).join(', ')}
                    </span>
                  </p>
                  <Button variant="surface" size="M" onClick={addSuggestedPair}>
                    {missingRopItems.length === 2 ? 'Add both' : 'Add all'}
                  </Button>
                  <button
                    type="button"
                    aria-label="Dismiss suggestion"
                    onClick={() => setRopBannerOpen(false)}
                    className="p-1 text-ink-3 hover:text-ink"
                  >
                    <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {lines.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl bg-canvas py-10 text-center">
                <p className="t-md font-medium text-ink">No line items yet</p>
                <p className="t-sm text-ink-3">Add products to include in this purchase order.</p>
                <Button variant="dark" size="M" icon={icons.plusWhite} onClick={() => setPickerOpen(true)}>
                  Add product
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse">
                  <thead>
                    <tr className="h-12 text-left t-md text-ink-3">
                      <th className="px-3 font-normal">Product</th>
                      <th className="w-[108px] px-2 font-normal">On hand</th>
                      <th className="w-[82px] px-2 text-right font-normal">Suggested</th>
                      <th className="w-[172px] px-2 font-normal">Order qty</th>
                      <th className="w-[88px] px-2 text-right font-normal">Unit cost</th>
                      <th className="w-[84px] px-2 text-right font-normal">Line total</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence initial={false}>
                      {lines.map((line) => {
                        const prod = products.find((p) => p.id === line.productId)
                        const onHand = prod?.onHand ?? 84
                        const rop = prod?.rop ?? 120
                        const low = onHand <= rop
                        const suggested = prod?.suggest || (line.productId === 'p1' ? 416 : 0)
                        const lineTotal = line.ordered * line.unitCost

                        return (
                          <motion.tr
                            key={line.id}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -12 }}
                            transition={springSoft}
                            className="h-[72px] border-b-2 border-line-subtle last:border-b-0"
                          >
                          <td className="max-w-[200px] px-3 py-2">
                            <div className="flex items-center gap-3">
                              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas">
                                <img src={icons.productBox} alt="" className="size-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate t-md font-medium text-ink">{line.name}</p>
                                <p className="truncate t-code text-ink-3">{line.sku}</p>
                              </div>
                            </div>
                          </td>
                          <td className={`px-2 t-sm font-medium whitespace-nowrap ${low ? 'text-warn-text' : 'text-ink'}`}>
                            {onHand} <span className="font-normal text-ink-3">/ ROP {rop}</span>
                          </td>
                          <td className="px-2 text-right t-md text-ink tabular">{suggested}</td>
                          <td className="px-2">
                            <NumberStepper
                              value={line.ordered}
                              min={1}
                              max={9999}
                              step={10}
                              onChange={(qty) =>
                                setLines((list) => list.map((l) => (l.id === line.id ? { ...l, ordered: qty } : l)))
                              }
                            />
                          </td>
                          <td className="px-2 text-right t-md font-medium text-ink tabular">
                            {line.unitCost.toLocaleString('en-US')}
                          </td>
                          <td className="px-2 text-right t-md font-medium text-ink tabular">
                            {formatCompactIdr(lineTotal).replace(/^IDR\s*/, '')}
                          </td>
                          <td className="px-2 text-center">
                            <motion.button
                              type="button"
                              aria-label={`Remove ${line.name}`}
                              onClick={() => setLines((list) => list.filter((l) => l.id !== line.id))}
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              transition={spring}
                              className="mx-auto block size-8 rounded-full"
                            >
                              <img src={trIcons.trashBtn} alt="" className="size-8" />
                            </motion.button>
                          </td>
                          </motion.tr>
                        )
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </motion.div>

        {/* Summary Column */}
        <motion.aside variants={fadeUp} className="flex w-full shrink-0 flex-col gap-4 xl:w-[400px]">
          <Card>
            <h2 className="t-xl text-ink">Summary</h2>
            <div className="flex flex-col gap-3">
              {[
                [`Subtotal · ${lines.length} ${lines.length === 1 ? 'item' : 'items'}`, formatIdr(subtotal)],
                ['Discount', '− IDR 0'],
                ['VAT 11%', formatIdr(vat)],
                ['Shipping', 'Included'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between t-md">
                  <span className="text-ink-3">{k}</span>
                  <span className="font-medium text-ink tabular">{v}</span>
                </div>
              ))}
            </div>
            <div className="flex items-baseline justify-between rounded-2xl bg-canvas p-4">
              <span className="t-lg font-medium text-ink">Total</span>
              <span className="t-h3 font-light text-ink tabular">IDR {formatCompactIdr(total)}</span>
            </div>
          </Card>

          {needsApproval && (
            <div className="flex items-start gap-3 rounded-3xl bg-warn-bg p-4">
              <img src={poIcons.shieldCheckWarn} alt="" className="mt-0.5 size-[18px] shrink-0" />
              <p className="t-sm text-ink">
                Orders above IDR 10M need Admin approval. You are the approver (Admin) — review and approve it right
                after submitting.
              </p>
            </div>
          )}

          {formError && (
            <div className="rounded-2xl bg-err-bg p-3 t-sm font-medium text-err-text">{formError}</div>
          )}
        </motion.aside>
      </motion.div>

      <FormActionBar
        stepLabel={`New purchase order · ${nextRef}`}
        autosave="Draft saved just now"
        actions={
          <>
            <Button variant="soft" size="L" onClick={() => submit(true)}>
              Save draft
            </Button>
            <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.arrowRightDark}

 onClick={() => submit(false)}
            >
              Submit &amp; review
            </Button>
          </>
        }
      />

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} label="Add product to PO" width={540}>
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
          <div>
            <h2 className="t-h4 text-ink">Add product</h2>
            <p className="t-sm text-ink-3">Pick items for {selectedSupplier?.name}</p>
          </div>
          <button
            type="button"
            aria-label="Close product picker"
            onClick={() => setPickerOpen(false)}
            className="flex size-10 items-center justify-center rounded-full border border-line bg-surface hover:bg-canvas"
          >
            <img src={icons.drawerClose} alt="" className="size-4" />
          </button>
        </div>
        <SearchBar value={pickerQuery} onChange={setPickerQuery} placeholder="Search SKU or name…" />
        <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
          {modalProducts.map((p) => (
            <div
              key={p.id}
              onClick={() => addCatalogProduct(p.id)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-canvas p-3 transition-colors hover:bg-hover"
            >
              <div className="min-w-0">
                <p className="truncate t-md font-medium text-ink">{p.name}</p>
                <p className="t-code text-ink-3">
                  {p.sku} · {p.onHand} {p.unit} on hand
                </p>
              </div>
              <span className="shrink-0 t-md font-medium text-ink tabular">{formatIdr(p.unitCost)}</span>
            </div>
          ))}
          </div>
        </div>
      </Modal>
    </>
  )
}
