import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { TextArea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import type { PurchaseOrderRecord } from '../../data/purchaseOrders'
import { icons } from '../../lib/assets'
import { springSnappy } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { useStore } from '../../state/store'

const rejectReasons = [
  'Price above contract',
  'Wrong supplier',
  'Not needed now',
  'Over budget',
  'Other',
] as const

export function RejectPOModal({
  po,
  open,
  onClose,
}: {
  po: PurchaseOrderRecord | null
  open: boolean
  onClose: () => void
}) {
  const { rejectPO, requestPOChanges, showToast } = useStore()
  const [reason, setReason] = useState<string>(rejectReasons[0])
  const [comment, setComment] = useState(
    'Carton Box is IDR 7,400 here vs IDR 6,800 in the contract. Please ask PT Kemasan Jaya to match, or switch to PT Sinar Logistik.',
  )
  const [err, setErr] = useState('')

  if (!po) return null

  function handleReject() {
    if (!po) return
    if (!comment.trim()) {
      setErr('Add a brief comment for the requester before rejecting.')
      return
    }
    setErr('')
    rejectPO(po.id, reason, comment.trim())
    showToast({ message: `${po.ref} rejected · ${po.requestedBy} notified` })
    onClose()
  }

  function handleRequestChanges() {
    if (!po) return
    requestPOChanges(po.id, comment.trim() || reason)
    showToast({ message: `${po.ref} returned to draft for edits` })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} label={`Reject ${po.ref}`} width={560}>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-err-bg">
          <img src={poIcons.closeModalErr} alt="" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="t-h4 text-ink">Reject {po.ref}?</h2>
          <p className="t-sm text-ink-3">{po.requestedBy} will be notified with your reason</p>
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
        <div className="flex flex-col gap-2">
        <span className="t-md font-medium text-ink">Reason</span>
        <div className="flex flex-wrap gap-2">
          {rejectReasons.map((r) => {
            const active = reason === r
            return (
              <motion.button
                key={r}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setReason(r)}
                className={`relative min-h-10 rounded-full px-4 py-2 t-md font-medium transition-colors ${
                  active ? 'text-white' : 'bg-surface text-ink ring-1 ring-line hover:bg-canvas'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="reject-po-reason"
                    transition={springSnappy}
                    className="absolute inset-0 rounded-full bg-inverse"
                  />
                )}
                <span className="relative">{r}</span>
              </motion.button>
            )
          })}
        </div>
      </div>

      <TextArea
        label="Comment for requester"
        value={comment}
        error={err}
        onChange={(e) => {
          setComment(e.target.value)
          if (err) setErr('')
        }}
        placeholder="Explain what needs to change…"
      />

      <div className="flex items-start gap-2.5 rounded-2xl bg-canvas p-3.5">
        <img src={poIcons.infoBlue} alt="" className="mt-0.5 size-4 shrink-0" />
        <p className="t-sm text-ink-2">
          Request changes keeps the PO open for edits. Reject closes it — the requester must create a new one.
        </p>
      </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-line-subtle pt-4">
        <Button variant="ghost" size="L" onClick={onClose}>
          Cancel
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="soft" size="L" onClick={handleRequestChanges}>
            Request changes
          </Button>
          <button
            type="button"
            onClick={handleReject}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-err px-5 t-md font-medium text-white transition-transform hover:brightness-95 active:scale-[0.98]"
          >
            <img src={poIcons.closeWhite} alt="" className="size-4" />
            <span>Reject PO</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}
