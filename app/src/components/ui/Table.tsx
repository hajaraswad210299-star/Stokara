import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { icons } from '../../lib/assets'
import { invIcons } from '../../lib/inventoryAssets'
import { spring, springSnappy } from '../../lib/motion'

export function HeaderCell({
  children,
  w,
  right,
  sort,
  sortDir,
  onSort,
  filter,
}: {
  children: ReactNode
  w?: number
  right?: boolean
  sort?: boolean
  sortDir?: 'asc' | 'desc' | null
  onSort?: () => void
  filter?: boolean
}) {
  const clickable = Boolean(onSort)
  const content = (
    <>
      <span className={`t-md whitespace-nowrap transition-colors ${sortDir ? 'text-ink' : 'text-ink-3'}`}>{children}</span>
      {(sort ?? true) && (
        <img
          src={icons.sort}
          alt=""
          className={`size-3.5 transition-transform ${sortDir === 'desc' ? 'rotate-180 opacity-100' : sortDir === 'asc' ? 'opacity-100' : 'opacity-70'}`}
        />
      )}
      {filter && <img src={icons.filter} alt="" className="size-3.5 opacity-70" />}
    </>
  )
  return clickable ? (
    <button
      type="button"
      onClick={onSort}
      className={`flex h-12 items-center gap-2 px-4 text-left transition-colors hover:text-ink ${w ? 'shrink-0' : 'min-w-px flex-1'} ${right ? 'justify-end' : ''}`}
      style={w ? { width: w } : undefined}
    >
      {content}
    </button>
  ) : (
    <div
      className={`flex h-12 items-center gap-2 px-4 ${w ? 'shrink-0' : 'min-w-px flex-1'} ${right ? 'justify-end' : ''}`}
      style={w ? { width: w } : undefined}
    >
      {content}
    </div>
  )
}

export function Cell({
  children,
  w,
  right,
  className = '',
}: {
  children: ReactNode
  w?: number
  right?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex h-[72px] items-center gap-3 px-4 py-3 ${w ? 'shrink-0' : 'min-w-px flex-1'} ${right ? 'justify-end' : ''} ${className}`}
      style={w ? { width: w } : undefined}
    >
      {children}
    </div>
  )
}

export function ProductCell({
  name,
  meta,
  image,
  size = 'md',
}: {
  name: string
  meta: string
  image?: string
  size?: 'md' | 'sm'
}) {
  return (
    <>
      <motion.span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-canvas ${size === 'sm' ? 'size-10' : 'size-12'}`}
        variants={{ hover: { scale: 1.06, rotate: image ? 0 : -6 } }}
        transition={spring}
      >
        {image ? (
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <img src={icons.productBox} alt="" className={size === 'sm' ? 'size-4' : 'size-5'} />
        )}
      </motion.span>
      <div className="flex min-w-px flex-1 flex-col gap-0.5">
        <span className="truncate t-md font-medium text-ink">{name}</span>
        <span className="truncate t-code text-ink-3">{meta}</span>
      </div>
    </>
  )
}

export function TableCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  label: string
}) {
  const active = checked || indeterminate
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
      className={`flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 transition-colors ${
        active ? 'border-inverse bg-inverse' : 'border-line-strong bg-surface hover:border-ink-3'
      }`}
    >
      {indeterminate ? (
        <span className="block h-[2px] w-2.5 rounded-full bg-white" />
      ) : checked ? (
        <motion.img
          src={invIcons.invCheckboxCheck}
          alt=""
          className="size-3"
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={springSnappy}
        />
      ) : null}
    </button>
  )
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  unitLabel = 'items',
}: {
  page: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (p: number) => void
  unitLabel?: string
}) {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(totalItems, page * pageSize)

  const pages: (number | 'ellipsis')[] = []
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push('ellipsis')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push('ellipsis')
    pages.push(totalPages)
  }

  return (
    <div className="flex flex-col items-center gap-3 px-2 py-3 sm:flex-row sm:gap-4 sm:px-4">
      <p className="min-w-px t-md text-ink-3 tabular sm:flex-1">
        Showing {start}–{end} of {totalItems.toLocaleString()} {unitLabel}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => page > 1 && onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="flex size-8 items-center justify-center rounded-full transition-opacity disabled:opacity-35"
        >
          <img src={invIcons.invPagePrev} alt="" className="size-8" />
        </button>
        {pages.map((p, idx) =>
          p === 'ellipsis' ? (
            <span key={`e-${idx}`} className="flex size-8 items-center justify-center t-sm text-ink-2">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`relative flex size-8 items-center justify-center rounded-full t-sm tabular transition-colors ${
                p === page ? 'bg-inverse font-medium text-white' : 'text-ink-2 hover:bg-canvas'
              }`}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => page < totalPages && onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="flex size-8 items-center justify-center rounded-full transition-opacity disabled:opacity-35"
        >
          <img src={invIcons.invPageNext} alt="" className="size-8" />
        </button>
      </div>
    </div>
  )
}
