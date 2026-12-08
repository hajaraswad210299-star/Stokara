import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { icons } from '../../lib/assets'
import { springSoft } from '../../lib/motion'
import { trIcons } from '../../lib/transferAssets'
import { IconButton } from './Button'

const bannerTones = {
  err: { bg: 'bg-err-bg', text: 'text-err-text', icon: icons.dangerCircle },
  warn: { bg: 'bg-warn-bg', text: 'text-warn-text', icon: trIcons.dangerTriangle },
  ok: { bg: 'bg-ok-bg', text: 'text-ok-text', icon: trIcons.checkCircleOk },
} as const

/** Full-width tinted pill banner (Figma "Alert Banner", tones: Error / Warning / Success). */
export function AlertBanner({
  title,
  text,
  tone = 'err',
  action,
  onDismiss,
}: {
  title: string
  text: string
  tone?: keyof typeof bannerTones
  action?: ReactNode
  onDismiss?: () => void
}) {
  const cfg = bannerTones[tone]
  return (
    <motion.div
      role="alert"
      layout
      initial={{ opacity: 0, y: -8, height: 0 }}
      animate={{ opacity: 1, y: 0, height: 'auto' }}
      exit={{ opacity: 0, y: -8, height: 0, marginBottom: -24 }}
      transition={springSoft}
      className="overflow-hidden"
    >
      <div className={`flex items-center gap-3 rounded-full ${cfg.bg} py-2 pr-2 pl-4`}>
        <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-surface">
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full bg-surface"
            animate={{ scale: [1, 1.35, 1], opacity: [0.9, 0, 0.9] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <img src={cfg.icon} alt="" className="relative size-4" />
        </span>
        <p className="flex min-w-0 flex-1 items-center gap-2 t-md whitespace-nowrap">
          <span className={`font-medium ${cfg.text}`}>{title}</span>
          <span className="truncate text-ink-2">{text}</span>
        </p>
        {action}
        {onDismiss && <IconButton src={icons.iconbtnClose} label="Dismiss" size={32} onClick={onDismiss} />}
      </div>
    </motion.div>
  )
}

/** Round icon · H5 title · description · actions (Figma "Empty State"). */
export function EmptyState({ icon, title, text, actions }: { icon: string; title: string; text: string; actions?: ReactNode }) {
  return (
    <div className="mx-auto flex w-[400px] max-w-full flex-col items-center gap-4 p-8 text-center">
      <motion.span
        className="flex size-16 items-center justify-center rounded-full bg-canvas"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...springSoft, delay: 0.1 }}
      >
        <motion.img
          src={icon}
          alt=""
          className="size-7"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.span>
      <p className="t-h5 text-ink">{title}</p>
      <p className="t-md text-ink-3">{text}</p>
      {actions && <div className="flex h-[100px] w-full items-center justify-center gap-2">{actions}</div>}
    </div>
  )
}
