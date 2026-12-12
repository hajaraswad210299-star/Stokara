import { AnimatePresence, motion } from 'motion/react'
import { createPortal } from 'react-dom'
import { forwardRef, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { icons } from '../../lib/assets'
import { g } from '../../lib/globalAssets'
import { invIcons } from '../../lib/inventoryAssets'
import { easeSoft, springSnappy } from '../../lib/motion'
import { TODAY, fmtDay } from '../../lib/dates'

export function Field({
  label,
  required,
  hint,
  helper,
  error,
  children,
  className = '',
}: {
  label?: string
  required?: boolean
  hint?: string
  helper?: string
  error?: string | boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {(label || hint) && (
        <div className="flex items-center justify-between gap-2 t-md font-medium">
          <div className="flex items-center gap-1">
            {label && <span className="text-ink">{label}</span>}
            {required && <span className="text-err">*</span>}
          </div>
          {hint && <span className="t-sm font-normal text-ink-3">{hint}</span>}
        </div>
      )}
      {children}
      {typeof error === 'string' && error.trim() ? (
        <p className="t-sm text-err-text">{error}</p>
      ) : helper ? (
        <p className="t-sm text-ink-3">{helper}</p>
      ) : null}
    </div>
  )
}

export const TextInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> & {
    label?: string
    required?: boolean
    hint?: string
    helper?: string
    error?: string
    leadingIcon?: string
    trailing?: ReactNode
    mono?: boolean
    wrapperClassName?: string
  }
>(function TextInput(
  { label, required, hint, helper, error, leadingIcon, trailing, mono, wrapperClassName = '', className = '', ...rest },
  ref,
) {
  return (
    <Field label={label} required={required} hint={hint} helper={helper} error={error} className={wrapperClassName}>
      <div
        className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2 transition-all focus-within:bg-surface focus-within:ring-2 ${
          error ? 'bg-err-bg ring-2 ring-err focus-within:ring-err' : 'bg-canvas focus-within:ring-ink'
        }`}
      >
        {leadingIcon && <img src={leadingIcon} alt="" className="size-[18px] shrink-0" />}
        <input
          ref={ref}
          {...rest}
          className={`min-w-px flex-1 bg-transparent outline-none placeholder:text-ink-3 ${mono ? 't-code' : 't-md text-ink'} ${className}`}
        />
        {trailing}
      </div>
    </Field>
  )
})

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: string
    required?: boolean
    hint?: string
    helper?: string
    error?: string
    wrapperClassName?: string
  }
>(function TextArea({ label, required, hint, helper, error, wrapperClassName = '', className = '', ...rest }, ref) {
  return (
    <Field label={label} required={required} hint={hint} helper={helper} error={error} className={wrapperClassName}>
      <div
        className={`flex min-h-[120px] rounded-2xl p-4 transition-all focus-within:bg-surface focus-within:ring-2 ${
          error ? 'bg-err-bg ring-2 ring-err focus-within:ring-err' : 'bg-canvas focus-within:ring-ink'
        }`}
      >
        <textarea
          ref={ref}
          {...rest}
          className={`min-h-[88px] w-full resize-none bg-transparent t-md text-ink outline-none placeholder:text-ink-3 ${className}`}
        />
      </div>
    </Field>
  )
})

export type SelectOption = string | { value: string; label: string; helper?: string }

export const SelectField = forwardRef<
  HTMLButtonElement,
  {
    label?: string
    required?: boolean
    hint?: string
    helper?: string
    error?: string
    value: string
    placeholder?: string
    options: readonly SelectOption[]
    onChange: (value: string) => void
    leadingIcon?: string
    className?: string
  }
>(function SelectField(
  { label, required, hint, helper, error, value, placeholder = 'Select…', options, onChange, leadingIcon, className = '' },
  ref,
) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  const normalized = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  const current = normalized.find((o) => o.value === value)

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Field label={label} required={required} hint={hint} helper={helper} error={error}>
        <button
          ref={ref}
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
          className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all ${
            error
              ? 'bg-err-bg ring-2 ring-err'
              : open
                ? 'bg-surface ring-2 ring-ink'
                : 'bg-canvas hover:bg-hover/70'
          }`}
        >
          {leadingIcon && <img src={leadingIcon} alt="" className="size-[18px] shrink-0" />}
          <span className={`min-w-px flex-1 truncate t-md ${current ? 'text-ink' : 'text-ink-3'}`}>
            {current ? current.label : placeholder}
          </span>
          <img
            src={open ? invIcons.apChevronUp : icons.chevronDown}
            alt=""
            className="size-4 shrink-0"
          />
        </button>
      </Field>

      <AnimatePresence>
        {open && (
          <motion.div
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={springSnappy}
            className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl bg-surface p-1.5 shadow-lg ring-1 ring-line"
          >
            <div className="max-h-60 overflow-y-auto overscroll-contain pr-1">
              {normalized.map((opt) => {
                const selected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left t-md transition-colors ${
                      selected ? 'bg-inverse font-medium text-white' : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {opt.helper && (
                      <span className={`t-sm whitespace-nowrap ${selected ? 'text-white/75' : 'text-ink-3'}`}>
                        {opt.helper}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

export function NumberStepper({
  label,
  required,
  helper,
  error,
  value,
  unit,
  min = 0,
  max = 999999,
  step = 1,
  onChange,
  focused,
  className = '',
}: {
  label?: string
  required?: boolean
  helper?: string
  error?: string | boolean
  value: number
  unit?: string
  min?: number
  max?: number
  step?: number
  onChange: (next: number) => void
  focused?: boolean
  className?: string
}) {
  return (
    <Field label={label} required={required} helper={helper} error={error} className={className}>
      <div
        className={`flex min-h-12 items-center gap-2 rounded-full p-1 transition-all ${
          error
            ? 'bg-err-bg ring-2 ring-err ring-inset'
            : focused
              ? 'bg-surface ring-2 ring-ink ring-inset'
              : 'bg-canvas focus-within:bg-surface focus-within:ring-2 focus-within:ring-ink focus-within:ring-inset'
        }`}
      >
        <button
          type="button"
          aria-label={`Decrease ${label ?? 'value'}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-ink transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
        >
          <img src={icons.modalMinus} alt="" className="size-4" />
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1 px-1">
          <input
            type="number"
            value={value}
            min={min}
            max={max}
            onChange={(e) => {
              const n = Number(e.target.value)
              if (!Number.isNaN(n)) onChange(Math.max(min, Math.min(max, n)))
            }}
            style={{ width: `${Math.max(2, String(value).length) + 1}ch` }}
            className="min-w-0 [appearance:textfield] bg-transparent text-center t-lg font-medium text-ink tabular outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {unit && <span className="shrink-0 t-sm text-ink-3">{unit}</span>}
        </div>
        <button
          type="button"
          aria-label={`Increase ${label ?? 'value'}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inverse transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
        >
          <img src={g.cpAddWhite} alt="" className="size-4" />
        </button>
      </div>
    </Field>
  )
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 text-left"
    >
      <div className="flex min-w-px flex-1 flex-col gap-0.5">
        <span className="t-md font-medium text-ink">{label}</span>
        {description && <span className="t-sm text-ink-3">{description}</span>}
      </div>
      <span
        className={`relative flex h-8 w-[52px] shrink-0 items-center rounded-full p-1 transition-colors ${
          checked ? 'bg-inverse' : 'bg-hover'
        }`}
      >
        <motion.span
          layout
          transition={springSnappy}
          className={`size-6 rounded-full ${checked ? 'ml-auto bg-brand' : 'bg-surface shadow-xs'}`}
        />
      </span>
    </button>
  )
}

export function Chip({
  label,
  selected = true,
  onRemove,
  onClick,
}: {
  label: string
  selected?: boolean
  onRemove?: () => void
  onClick?: () => void
}) {
  return (
    <span
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full pr-2 pl-4 t-md font-medium transition-colors ${
        selected ? 'bg-inverse text-white' : 'bg-canvas text-ink hover:bg-hover'
      }`}
    >
      {onClick ? (
        <button type="button" onClick={onClick} className={onRemove ? '' : 'pr-2'}>
          {label}
        </button>
      ) : (
        <span className={onRemove ? '' : 'pr-2'}>{label}</span>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
        >
          <span className="text-xs leading-none">×</span>
        </button>
      )}
    </span>
  )
}

export function OptionCard({
  icon,
  title,
  description,
  selected,
  onSelect,
}: {
  icon: string
  title: string
  description: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex flex-1 items-start gap-3 rounded-2xl p-4 text-left transition-all ${
        selected ? 'bg-surface ring-2 ring-ink' : 'bg-canvas hover:bg-hover/70'
      }`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
          selected ? 'bg-brand' : 'bg-surface'
        }`}
      >
        <img src={icon} alt="" className="size-[18px]" />
      </span>
      <div className="flex min-w-px flex-1 flex-col gap-0.5">
        <span className="t-md font-medium text-ink">{title}</span>
        <span className="t-sm text-ink-3">{description}</span>
      </div>
      <span
        className={`relative flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          selected ? 'border-inverse bg-inverse' : 'border-line-strong bg-transparent'
        }`}
      >
        <AnimatePresence>
          {selected && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={springSnappy}
              className="size-2 rounded-full bg-brand"
            />
          )}
        </AnimatePresence>
      </span>
    </button>
  )
}

export function Dropzone({
  title = 'Drop images here or click to browse',
  subtitle = 'PNG, JPG, WebP up to 5 MB · up to 8 images · first image is the cover',
  onUpload,
  previewUrl,
  onClear,
}: {
  title?: string
  subtitle?: string
  onUpload: () => void
  previewUrl?: string
  onClear?: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={onUpload}
        className="flex min-h-[144px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-strong bg-canvas/70 px-6 py-8 text-center transition-colors hover:border-ink-3 hover:bg-canvas"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-surface">
          <img src={invIcons.apUploadGallery} alt="" className="size-5" />
        </span>
        <p className="t-md font-medium text-ink">{title}</p>
        <p className="t-sm text-ink-3">{subtitle}</p>
      </button>
      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: easeSoft }}
            className="flex items-center gap-3 rounded-2xl bg-canvas p-2.5"
          >
            <img src={previewUrl} alt="Uploaded preview" className="size-12 rounded-xl object-cover" />
            <div className="flex min-w-px flex-1 flex-col">
              <span className="t-md font-medium text-ink">Cover image attached</span>
              <span className="t-sm text-ink-3">product-cover.png · 284 KB</span>
            </div>
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-full px-3 py-1.5 t-sm font-medium text-ink-2 hover:bg-surface"
              >
                Remove
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const DP_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const DP_MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const
const DP_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const

function parseDisplayDate(raw: string): Date {
  const m = raw.trim().match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/)
  if (m) {
    const day = Number(m[1])
    const mi = DP_MONTHS_SHORT.findIndex((x) => x.toLowerCase() === m[2].slice(0, 3).toLowerCase())
    const year = Number(m[3])
    if (mi >= 0 && day >= 1 && day <= 31) {
      return new Date(year, mi, day)
    }
  }
  const fallback = new Date(raw)
  if (!Number.isNaN(fallback.getTime())) return fallback
  return new Date(TODAY)
}

function formatDisplayDate(d: Date): string {
  return `${d.getDate()} ${DP_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
}

export function DatePickerField({
  label,
  required,
  hint,
  helper,
  error,
  value,
  onChange,
  leadingIcon = icons.calendar,
  placeholder = 'Select date…',
  align = 'left',
  className = '',
}: {
  label?: string
  required?: boolean
  hint?: string
  helper?: string
  error?: string | boolean
  value: string
  onChange: (next: string) => void
  leadingIcon?: string
  placeholder?: string
  align?: 'left' | 'right'
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const parsed = parseDisplayDate(value || fmtDay(TODAY, { year: true }))
  const [viewYear, setViewYear] = useState(() => parsed.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => parsed.getMonth())
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    flipUp: false,
  })
  const wrapRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const popId = useId()

  useEffect(() => {
    if (!open) return
    function syncPosition() {
      const el = btnRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      const flipUp = spaceBelow < 365 && spaceAbove > spaceBelow
      const left =
        align === 'right'
          ? Math.max(12, rect.right - 308)
          : Math.max(12, Math.min(rect.left, window.innerWidth - 320))
      if (flipUp) {
        setCoords({ bottom: window.innerHeight - rect.top + 8, left, flipUp: true })
      } else {
        setCoords({ top: rect.bottom + 8, left, flipUp: false })
      }
    }
    syncPosition()
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!wrapRef.current?.contains(target) && !popRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', syncPosition, true)
    window.addEventListener('resize', syncPosition)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', syncPosition, true)
      window.removeEventListener('resize', syncPosition)
    }
  }, [open, align])

  function toggleOpen() {
    if (!open) {
      const d = parseDisplayDate(value || fmtDay(TODAY, { year: true }))
      setViewYear(d.getFullYear())
      setViewMonth(d.getMonth())
    }
    setOpen((o) => !o)
  }

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1)
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Field label={label} required={required} hint={hint} helper={helper} error={error}>
        <button
          ref={btnRef}
          type="button"
          aria-expanded={open}
          aria-controls={popId}
          onClick={toggleOpen}
          className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all ${
            error
              ? 'bg-err-bg ring-2 ring-err'
              : open
                ? 'bg-surface ring-2 ring-ink'
                : 'bg-canvas hover:bg-hover/70'
          }`}
        >
          {leadingIcon && <img src={leadingIcon} alt="" className="size-[18px] shrink-0" />}
          <span className={`min-w-px flex-1 truncate t-md ${value ? 'text-ink' : 'text-ink-3'}`}>
            {value || placeholder}
          </span>
          <img
            src={open ? invIcons.apChevronUp : icons.chevronDown}
            alt=""
            className="size-4 shrink-0"
          />
        </button>
      </Field>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={popRef}
                id={popId}
                role="dialog"
                aria-label={`${label ?? 'Date'} picker`}
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.98, transition: { duration: 0.12 } }}
                transition={springSnappy}
                style={{
                  position: 'fixed',
                  left: coords.left,
                  top: coords.top,
                  bottom: coords.bottom,
                  zIndex: 70,
                }}
                className="w-[308px] rounded-3xl bg-surface p-4 shadow-lg ring-1 ring-line"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => shiftMonth(-1)}
                    className="flex size-8 items-center justify-center rounded-full bg-canvas transition-colors hover:bg-hover"
                  >
                    <img src={icons.chevronDown} alt="" className="size-4 rotate-90" />
                  </button>
                  <span className="t-md font-medium text-ink">
                    {DP_MONTHS_FULL[viewMonth]} {viewYear}
                  </span>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => shiftMonth(1)}
                    className="flex size-8 items-center justify-center rounded-full bg-canvas transition-colors hover:bg-hover"
                  >
                    <img src={icons.chevronDown} alt="" className="size-4 -rotate-90" />
                  </button>
                </div>

                <div className="mb-1 grid grid-cols-7 gap-1 text-center">
                  {DP_WEEKDAYS.map((w) => (
                    <span key={w} className="py-1 t-sm text-ink-3">
                      {w}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: startOffset }, (_, i) => (
                    <span key={`empty-${i}`} className="h-9" />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, idx) => {
                    const day = idx + 1
                    const isSelected =
                      parsed.getFullYear() === viewYear &&
                      parsed.getMonth() === viewMonth &&
                      parsed.getDate() === day
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          onChange(formatDisplayDate(new Date(viewYear, viewMonth, day)))
                          setOpen(false)
                        }}
                        className={`flex h-9 items-center justify-center rounded-full t-sm font-medium tabular transition-colors ${
                          isSelected
                            ? 'bg-inverse text-white'
                            : 'text-ink hover:bg-brand-subtle'
                        }`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t-2 border-line-subtle pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(formatDisplayDate(TODAY))
                      setOpen(false)
                    }}
                    className="rounded-full bg-canvas px-3 py-1.5 t-sm font-medium text-ink transition-colors hover:bg-hover"
                  >
                    Today ({fmtDay(TODAY)})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const base = parseDisplayDate(value || fmtDay(TODAY, { year: true }))
                      base.setDate(base.getDate() + 7)
                      onChange(formatDisplayDate(base))
                      setOpen(false)
                    }}
                    className="rounded-full bg-brand-subtle px-3 py-1.5 t-sm font-medium text-ink transition-colors hover:bg-brand"
                  >
                    +7 days
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  )
}
