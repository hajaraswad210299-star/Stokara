import type { Transition, Variants } from 'motion/react'

/** Soft, slightly springy default used for most UI movement. */
export const spring: Transition = { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }
/** Gentler spring for large surfaces (cards, modals, drawers). */
export const springSoft: Transition = { type: 'spring', stiffness: 210, damping: 28, mass: 1 }
/** Snappy spring for small indicators (tab pills, toggles). */
export const springSnappy: Transition = { type: 'spring', stiffness: 520, damping: 38 }
/** Ease used for fades and reveals. */
export const easeSoft = [0.22, 1, 0.36, 1] as const

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeSoft } },
}

export const stagger = (step = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: step, delayChildren: delay } },
})

/** Shared press/hover feel for pill buttons. */
export const pressable = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.97, y: 0 },
  transition: spring,
}
