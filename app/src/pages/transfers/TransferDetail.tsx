import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import type { TransferStatus } from '../../data/transfers'
import { formatCompactIdr } from '../../data/inventory'
import { icons } from '../../lib/assets'
import { spring, springSoft } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'
import { ReceiveTransferModal } from './ReceiveTransferModal'
import { ResolveDiscrepancyModal } from './ResolveDiscrepancyModal'
import { rd } from '../../lib/dates'

// Figma "Tracker Step" (150:716): lime when done, inverse when current, flat when upcoming.
const trackerSteps: { key: string; label: string; iconDone: string; iconActive: string; time: string }[] = [
  { key: 'requested', label: 'Requested', iconDone: trIcons.stepFile, iconActive: trIcons.stepFile, time: `${rd(-2)}, 07:40` },
  { key: 'approved', label: 'Approved', iconDone: trIcons.stepCheck, iconActive: trIcons.stepCheck, time: `${rd(-2)}, 08:02` },
  { key: 'picked', label: 'Picked', iconDone: trIcons.stepBox, iconActive: trIcons.stepBox, time: `${rd(-2)}, 08:55` },
  { key: 'shipped', label: 'Shipped', iconDone: trIcons.stepDelivery, iconActive: trIcons.deliveryWhite, time: `${rd(-2)}, 09:10` },
  { key: 'in_transit', label: 'In transit', iconDone: trIcons.stepDelivery, iconActive: trIcons.deliveryWhite, time: `${rd(-1)}, 18:00` },
  { key: 'received', label: 'Received', iconDone: trIcons.importDark, iconActive: trIcons.importWhite, time: `${rd(0)}, 14:20` },
]

function stepIndexForStatus(status: TransferStatus): number {
  switch (status) {
    case 'draft':
      return 0
    case 'picking':
      return 2
    case 'in_transit':
      return 4
    case 'receiving':
    case 'discrepancy':
    case 'completed':
      return 5
    case 'cancelled':
      return -1
  }
}

export function TransferDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { transfers, warehouses, updateTransferStatus, showToast } = useStore()

  const transfer = transfers.find((t) => t.id === id) ?? transfers[0]
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [resolveOpen, setResolveOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  if (!transfer) {
    return (
      <main className="flex flex-col items-center py-20">
        <EmptyState
          icon={trIcons.transferH}
          title="Transfer not found"
          text="This shipment doesn't exist or was removed."
          actions={
            <Button variant="dark" size="M" onClick={() => navigate('/transfers')}>
              Back to transfers
            </Button>
          }
        />
      </main>
    )
  }

  const stepIdx = stepIndexForStatus(transfer.status)
  const totalValue = transfer.lines.reduce((s, l) => s + l.shipped * l.unitCost, 0)
  const diffCount = transfer.lines.filter((l) => l.received !== null && l.received !== l.shipped).length
  const destWarehouse = warehouses.find((w) => w.shortName === transfer.toWarehouse)

  return (
    <>
      <PageHeader
        section="Transfers"
        sectionTo="/transfers"
        trail={transfer.ref}
        sectionIcon={icons.navTransfers}
        title={transfer.ref}
        description={`${transfer.fromWarehouse} → ${transfer.toWarehouse} · ${transfer.createdAt.replace(/^Created/, 'created')} by ${transfer.createdBy} · ${transfer.lines.length} items`}
        actions={
          <>
            <motion.button
              type="button"
              aria-label="Print delivery note"
              onClick={() => showToast({ message: `${transfer.ref}-delivery-note.pdf sent to printer` })}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={spring}
              className="size-10 shrink-0 rounded-full"
            >
              <img src={trIcons.printBtn} alt="" className="size-10" />
            </motion.button>
            <Button
 variant="surface"
 size="L"
 icon={trIcons.chat}

 onClick={() => showToast({ message: `Calling ${transfer.driver}…` })}
            >
              Contact driver
            </Button>
            {transfer.status === 'draft' ? (
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.arrowRight}
 onClick={() => {
                  updateTransferStatus(transfer.id, 'picking')
                  showToast({ message: `${transfer.ref} moved to Picking` })
                }}
              >
                Start picking
              </Button>
            ) : transfer.status === 'picking' ? (
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.arrowRight}
 onClick={() => {
                  updateTransferStatus(transfer.id, 'in_transit')
                  showToast({ message: `${transfer.ref} dispatched · In transit` })
                }}
              >
                Dispatch truck
              </Button>
            ) : transfer.status === 'discrepancy' ? (
              <Button
 variant="accent"
 size="L"

 accentIcon={trIcons.dangerTriangle}
 onClick={() => setResolveOpen(true)}
              >
                Resolve discrepancy
              </Button>
            ) : transfer.status === 'completed' || transfer.status === 'cancelled' ? (
              <Button
 variant="dark"
 size="L"
 icon={trIcons.printer}
 className="[&>img]:brightness-0 [&>img]:invert"
                onClick={() => showToast({ message: `${transfer.ref}-receipt.pdf downloaded` })}
              >
                Export receipt
              </Button>
            ) : (
              <Button
 variant="accent"
 size="L"

 accentIcon={trIcons.receiveIcon}
 onClick={() => setReceiveOpen(true)}
              >
                Receive transfer
              </Button>
            )}
          </>
        }
      />

      <AnimatePresence>
        {!bannerDismissed && transfer.status === 'discrepancy' && (
          <AlertBanner
            tone="warn"
            title={`Received with ${Math.max(1, diffCount)} discrepancy`}
            text={transfer.discrepancyNote || 'Count variance flagged on dock check-in. Resolve to close transfer.'}
            action={
              <Button variant="surface" size="M" onClick={() => setResolveOpen(true)}>
                Resolve
              </Button>
            }
            onDismiss={() => setBannerDismissed(true)}
          />
        )}
        {!bannerDismissed && transfer.status === 'completed' && (
          <AlertBanner
            tone="ok"
            title="Transfer completed"
            text={`All received stock has been put away at ${transfer.toWarehouse} Warehouse.`}
            action={
              destWarehouse ? (
                <Button variant="surface" size="M" onClick={() => navigate(`/warehouses/${destWarehouse.id}`)}>
                  View {transfer.toWarehouse}
                </Button>
              ) : undefined
            }
            onDismiss={() => setBannerDismissed(true)}
          />
        )}
      </AnimatePresence>

      <Card className="gap-6">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 lg:flex-nowrap lg:items-center lg:gap-8">
          <div className="flex w-[calc(50%-8px)] min-w-0 shrink-0 flex-col lg:w-[280px]">
            <span className="t-sm text-ink-3">From</span>
            <p className="mt-1 t-h5 text-ink">{transfer.fromWarehouse} Warehouse</p>
            <p className="mt-1 t-sm text-ink-3">{transfer.fromDock}</p>
            <p className="mt-1 t-sm font-medium text-ink">{transfer.shippedAt}</p>
          </div>

          <div className="relative order-last h-[120px] min-w-0 basis-full lg:order-none lg:basis-auto lg:flex-1">
            <img src={trIcons.routeStart} alt="" className="absolute top-16 left-0 size-4" />
            <img src={trIcons.routeEnd} alt="" className="absolute top-16 right-0 size-4" />
            <div className="absolute top-[70px] right-4 left-4 h-1">
              <img src={trIcons.routeTodo} alt="" className="absolute inset-0 block size-full max-w-none" />
              <motion.div
                className="absolute inset-y-0 left-0 overflow-hidden"
                initial={{ width: '0%' }}
                animate={{ width: `${Math.max(6, Math.min(94, transfer.progressPct))}%` }}
                transition={{ ...springSoft, delay: 0.1 }}
              >
                <img src={trIcons.routeDone} alt="" className="block h-1 w-[2000px] max-w-none" />
              </motion.div>
            </div>
            <motion.div
              className="absolute top-12 -ml-6"
              initial={{ left: '0%' }}
              animate={{ left: `${Math.max(6, Math.min(94, transfer.progressPct))}%` }}
              transition={{ ...springSoft, delay: 0.1 }}
            >
              <motion.span
                className="flex size-12 items-center justify-center rounded-full bg-brand"
                animate={{ y: [0, -2, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img src={trIcons.deliveryDark} alt="" className="size-[22px]" />
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springSoft, delay: 0.5 }}
                className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-full bg-inverse px-3 py-1 t-sm font-medium whitespace-nowrap text-white"
              >
                {transfer.progressLabel}
              </motion.span>
            </motion.div>
            <p className="absolute top-24 left-1/2 -translate-x-1/2 t-sm whitespace-nowrap text-ink-3">
              {transfer.distanceKm} km · Toll Trans-Java
            </p>
          </div>

          <div className="flex w-[calc(50%-8px)] min-w-0 shrink-0 flex-col items-end text-right lg:w-[280px]">
            <span className="t-sm text-ink-3">To</span>
            <p className="mt-1 t-h5 text-ink">{transfer.toWarehouse} Warehouse</p>
            <p className="mt-1 t-sm text-ink-3">{transfer.toDock}</p>
            <p className={`mt-1 t-sm font-medium ${transfer.delayed ? 'text-err-text' : 'text-ink'}`}>
              {transfer.eta === '—' ? transfer.etaSub : `ETA ${transfer.eta}`}
            </p>
          </div>
        </div>

        <div className="no-scrollbar flex items-start overflow-x-auto rounded-2xl bg-canvas p-4">
          {trackerSteps.map((st, idx) => {
            const done = stepIdx > idx || (idx === 5 && transfer.status === 'completed')
            const current = !done && stepIdx === idx
            const last = idx === trackerSteps.length - 1
            return (
              <div key={st.key} className="flex min-w-[112px] flex-1 flex-col gap-3 lg:min-w-px">
                <div className="flex items-center gap-2">
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ ...springSoft, delay: 0.05 + idx * 0.06 }}
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${
                      done ? 'bg-brand' : current ? 'bg-inverse' : 'bg-canvas'
                    }`}
                  >
                    <img src={current ? st.iconActive : st.iconDone} alt="" className={`size-[18px] ${!done && !current ? 'opacity-40' : ''}`} />
                  </motion.span>
                  {!last && (
                    <span className="relative h-0.5 min-w-px flex-1">
                      <img src={trIcons.connTodo} alt="" className="absolute inset-0 block size-full max-w-none" />
                      <motion.span
                        className="absolute inset-y-0 left-0 overflow-hidden"
                        initial={{ width: '0%' }}
                        animate={{ width: done ? '100%' : '0%' }}
                        transition={{ ...springSoft, delay: 0.1 + idx * 0.06 }}
                      >
                        <img src={trIcons.connDone} alt="" className="block h-0.5 w-[400px] max-w-none" />
                      </motion.span>
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-0.5 whitespace-nowrap">
                  <p className={`t-md ${current ? 'font-medium text-ink' : done ? 'text-ink' : 'text-ink-3'}`}>{st.label}</p>
                  <p className="t-sm text-ink-3">
                    {done ? st.time : current ? (transfer.eta === '—' ? 'Active' : `ETA ${transfer.etaSub}`) : '—'}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <Card className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="t-xl text-ink">Items · {transfer.lines.length}</h2>
              <p className="mt-1 t-sm text-ink-3">
                {transfer.unitsCount} units · {transfer.pallets} pallets
              </p>
            </div>
            <Button
 variant="soft"
 size="M"
 icon={trIcons.fileText}

 onClick={() => showToast({ message: `Packing list for ${transfer.ref} ready` })}
            >
              Packing list
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="h-12 text-left t-md text-ink-3">
                  <th className="px-4 font-normal">Product</th>
                  <th className="w-[136px] px-4 font-normal">Batch</th>
                  <th className="w-[112px] px-4 font-normal">From bin</th>
                  <th className="w-24 px-4 text-right font-normal">Shipped</th>
                  <th className="w-24 px-4 text-right font-normal">Received</th>
                </tr>
              </thead>
              <tbody>
                {transfer.lines.map((l) => {
                  const diff = l.received !== null && l.received !== l.shipped
                  return (
                    <tr
                      key={l.id}
                      onClick={() => navigate(`/inventory/${l.productId}`)}
                      className="h-[72px] cursor-pointer border-t-2 border-line-subtle transition-colors hover:bg-canvas"
                    >
                      <td className="px-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas">
                            <img src={icons.productBox} alt="" className="size-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate t-md font-medium text-ink">{l.name}</p>
                            <p className="truncate font-mono text-[12px] text-ink-3">{l.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 font-mono text-[12px] text-ink-2">{l.batch}</td>
                      <td className="px-4 font-mono text-[12px] text-ink-2">{l.fromBin}</td>
                      <td className="px-4 text-right t-md font-medium text-ink tabular">{l.shipped}</td>
                      <td
                        className={`px-4 text-right t-md font-medium tabular ${
                          l.received === null ? 'text-ink-disabled' : diff ? 'text-warn-text' : 'text-ok-text'
                        }`}
                      >
                        {l.received === null ? '—' : l.received}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <aside className="flex w-full shrink-0 flex-col gap-4 xl:w-[400px]">
          <Card>
            <h2 className="t-xl text-ink">Shipment</h2>
            <div className="flex flex-col gap-3">
              {[
                ['Priority', transfer.priority, false],
                ['Carrier', transfer.carrier, false],
                ['Vehicle', transfer.vehicle, false],
                ['Driver', transfer.driver, false],
                ['Seal no.', transfer.sealNo, true],
                ['Value', formatCompactIdr(totalValue), false],
              ].map(([k, v, mono]) => (
                <div key={String(k)} className="flex items-center justify-between gap-4 t-md">
                  <span className="text-ink-3">{k}</span>
                  <span className={mono ? 'font-mono text-[12px] text-ink' : 'font-medium text-ink'}>{v}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {[
                { name: `${transfer.ref}-delivery-note.pdf`, meta: '182 KB · auto-generated' },
                { name: 'seal-photo.jpg', meta: `1.1 MB · uploaded by ${transfer.createdBy}` },
              ].map((file) => (
                <button
                  key={file.name}
                  type="button"
                  onClick={() => showToast({ message: `Opened ${file.name}` })}
                  className="flex items-center gap-3 rounded-2xl bg-canvas p-2.5 text-left transition-colors hover:bg-hover"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                    <img src={trIcons.gallery} alt="" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate t-md font-medium text-ink">{file.name}</span>
                    <span className="block truncate t-sm text-ink-3">{file.meta}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="t-xl text-ink">Activity</h2>
            <div className="flex flex-col gap-3">
              {transfer.activity.map((ev) => {
                const badge =
                  ev.kind === 'receive'
                    ? { bg: 'bg-ok-bg', icon: trIcons.checkCircleOk }
                    : ev.kind === 'discrepancy'
                      ? { bg: 'bg-warn-bg', icon: trIcons.dangerTriangle }
                      : ev.kind === 'ship'
                        ? { bg: 'bg-info-bg', icon: trIcons.arrowRightUp }
                        : ev.kind === 'pick'
                          ? { bg: 'bg-err-bg', icon: trIcons.exportErr }
                          : { bg: 'bg-canvas', icon: trIcons.pen }
                return (
                  <div key={ev.id} className="flex items-center gap-3">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${badge.bg}`}>
                      <img src={badge.icon} alt="" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="t-md font-medium text-ink">{ev.title}</p>
                      <p className="t-sm text-ink-3">{ev.meta}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </aside>
      </div>

      <ReceiveTransferModal
        key={`recv-${transfer.id}-${receiveOpen ? 'open' : 'closed'}`}
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        transfer={transfer}
        onDiscrepancyFlagged={() => setResolveOpen(true)}
      />

      <ResolveDiscrepancyModal
        key={`res-${transfer.id}-${resolveOpen ? 'open' : 'closed'}`}
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
        transfer={transfer}
      />
    </>
  )
}
