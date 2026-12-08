import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { NumberStepper, SelectField, TextArea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { SegmentedBar } from '../../components/ui/Stock'
import type { TransferRecord } from '../../data/transfers'
import { icons } from '../../lib/assets'
import { g } from '../../lib/globalAssets'
import { spring, springSnappy } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'

/** Figma "Receive transfer" modal (154:10907): scan → count each line → put away → confirm. */
export function ReceiveTransferModal({
  open,
  onClose,
  transfer,
  onDiscrepancyFlagged,
}: {
  open: boolean
  onClose: () => void
  transfer: TransferRecord
  onDiscrepancyFlagged?: () => void
}) {
  const { receiveTransfer, showToast } = useStore()
  const destOptions = useMemo(
    () => ['Staging', 'Zone A · A-02', 'Zone B · B-04', 'Zone C · C-01'].map((z) => `${z} · ${transfer.toWarehouse} Warehouse`),
    [transfer.toWarehouse],
  )
  const [dest, setDest] = useState(destOptions[0])
  const [note, setNote] = useState(transfer.discrepancyNote ?? '')
  const [scan, setScan] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  // Lines already counted keep their value; the last unscanned line starts pending, as on the dock.
  const [counts, setCounts] = useState<Record<string, number | null>>(() => {
    const initial: Record<string, number | null> = {}
    transfer.lines.forEach((l, i) => {
      initial[l.id] = l.received ?? (i === transfer.lines.length - 1 && transfer.lines.length > 1 ? null : l.shipped)
    })
    return initial
  })

  const scanned = transfer.lines.filter((l) => counts[l.id] !== null).length
  const unitsIn = transfer.lines.reduce((s, l) => s + (counts[l.id] ?? 0), 0)
  const varianceCount = transfer.lines.filter((l) => counts[l.id] !== null && counts[l.id] !== l.shipped).length
  const dock = transfer.toDock.split('·').pop()?.trim() ?? transfer.toDock

  function setCount(id: string, v: number | null) {
    setCounts((prev) => ({ ...prev, [id]: v }))
  }

  function handleScan() {
    const q = scan.trim().toLowerCase()
    if (!q) return
    const line = transfer.lines.find((l) => l.sku.toLowerCase().includes(q) || l.name.toLowerCase().includes(q))
    if (!line) {
      showToast({ message: `No line on ${transfer.ref} matches “${scan.trim()}”` })
      return
    }
    setCount(line.id, Math.min(line.shipped, (counts[line.id] ?? 0) + 1))
    setFlash(line.id)
    window.setTimeout(() => setFlash(null), 600)
    setScan('')
  }

  function handleConfirm() {
    const final: Record<string, number> = {}
    transfer.lines.forEach((l) => {
      final[l.id] = counts[l.id] ?? 0
    })
    const res = receiveTransfer(transfer.id, final, {
      destBin: dest.split(' · ')[0],
      discrepancyNote: note.trim() || undefined,
    })
    if (res.status === 'discrepancy') {
      showToast({
        message: `${transfer.ref} received with ${res.flagged} discrepancy`,
        action: onDiscrepancyFlagged ? { label: 'Resolve', onClick: onDiscrepancyFlagged } : undefined,
      })
    } else {
      showToast({ message: `${transfer.ref} received & stocked at ${transfer.toWarehouse}` })
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} label={`Receive ${transfer.ref}`} width={680}>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-chart-1">
          <img src={trIcons.importBlue} alt="" className="size-5" />
        </span>
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <h2 className="t-h4 text-ink">Receive {transfer.ref}</h2>
          <p className="t-sm text-ink-3">
            From {transfer.fromWarehouse} Warehouse · {transfer.lines.length} items · {transfer.unitsCount} units · {dock}
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close"
          onClick={onClose}
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="size-10 shrink-0 rounded-full"
        >
          <img src={g.qsClose} alt="" className="size-10" />
        </motion.button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleScan()
        }}
        className="flex min-h-12 items-center gap-3 rounded-full border-2 border-info bg-surface py-3 pr-2 pl-5"
      >
        <img src={trIcons.barcode} alt="" className="size-[18px] shrink-0" />
        <input
          autoFocus
          value={scan}
          onChange={(e) => setScan(e.target.value)}
          placeholder="Scan item barcode or type SKU…"
          aria-label="Scan item barcode or type SKU"
          className="min-w-0 flex-1 bg-transparent t-md text-ink outline-none placeholder:text-ink-3"
        />
      </form>

      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between">
          <span className="t-md font-medium text-ink tabular">
            {scanned} of {transfer.lines.length} items scanned
          </span>
          <span className="t-sm text-ink-3 tabular">
            {unitsIn} / {transfer.unitsCount} units
          </span>
        </div>
        <SegmentedBar
          pct={(unitsIn / Math.max(1, transfer.unitsCount)) * 100}
          segments={64}
          heightClass="h-4"
          tone="ok"
        />
      </div>

      <div className="-mx-1 flex max-h-[332px] flex-col gap-2 overflow-y-auto px-1">
        {transfer.lines.map((line) => {
          const v = counts[line.id]
          const diff = v === null ? 0 : v - line.shipped
          const result =
            v === null
              ? { label: 'Pending', cls: 'bg-surface text-ink' }
              : diff === 0
                ? { label: 'Match', cls: 'bg-brand text-ink' }
                : diff < 0
                  ? { label: `Short −${-diff}`, cls: 'bg-err-bg text-err-text' }
                  : { label: `Over +${diff}`, cls: 'bg-warn-bg text-warn-text' }
          return (
            <motion.div
              key={line.id}
              layout
              animate={{ scale: flash === line.id ? 1.015 : 1 }}
              transition={springSnappy}
              className={`flex items-center gap-3 rounded-2xl p-3 transition-colors duration-300 ${
                diff !== 0 ? 'bg-warn-bg' : 'bg-canvas'
              }`}
            >
              <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
                <span className="truncate t-md font-medium text-ink">{line.name}</span>
                <span className="truncate t-sm text-ink-3">
                  {line.sku} · shipped {line.shipped} {line.unit}
                  {line.shipped === 1 ? '' : 's'}
                </span>
              </div>
              <div className="w-[176px] shrink-0">
                {v === null ? (
                  <div className="flex min-h-12 items-center gap-2 rounded-full p-1">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface opacity-40">
                      <img src={icons.modalMinus} alt="" className="size-4" />
                    </span>
                    <span className="flex flex-1 items-baseline justify-center gap-1">
                      <span className="t-lg font-medium text-ink">—</span>
                      <span className="t-sm text-ink-3">{line.unit}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Count ${line.name}`}
                      onClick={() => setCount(line.id, line.shipped)}
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inverse transition-transform hover:scale-105 active:scale-95"
                    >
                      <img src={g.cpAddWhite} alt="" className="size-4" />
                    </button>
                  </div>
                ) : (
                  <NumberStepper
                    value={v}
                    unit={line.unit}
                    min={0}
                    max={line.shipped * 2}
                    error={diff !== 0 ? ' ' : undefined}
                    onChange={(n) => setCount(line.id, n)}
                  />
                )}
              </div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={result.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={springSnappy}
                  className={`flex w-[88px] shrink-0 items-center justify-center rounded-full px-3 py-1 t-sm font-medium whitespace-nowrap ${result.cls}`}
                >
                  {result.label}
                </motion.span>
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-2 items-start gap-4">
        <SelectField label="Put away to" required leadingIcon={trIcons.mapPoint} value={dest} options={destOptions} onChange={setDest} />
        <TextArea
          label="Discrepancy note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={varianceCount > 0 ? 'Describe damaged, missing or extra cartons…' : 'Only needed if counts differ'}
          className="min-h-[112px]"
        />
      </div>

      <div className="flex items-center gap-2">
        <Button
 variant="ghost"
 size="L"

 onClick={() => {
            showToast({ message: `Progress saved · ${scanned} of ${transfer.lines.length} lines counted` })
            onClose()
          }}
        >
          Save &amp; finish later
        </Button>
        <span className="flex-1" />
        <Button variant="soft" size="L" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="accent" size="L" accentIcon={trIcons.confirmCheck} onClick={handleConfirm}>
          Confirm receipt
        </Button>
      </div>
    </Modal>
  )
}
