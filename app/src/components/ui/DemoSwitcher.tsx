import { motion } from 'motion/react'
import { spring, springSnappy } from '../../lib/motion'

export type DemoView = 'default' | 'empty' | 'error'
export const demoViews: readonly DemoView[] = ['default', 'empty', 'error']

/** Small floating control to preview Figma states (Default / Empty / Error). */
export function DemoSwitcher<T extends string = DemoView>({
  view,
  onChange,
  options = demoViews as unknown as readonly T[],
  layoutId = 'demo-pill',
}: {
  view: T
  onChange: (v: T) => void
  options?: readonly T[]
  layoutId?: string
}) {
  // Dev-only tool for previewing Figma states; never shipped to production builds.
  if (!import.meta.env.DEV) return null
  return (
    <motion.div
      className="fixed bottom-20 left-3 z-40 md:bottom-6 md:left-6 flex items-center gap-1 rounded-full bg-surface/90 p-1 shadow-lg backdrop-blur"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 0.55, y: 0 }}
      whileHover={{ opacity: 1 }}
      transition={{ ...spring, delay: 0.8 }}
    >
      <span className="px-3 t-sm text-ink-3">State</span>
      {options.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className="relative rounded-full px-3 py-1.5 t-sm font-medium capitalize"
        >
          {view === v && (
            <motion.span layoutId={layoutId} className="absolute inset-0 rounded-full bg-inverse" transition={springSnappy} />
          )}
          <span className={`relative transition-colors duration-200 ${view === v ? 'text-white' : 'text-ink-2'}`}>
            {v}
          </span>
        </button>
      ))}
    </motion.div>
  )
}
