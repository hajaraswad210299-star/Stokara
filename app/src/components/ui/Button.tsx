import { motion, type HTMLMotionProps } from 'motion/react'
import type { ReactNode } from 'react'
import { spring } from '../../lib/motion'

type Variant = 'accent' | 'dark' | 'surface' | 'soft' | 'ghost' | 'disabled'
type Size = 'L' | 'M'

type Props = Omit<HTMLMotionProps<'button'>, 'children'> & {
  variant?: Variant
  size?: Size
  icon?: string
  /** Image inside the lime circle of an accent button. */
  accentIcon?: string
  trailingIcon?: string
  /** How the lime circle reacts on hover: plus icons spin, arrows nudge. */
  accentMotion?: 'rotate' | 'nudge'
  children: ReactNode
}

const base = 'relative inline-flex shrink-0 items-center rounded-full t-md font-medium whitespace-nowrap select-none'

const variants: Record<Variant, string> = {
  accent: 'bg-inverse text-white justify-between',
  dark: 'bg-inverse text-white justify-center gap-2',
  surface: 'bg-surface text-ink justify-center gap-2',
  soft: 'bg-canvas text-ink justify-center gap-2',
  ghost: 'bg-transparent text-ink justify-center gap-2 hover:bg-canvas',
  disabled: 'bg-hover text-ink-disabled justify-center gap-2',
}

/** Pill button — Figma "Button" (Dark / Accent / Surface / Soft / Ghost, L 48 / M 40). */
export function Button({ variant = 'surface', size = 'L', icon, accentIcon, accentMotion = 'nudge', trailingIcon, children, className = '', disabled, ...rest }: Props) {
  const v: Variant = disabled ? 'disabled' : variant
  const h = size === 'L' ? 'h-12 min-h-12' : 'h-10 min-h-10'
  const pad =
    variant === 'accent'
      ? size === 'L'
        ? 'pl-5 pr-1 py-1 gap-3'
        : 'pl-4 pr-1 py-1 gap-2'
      : 'px-5'
  const circle = size === 'L' ? 'size-10' : 'size-8'
  return (
    <motion.button
      type="button"
      disabled={disabled}
      initial="rest"
      animate="rest"
      whileHover={disabled ? undefined : 'hover'}
      whileTap={disabled ? undefined : 'tap'}
      variants={{ rest: { y: 0, scale: 1 }, hover: { y: -1, scale: 1 }, tap: { y: 0, scale: 0.97 } }}
      transition={spring}
      className={`${base} ${h} ${pad} ${variants[v]} transition-colors duration-200 ${className}`}
      {...rest}
    >
      {icon && <img src={icon} alt="" className={`${size === 'M' ? 'size-4' : 'size-5'} shrink-0`} />}
      <span>{children}</span>
      {trailingIcon && (
        <motion.img src={trailingIcon} alt="" className="size-4 shrink-0" variants={{ rest: { x: 0 }, hover: { x: 2 }, tap: { x: 2 } }} transition={spring} />
      )}
      {variant === 'accent' && accentIcon && (
        <motion.span
          className={`${circle} flex shrink-0 items-center justify-center rounded-full ${disabled ? 'bg-canvas' : 'bg-brand'}`}
          variants={
            accentMotion === 'rotate'
              ? { rest: { rotate: 0 }, hover: { rotate: 90 }, tap: { rotate: 90, scale: 0.92 } }
              : { rest: { x: 0 }, hover: { x: 2 }, tap: { x: 2, scale: 0.92 } }
          }
          transition={spring}
        >
          <img src={accentIcon} alt="" className={size === 'L' ? 'size-5' : 'size-4'} />
        </motion.span>
      )}
    </motion.button>
  )
}

/** Circular icon button. Figma exports these as one SVG (circle + glyph). */
export function IconButton({
  src,
  label,
  size = 40,
  className = '',
  ...rest
}: Omit<HTMLMotionProps<'button'>, 'children'> & { src: string; label: string; size?: 32 | 40 }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.92 }}
      transition={spring}
      className={`relative shrink-0 rounded-full ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      <img src={src} alt="" className="block size-full" />
    </motion.button>
  )
}

/** Tinted circle holding a small icon (status, movement type, card arrows…). */
export function IconCircle({ src, bg = 'bg-canvas', size = 32, icon = 16, className = '' }: { src: string; bg?: string; size?: number; icon?: number; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${bg} ${className}`} style={{ width: size, height: size }}>
      <img src={src} alt="" style={{ width: icon, height: icon }} />
    </span>
  )
}
