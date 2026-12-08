import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { NumberStepper, OptionCard, TextArea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import type { TransferRecord } from '../../data/transfers'
import { icons } from '../../lib/assets'
import { g } from '../../lib/globalAssets'
import { spring, springSnappy } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { useStore } from '../../state/store'

type ActionKind = 'write_off' | 'claim' | 'return'

/** Figma "Resolve discrepancy" modal (4009:28937). */
export function ResolveDiscrepancyModal({
  open,
  onClose,
  transfer,
}: {
  open: boolean
  onClose: () => void
  transfer: TransferRecord
}) {
  const { resolveDiscrepancy, showToast } = useStore()
  const line =
    transfer.lines.find((l) => l.received !== null && l.received !== l.shipped) ?? transfer.lines[0]
  const shipped = line?.shipped ?? 0
  const received = line?.received ?? Math.max(0, shipped - 2)
  const variance = Math.max(1, shipped - received)
  const unitLabel = line?.unit === 'pcs' ? 'cartons' : `${line?.unit ?? 'unit'}s`

  const [action, setAction] = useState<ActionKind>('write_off')
  const [qty, setQty] = useState(variance)
  const [note, setNote] = useState(transfer.discrepancyNote ?? '')
  const [evidence, setEvidence] = useState(true)

  const cost = qty * (line?.unitCost ?? 0)
  const options: { value: ActionKind; icon: string; title: string; desc: string }[] = [
    {
      value: 'write_off',
      icon: trIcons.trash,
      title: 'Write off as damaged',
      desc: `Adjust stock −${qty} at ${transfer.fromWarehouse} (ADJ) · cost IDR ${cost.toLocaleString('en-US')}`,
    },
    {
      value: 'claim',
      icon: g.cpTransfer,
      title: 'Claim to sender',
      desc: `Gudang ${transfer.fromWarehouse} re-sends ${qty} ${unitLabel} on the next transfer`,
    },
    {
      value: 'return',
      icon: trIcons.refreshIcon,
      title: 'Return to source',
      desc: `Send the damaged ${unitLabel} back for inspection`,
    },
  ]

  function handleResolve() {
    resolveDiscrepancy(transfer.id, action, note.trim() || undefined)
    showToast({ message: `${transfer.ref} discrepancy resolved · Marked completed` })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} label={`Resolve discrepancy · ${transfer.ref}`} width={640}>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-warn-bg">
          <img src={trIcons.dangerWarn} alt="" className="size-5" />
        </span>
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <h2 className="t-h4 text-ink">Resolve discrepancy · {transfer.ref}</h2>
          <p className="truncate t-sm text-ink-3">
            {line?.name} · {shipped} shipped · {received} received · {variance} damaged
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

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain pr-1">
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="How should we resolve it?">
        <span className="t-md font-medium text-ink">How should we resolve it?</span>
        {options.map((o) => (
          <OptionCard
            key={o.value}
            icon={o.icon}
            title={o.title}
            description={o.desc}
            selected={action === o.value}
            onSelect={() => setAction(o.value)}
          />
        ))}
      </div>

      <div className="flex items-end gap-4">
        <NumberStepper
          label="Quantity"
          value={qty}
          unit={unitLabel}
          min={1}
          max={shipped}
          onChange={setQty}
          className="w-[200px] shrink-0"
        />
        <AnimatePresence mode="popLayout" initial={false}>
          {evidence ? (
            <motion.div
              key="file"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={springSnappy}
              className="flex h-16 min-w-px flex-1 items-center gap-3 rounded-2xl bg-canvas py-2 pr-3 pl-2"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                <img src={trIcons.gallery} alt="" className="size-5" />
              </span>
              <span className="flex min-w-px flex-1 flex-col gap-1 whitespace-nowrap">
                <span className="truncate t-md font-medium text-ink">damaged-{unitLabel}.jpg</span>
                <span className="t-sm text-ink-3">2 photos · evidence</span>
              </span>
              <motion.button
                type="button"
                aria-label="Remove evidence"
                onClick={() => setEvidence(false)}
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={spring}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface"
              >
                <img src={icons.close} alt="" className="size-3.5" />
              </motion.button>
            </motion.div>
          ) : (
            <motion.button
              key="add"
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={springSnappy}
              onClick={() => setEvidence(true)}
              className="flex h-16 min-w-px flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-strong t-md font-medium text-ink-2 transition-colors hover:bg-canvas"
            >
              <img src={trIcons.gallery} alt="" className="size-5" />
              Attach photo evidence
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <TextArea
        label="Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What happened? e.g. crushed corners from a loose pallet strap"
      />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t-2 border-line-subtle pt-4">
        <Button variant="ghost" size="L" onClick={onClose}>
          Later
        </Button>
        <span className="flex-1" />
        <Button variant="accent" size="L" accentIcon={trIcons.confirmCheck} onClick={handleResolve}>
          Resolve &amp; complete
        </Button>
      </div>
    </Modal>
  )
}
