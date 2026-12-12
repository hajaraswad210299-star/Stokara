import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { icons } from '../../lib/assets'
import { spring, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'

/** Dark pill toast — bottom-center, 24px from the edge, auto-dismiss after 5s. */
export function ToastHost() {
  const { toast, dismissToast } = useStore()

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(dismissToast, toast.duration ?? 5000)
    return () => window.clearTimeout(t)
  }, [toast, dismissToast])

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 md:bottom-6">
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            layout
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96, transition: { duration: 0.2 } }}
            transition={springSoft}
            className="pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-full bg-inverse py-2 pr-2 pl-4 shadow-lg"
          >
            <motion.img
              src={icons.toastCheck}
              alt=""
              className="size-5"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ ...spring, delay: 0.1 }}
            />
            <span className="t-md font-medium whitespace-nowrap text-white">{toast.message}</span>
            {toast.action && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                transition={spring}
                onClick={() => {
                  toast.action?.onClick()
                  dismissToast()
                }}
                className="rounded-full bg-ink-2 px-3 py-2 t-md font-medium text-brand"
              >
                {toast.action.label}
              </motion.button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={dismissToast}
              className="flex size-10 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            >
              <img src={icons.toastClose} alt="" className="size-4" />
            </button>
            {/* time-left hairline */}
            <motion.span
              aria-hidden
              className="absolute bottom-0 left-6 right-6 h-px origin-left bg-white/20"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: (toast.duration ?? 5000) / 1000, ease: 'linear' }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
