import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Chip, Field, NumberStepper, SelectField, TextArea } from '../../components/ui/Form'
import { Drawer } from '../../components/ui/Overlay'
import { warehouseNames, type CatalogProduct, type WarehouseName } from '../../data/inventory'
import { icons } from '../../lib/assets'
import { fmt } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { spring } from '../../lib/motion'
import { useStore } from '../../state/store'
import { rd } from '../../lib/dates'

const priorities = ['Normal', 'Urgent', 'Scheduled'] as const
const shipDates = [`Today, ${rd(-2)}`, `Tomorrow, ${rd(-1)}`, `${rd(1, { weekday: true })}`] as const

function TransferStockForm({
  product,
  initialFrom,
  initialBin,
  onClose,
}: {
  product: CatalogProduct
  initialFrom?: WarehouseName
  initialBin?: string
  onClose: () => void
}) {
  const { transferStock, showToast } = useStore()
  const startFrom = initialFrom ?? (product.locations[0]?.warehouse ?? (product.warehouse as WarehouseName))
  const startTo = warehouseNames.find((w) => w !== startFrom) ?? 'Semarang'
  const startAvail = product.locations.find((l) => l.warehouse === startFrom)?.qty ?? product.onHand

  const [fromWh, setFromWh] = useState<WarehouseName>(startFrom)
  const [toWh, setToWh] = useState<WarehouseName>(startTo)
  const [qty, setQty] = useState(Math.max(1, Math.min(24, startAvail || 1)))
  const [shipDate, setShipDate] = useState<string>(shipDates[0])
  const [priority, setPriority] = useState<(typeof priorities)[number]>('Normal')
  const [note, setNote] = useState('')

  const fromLoc = product.locations.find((l) => l.warehouse === fromWh)
  const toLoc = product.locations.find((l) => l.warehouse === toWh)
  const fromAvail = Math.max(0, (fromLoc?.qty ?? 0) - (fromLoc?.reserved ?? 0))
  const fromTotal = fromLoc?.qty ?? 0
  const toTotal = toLoc?.qty ?? 0
  const maxTransfer = Math.max(1, fromTotal)
  const clampedQty = Math.min(qty, maxTransfer)
  const fromAfter = Math.max(0, fromTotal - clampedQty)
  const toAfter = toTotal + clampedQty

  const swapWarehouses = () => {
    setFromWh(toWh)
    setToWh(fromWh)
  }

  const handleSubmit = () => {
    if (fromTotal <= 0 || clampedQty <= 0) return
    const undo = transferStock({
      id: product.id,
      fromWarehouse: fromWh,
      toWarehouse: toWh,
      qty: clampedQty,
      fromBin: initialBin ?? fromLoc?.bin,
      toBin: toLoc?.bin,
      priority,
      shipDate,
      note: note.trim() || undefined,
    })
    onClose()
    showToast({
      message: `Transfer created · ${fmt(clampedQty)} ${product.unit}s ${fromWh} → ${toWh}`,
      action: { label: 'Undo', onClick: undo },
    })
  }

  return (
    <>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas">
          <img src={invIcons.invTransferH} alt="" className="size-5" />
        </span>
        <div className="flex min-w-px flex-1 flex-col gap-0.5">
          <h2 className="t-h4 text-ink">Transfer stock</h2>
          <p className="truncate t-sm text-ink-3">
            {product.name} · {product.sku}
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close transfer drawer"
          onClick={onClose}
          whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-10 items-center justify-center rounded-full border border-line bg-surface"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <div className="flex min-h-px flex-1 flex-col gap-5 overflow-y-auto pr-1">
        <div className="relative flex flex-col gap-3">
          <SelectField
            label="From warehouse"
            required
            leadingIcon={invIcons.apMapPoint}
            helper={
              fromLoc
                ? `${fmt(fromAvail)} ${product.unit}s available (${fmt(fromTotal)} on hand · ${fromLoc.zone} · Bin ${initialBin ?? fromLoc.bin})`
                : `0 ${product.unit}s at ${fromWh}`
            }
            value={fromWh}
            options={warehouseNames.map((w) => {
              const l = product.locations.find((x) => x.warehouse === w)
              return { value: w, label: `${w} Warehouse`, helper: `${fmt(l?.qty ?? 0)} ${product.unit}` }
            })}
            onChange={(val) => {
              const next = val as WarehouseName
              setFromWh(next)
              if (next === toWh) setToWh(warehouseNames.find((w) => w !== next) ?? 'Surabaya')
            }}
          />

          <div className="flex justify-end pr-2">
            <motion.button
              type="button"
              aria-label="Swap warehouses"
              onClick={swapWarehouses}
              whileTap={{ rotate: 180, scale: 0.92 }}
              transition={spring}
              className="flex size-8 items-center justify-center rounded-full"
            >
              <img src={invIcons.pdSwap} alt="" className="size-8" />
            </motion.button>
          </div>

          <SelectField
            label="To warehouse"
            required
            leadingIcon={invIcons.apMapPoint}
            helper={
              toLoc
                ? `Currently ${fmt(toTotal)} ${product.unit}s · ${toLoc.zone} · Bin ${toLoc.bin}`
                : 'New location · will assign Zone A · A-01'
            }
            value={toWh}
            options={warehouseNames
              .filter((w) => w !== fromWh)
              .map((w) => {
                const l = product.locations.find((x) => x.warehouse === w)
                return { value: w, label: `${w} Warehouse`, helper: `${fmt(l?.qty ?? 0)} ${product.unit}` }
              })}
            onChange={(val) => setToWh(val as WarehouseName)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <NumberStepper
            label="Quantity"
            required
            value={clampedQty}
            unit={product.unit}
            min={1}
            max={maxTransfer}
            helper={`Max ${fmt(fromTotal)} ${product.unit}s`}
            onChange={setQty}
          />
          <SelectField
            label="Ship date"
            leadingIcon={invIcons.pdCalendar}
            value={shipDate}
            options={shipDates}
            onChange={setShipDate}
          />
        </div>

        <Field label="Priority">
          <div className="flex flex-wrap items-center gap-2">
            {priorities.map((p) => (
              <Chip
                key={p}
                label={p}
                selected={priority === p}
                onClick={() => setPriority(p)}
              />
            ))}
          </div>
        </Field>

        <TextArea
          label="Note"
          hint="Optional"
          placeholder="Add carrier instructions or reason for transfer…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-canvas p-4">
          <div className="flex flex-col gap-0.5">
            <span className="t-sm text-ink-3">After transfer · {fromWh}</span>
            <div className="flex items-center gap-1.5 t-md font-medium tabular">
              <span className="text-ink-2">{fmt(fromTotal)}</span>
              <span className="text-ink-3">→</span>
              <span className={fromAfter <= product.minQty ? 'text-warn-text' : 'text-ink'}>
                {fmt(fromAfter)} {product.unit}s
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-0.5 text-right">
            <span className="t-sm text-ink-3">After transfer · {toWh}</span>
            <div className="flex items-center gap-1.5 t-md font-medium tabular">
              <span className="text-ink-2">{fmt(toTotal)}</span>
              <span className="text-ink-3">→</span>
              <span className="text-ok-text">
                {fmt(toAfter)} {product.unit}s
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line-subtle pt-4">
        <Button variant="soft" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button
 variant="accent"
 accentIcon={icons.arrowRight}
 disabled={fromTotal <= 0}
 onClick={handleSubmit}
 className="flex-1"
>
          Create transfer
        </Button>
      </div>
    </>
  )
}

export function TransferStockDrawer({
  open,
  product,
  initialFrom,
  initialBin,
  onClose,
}: {
  open: boolean
  product: CatalogProduct
  initialFrom?: WarehouseName
  initialBin?: string
  onClose: () => void
}) {
  return (
    <Drawer open={open} onClose={onClose} width={560} label="Transfer stock">
      {open && (
        <TransferStockForm
          key={`${product.id}-${initialFrom ?? 'default'}-${initialBin ?? ''}`}
          product={product}
          initialFrom={initialFrom}
          initialBin={initialBin}
          onClose={onClose}
        />
      )}
    </Drawer>
  )
}
