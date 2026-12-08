import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { TextArea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { formatIdr } from '../../data/inventory'
import { calcPoTotal, type PurchaseOrderRecord } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { springSnappy, springSoft } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { useStore } from '../../state/store'

export function ApprovePOModal({
  po,
  open,
  onClose,
  onOpenReject,
  onDone,
}: {
  po: PurchaseOrderRecord | null
  open: boolean
  onClose: () => void
  onOpenReject?: (po: PurchaseOrderRecord) => void
  onDone?: () => void
}) {
  const { approvePO, requestPOChanges, showToast } = useStore()
  const [comment, setComment] = useState('')

  if (!po) return null

  const total = calcPoTotal(po)

  function handleApprove() {
    if (!po) return
    const undo = approvePO(po.id, comment.trim() || undefined)
    showToast({
      message: `${po.ref} approved and sent to ${po.supplierName}`,
      action: { label: 'Undo', onClick: undo },
    })
    setComment('')
    onClose()
    onDone?.()
  }

  function handleRequestChanges() {
    if (!po) return
    requestPOChanges(po.id, comment.trim() || 'Requested line review')
    showToast({ message: `Changes requested on ${po.ref}` })
    setComment('')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} label={`Approve ${po.ref}`} width={560}>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-warn-bg">
          <img src={poIcons.shieldCheckWarn} alt="" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="t-h4 text-ink">Approve {po.ref}</h2>
          <p className="t-sm text-ink-3">
            Requested by {po.requestedBy} · {po.timelineDates.created ?? po.createdDate}
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close modal"
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          transition={springSnappy}
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-canvas"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain pr-1">
        <div className="flex flex-col gap-3 rounded-2xl bg-canvas p-4">
        {[
          ['Supplier', po.supplierName],
          ['Ship to', `${po.shipToWarehouse} Warehouse`],
          ['Items', `${po.itemsCountDisplay} lines · ${po.unitsOrderedDisplay} units`],
          ['Expected', `${po.expectedDate} 2026`],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 t-md">
            <span className="text-ink-3">{k}</span>
            <span className="font-medium text-ink">{v}</span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 pt-1">
          <span className="t-md text-ink-3">Total</span>
          <span className="t-h5 font-normal text-ink tabular">{formatIdr(total)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="t-md font-medium text-ink">Packaging budget · October</span>
          <span className="t-sm font-medium text-warn-text">72% → 81% after approval</span>
        </div>
        <div className="relative flex h-6 gap-[2px]">
          {Array.from({ length: 48 }, (_, i) => {
            const cls = i < 34 ? 'bg-inverse' : i < 39 ? 'bg-warn' : 'bg-hover'
            return (
              <motion.span
                key={i}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ ...springSoft, delay: 0.08 + i * 0.008 }}
                style={{ transformOrigin: 'bottom' }}
                className={`h-full flex-1 rounded-[2px] ${cls}`}
              />
            )
          })}
        </div>
        <p className="t-sm text-ink-3">IDR 108M of 150M used · IDR 30M left after this PO</p>
      </div>

      <TextArea
        label="Comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a note for the requester (optional)…"
      />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-line-subtle pt-4">
        <Button
 variant="ghost"
 size="L"
 className="text-err-text hover:bg-err-bg/60"
 onClick={() => {
            onClose()
            onOpenReject?.(po)
          }}
        >
          Reject
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="soft" size="L" onClick={handleRequestChanges}>
            Request changes
          </Button>
          <Button variant="dark" size="L" onClick={handleApprove}>
            Approve
          </Button>
        </div>
      </div>
    </Modal>
  )
}
