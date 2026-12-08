import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Overlay'
import { formatCompactIdr, formatIdr } from '../../data/inventory'
import type { ReorderSuggestionItem } from '../../data/phase6'
import { icons } from '../../lib/assets'
import { fadeUp, springSnappy, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'

export function CreatePOsModal({
  open,
  items,
  onClose,
  onCreated,
}: {
  open: boolean
  items: ReorderSuggestionItem[]
  onClose: () => void
  onCreated?: () => void
}) {
  const navigate = useNavigate()
  const { createPO, removeReorderItems, showToast, workspaceSettings } = useStore()
  const [submitForApproval, setSubmitForApproval] = useState(true)

  const groups = useMemo(() => {
    const map = new Map<
      string,
      { supplierId: string; supplierName: string; etaLabel: string; warehouse: string; items: ReorderSuggestionItem[]; subtotal: number }
    >()
    for (const item of items) {
      const existing = map.get(item.supplierId)
      const sub = item.suggestedQty * item.unitCost
      if (existing) {
        existing.items.push(item)
        existing.subtotal += sub
      } else {
        map.set(item.supplierId, {
          supplierId: item.supplierId,
          supplierName: item.supplierName,
          etaLabel: item.etaLabel,
          warehouse: item.warehouse,
          items: [item],
          subtotal: sub,
        })
      }
    }
    return Array.from(map.values())
  }, [items])

  const totalUnits = items.reduce((s, i) => s + i.suggestedQty, 0)
  const grandSubtotal = groups.reduce((s, g) => s + g.subtotal, 0)
  const grandTotal = Math.round(grandSubtotal * 1.11)
  const threshold = workspaceSettings.approvalAboveM * 1_000_000

  function executeCreate(asDraft: boolean) {
    if (groups.length === 0) return
    const refs: string[] = []
    groups.forEach((g, idx) => {
      const created = createPO({
        supplierId: g.supplierId,
        shipToWarehouse: g.warehouse,
        expectedDate: g.etaLabel.replace(/^ETA\s+/i, ''),
        referenceNote: `Reorder suggestions batch #${idx + 1}`,
        asDraft,
        lines: g.items.map((it) => ({
          id: `rl-${it.id}`,
          productId: it.productId,
          name: it.name,
          sku: it.sku,
          unit: 'pcs',
          unitCost: it.unitCost,
          ordered: it.suggestedQty,
          received: 0,
        })),
      })
      refs.push(created.ref)
    })

    onClose()
    onCreated?.()
    removeReorderItems(items.map((i) => i.id))
    showToast({
      message: asDraft
        ? `Saved ${refs.length} draft POs (${refs.join(', ')})`
        : `Created ${refs.length} purchase orders (${refs.join(', ')})`,
      action: { label: 'View POs', onClick: () => navigate('/purchase-orders') },
    })
  }

  return (
    <Modal open={open} onClose={onClose} label={`Create ${groups.length} purchase orders`} width={640}>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand">
          <img src={p6Icons.magicWand} alt="" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="t-h4 text-ink">Create {groups.length} purchase orders</h2>
          <p className="t-sm text-ink-3">
            Grouped by supplier · {items.length} products · {totalUnits} units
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

      <motion.div
        variants={stagger(0.05, 0.02)}
        initial="hidden"
        animate="show"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pr-1"
      >
        {groups.map((g) => {
          const needsApproval = Math.round(g.subtotal * 1.11) >= threshold
          return (
            <motion.div key={g.supplierId} variants={fadeUp} className="flex flex-col gap-2 rounded-2xl bg-canvas p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <img src={p6Icons.buildings} alt="" className="size-4 shrink-0" />
                  <span className="t-lg font-medium text-ink">{g.supplierName}</span>
                </div>
                <span className="t-lg font-medium text-ink tabular">{formatCompactIdr(g.subtotal)}</span>
              </div>
              <p className="t-sm text-ink-2">
                {g.items.map((it) => `${it.name.split(' · ')[0]} × ${it.suggestedQty}`).join(' · ')}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="rounded-full bg-surface px-2.5 py-0.5 t-sm text-ink-2">{g.etaLabel}</span>
                {needsApproval && (
                  <span className="rounded-full bg-warn-bg px-2.5 py-0.5 t-sm font-medium text-warn-text">
                    Needs approval
                  </span>
                )}
              </div>
            </motion.div>
          )
        })}

        <div className="flex items-center justify-between gap-4 pt-1">
          <div>
            <p className="t-md font-medium text-ink">Submit all for approval</p>
            <p className="t-sm text-ink-3">
              You approve POs above IDR {workspaceSettings.approvalAboveM}M · they open for review next
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={submitForApproval}
            aria-label="Submit all for approval"
            onClick={() => setSubmitForApproval((v) => !v)}
            className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${
              submitForApproval ? 'bg-inverse' : 'bg-hover'
            }`}
          >
            <motion.span
              layout
              transition={springSnappy}
              className={`block size-5 rounded-full ${
                submitForApproval ? 'ml-auto bg-brand' : 'bg-surface shadow-xs'
              }`}
            />
          </button>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <span className="t-md text-ink-3">Total incl. VAT 11%</span>
          <span className="t-h4 font-normal text-ink tabular" title={formatIdr(grandTotal)}>
            {formatCompactIdr(grandTotal)}
          </span>
        </div>
      </motion.div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-line-subtle pt-4">
        <Button variant="ghost" size="L" onClick={() => executeCreate(true)}>
          Save as drafts
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="soft" size="L" onClick={onClose}>
            Cancel
          </Button>
          <Button
 variant="accent"
 size="L"

 accentIcon={p6Icons.checkDark}
 onClick={() => executeCreate(!submitForApproval)}
          >
            Create {groups.length} POs
          </Button>
        </div>
      </div>
    </Modal>
  )
}
