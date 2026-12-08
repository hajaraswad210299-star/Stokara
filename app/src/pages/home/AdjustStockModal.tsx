import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Modal } from '../../components/ui/Overlay'
import { adjustReasons, statusOf, type Product } from '../../data/mock'
import { icons } from '../../lib/assets'
import { fmt, fmtSigned } from '../../lib/format'
import { spring, springSnappy } from '../../lib/motion'
import { useStore } from '../../state/store'

const badge = {
  low: { cls: 'bg-low-bg text-low-text', dot: <img src={icons.dotLow} alt="" className="size-2" />, label: 'Low stock' },
  out: { cls: 'bg-err-bg text-err-text', dot: <img src={icons.dotRed} alt="" className="size-2" />, label: 'Out of stock' },
  in: { cls: 'bg-ok-bg text-ok-text', dot: <span className="size-2 rounded-full bg-ok" />, label: 'In stock' },
}

/** Press-and-hold repeats, like a real stepper. */
function useHold(fn: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const stop = () => window.clearTimeout(timer.current)
  const start = () => {
    fn()
    let delay = 380
    const tick = () => {
      fn()
      delay = Math.max(45, delay * 0.78)
      timer.current = window.setTimeout(tick, delay)
    }
    timer.current = window.setTimeout(tick, delay)
  }
  useEffect(() => stop, [])
  return { onPointerDown: start, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop }
}

function AdjustForm({ product, onClose }: { product: Product; onClose: () => void }) {
  const { adjustStock, showToast } = useStore()
  const [qty, setQty] = useState(product.onHand)
  const [dir, setDir] = useState(1)
  const [reason, setReason] = useState<string>(adjustReasons[0])
  const [note, setNote] = useState('')
  const delta = qty - product.onHand
  const status = statusOf(product)

  const inc = useHold(() => {
    setDir(1)
    setQty((q) => q + 1)
  })
  const dec = useHold(() => {
    setDir(-1)
    setQty((q) => Math.max(0, q - 1))
  })

  const confirm = () => {
    const undo = adjustStock(product.id, qty, reason)
    onClose()
    showToast({
      message: `Stock adjusted to ${fmt(qty)} ${product.unit}s · ${reason}`,
      action: { label: 'Undo', onClick: undo },
    })
  }

  const bin = 'bin' in product && typeof product.bin === 'string' && product.bin ? ` · ${product.bin}` : ''

  return (
    <>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface">
          <motion.img src={icons.modalPen} alt="" className="size-5" initial={{ rotate: -30 }} animate={{ rotate: 0 }} transition={{ ...spring, delay: 0.15 }} />
        </span>
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <p className="t-h4 text-ink">Adjust stock</p>
          <p className="t-sm text-ink-3">
            {product.warehouse} Warehouse · {product.zone}{bin}
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close"
          onClick={onClose}
          whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface"
        >
          <img src={icons.close} alt="" className="size-4" />
        </motion.button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain pr-1">
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 p-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-canvas">
          <img src={icons.modalBox} alt="" className="size-5" />
        </span>
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <span className="t-lg font-medium text-ink">{product.name}</span>
          <span className="t-code text-ink-3">{product.sku}</span>
        </div>
        <span className={`flex items-center gap-1 rounded-full px-2 py-1 t-sm font-medium ${badge[status].cls}`}>
          {badge[status].dot}
          {badge[status].label}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <motion.button
          type="button"
          aria-label="Decrease"
          {...dec}
          disabled={qty === 0}
          whileHover={{ scale: 1.06, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-14 items-center justify-center rounded-full bg-surface disabled:opacity-40"
        >
          <img src={icons.modalMinus} alt="" className="size-6" />
        </motion.button>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-start gap-1">
            <div className="relative h-[72px] overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                <motion.span
                  key={qty}
                  custom={dir}
                  className="block t-display font-light text-ink tabular"
                  variants={{
                    enter: (d: number) => ({ y: d > 0 ? 40 : -40, opacity: 0, filter: 'blur(4px)' }),
                    center: { y: 0, opacity: 1, filter: 'blur(0px)' },
                    exit: (d: number) => ({ y: d > 0 ? -40 : 40, opacity: 0, filter: 'blur(4px)' }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={springSnappy}
                >
                  {fmt(qty)}
                </motion.span>
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {delta !== 0 && (
                <motion.span
                  layout
                  initial={{ opacity: 0, scale: 0.4, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.4 }}
                  transition={spring}
                  className={`rounded-full px-2 py-0.5 t-sm font-medium tabular ${delta > 0 ? 'bg-brand text-ink' : 'bg-err-bg text-err-text'}`}
                >
                  {fmtSigned(delta)}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className="t-sm whitespace-nowrap text-ink-3">
            Current {fmt(product.onHand)} → new on hand {fmt(qty)} {product.unit}
          </p>
        </div>

        <motion.button
          type="button"
          aria-label="Increase"
          {...inc}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-14 items-center justify-center rounded-full bg-inverse"
        >
          <img src={icons.plusWhite} alt="" className="size-6" />
        </motion.button>
      </div>

      <div className="flex flex-col gap-3">
        <p className="t-md font-medium text-ink">Reason</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Reason">
          {adjustReasons.map((r) => {
            const active = r === reason
            return (
              <motion.button
                key={r}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setReason(r)}
                whileTap={{ scale: 0.95 }}
                className={`relative flex h-10 items-center gap-2 rounded-full px-5 t-md font-medium transition-colors duration-200 ${active ? 'text-white' : 'text-ink hover:bg-canvas'}`}
              >
                {active && <motion.span layoutId="reason-pill" className="absolute inset-0 rounded-full bg-inverse" transition={springSnappy} />}
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.img
                      src={icons.checkWhite}
                      alt=""
                      className="relative size-4"
                      initial={{ width: 0, opacity: 0, scale: 0 }}
                      animate={{ width: 16, opacity: 1, scale: 1 }}
                      exit={{ width: 0, opacity: 0, scale: 0 }}
                      transition={spring}
                    />
                  )}
                </AnimatePresence>
                <span className="relative">{r}</span>
              </motion.button>
            )
          })}
        </div>
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add a note — e.g. counted during weekly cycle count."
        className="h-24 w-full shrink-0 resize-none rounded-2xl bg-white/70 p-4 t-md text-ink ring-2 ring-transparent outline-none transition-[box-shadow,background-color] duration-300 placeholder:text-ink-3 focus:bg-canvas"
      />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t-2 border-line-subtle pt-4">
        <motion.button
          type="button"
          onClick={onClose}
          whileHover={{ backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.96 }}
          className="flex h-12 items-center rounded-full bg-surface px-5 t-md font-medium text-ink"
        >
          Cancel
        </motion.button>
        <motion.button
          type="button"
          onClick={confirm}
          disabled={delta === 0}
          initial="rest"
          animate={delta === 0 ? 'off' : 'rest'}
          whileHover={delta === 0 ? undefined : 'hover'}
          whileTap={delta === 0 ? undefined : { scale: 0.98 }}
          variants={{ off: { opacity: 0.45 }, rest: { opacity: 1 }, hover: { opacity: 1 } }}
          transition={spring}
          className="flex min-w-px flex-1 items-center gap-3 rounded-full bg-inverse py-1 pr-1 pl-5 text-left"
        >
          <span className="min-w-px flex-1 t-md font-medium text-white">Confirm adjustment</span>
          <motion.span className="flex size-10 items-center justify-center rounded-full bg-brand" variants={{ hover: { x: 3 } }} transition={spring}>
            <img src={icons.arrowRight} alt="" className="size-[18px]" />
          </motion.span>
        </motion.button>
      </div>
    </>
  )
}

export function AdjustStockModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  // keep rendering the last product while the modal animates out
  const [shown, setShown] = useState(product)
  if (product && product !== shown) setShown(product)
  return (
    <Modal open={!!product} onClose={onClose} label="Adjust stock">
      {shown && <AdjustForm key={shown.id} product={shown} onClose={onClose} />}
    </Modal>
  )
}
