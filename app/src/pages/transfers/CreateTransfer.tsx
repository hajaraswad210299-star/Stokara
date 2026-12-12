import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { NumberStepper, SelectField, TextArea, TextInput } from '../../components/ui/Form'
import { FormActionBar } from '../../components/ui/FormActionBar'
import { formatCompactIdr, warehouseNames } from '../../data/inventory'
import {
  productUnitWeightKg,
  warehouseStockForProduct,
  type TransferLine,
  type TransferPriority,
} from '../../data/transfers'
import { icons } from '../../lib/assets'
import { spring } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'
import { AddItemsDrawer } from './AddItemsDrawer'
import { rd } from '../../lib/dates'

const carriers = ['Internal fleet · CDD box', 'Internal fleet · Wingbox', '3PL · Nusajaya Cargo']
const priorities: TransferPriority[] = ['Normal', 'Urgent', 'Scheduled']

export function CreateTransfer() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { warehouses, products, transfers, createTransfer, showToast } = useStore()
  const nextRef = `TR-${String(Math.max(0, ...transfers.map((t) => Number(t.ref.replace(/\D/g, '')) || 0)) + 1).padStart(4, '0')}`

  const initFrom = searchParams.get('from')
  const initTo = searchParams.get('to')
  const warehouseLabels = warehouses.map((w) => w.shortName)
  const fallbackNames = warehouseLabels.length >= 2 ? warehouseLabels : warehouseNames

  const [fromWh, setFromWh] = useState<string>(
    initFrom && fallbackNames.some((n) => n === initFrom) ? initFrom : 'Surabaya',
  )
  const [toWh, setToWh] = useState<string>(
    initTo && fallbackNames.some((n) => n === initTo) && initTo !== initFrom ? initTo : 'Semarang',
  )
  const [shipDate, setShipDate] = useState(`${rd(1, { year: true })} · 08:00`)
  const [carrier, setCarrier] = useState(carriers[0])
  const [priority, setPriority] = useState<TransferPriority>('Normal')
  const [note, setNote] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [formError, setFormError] = useState('')

  const [lines, setLines] = useState<TransferLine[]>(() => {
    const initSource = initFrom && fallbackNames.some((n) => n === initFrom) ? initFrom : 'Surabaya'
    const p1 = products[0]
    const p6 = products[5]
    const p5 = products[4]
    const seed: TransferLine[] = []
    if (p1) {
      const stock = warehouseStockForProduct(p1, initSource)
      seed.push({
        id: 'init-l1',
        productId: p1.id,
        sku: p1.sku,
        name: p1.name,
        unit: p1.unit,
        unitCost: p1.unitCost,
        weightKg: productUnitWeightKg(p1.id),
        batch: 'B-2410-02',
        fromBin: stock.bin === '—' ? p1.bin : stock.bin,
        shipped: 24,
        received: null,
      })
    }
    if (p6) {
      const stock = warehouseStockForProduct(p6, initSource)
      seed.push({
        id: 'init-l2',
        productId: p6.id,
        sku: p6.sku,
        name: p6.name,
        unit: p6.unit,
        unitCost: p6.unitCost,
        weightKg: productUnitWeightKg(p6.id),
        batch: '—',
        fromBin: stock.bin === '—' ? p6.bin : stock.bin,
        shipped: 60,
        received: null,
      })
    }
    if (p5) {
      const stock = warehouseStockForProduct(p5, initSource)
      seed.push({
        id: 'init-l3',
        productId: p5.id,
        sku: p5.sku,
        name: p5.name,
        unit: p5.unit,
        unitCost: p5.unitCost,
        weightKg: productUnitWeightKg(p5.id),
        batch: 'B-2409-14',
        fromBin: stock.bin === '—' ? p5.bin : stock.bin,
        shipped: 8,
        received: null,
      })
    }
    return seed
  })

  const destWarehouseObj = useMemo(
    () => warehouses.find((w) => w.shortName === toWh),
    [warehouses, toWh],
  )

  const totalUnits = lines.reduce((s, l) => s + l.shipped, 0)
  const totalValue = lines.reduce((s, l) => s + l.shipped * l.unitCost, 0)
  const totalWeight = Math.round(lines.reduce((s, l) => s + l.shipped * l.weightKg, 0))

  function availableForLine(productId: string): number {
    const p = products.find((item) => item.id === productId)
    if (!p) return 999
    const loc = p.locations.find((l) => l.warehouse === fromWh)
    if (loc) return loc.qty
    return p.warehouse === fromWh ? p.onHand : 999
  }

  function swapWarehouses() {
    setFromWh(toWh)
    setToWh(fromWh)
    setFormError('')
  }

  function submit(asDraft: boolean) {
    if (fromWh === toWh) {
      setFormError('Destination warehouse must differ from origin warehouse.')
      return
    }
    if (!asDraft && lines.length === 0) {
      setFormError('Add at least 1 item to create a transfer.')
      return
    }
    setFormError('')
    const { id, ref } = createTransfer({
      fromWarehouse: fromWh,
      toWarehouse: toWh,
      shipDate,
      carrier,
      priority,
      note: note.trim() || undefined,
      asDraft,
      lines,
    })
    showToast({
      message: asDraft ? `${ref} saved to drafts` : `Transfer ${ref} created · ${fromWh} → ${toWh}`,
      action: { label: 'Open transfer', onClick: () => navigate(`/transfers/${id}`) },
    })
    navigate('/transfers')
  }

  return (
    <>
      <PageHeader
        section="Transfers"
        sectionTo="/transfers"
        sectionIcon={icons.navTransfers}
        title="New transfer"
        description={`Draft · ${nextRef}`}
        actions={
          <Button variant="ghost" size="L" onClick={() => navigate('/transfers')}>
            Cancel
          </Button>
        }
      />

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Card>
            <div>
              <h2 className="t-xl text-ink">Route</h2>
              <p className="mt-1 t-sm text-ink-3">Where stock moves from and to</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <SelectField
                  label="From"
                  required
                  leadingIcon={trIcons.warehouseLead}
                  value={`${fromWh} Warehouse`}
                  options={fallbackNames.map((n) => `${n} Warehouse`)}
                  onChange={(v) => {
                    setFromWh(v.replace(/ Warehouse$/, ''))
                    setFormError('')
                  }}
                />
              </div>
              <motion.button
                type="button"
                aria-label="Swap origin and destination"
                onClick={swapWarehouses}
                whileHover={{ rotate: 180 }}
                whileTap={{ scale: 0.9 }}
                transition={spring}
                className="mb-1 size-10 shrink-0 self-center rounded-full sm:self-end"
              >
                <img src={trIcons.swapH} alt="" className="size-10" />
              </motion.button>
              <div className="flex-1">
                <SelectField
                  label="To"
                  required
                  leadingIcon={trIcons.warehouseLead}
                  value={`${toWh} Warehouse`}
                  options={fallbackNames.map((n) => `${n} Warehouse`)}
                  onChange={(v) => {
                    setToWh(v.replace(/ Warehouse$/, ''))
                    setFormError('')
                  }}
                  error={fromWh === toWh ? 'Must differ from origin' : undefined}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextInput
                label="Ship date"
                required
                leadingIcon={trIcons.calendar}
                value={shipDate}
                onChange={(e) => setShipDate(e.target.value)}
              />
              <SelectField
                label="Carrier"
                required
                leadingIcon={trIcons.carrierDelivery}
                value={carrier}
                options={carriers}
                onChange={setCarrier}
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="t-md font-medium text-ink">Priority</span>
              <div className="flex flex-wrap gap-2">
                {priorities.map((p) => {
                  const active = priority === p
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`min-h-10 rounded-full px-4 py-2 t-md font-medium transition-colors ${
                        active ? 'bg-inverse text-white' : 'bg-surface text-ink hover:bg-canvas'
                      }`}
                    >
                      {p}
                    </button>
                  )
                })}
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">Items · {lines.length}</h2>
                <p className="mt-1 t-sm text-ink-3">
                  {totalUnits} units · est. {totalWeight} kg
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
 variant="soft"
 size="M"
 icon={trIcons.scanBarcode}

 onClick={() => {
                    showToast({ message: 'Barcode scanner ready — adding matched SKU from source warehouse' })
                    setDrawerOpen(true)
                  }}
                >
                  Scan barcode
                </Button>
                <Button variant="dark" size="M" icon={icons.plusWhite} onClick={() => setDrawerOpen(true)}>
                  Add items
                </Button>
              </div>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl bg-canvas py-10 text-center">
                <p className="t-md font-medium text-ink">No items added yet</p>
                <p className="t-sm text-ink-3">Pick products available in {fromWh} Warehouse.</p>
                <Button variant="dark" size="M" icon={icons.plusWhite} onClick={() => setDrawerOpen(true)}>
                  Add items
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse">
                  <thead>
                    <tr className="h-12 text-left t-md text-ink-3">
                      <th className="px-4 font-normal">Product</th>
                      <th className="w-[112px] px-4 text-right font-normal">Available</th>
                      <th className="w-[200px] px-4 font-normal">Qty to send</th>
                      <th className="w-16 px-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line) => {
                      const avail = availableForLine(line.productId)
                      const over = line.shipped > avail
                      return (
                        <motion.tr
                          key={line.id}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="h-[72px] border-b-2 border-line-subtle"
                        >
                          <td className="px-4">
                            <div className="flex items-center gap-3">
                              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-canvas">
                                <img src={icons.productBox} alt="" className="size-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate t-md font-medium text-ink">{line.name}</p>
                                <p className="truncate font-mono text-[12px] text-ink-3">
                                  {line.sku} · {line.fromBin}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className={`px-4 text-right t-md font-medium tabular ${over ? 'text-err-text' : 'text-ink'}`}>
                            {avail}
                          </td>
                          <td className="px-4">
                            <NumberStepper
                              value={line.shipped}
                              unit={line.unit}
                              min={1}
                              max={Math.max(avail, line.shipped)}
                              step={2}
                              error={over}
                              onChange={(qty) =>
                                setLines((list) => list.map((l) => (l.id === line.id ? { ...l, shipped: qty } : l)))
                              }
                            />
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
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <TextArea
              label="Note for receiving team"
              hint="Optional"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Handling instructions, dock preference, or seal info…"
            />
          </Card>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-4 xl:w-[400px]">
          <Card>
            <h2 className="t-xl text-ink">Summary</h2>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-4">
              <div>
                <span className="block t-sm text-ink-3">From</span>
                <span className="t-lg font-medium text-ink">{fromWh}</span>
              </div>
              <img src={icons.arrowRight} alt="" className="size-[18px] brightness-0" />
              <div className="text-right">
                <span className="block t-sm text-ink-3">To</span>
                <span className="t-lg font-medium text-ink">{toWh}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {[
                ['Items', `${lines.length} SKUs`],
                ['Units', `${totalUnits}`],
                ['Est. value', formatCompactIdr(totalValue)],
                ['Est. weight', `${totalWeight} kg`],
                ['Distance', '348 km'],
                ['Est. arrival', `${rd(1)}, 14:00`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between t-md">
                  <span className="text-ink-3">{k}</span>
                  <span className="font-medium text-ink tabular">{v}</span>
                </div>
              ))}
            </div>
          </Card>

          {destWarehouseObj && destWarehouseObj.utilization >= 85 && (
            <div className="flex items-start gap-3 rounded-3xl bg-warn-bg p-4">
              <img src={trIcons.dangerTriangle} alt="" className="mt-0.5 size-[18px] shrink-0" />
              <p className="t-sm text-ink">
                {destWarehouseObj.shortName} is at {destWarehouseObj.utilization}% capacity. Received stock will go to
                Staging until bins free up.
              </p>
            </div>
          )}

          {formError && (
            <div className="rounded-2xl bg-err-bg p-3 t-sm font-medium text-err-text">{formError}</div>
          )}
        </aside>
      </div>

      <FormActionBar
        stepLabel={`New transfer · ${nextRef}`}
        autosave="Draft saved just now"
        actions={
          <>
            <Button variant="soft" size="L" onClick={() => submit(true)}>
              Save draft
            </Button>
            <Button variant="accent" size="L" accentIcon={icons.arrowRight} onClick={() => submit(false)}>
              Create transfer
            </Button>
          </>
        }
      />

      <AddItemsDrawer
        key={`${fromWh}-${toWh}-${drawerOpen ? 'open' : 'closed'}`}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        fromWarehouse={fromWh}
        toWarehouse={toWh}
        existingLines={lines}
        onConfirm={setLines}
      />
    </>
  )
}
