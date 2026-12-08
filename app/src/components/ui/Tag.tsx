import type { ReactNode } from 'react'

export type TagTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'err' | 'info' | 'purple'

const tones: Record<TagTone, string> = {
  neutral: 'bg-canvas text-ink-2',
  brand: 'bg-brand-subtle text-ink',
  ok: 'bg-ok-bg text-ok-text',
  warn: 'bg-warn-bg text-warn-text',
  err: 'bg-err-bg text-err-text',
  info: 'bg-info-bg text-info-text',
  purple: 'bg-overstock-bg text-overstock-text',
}

/** Pill label tag (Figma category/role/priority tag: h-6, px-3, t-sm). */
export function Tag({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode
  tone?: TagTone
  className?: string
}) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center justify-center rounded-full px-3 t-sm font-medium whitespace-nowrap ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
