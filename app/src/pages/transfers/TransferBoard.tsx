import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TransferRecord, TransferStatus } from '../../data/transfers'
import { springSnappy } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { TransferStatusBadge } from './TransferStatusBadge'

type BoardColumn = {
  id: string
  status: TransferStatus
  matches: (s: TransferStatus) => boolean
}

const columns: BoardColumn[] = [
  { id: 'draft', status: 'draft', matches: (s) => s === 'draft' },
  { id: 'picking', status: 'picking', matches: (s) => s === 'picking' },
  { id: 'in_transit', status: 'in_transit', matches: (s) => s === 'in_transit' },
  {
    id: 'receiving',
    status: 'receiving',
    matches: (s) => s === 'receiving' || s === 'discrepancy',
  },
  { id: 'completed', status: 'completed', matches: (s) => s === 'completed' },
]

export function TransferBoard({
  transfers,
  highlightedId,
  onMoveStatus,
  onDropToReceive,
  countLabels,
}: {
  countLabels?: Partial<Record<string, string>>
  transfers: TransferRecord[]
  highlightedId: string | null
  onMoveStatus: (transfer: TransferRecord, nextStatus: TransferStatus) => void
  onDropToReceive: (transfer: TransferRecord) => void
}) {
  const navigate = useNavigate()
  const colRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const [hoverCol, setHoverCol] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  function detectColumnAtPoint(x: number, y: number): BoardColumn | null {
    for (const col of columns) {
      const el = colRefs.current[col.id]
      if (!el) continue
      const rect = el.getBoundingClientRect()
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return col
      }
    }
    return null
  }

  return (
    <section className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
      {columns.map((col) => {
        const items = transfers.filter((t) => col.matches(t.status))
        const isHot = hoverCol === col.id
        return (
          <div
            key={col.id}
            ref={(el) => {
              colRefs.current[col.id] = el
            }}
            className={`flex min-h-[420px] flex-col gap-3 rounded-3xl p-3 transition-colors ${
              isHot ? 'bg-brand-subtle/60 ring-2 ring-brand' : 'bg-surface/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <TransferStatusBadge status={col.status} />
                <span className="rounded-full bg-surface px-2 py-0.5 t-sm font-medium text-ink-2 tabular">
                  {countLabels?.[col.id] ?? items.length}
                </span>
              </div>
              <motion.button
                type="button"
                aria-label={`Create transfer in ${col.status}`}
                onClick={() => navigate('/transfers/new')}
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.92 }}
                transition={springSnappy}
                className="size-8 shrink-0 rounded-full"
              >
                <img src={trIcons.colAdd} alt="" className="size-8" />
              </motion.button>
            </div>

            <div className="flex flex-col gap-3">
              {items.map((tr) => {
                const isDragging = draggingId === tr.id
                const isNew = highlightedId === tr.id
                return (
                  <motion.div
                    key={tr.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open transfer ${tr.ref} from ${tr.fromWarehouse} to ${tr.toWarehouse}`}
                    layout
                    drag
                    dragSnapToOrigin
                    dragElastic={0.12}
                    whileDrag={{ scale: 1.03, zIndex: 40, boxShadow: '0 16px 32px rgba(18,22,20,0.14)' }}
                    whileHover={{ y: -2 }}
                    transition={springSnappy}
                    onDragStart={() => setDraggingId(tr.id)}
                    onDrag={(_, info) => {
                      const hit = detectColumnAtPoint(info.point.x, info.point.y)
                      setHoverCol(hit && !hit.matches(tr.status) ? hit.id : null)
                    }}
                    onDragEnd={(_, info) => {
                      setDraggingId(null)
                      setHoverCol(null)
                      const targetCol = detectColumnAtPoint(info.point.x, info.point.y)
                      if (!targetCol || targetCol.matches(tr.status)) return
                      if (targetCol.id === 'receiving' || targetCol.id === 'completed') {
                        onDropToReceive(tr)
                      } else {
                        onMoveStatus(tr, targetCol.status)
                      }
                    }}
                    onClick={() => {
                      if (!isDragging) navigate(`/transfers/${tr.id}`)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(`/transfers/${tr.id}`)
                      }
                    }}
                    className={`flex cursor-grab flex-col gap-3 rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink active:cursor-grabbing ${
                      isNew ? 'bg-brand-subtle ring-2 ring-brand' : 'bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 font-mono text-[12px] text-ink-2">{tr.ref}</span>
                      {tr.status === 'discrepancy' && (
                        <span className="rounded-full bg-warn-bg px-2 py-0.5 t-sm font-medium text-warn-text">
                          Discrepancy
                        </span>
                      )}
                      {tr.priority === 'Urgent' && tr.status !== 'discrepancy' && (
                        <span className="flex items-center gap-1 rounded-full bg-err-bg px-2 py-0.5 t-sm font-medium text-err-text">
                          <img src={trIcons.boltErr} alt="" className="size-3" />
                          Urgent
                        </span>
                      )}
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle t-sm font-medium text-ink">
                        {tr.assigneeInitials}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <img src={trIcons.recordCircle} alt="" className="size-3.5 shrink-0" />
                        <span className="truncate t-md font-medium text-ink">{tr.fromWarehouse} Warehouse</span>
                      </div>
                      <div className="pl-[6px]">
                        <span className="block h-2 w-0.5 bg-line-strong" />
                      </div>
                      <div className="flex items-center gap-2">
                        <img src={trIcons.mapPoint} alt="" className="size-3.5 shrink-0" />
                        <span className="truncate t-md font-medium text-ink">{tr.toWarehouse} Warehouse</span>
                      </div>
                    </div>

                    <p className="t-sm text-ink-3">
                      {tr.itemsCount} items · {tr.unitsCount} units
                    </p>

                    <div
                      className={`flex items-center gap-2 rounded-full px-3 py-2 t-sm font-medium ${
                        tr.delayed ? 'bg-err-bg text-err-text' : 'bg-canvas text-ink'
                      }`}
                    >
                      <img src={trIcons.calendar} alt="" className="size-3.5 shrink-0" />
                      <span className="truncate">
                        {tr.delayed
                          ? `${tr.etaSub} · was ${tr.eta.split(',')[0]}`
                          : tr.status === 'receiving'
                            ? `Dock ${tr.toDock.slice(-1)} · ${tr.etaSub}`
                            : tr.status === 'completed'
                              ? `Received ${tr.eta}`
                              : tr.eta === '—'
                                ? 'Not scheduled'
                                : `ETA ${tr.eta}`}
                      </span>
                    </div>
                  </motion.div>
                )
              })}

              {items.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-line-strong/80 p-6 text-center t-sm text-ink-3">
                  Drop card here
                </div>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
