import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { DatePickerField, NumberStepper, SelectField, TextInput, Toggle } from '../../components/ui/Form'
import { Drawer } from '../../components/ui/Overlay'
import type { PurchaseOrderRecord } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { fadeUp, springSnappy, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { useStore } from '../../state/store'

export function ReceiveGoodsDrawer({
  po,
  open,
  onClose,
}: {
  po: PurchaseOrderRecord | null
  open: boolean
  onClose: () => void
}) {
  const { warehouses, receivePO, showToast } = useStore()

  const openLines = useMemo(() => (po ? po.lines.filter((l) => l.ordered - l.received > 0) : []), [po])
  const dockOptions = useMemo(() => {
    const wh = warehouses.map((w) => `${w.name} · Dock 2`)
    return po && !wh.includes(po.shipToDock) ? [po.shipToDock, ...wh] : wh
  }, [warehouses, po])

  const [dock, setDock] = useState(po?.shipToDock ?? 'Semarang Warehouse · Dock 2')
  const [deliveryNote, setDeliveryNote] = useState('SJ-SL-22410')
  const [closeRemaining, setCloseRemaining] = useState(false)

  const [qtyMap, setQtyMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {}
    openLines.forEach((l, idx) => {
      const rem = Math.max(0, l.ordered - l.received)
      // Mirror Figma 160:14696 short-shipped demo on multi-line partial POs so toggle shows live short count.
      init[l.id] = idx === 1 && rem >= 40 ? rem - 4 : rem
    })
    return init
  })

  const [batchMap, setBatchMap] = useState<Record<string, { batch: string; expiry: string }>>(() => {
    const init: Record<string, { batch: string; expiry: string }> = {}
    openLines.forEach((l, idx) => {
      init[l.id] = {
        batch: l.batch ?? `B-2410-0${5 + idx}`,
        expiry: l.expiry ?? (idx % 2 === 0 ? '14 Oct 2027' : '30 Sep 2027'),
      }
    })
    return init
  })

  if (!po) return null

  const totalRemaining = openLines.reduce((s, l) => s + Math.max(0, l.ordered - l.received), 0)
  const totalReceivingNow = openLines.reduce((s, l) => s + (qtyMap[l.id] ?? 0), 0)
  const shortUnits = Math.max(0, totalRemaining - totalReceivingNow)

  function confirmGrn() {
    if (!po || totalReceivingNow <= 0) return
    const { grnRef, totalReceivedNow } = receivePO(po.id, qtyMap, {
      dock,
      deliveryNote,
      closeRemaining,
      batchesByLineId: batchMap,
    })
    showToast({
      message: `${grnRef} created · ${totalReceivedNow} units received into ${po.shipToWarehouse}`,
    })
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} label={`Receive goods · ${po.ref}`} width={560}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="t-h4 text-ink">Receive goods · {po.ref}</h2>
          <p className="mt-1 t-sm text-ink-3">
            New GRN-0095 · {totalRemaining} units remaining
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close receive goods drawer"
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          transition={springSnappy}
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-canvas"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField
          label="Receive at"
          required
          leadingIcon={poIcons.warehouseLead}
          value={dock}
          options={dockOptions}
          onChange={setDock}
        />
        <TextInput
          label="Delivery note"
          value={deliveryNote}
          onChange={(e) => setDeliveryNote(e.target.value)}
        />
      </div>

      <motion.div
        variants={stagger(0.05, 0.02)}
        initial="hidden"
        animate="show"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1"
      >
        {openLines.length === 0 ? (
          <p className="py-10 text-center t-md text-ink-3">All ordered lines have already been received.</p>
        ) : (
          openLines.map((line) => {
            const rem = Math.max(0, line.ordered - line.received)
            const cur = qtyMap[line.id] ?? 0
            const lineShort = Math.max(0, rem - cur)
            const isPartial = cur > 0 && cur < rem
            const meta = batchMap[line.id] ?? { batch: 'B-2410-05', expiry: '14 Oct 2027' }

            return (
              <motion.div
                key={line.id}
                variants={fadeUp}
                layout
                className={`flex flex-col gap-3 rounded-2xl p-4 transition-colors ${
                  isPartial ? 'bg-warn-bg' : 'bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate t-md font-medium text-ink">{line.name}</p>
                    <p className={`t-sm ${isPartial ? 'text-warn-text' : 'text-ink-3'}`}>
                      {isPartial ? `${rem} remaining · receiving ${cur} (${lineShort} short)` : `${rem} remaining`}
                    </p>
                  </div>
                  <div className="w-[164px] shrink-0">
                    <NumberStepper
                      value={cur}
                      min={0}
                      max={rem}
                      step={2}
                      onChange={(next) => setQtyMap((prev) => ({ ...prev, [line.id]: next }))}
                    />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {cur > 0 && !isPartial && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
                      animate={{ opacity: 1, height: 'auto', transitionEnd: { overflow: 'visible' } }}
                      exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                      transition={springSoft}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      <TextInput
                        label="Batch"
                        required
                        value={meta.batch}
                        onChange={(e) =>
                          setBatchMap((prev) => ({
                            ...prev,
                            [line.id]: { ...meta, batch: e.target.value },
                          }))
                        }
                      />
                      <DatePickerField
                        label="Expiry"
                        required
                        align="right"
                        leadingIcon={poIcons.calendarLead}
                        value={meta.expiry}
                        onChange={(next) =>
                          setBatchMap((prev) => ({
                            ...prev,
                            [line.id]: { ...meta, expiry: next },
                          }))
                        }
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })
        )}
      </motion.div>

      <div className="flex flex-col gap-4 pt-1">
        <Toggle
          label={`Close remaining ${shortUnits} units`}
          description="Mark as short-shipped; supplier will not send the rest"
          checked={closeRemaining}
          onChange={setCloseRemaining}
        />

        <div className="flex items-center gap-3">
          <Button variant="soft" size="L" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
 variant="accent"
 size="L"
 className="flex-1"
 disabled={totalReceivingNow <= 0}
 accentIcon={poIcons.checkDark}
 onClick={confirmGrn}
>
            Create GRN · {totalReceivingNow} units
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
