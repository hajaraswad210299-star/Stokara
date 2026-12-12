import { motion } from 'motion/react'
import { invIcons } from '../../lib/inventoryAssets'
import { spring } from '../../lib/motion'

export type StepStatus = 'done' | 'current' | 'upcoming' | 'error'

export type StepItem = {
  id: number
  title: string
  description: string
  status: StepStatus
  errorText?: string
  clickable?: boolean
}

/** 5-step vertical stepper sidebar card (Figma "Stepper" 124:3247). */
export function Steps({
  items,
  onSelect,
}: {
  items: readonly StepItem[]
  onSelect: (step: number) => void
}) {
  return (
    <div className="no-scrollbar flex w-full shrink-0 gap-1 overflow-x-auto rounded-3xl bg-canvas p-2 lg:w-[280px] lg:flex-col lg:p-3">
      {items.map((item) => {
        const isCurrent = item.status === 'current'
        const isDone = item.status === 'done'
        const isError = item.status === 'error'
        const isUpcoming = item.status === 'upcoming'
        const clickable = item.clickable ?? (isDone || isError || isCurrent)
        return (
          <button
            key={item.id}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onSelect(item.id)}
            className={`relative flex shrink-0 items-center gap-3 rounded-2xl p-3 text-left transition-colors lg:w-full ${
              isError ? 'bg-err-bg' : clickable && !isCurrent ? 'hover:bg-surface/60' : !clickable ? 'cursor-default' : ''
            }`}
          >
            {isCurrent && (
              <motion.span
                layoutId="steps-current"
                transition={spring}
                className="absolute inset-0 rounded-2xl bg-surface"
              />
            )}
            <motion.span
              layout
              transition={spring}
              className={`relative flex size-8 shrink-0 items-center justify-center rounded-full t-sm font-medium ${
                isDone
                  ? 'bg-brand text-ink'
                  : isCurrent
                    ? 'bg-inverse text-white'
                    : isError
                      ? 'bg-err text-white'
                      : 'bg-canvas text-ink-3'
              }`}
            >
              {isDone ? (
                <img src={invIcons.apStepCheck} alt="" className="size-3.5" />
              ) : isError ? (
                <img src={invIcons.apStepError} alt="" className="size-3.5 brightness-0 invert" />
              ) : (
                item.id
              )}
            </motion.span>
            <div className="relative flex min-w-px flex-1 flex-col whitespace-nowrap lg:whitespace-normal">
              <span className={`truncate t-md ${isUpcoming ? 'text-ink-3' : 'font-medium text-ink'}`}>
                {item.title}
              </span>
              <span className={`truncate t-sm ${isError ? 'text-err-text' : 'text-ink-3'}`}>
                {isError && item.errorText ? item.errorText : item.description}
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
