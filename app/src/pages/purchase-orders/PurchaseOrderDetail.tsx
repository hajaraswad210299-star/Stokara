import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/Feedback'
import { formatCompactIdr, formatIdr } from '../../data/inventory'
import { calcPoSubtotal, calcPoTotal, calcPoVat, type POStatus } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { easeSoft, fadeUp, spring, springSoft, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { supIcons } from '../../lib/supplierAssets'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'
import { ApprovePOModal } from './ApprovePOModal'
import { ReceiveGoodsDrawer } from './ReceiveGoodsDrawer'
import { RejectPOModal } from './RejectPOModal'
import { rd } from '../../lib/dates'

type StepState = 'done' | 'active' | 'idle' | 'error'

function trackerSteps(status: POStatus, dates: Record<string, string | undefined>) {
  if (status === 'rejected') {
    return [
      { label: 'Created', meta: dates.created ?? `${rd(0)}, 10:14`, state: 'done' as StepState, icon: poIcons.fileTextDark },
      { label: 'Rejected', meta: dates.rejected ?? 'Claire N.', state: 'error' as StepState, icon: poIcons.closeErr },
      { label: 'Sent to supplier', meta: '—', state: 'idle' as StepState, icon: poIcons.letterGray },
      { label: 'Partially received', meta: '—', state: 'idle' as StepState, icon: poIcons.importLimeCircle },
      { label: 'Received', meta: '—', state: 'idle' as StepState, icon: poIcons.checkDark },
      { label: 'Closed', meta: '—', state: 'idle' as StepState, icon: poIcons.lockGray },
    ]
  }
  if (status === 'cancelled') {
    return [
      { label: 'Created', meta: dates.created ?? `${rd(-17)}, 13:22`, state: 'done' as StepState, icon: poIcons.fileTextDark },
      { label: 'Approved', meta: dates.approved ?? `${rd(-17)}, 15:00`, state: 'done' as StepState, icon: poIcons.shieldCheckGreen },
      { label: 'Sent to supplier', meta: dates.sent ?? `${rd(-17)}, 15:02`, state: 'done' as StepState, icon: poIcons.letterLime },
      { label: 'Cancelled', meta: dates.cancelled ?? 'Claire N.', state: 'error' as StepState, icon: poIcons.closeErr },
      { label: 'Received', meta: '—', state: 'idle' as StepState, icon: poIcons.checkDark },
      { label: 'Closed', meta: '—', state: 'idle' as StepState, icon: poIcons.lockGray },
    ]
  }

  const order: POStatus[] = ['draft', 'awaiting_approval', 'approved', 'partially_received', 'received']
  const idx = order.indexOf(status)

  return [
    {
      label: status === 'draft' ? 'Draft' : 'Created',
      meta: dates.created ?? '—',
      state: (idx === 0 ? 'active' : 'done') as StepState,
      icon: poIcons.fileTextDark,
    },
    {
      label: idx === 1 ? 'Awaiting approval' : 'Approved',
      meta: dates.approved ?? '—',
      state: (idx === 1 ? 'active' : idx > 1 ? 'done' : 'idle') as StepState,
      icon: idx === 1 ? poIcons.shieldCheckDark : idx > 1 ? poIcons.shieldCheckGreen : poIcons.shieldCheckGray,
    },
    {
      label: 'Sent to supplier',
      meta: dates.sent ?? '—',
      state: (idx === 2 ? 'active' : idx > 2 ? 'done' : 'idle') as StepState,
      icon: idx >= 2 ? poIcons.letterLime : poIcons.letterGray,
    },
    {
      label: 'Partially received',
      meta: dates.partiallyReceived ?? '—',
      state: (idx === 3 ? 'active' : idx > 3 ? 'done' : 'idle') as StepState,
      icon: poIcons.importLimeCircle,
    },
    {
      label: 'Received',
      meta: dates.received ?? '—',
      state: (idx === 4 ? 'active' : 'idle') as StepState,
      icon: poIcons.checkDark,
    },
    {
      label: 'Closed',
      meta: dates.closed ?? (idx === 4 ? 'after invoice match' : '—'),
      state: 'idle' as StepState,
      icon: poIcons.lockGray,
    },
  ]
}

export function PurchaseOrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { purchaseOrders, submitPO, requestPOChanges, deletePO, cancelPO, showToast } = useStore()

  const po = purchaseOrders.find((p) => p.id === id) ?? purchaseOrders[0]
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [bannerOpen, setBannerOpen] = useState(true)

  if (!po) {
    return (
      <div className="flex min-h-[480px] items-center justify-center rounded-3xl bg-surface p-8">
        <EmptyState
          icon={poIcons.sectionIcon}
          title="Purchase order not found"
          text="This PO may have been deleted."
          actions={
            <Button variant="dark" size="L" onClick={() => navigate('/purchase-orders')}>
              Back to Purchase Orders
            </Button>
          }
        />
      </div>
    )
  }

  const subtotal = calcPoSubtotal(po)
  const vat = calcPoVat(po)
  const total = calcPoTotal(po)
  const steps = trackerSteps(po.status, po.timelineDates)

  const subtitle =
    po.status === 'draft'
      ? `${po.supplierName} → Gudang ${po.shipToWarehouse} · draft · created ${po.createdDate.replace(/^Created /, '')} by ${po.createdBy}`
      : po.status === 'awaiting_approval'
        ? `${po.supplierName} → Gudang ${po.shipToWarehouse} · submitted ${po.createdDate.replace(/^Created /, '')} by ${po.requestedBy}`
        : po.status === 'received'
          ? `${po.supplierName} → Gudang ${po.shipToWarehouse} · fully received ${po.timelineDates.received ?? po.expectedDate}`
          : po.status === 'rejected'
            ? `${po.supplierName} → Gudang ${po.shipToWarehouse} · rejected by Claire Nakamura`
            : po.status === 'cancelled'
              ? `${po.supplierName} → Gudang ${po.shipToWarehouse} · cancelled by Claire Nakamura`
              : `${po.supplierName} → ${po.shipToWarehouse} Warehouse · ${po.createdDate.toLowerCase()} by ${po.createdBy}`

  return (
    <>
      <PageHeader
        section="Purchase Orders"
        sectionTo="/purchase-orders"
        sectionIcon={poIcons.sectionIcon}
        title={po.ref}
        description={subtitle}
        actions={
          <>
            {po.status === 'draft' && (
              <>
                <HeaderAction>
                  <Button
 variant="ghost"
 size="L"
 className="text-err-text hover:bg-err-bg/50"
 onClick={() => {
                      deletePO(po.id)
                      showToast({ message: `${po.ref} draft deleted` })
                      navigate('/purchase-orders')
                    }}
                  >
                    Delete draft
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button variant="surface" size="L" icon={poIcons.editPen} onClick={() => navigate(`/purchase-orders/new?supplier=${po.supplierId}`)}>
                    Edit
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.arrowRightDark}
 onClick={() => {
                      submitPO(po.id)
                      showToast({ message: `${po.ref} submitted for review` })
                    }}
                  >
                    Submit &amp; review
                  </Button>
                </HeaderAction>
              </>
            )}

            {po.status === 'awaiting_approval' && (
              <>
                <HeaderAction>
                  <Button
 variant="ghost"
 size="L"
 className="text-err-text hover:bg-err-bg/60"
 onClick={() => setRejectOpen(true)}
                  >
                    Reject
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="surface"
 size="L"
 onClick={() => {
                      requestPOChanges(po.id, 'Requested line adjustments')
                      showToast({ message: `${po.ref} returned to draft for edits` })
                    }}
                  >
                    Request changes
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.checkDark}
 onClick={() => setApproveOpen(true)}
                  >
                    Approve
                  </Button>
                </HeaderAction>
              </>
            )}

            {(po.status === 'approved' || po.status === 'partially_received') && (
              <>
                <HeaderAction>
                  <button
                    type="button"
                    aria-label="Export PO PDF"
                    onClick={() => showToast({ message: `Exported ${po.ref}.pdf` })}
                    className="flex size-10 items-center justify-center rounded-full bg-surface transition-colors hover:bg-hover"
                  >
                    <img src={poIcons.exportIcon} alt="" className="size-4" />
                  </button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="surface"
 size="L"
 icon={poIcons.letterOutline}
 onClick={() => showToast({ message: `Email drafted to ${po.supplierName}` })}
                  >
                    Email supplier
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.receiveDark}
 onClick={() => setReceiveOpen(true)}
                  >
                    Receive goods
                  </Button>
                </HeaderAction>
              </>
            )}

            {po.status === 'received' && (
              <>
                <HeaderAction>
                  <Button
 variant="surface"
 size="L"
 icon={poIcons.fileTextDark}
 onClick={() => showToast({ message: `Invoice matched with ${po.ref}` })}
                  >
                    Match invoice
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.lockGray}
 onClick={() => showToast({ message: `${po.ref} closed after invoice verification` })}
                  >
                    Close PO
                  </Button>
                </HeaderAction>
              </>
            )}

            {po.status === 'rejected' && (
              <>
                <HeaderAction>
                  <Button
 variant="surface"
 size="L"
 onClick={() => navigate(`/purchase-orders/new?supplier=${po.supplierId}`)}
                  >
                    Duplicate
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.editPen}
 onClick={() => {
                      requestPOChanges(po.id, 'Revised pricing for resubmission')
                      showToast({ message: `${po.ref} reopened as draft` })
                    }}
                  >
                    Revise &amp; resubmit
                  </Button>
                </HeaderAction>
              </>
            )}

            {po.status === 'cancelled' && (
              <>
                <HeaderAction>
                  <Button
 variant="surface"
 size="L"
 onClick={() => navigate(`/purchase-orders/new?supplier=${po.supplierId}`)}
                  >
                    Duplicate
                  </Button>
                </HeaderAction>
                <HeaderAction>
                  <Button
 variant="accent"
 size="L"
 accentIcon={poIcons.arrowRightDark}
 onClick={() => navigate('/purchase-orders/new')}
                  >
                    Reorder elsewhere
                  </Button>
                </HeaderAction>
              </>
            )}
          </>
        }
      />

      {/* State Banners */}
      <AnimatePresence>
        {bannerOpen && po.status === 'awaiting_approval' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springSoft}
            className="flex flex-wrap items-center gap-3 rounded-3xl bg-warn-bg px-5 py-3.5"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-surface/60">
              <img src={poIcons.shieldCheckWarn} alt="" className="size-4" />
            </span>
            <p className="min-w-0 flex-1 t-md text-ink">
              <span className="font-medium text-warn-text">Waiting for your approval</span>{' '}
              <span>{formatCompactIdr(total)} · above the IDR 10M limit · submitted 2 days ago</span>
            </p>
            <button type="button" aria-label="Dismiss banner" onClick={() => setBannerOpen(false)} className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-black/5">
              <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
            </button>
          </motion.div>
        )}

        {bannerOpen && po.status === 'received' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springSoft}
            className="flex flex-wrap items-center gap-3 rounded-3xl bg-ok-bg px-5 py-3.5"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-surface/70">
              <img src={supIcons.checkGreen} alt="" className="size-4" />
            </span>
            <p className="min-w-0 flex-1 t-md text-ink">
              <span className="font-medium text-ok-text">
                All items received · {po.unitsReceivedDisplay} of {po.unitsOrderedDisplay} units
              </span>{' '}
              <span>
                GRN-0093 + GRN-0095 {po.claimRef ? `· short-shipped claim ${po.claimRef} sent to supplier` : ''}
              </span>
            </p>
            {po.claimRef && (
              <Button variant="surface" size="M" onClick={() => showToast({ message: `Viewing claim ${po.claimRef}` })}>
                View claim
              </Button>
            )}
            <button type="button" aria-label="Dismiss banner" onClick={() => setBannerOpen(false)} className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-black/5">
              <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
            </button>
          </motion.div>
        )}

        {bannerOpen && po.status === 'rejected' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springSoft}
            className="flex flex-wrap items-center gap-3 rounded-3xl bg-err-bg px-5 py-3.5"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-surface/70">
              <img src={poIcons.closeErr} alt="" className="size-4" />
            </span>
            <p className="min-w-0 flex-1 t-md text-ink">
              <span className="font-medium text-err-text">Rejected · {po.rejectReason ?? 'Price above contract'}</span>{' '}
              <span>{po.rejectComment ?? 'Revise the price or change supplier.'}</span>
            </p>
            <Button variant="surface" size="M" onClick={() => showToast({ message: po.rejectComment || 'Rejected by Claire N.' })}>
              View comment
            </Button>
            <button type="button" aria-label="Dismiss banner" onClick={() => setBannerOpen(false)} className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-black/5">
              <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
            </button>
          </motion.div>
        )}

        {bannerOpen && po.status === 'cancelled' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springSoft}
            className="flex flex-wrap items-center gap-3 rounded-3xl bg-info-bg px-5 py-3.5"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-surface/70">
              <img src={poIcons.infoBlue} alt="" className="size-4" />
            </span>
            <p className="min-w-0 flex-1 t-md text-ink">
              <span className="font-medium text-info-text">{po.cancelReason ?? 'Cancelled · supplier out of stock'}</span>{' '}
              <span>{po.cancelNote ?? 'No goods were received.'}</span>
            </p>
            <button type="button" aria-label="Dismiss banner" onClick={() => setBannerOpen(false)} className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-black/5">
              <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6-Step Horizontal Status Tracker */}
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card>
          {/* One row on every screen; scrolls sideways when it doesn't fit. */}
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1">
            {steps.map((s, idx) => {
              const circleCls =
                s.state === 'done'
                  ? 'bg-brand text-ink'
                  : s.state === 'active'
                    ? 'bg-inverse text-white ring-4 ring-brand/30'
                    : s.state === 'error'
                      ? 'bg-err-bg text-err-text'
                      : 'bg-canvas text-ink-3'
              const lineDone = s.state === 'done'

              return (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springSoft, delay: idx * 0.045 }}
                  className="flex min-w-[168px] flex-1 flex-col gap-2.5"
                >
                  <div className="flex items-center gap-2">
                    <motion.span
                      whileHover={{ scale: 1.08 }}
                      transition={spring}
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors ${circleCls}`}
                    >
                      <img
                        src={s.icon}
                        alt=""
                        className={`size-[18px] ${s.state === 'active' ? 'brightness-0 invert' : ''}`}
                      />
                    </motion.span>
                    {idx < steps.length - 1 && (
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.45, delay: 0.1 + idx * 0.05, ease: easeSoft }}
                        style={{ transformOrigin: 'left' }}
                        className={`h-0.5 flex-1 ${
                          lineDone ? 'bg-ok' : 'border-t-2 border-dashed border-line-strong bg-transparent'
                        }`}
                      />
                    )}
                  </div>
                  <div className="whitespace-nowrap">
                    <p className={`t-md ${s.state === 'idle' ? 'text-ink-3' : 'font-medium text-ink'}`}>{s.label}</p>
                    <p className="t-sm text-ink-3">{s.meta}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </Card>
      </motion.div>

      <motion.div
        variants={stagger(0.06, 0.04)}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4 xl:flex-row xl:items-start"
      >
        {/* Left Items Table */}
        <motion.div variants={fadeUp} className="min-w-0 flex-1">
          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="t-xl text-ink">Items · {po.lines.length}</h2>
                <p className="mt-1 t-sm text-ink-3">
                  {po.unitsOrderedDisplay} units ordered · {po.unitsReceivedDisplay} received
                </p>
              </div>
              <div className="flex items-center gap-2">
                {['draft', 'awaiting_approval', 'approved', 'partially_received'].includes(po.status) && (
                  <Button
 variant="ghost"
 size="M"
 className="text-err-text hover:bg-err-bg/50"
 onClick={() => {
                      cancelPO(po.id, 'Cancelled by buyer')
                      showToast({ message: `${po.ref} cancelled` })
                    }}
                  >
                    Cancel PO
                  </Button>
                )}
                <Button
 variant="soft"
 size="M"
 icon={poIcons.editPen}
 onClick={() => showToast({ message: `Line editing enabled on ${po.ref}` })}
                >
                  Edit lines
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse">
                <thead>
                  <tr className="h-12 text-left t-md text-ink-3">
                    <th className="px-4 font-normal">Product</th>
                    <th className="w-[112px] px-4 text-right font-normal">Unit cost</th>
                    <th className="w-[88px] px-4 text-right font-normal">Ordered</th>
                    <th className="w-[184px] px-4 font-normal">Received</th>
                    <th className="w-[112px] px-4 text-right font-normal">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {po.lines.map((line, idx) => {
                    const pct = line.ordered > 0 ? Math.min(100, Math.round((line.received / line.ordered) * 100)) : 0
                    const fill = pct >= 100 ? 'bg-ok' : 'bg-warn'
                    return (
                      <motion.tr
                        key={line.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...springSoft, delay: idx * 0.03 }}
                        className="h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/50"
                      >
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-3">
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-canvas">
                              <img src={icons.productBox} alt="" className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate t-md font-medium text-ink">{line.name}</p>
                              <p className="truncate t-code text-ink-3">{line.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 text-right t-md font-medium text-ink tabular">
                          {line.unitCost.toLocaleString('en-US')}
                        </td>
                        <td className="px-4 text-right t-md font-medium text-ink tabular">{line.ordered}</td>
                        <td className="px-4">
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-baseline gap-1 tabular">
                              <span className="t-md font-medium text-ink">{line.received}</span>
                              <span className="t-sm text-ink-3">/ {line.ordered}</span>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                              {pct > 0 && (
                                <motion.div
                                  className={`h-full rounded-full ${fill}`}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.04, ease: easeSoft }}
                                />
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 text-right t-md font-medium text-ink tabular">
                          {formatCompactIdr(line.ordered * line.unitCost).replace(/^IDR\s*/, '')}
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>

        {/* Right Side Cards */}
        <motion.aside variants={fadeUp} className="flex w-full shrink-0 flex-col gap-4 xl:w-[400px]">
          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <h2 className="t-xl text-ink">Summary</h2>
            <div className="flex flex-col gap-3">
              {[
                ['Subtotal', formatIdr(subtotal)],
                ['VAT 11%', formatIdr(vat)],
                ['Payment', `${po.paymentTerms} · ${po.dueDateLabel}`],
                ['Expected', `${po.expectedDate} · Dock 2`],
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

          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <h2 className="t-xl text-ink">Documents</h2>
            {po.documents.length === 0 ? (
              <p className="py-4 text-center t-sm text-ink-3">No documents attached yet.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {po.documents.map((doc) => (
                  <motion.div
                    key={doc.id}
                    whileHover={{ y: -1 }}
                    transition={springSoft}
                    className="flex h-16 items-center gap-3 rounded-2xl bg-canvas px-3"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                      <img src={poIcons.gallery} alt="" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate t-md font-medium text-ink">{doc.name}</p>
                      <p className="truncate t-sm text-ink-3">{doc.meta}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Open ${doc.name}`}
                      onClick={() => showToast({ message: `Opened ${doc.name}` })}
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface transition-colors hover:bg-hover"
                    >
                      <img src={icons.toastClose} alt="" className="size-3.5 brightness-0 opacity-60" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>

          <Card className="transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
            <h2 className="t-xl text-ink">Activity</h2>
            <div className="flex flex-col gap-3">
              {po.activity.map((act, idx) => {
                const bg =
                  act.kind === 'receive'
                    ? 'bg-brand-subtle'
                    : act.kind === 'shipped'
                      ? 'bg-info-bg'
                      : act.kind === 'reject'
                        ? 'bg-err-bg'
                        : 'bg-canvas'
                const icon =
                  act.kind === 'receive'
                    ? trIcons.importDark
                    : act.kind === 'shipped'
                      ? poIcons.arrowUpRight
                      : act.kind === 'reject'
                        ? poIcons.closeErr
                        : poIcons.fileTextGray
                return (
                  <motion.div
                    key={act.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ ...springSoft, delay: 0.08 + idx * 0.04 }}
                    className="flex items-center gap-3"
                  >
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${bg}`}>
                      <img src={icon} alt="" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate t-md font-medium text-ink">{act.title}</p>
                      <p className="truncate t-sm text-ink-3">{act.meta}</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </Card>
        </motion.aside>
      </motion.div>

      <ApprovePOModal
        po={po}
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onOpenReject={() => setRejectOpen(true)}
      />

      <RejectPOModal po={po} open={rejectOpen} onClose={() => setRejectOpen(false)} />

      <ReceiveGoodsDrawer
        key={`${po.id}-${receiveOpen ? 'open' : 'closed'}`}
        po={po}
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
      />
    </>
  )
}
