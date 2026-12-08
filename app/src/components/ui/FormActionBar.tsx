import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { springSoft } from '../../lib/motion'

/** Floating sticky action bar for multi-step forms (Figma "Form Action Bar" 123:849). */
export function FormActionBar({
  stepLabel,
  autosave,
  actions,
}: {
  stepLabel: string
  autosave?: string
  actions: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
      className="sticky bottom-6 z-20 flex items-center gap-2 rounded-full bg-surface py-2 pr-2 pl-6 shadow-[0_2px_8px_rgba(18,22,20,0.06)] ring-1 ring-line-subtle"
    >
      <span className="t-md font-medium whitespace-nowrap text-ink">{stepLabel}</span>
      <span className="min-w-px flex-1 truncate t-sm text-ink-3">{autosave}</span>
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </motion.div>
  )
}
