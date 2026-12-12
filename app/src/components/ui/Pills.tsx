import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react'
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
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
  const [menuPos, setMenuPos] = useState<CSSProperties>({})
  const ref = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  // The menu is portalled to <body> with fixed positioning so a scrollable
  // toolbar (overflow-x: auto) can't clip it.
  useLayoutEffect(() => {
    if (!open || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    setMenuPos(
      resolvedAlign === 'left'
        ? { top: r.bottom + 8, left: r.left, minWidth: r.width }
        : { top: r.bottom + 8, right: window.innerWidth - r.right, minWidth: r.width },
    )
  }, [open, resolvedAlign])

  useEffect(() => {
    if (!open) return
    const inside = (t: EventTarget | null) =>
      !!t && (ref.current?.contains(t as Node) || menuRef.current?.contains(t as Node))
    const onDown = (e: PointerEvent) => !inside(e.target) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    // Fixed menus would drift away from their pill: close on outside scroll/resize.
    const onScroll = (e: Event) => !inside(e.target) && setOpen(false)
    const onResize = () => setOpen(false)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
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

      {createPortal(
      <AnimatePresence>
        {open && options && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.15 } }}
            transition={spring}
            style={{ ...menuPos, transformOrigin: resolvedAlign === 'left' ? 'top left' : 'top right' }}
            className="fixed z-[60] rounded-3xl border-2 border-line-subtle bg-surface p-1.5 shadow-lg"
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
      </AnimatePresence>,
        document.body,
      )}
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
    <div
      role="tablist"
      className={`no-scrollbar flex max-w-full shrink-0 items-start gap-1 overflow-x-auto overflow-y-hidden rounded-full p-1 ${trackBg}`}
    >
      {tabs.map((t) => {
        const active = t.key === value
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className="relative flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2 whitespace-nowrap sm:px-5"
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

/**
 * Toolbar for list pages: count, search and filter pills.
 * Desktop: one wrapping row. Mobile: search on its own row, every other
 * control in a single row that scrolls sideways.
 */
export function FilterBar({ children, className = '', ...rest }: HTMLMotionProps<'div'> & { children: ReactNode }) {
  const items = Children.toArray(children)
  const at = items.findIndex((c) => isValidElement(c) && c.type === SearchBar)
  const search = at >= 0 ? items[at] : null
  const before = at >= 0 ? items.slice(0, at) : []
  const after = at >= 0 ? items.slice(at + 1) : items
  return (
    <motion.div {...rest} className={`flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${className}`}>
      {search && <div className="flex min-w-0 sm:min-w-[240px] sm:flex-1">{search}</div>}
      <div className="no-scrollbar -my-1 flex items-center gap-2 overflow-x-auto py-1 *:shrink-0 sm:contents">
        {before.length > 0 && <div className="contents sm:*:order-first">{before}</div>}
        {after}
      </div>
    </motion.div>
  )
}
