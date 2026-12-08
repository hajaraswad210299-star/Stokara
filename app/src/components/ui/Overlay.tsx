import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { springSoft } from '../../lib/motion'

export function useOverlayBehaviour(open: boolean, onClose: () => void, panel: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement as HTMLElement | null
    const prevBodyOverflow = document.body.style.overflow
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyPadRight = document.body.style.paddingRight
    const scrollbarW = window.innerWidth - document.documentElement.clientWidth
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    if (scrollbarW > 0) document.body.style.paddingRight = `${scrollbarW}px`
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    const t = window.setTimeout(() => panel.current?.focus(), 30)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(t)
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.overflow = prevBodyOverflow
      document.body.style.paddingRight = prevBodyPadRight
      prevFocus?.focus?.()
    }
  }, [open, onClose, panel])
}

export function Backdrop({ onClick }: { onClick: () => void }) {
  return (
    <motion.div
      aria-hidden
      onClick={onClick}
      className="fixed inset-0 bg-overlay"
      initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      animate={{ opacity: 1, backdropFilter: 'blur(4px)' }}
      exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    />
  )
}

/** Centered modal (Figma "Modal", default 560px). */
export function Modal({ open, onClose, label, width = 560, children }: { open: boolean; onClose: () => void; label: string; width?: number; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useOverlayBehaviour(open, onClose, panel)
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <Backdrop onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={springSoft}
            style={{ width, maxWidth: 'calc(100vw - 48px)' }}
            className="relative flex max-h-full flex-col gap-5 overflow-hidden rounded-3xl bg-surface p-8 shadow-lg outline-none"
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Right-side drawer, inset 16px (Figma "Drawer", default 480px). */
export function Drawer({ open, onClose, label, width = 480, children }: { open: boolean; onClose: () => void; label: string; width?: number; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useOverlayBehaviour(open, onClose, panel)
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <Backdrop onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            initial={{ x: width + 40, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: width + 40, opacity: 0.6, transition: { duration: 0.3, ease: [0.4, 0, 1, 1] } }}
            transition={springSoft}
            style={{ width, maxWidth: 'calc(100vw - 32px)' }}
            className="absolute top-4 right-4 bottom-4 flex flex-col gap-6 overflow-hidden rounded-3xl bg-surface p-6 shadow-lg outline-none"
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Panel anchored under the top bar's right edge (Figma Notifications / Account menu: top 88, right 32). */
export function Popover({ open, onClose, label, width, children, className = '' }: { open: boolean; onClose: () => void; label: string; width: number; children: ReactNode; className?: string }) {
  const panel = useRef<HTMLDivElement>(null)
  useOverlayBehaviour(open, onClose, panel)
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <Backdrop onClick={onClose} />
          <div className="pointer-events-none relative mx-auto h-full max-w-[1440px] px-8">
            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              style={{ width, transformOrigin: 'top right' }}
              initial={{ opacity: 0, y: -10, scale: 0.94, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, scale: 0.97, filter: 'blur(4px)', transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
              transition={springSoft}
              className={`pointer-events-auto absolute top-[88px] right-8 flex max-h-[calc(100vh-112px)] flex-col overflow-hidden rounded-3xl bg-surface shadow-lg outline-none ${className}`}
            >
              {children}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Top-centered sheet (Figma Command palette: 720 wide, 120 from the top; Quick scan: 560, 72). */
export function Sheet({ open, onClose, label, width, top, children, className = '' }: { open: boolean; onClose: () => void; label: string; width: number; top: number; children: ReactNode; className?: string }) {
  const panel = useRef<HTMLDivElement>(null)
  useOverlayBehaviour(open, onClose, panel)
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-center px-6 pb-6" style={{ paddingTop: top }}>
          <Backdrop onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            style={{ width, maxWidth: 'calc(100vw - 48px)' }}
            initial={{ opacity: 0, y: -16, scale: 0.97, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, scale: 0.98, filter: 'blur(4px)', transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
            transition={springSoft}
            className={`relative flex max-h-full flex-col self-start overflow-hidden rounded-3xl bg-surface shadow-lg outline-none ${className}`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
