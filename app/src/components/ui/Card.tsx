import type { ReactNode } from 'react'

/** Surface 24px card container matching Figma surface blocks. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-4 rounded-3xl bg-surface p-6 ${className}`}>{children}</div>
}
