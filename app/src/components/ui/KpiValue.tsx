import { AnimatePresence, motion } from 'motion/react'
import { invIcons } from '../../lib/inventoryAssets'
import { spring, springSoft } from '../../lib/motion'
import { AnimatedNumber } from './AnimatedNumber'

function renderAnimatedNumeric(value: string) {
  const numeric = Number(value.replace(/,/g, ''))
  if (Number.isNaN(numeric) || !/^[\d,.]+$/.test(value)) return value
  const decimals = value.includes('.') ? value.split('.')[1]?.length ?? 0 : 0
  const useCommas = value.includes(',')
  return (
    <AnimatedNumber
      value={numeric}
      duration={0.95}
      format={(n) => {
        if (decimals > 0) return n.toFixed(decimals)
        const rounded = Math.round(n)
        return useCommas ? rounded.toLocaleString('en-US') : String(rounded)
      }}
    />
  )
}

/**
 * Figma "KPI Value" (109:650): Light number + superscript unit + trend triangle.
 * Hero = Display 64/72, Large = H1 48/56. The unit column is as tall as the number,
 * so the unit sits top-right and the triangle bottom-right.
 */
export function KpiValue({
  value,
  unit,
  trend,
  higherIsBetter = true,
  size = 'large',
  animateCount = false,
}: {
  value: string
  unit?: string
  trend?: 'up' | 'down' | 'flat'
  /** Polarity: for "smaller is better" metrics (low stock, out of stock, overdue) pass false so a rise reads red. */
  higherIsBetter?: boolean
  size?: 'hero' | 'large'
  animateCount?: boolean
}) {
  const hero = size === 'hero'
  const good = trend === 'up' ? higherIsBetter : !higherIsBetter
  return (
    <div className="flex shrink-0 items-start gap-1">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
          transition={spring}
          className={`${hero ? 't-display' : 't-h1'} font-light whitespace-nowrap text-ink tabular`}
        >
          {animateCount ? renderAnimatedNumeric(value) : value}
        </motion.span>
      </AnimatePresence>
      <div className={`flex w-4 shrink-0 flex-col items-start justify-between overflow-hidden ${hero ? 'h-[72px]' : 'h-14'}`}>
        <span className="t-xl whitespace-nowrap text-ink-2">{unit}</span>
        {trend && trend !== 'flat' && (
          <motion.span
            key={trend}
            className={`relative block h-[10px] w-3 ${trend === 'down' ? 'rotate-180' : ''}`}
            initial={{ opacity: 0, y: trend === 'up' ? 6 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springSoft, delay: 0.25 }}
          >
            <span className="absolute top-0 right-[6.7%] bottom-1/4 left-[6.7%]">
              <img
                src={good ? invIcons.kpiTrendUp : invIcons.kpiTrendDown}
                alt={`${trend === 'up' ? 'Up' : 'Down'} vs last period`}
                className="block size-full max-w-none"
              />
            </span>
          </motion.span>
        )}
      </div>
    </div>
  )
}
