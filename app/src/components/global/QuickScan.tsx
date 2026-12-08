import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { statusOf } from '../../data/mock'
import { fmt } from '../../lib/format'
import { g } from '../../lib/globalAssets'
import { easeSoft, spring, springSoft } from '../../lib/motion'
import { StatusBadge, statusMeta } from '../../pages/home/LowStockPanel'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Overlay'

type Phase = 'scanning' | 'detected' | 'manual'

const CODE = '8991234567890'
/** Codes the manual field accepts (barcode or SKU) → product id. */
const known: Record<string, string> = {
  [CODE]: 'p1',
  'SKU-SF-500-014': 'p1',
  'SKU-HT-FD-022': 'p2',
  'SKU-PT-48-017': 'p3',
  'SKU-FD-HD-002': 'p4',
  'SKU-PW-CT-009': 'p5',
}

export function QuickScan() {
  const { layer, close, openAdjust } = useUI()
  const { products, showToast } = useStore()
  const navigate = useNavigate()
  const isOpen = layer === 'scan'
  const [phase, setPhase] = useState<Phase>('scanning')
  const [productId, setProductId] = useState('p1')
  const [code, setCode] = useState(CODE)
  const [manual, setManual] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const p = products.find((x) => x.id === productId) ?? products[0]
  const detected = phase === 'detected'

  const startScan = () => {
    setPhase('scanning')
    window.setTimeout(() => setPhase((cur) => (cur === 'scanning' ? 'detected' : cur)), 1500)
  }

  useEffect(() => {
    if (!isOpen) return
    setProductId('p1')
    setCode(CODE)
    setManual('')
    setError(false)
    startScan()
  }, [isOpen])

  useEffect(() => {
    if (phase === 'manual') window.setTimeout(() => inputRef.current?.focus(), 60)
  }, [phase])

  const lookUp = () => {
    const key = manual.trim().toUpperCase()
    const id = known[key] ?? known[manual.trim()]
    if (!id) {
      setError(true)
      return
    }
    setProductId(id)
    setCode(manual.trim())
    setError(false)
    setPhase('detected')
  }

  const go = (to: string) => {
    close()
    window.setTimeout(() => navigate(to), 120)
  }

  const fillPct = Math.min(100, (p.onHand / p.max) * 100)
  const status = statusOf(p)

  return (
    <Modal open={isOpen} onClose={close} label="Quick scan" width={560}>
      <div className="flex shrink-0 items-center">
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <p className="t-h4 text-ink">Quick scan</p>
          <p className="t-sm text-ink-3">Point the camera at a barcode or QR label</p>
        </div>
        <motion.button type="button" aria-label="Close" onClick={close} whileHover={{ rotate: 90 }} whileTap={{ scale: 0.9 }} transition={spring} className="size-10 shrink-0 rounded-full">
          <img src={g.qsClose} alt="" className="size-10" />
        </motion.button>
      </div>

      <div className="-mr-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-3">
        {/* Camera viewport */}
        <div className="relative h-[228px] w-full shrink-0 overflow-hidden rounded-2xl bg-inverse">
          <motion.div
            className="absolute inset-0"
            animate={{ scale: detected ? 1.02 : [1, 1.012, 1], x: detected ? 0 : [0, -2, 1, 0] }}
            transition={detected ? { duration: 0.6, ease: easeSoft } : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img src={g.qsPhoto} alt="" className="absolute top-[-22.25%] left-0 h-[136.53%] w-full max-w-none object-cover" />
          </motion.div>
          <img src={g.qsVignette} alt="" className="absolute inset-0 size-full" />

          {/* Target frame + laser band */}
          <div className="absolute top-1/2 left-1/2 h-[113px] w-[218px] -translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="absolute inset-[-1.77%_-0.92%]"
            animate={detected ? { scale: [1, 1.06, 1], opacity: 1 } : { scale: [1, 0.97, 1], opacity: [1, 0.75, 1] }}
            transition={detected ? { duration: 0.45, ease: easeSoft } : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img src={g.qsFrame} alt="" className="block size-full max-w-none" />
          </motion.div>
          <motion.div
            className="absolute left-0 h-[61px] w-[218px] bg-gradient-to-b from-[rgba(196,228,58,0.66)] from-[4.918%] to-[rgba(196,228,58,0)]"
            initial={{ top: 50, opacity: 0 }}
            animate={detected ? { top: 50, opacity: 1 } : phase === 'manual' ? { opacity: 0 } : { top: [0, 52, 0], opacity: 1 }}
            transition={detected ? springSoft : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        <AnimatePresence mode="popLayout">
          {detected ? (
            <motion.span
              key="tag-detected"
              initial={{ opacity: 0, y: -8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={spring}
              className="absolute top-[18px] left-[21px] flex items-center gap-1 rounded-full bg-brand px-3 py-0.5 t-sm font-medium whitespace-nowrap text-ink"
            >
              <motion.img src={g.qsCheck} alt="" className="size-3" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: 0.1 }} />
              Detected · {code}
            </motion.span>
          ) : (
            <motion.span
              key="tag-scan"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute top-[18px] left-[21px] flex items-center gap-2 rounded-full bg-inverse/70 px-3 py-0.5 t-sm font-medium whitespace-nowrap text-white backdrop-blur"
            >
              <motion.span className="size-1.5 rounded-full bg-brand" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />
              {phase === 'manual' ? 'Camera paused' : 'Scanning…'}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Result */}
      <AnimatePresence mode="wait" initial={false}>
        {phase === 'manual' ? (
          <motion.form
            key="manual"
            onSubmit={(e) => {
              e.preventDefault()
              lookUp()
            }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, x: error ? [0, -6, 6, -4, 4, 0] : 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease: easeSoft }}
            className="flex flex-col gap-2"
          >
            <div className={`flex items-center gap-2 rounded-full bg-canvas py-1 pr-1 pl-5 ring-2 transition-shadow duration-300 ${error ? 'ring-err/40' : 'ring-transparent focus-within:ring-line'}`}>
              <input
                ref={inputRef}
                value={manual}
                onChange={(e) => {
                  setManual(e.target.value)
                  setError(false)
                }}
                placeholder="Barcode or SKU, e.g. 8991234567890"
                className="min-w-px flex-1 bg-transparent t-code text-ink outline-none placeholder:font-sans placeholder:text-ink-3"
              />
              <Button type="submit" variant="dark" size="M" disabled={!manual.trim()}>
                Look up
              </Button>
            </div>
            <p className={`pl-5 t-sm ${error ? 'text-err-text' : 'text-ink-3'}`}>{error ? 'No product matches that code.' : 'Tip: try SKU-PT-48-017'}</p>
          </motion.form>
        ) : (
          <motion.div
            key={`result-${detected}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: detected ? 1 : 0.45, y: 0, filter: detected ? 'blur(0px)' : 'blur(1.5px)' }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.4, ease: easeSoft }}
            className="flex flex-col gap-4"
            aria-busy={!detected}
          >
            <div className="flex items-center gap-3 rounded-2xl bg-canvas p-4">
              <motion.span
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface"
                initial={{ scale: 0.7, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ ...spring, delay: 0.1 }}
              >
                <img src={g.qsBox} alt="" className="size-5" />
              </motion.span>
              <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
                <span className="truncate t-lg font-medium text-ink">{detected ? `${p.name}${p.id === 'p1' ? ' · 23µm' : ''}` : 'Looking for a code…'}</span>
                <span className="t-code text-ink-3">{detected ? `${p.sku} · Packaging` : 'Hold steady'}</span>
              </div>
              {detected && <StatusBadge status={status} />}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-baseline gap-1 whitespace-nowrap">
                <span className="t-md font-medium text-ink tabular">{detected ? fmt(p.onHand) : '—'}</span>
                <span className="t-sm text-ink-3">
                  / {fmt(p.max)} · ROP {p.rop} · here: {p.warehouse} B-01 · 48
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                <motion.span
                  className={`block h-full rounded-full ${statusMeta[status].fill}`}
                  initial={{ width: 0 }}
                  animate={{ width: detected ? `${fillPct}%` : '0%' }}
                  transition={{ ...springSoft, delay: 0.15 }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2">
        {[
          { label: 'Adjust', icon: g.qsPen, run: () => openAdjust(p.id) },
          { label: 'Transfer', icon: g.qsTransfer, run: () => go('/transfers') },
          { label: 'Receive', icon: g.qsReceive, run: () => go('/purchase-orders') },
          {
            label: 'Print label',
            icon: g.qsPrint,
            run: () => showToast({ message: `Label for ${p.sku} sent to Zebra ZD421` }),
          },
        ].map((a, i) => (
          <motion.div key={a.label} className="min-w-px flex-1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: easeSoft, delay: 0.12 + i * 0.04 }}>
            <Button variant="soft" icon={a.icon} disabled={!detected} onClick={a.run} className="w-full">
              {a.label}
            </Button>
          </motion.div>
        ))}
      </div>

      <Button variant="accent" accentIcon={g.qsArrowRight} disabled={!detected} onClick={() => go(`/inventory/${p.id}`)} className="w-full">
        Open product
      </Button>

      <div className="flex items-center justify-center gap-2 whitespace-nowrap">
        {phase === 'manual' ? (
          <>
            <span className="t-sm text-ink-3">Camera ready?</span>
            <button type="button" onClick={startScan} className="t-sm font-medium text-info underline underline-offset-2 hover:text-info-text">
              Scan again
            </button>
          </>
        ) : (
          <>
            <span className="t-sm text-ink-3">No camera?</span>
            <button type="button" onClick={() => setPhase('manual')} className="t-sm font-medium text-info underline underline-offset-2 hover:text-info-text">
              Type the code instead
            </button>
          </>
        )}
      </div>
      </div>
    </Modal>
  )
}
