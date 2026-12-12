import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { springSoft } from '../../lib/motion'

/** Floating sticky action bar for multi-step forms (Figma "Form Action Bar" 123:849). */
export function FormActionBar({
  stepLabel,
  autosave,
  actions,
  stackOnMobile = false,
}: {
  stepLabel: string
  autosave?: string
  actions: ReactNode
  /** Mobile: label on its own line, actions below in a row that scrolls sideways. */
  stackOnMobile?: boolean
}) {
  if (stackOnMobile) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springSoft}
        className="sticky bottom-20 z-20 flex flex-col gap-2 rounded-3xl bg-surface p-2 pt-3 shadow-[0_2px_8px_rgba(18,22,20,0.06)] ring-1 ring-line-subtle sm:flex-row sm:items-center sm:rounded-full sm:pt-2 sm:pl-6 md:bottom-6"
      >
        <div className="flex min-w-0 items-baseline gap-2 px-2 sm:contents">
          <span className="min-w-0 shrink-0 truncate t-md font-medium whitespace-nowrap text-ink">{stepLabel}</span>
          <span className="min-w-px flex-1 truncate t-sm text-ink-3">{autosave}</span>
        </div>
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto *:shrink-0 sm:shrink-0">{actions}</div>
      </motion.div>
    )
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
      className="sticky bottom-20 z-20 flex items-center gap-2 rounded-full bg-surface py-2 pr-2 pl-4 shadow-[0_2px_8px_rgba(18,22,20,0.06)] ring-1 ring-line-subtle sm:pl-6 md:bottom-6"
    >
      <span className="min-w-0 truncate t-md font-medium whitespace-nowrap text-ink max-sm:flex-1">{stepLabel}</span>
      <span className="hidden min-w-px flex-1 truncate t-sm text-ink-3 sm:block">{autosave}</span>
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </motion.div>
  )
}
