/** Keyboard key chip — Figma "Kbd" (mono 12/20, subtle bg, radius 8). */
export function Kbd({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <kbd className={`inline-flex shrink-0 rounded-lg bg-canvas px-2 py-0.5 font-mono text-xs leading-5 whitespace-nowrap text-ink-2 ${className}`}>{children}</kbd>
}
