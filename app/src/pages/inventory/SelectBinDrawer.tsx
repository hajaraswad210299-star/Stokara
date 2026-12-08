import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Overlay'
import { SearchBar, TabPills } from '../../components/ui/Pills'
import { binZones, warehouseBins, type BinSlot } from '../../data/inventory'
import { icons } from '../../lib/assets'
import { spring, springSnappy } from '../../lib/motion'

export function SelectBinDrawer({
  open,
  warehouse,
  initialZone = 'Zone A',
  initialBin = 'A-14',
  onClose,
  onSelect,
}: {
  open: boolean
  warehouse: string
  initialZone?: BinSlot['zone']
  initialBin?: string
  onClose: () => void
  onSelect: (zone: BinSlot['zone'], bin: string) => void
}) {
  const [zone, setZone] = useState<BinSlot['zone']>(initialZone)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string>(initialBin)

  const bins = useMemo(() => {
    const q = query.trim().toLowerCase()
    return warehouseBins.filter((b) => {
      if (q) return b.code.toLowerCase().includes(q) || b.zone.toLowerCase().includes(q)
      return b.zone === zone
    })
  }, [zone, query])

  const selectedSlot = warehouseBins.find((b) => b.code === picked) ?? bins[0]

  return (
    <Drawer open={open} onClose={onClose} width={480} label="Select bin">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="t-h4 text-ink">Select bin</h2>
          <p className="t-sm text-ink-3">{warehouse} Warehouse</p>
        </div>
        <motion.button
          type="button"
          aria-label="Close bin picker"
          onClick={onClose}
          whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-10 items-center justify-center rounded-full border border-line bg-surface"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <SearchBar value={query} onChange={setQuery} placeholder="Search bin code…" tone="soft" />

      <div className="overflow-x-auto pb-1">
        <TabPills
          value={zone}
          onChange={(z) => setZone(z)}
          tone="canvas"
          tabs={binZones.map((z) => ({ key: z.key, label: z.key, count: z.count }))}
        />
      </div>

      <div className="flex items-center gap-4 px-1">
        {[
          { label: 'Empty', cls: 'border border-line-strong bg-surface' },
          { label: 'Partly used', cls: 'bg-canvas border border-line-strong' },
          { label: 'Full', cls: 'bg-hover opacity-60' },
          { label: 'Selected', cls: 'bg-inverse' },
        ].map((l) => (
          <div key={l.label} className="flex items-center gap-1.5">
            <span className={`size-3 rounded-[4px] ${l.cls}`} />
            <span className="t-sm text-ink-3">{l.label}</span>
          </div>
        ))}
      </div>

      <div className="min-h-px flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-6 gap-2">
          {bins.map((slot) => {
            const isSelected = slot.code === picked
            const isFull = slot.occupancy === 'full'
            return (
              <motion.button
                key={slot.code}
                type="button"
                disabled={isFull}
                onClick={() => {
                  setPicked(slot.code)
                  setZone(slot.zone)
                }}
                whileTap={isFull ? undefined : { scale: 0.94 }}
                transition={springSnappy}
                className={`relative flex h-12 items-center justify-center rounded-xl t-code transition-colors ${
                  isSelected
                    ? 'bg-inverse font-medium text-brand ring-2 ring-brand'
                    : isFull
                      ? 'cursor-not-allowed bg-hover text-ink-disabled opacity-50'
                      : slot.occupancy === 'partly'
                        ? 'bg-canvas text-ink hover:bg-hover'
                        : 'border border-line-strong bg-surface text-ink hover:border-ink-3'
                }`}
              >
                {slot.code}
              </motion.button>
            )
          })}
        </div>
      </div>

      {selectedSlot && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-subtle px-4 py-3">
          <div className="flex min-w-px flex-1 flex-col gap-0.5">
            <span className="t-md font-medium text-ink">
              {selectedSlot.zone} · Bin {selectedSlot.code}
            </span>
            <span className="t-sm text-ink-2">
              {selectedSlot.rackType} · {selectedSlot.capacityText}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-line-subtle pt-4">
        <Button variant="soft" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button
 variant="accent"
 accentIcon={icons.arrowRight}
 disabled={!selectedSlot}
 onClick={() => {
            if (!selectedSlot) return
            onSelect(selectedSlot.zone, selectedSlot.code)
            onClose()
          }}
          className="flex-1"
        >
          Use this bin
        </Button>
      </div>
    </Drawer>
  )
}
