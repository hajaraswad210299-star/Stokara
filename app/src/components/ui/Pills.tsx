import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { icons } from '../../lib/assets'
import { spring, springSnappy } from '../../lib/motion'

/** Small rounded delta chip (+7.4%). Positive styling is the "good" direction. */
export function Delta({ children, tone = 'pos' }: { children: ReactNode; tone?: 'pos' | 'neg' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-1 py-0.5 t-sm font-medium whitespace-nowrap tabular ${
        tone === 'pos' ? 'bg-ok-bg text-ok-text' : 'bg-err-bg text-err-text'
      }`}
    >
      {children}
    </span>
  )
}

/** Label + value + icon trigger that opens an animated menu (Figma "Filter Pill"). */
export function FilterPill<T extends string>({
  label,
  value,
  options,
  onChange,
  icon = icons.chevronDown,
  tone = 'surface',
  size = 'L',
  align = 'left',
  menuMaxHeightClass = 'max-h-72',
  onClick,
}: {
  onClick?: () => void
  label?: string
  value?: T
  options?: readonly T[]
  onChange?: (v: T) => void
  icon?: string
  tone?: 'surface' | 'soft' | 'dark'
  size?: 'L' | 'M'
  align?: 'left' | 'right'
  menuMaxHeightClass?: string
}) {
  const [open, setOpen] = useState(false)
  const [resolvedAlign, setResolvedAlign] = useState<'left' | 'right'>(align)
  const ref = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative shrink-0">
      <motion.button
        type="button"
        aria-haspopup={options ? 'listbox' : undefined}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (!options) {
            onClick?.()
            return
          }
          if (!open && ref.current) {
            const r = ref.current.getBoundingClientRect()
            if (align === 'left' && r.left + 220 > window.innerWidth - 32) {
              setResolvedAlign('right')
            } else if (align === 'right' && r.right - 220 < 32) {
              setResolvedAlign('left')
            } else {
              setResolvedAlign(align)
            }
          }
          setOpen((o) => !o)
        }}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={spring}
        className={`flex items-center gap-2 rounded-full whitespace-nowrap ${
          size === 'M' ? 'min-h-9 py-1.5 pr-3 pl-3.5 t-sm' : 'min-h-12 py-3 pr-4 pl-5 t-md'
        } ${
          tone === 'dark'
            ? 'bg-inverse text-white'
            : tone === 'surface'
              ? 'bg-surface'
              : 'bg-canvas'
        }`}
      >
        {label && <span className={tone === 'dark' ? 'text-white/75' : 'text-ink-3'}>{label}</span>}
        {value && (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className={`font-medium ${tone === 'dark' ? 'text-white' : 'text-ink'}`}
            >
              {value}
            </motion.span>
          </AnimatePresence>
        )}
        <motion.img
          src={icon}
          alt=""
          className={`${size === 'M' ? 'size-3.5' : 'size-4'} ${tone === 'dark' ? 'brightness-0 invert' : ''}`}
          animate={{ rotate: open && icon === icons.chevronDown ? 180 : 0 }}
          transition={spring}
        />
      </motion.button>

      <AnimatePresence>
        {open && options && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.15 } }}
            transition={spring}
            style={{ transformOrigin: resolvedAlign === 'left' ? 'top left' : 'top right' }}
            className={`absolute top-full z-30 mt-2 min-w-full rounded-3xl border-2 border-line-subtle bg-surface p-1.5 shadow-lg ${
              resolvedAlign === 'left' ? 'left-0' : 'right-0'
            }`}
          >
            <ul id={menuId} role="listbox" className={`overflow-y-auto overscroll-contain ${menuMaxHeightClass}`}>
              {options.map((o, i) => (
                <motion.li
                  key={o}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.02 * i, duration: 0.25 }}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={o === value}
                    onClick={() => {
                      onChange?.(o)
                      setOpen(false)
                    }}
                    className="relative flex w-full items-center justify-between gap-6 rounded-full px-4 py-2.5 text-left t-md whitespace-nowrap text-ink transition-colors hover:bg-canvas"
                  >
                    <span className={o === value ? 'font-medium' : ''}>{o}</span>
                    {o === value && (
                      <motion.span layoutId={`${menuId}-dot`} className="size-2 rounded-full bg-chart-1" transition={springSnappy} />
                    )}
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Segmented pill tabs with a sliding white indicator (Figma "Tab Pill"). */
export function TabPills<T extends string>({
  tabs,
  value,
  onChange,
  tone = 'glass',
}: {
  tabs: { key: T; label: string; count?: number | string }[]
  value: T
  onChange: (v: T) => void
  tone?: 'glass' | 'canvas'
}) {
  const id = useId()
  const trackBg = tone === 'canvas' ? 'bg-canvas' : 'bg-white/50'
  return (
    <div role="tablist" className={`flex shrink-0 items-start gap-1 overflow-hidden rounded-full p-1 ${trackBg}`}>
      {tabs.map((t) => {
        const active = t.key === value
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className="relative flex min-h-10 items-center gap-2 rounded-full px-5 py-2 whitespace-nowrap"
          >
            {active && <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-full bg-surface" transition={springSnappy} />}
            <span className={`relative t-md transition-colors duration-200 ${active ? 'font-medium text-ink' : 'text-ink-3'}`}>{t.label}</span>
            {t.count !== undefined && (
              <span className={`relative t-sm font-medium tabular transition-colors duration-200 ${active ? 'text-ink-2' : 'text-ink-3'}`}>{typeof t.count === 'number' ? t.count.toLocaleString('en-US') : t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Compact white count pill shown at start of toolbars (Figma "Count Pill"). */
export function CountPill({ number, unit }: { number: string; unit: string }) {
  return (
    <div className="flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-surface px-5 py-2 whitespace-nowrap">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={number}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={springSnappy}
          className="t-h4 font-light text-ink tabular"
        >
          {number}
        </motion.span>
      </AnimatePresence>
      <span className="t-md text-ink-3">{unit}</span>
    </div>
  )
}

/** Search pill with ⌘K hint (⌘K / Ctrl+K opens the global command palette). */
export function SearchBar({
  value,
  onChange,
  placeholder,
  tone = 'soft',
  shortcut = true,
  className = '',
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  tone?: 'soft' | 'surface'
  shortcut?: boolean
  className?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <label
      className={`group flex min-h-12 min-w-0 flex-1 cursor-text items-center gap-3 rounded-full py-3 pr-2 pl-5 ring-2 ring-transparent transition-shadow duration-300 focus-within:ring-line ${
        tone === 'surface' ? 'bg-surface' : 'bg-canvas'
      } ${className}`}
    >
      <img src={icons.magnifier} alt="" className="size-[18px] shrink-0" />
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent t-md text-ink outline-none placeholder:text-ink-3"
      />
      <AnimatePresence initial={false} mode="popLayout">
        {value ? (
          <motion.button
            key="clear"
            type="button"
            aria-label="Clear search"
            onClick={() => onChange('')}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={spring}
            className="flex size-7 items-center justify-center rounded-full bg-surface"
          >
            <img src={icons.close} alt="" className="size-3.5" />
          </motion.button>
        ) : shortcut ? (
          <motion.span
            key="kbd"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-full bg-canvas px-2 py-1 t-sm font-medium text-ink-3"
          >
            ⌘K
          </motion.span>
        ) : null}
      </AnimatePresence>
    </label>
  )
}
