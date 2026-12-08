import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { IconButton } from '../../components/ui/Button'
import { activityStyle, type Activity } from '../../data/mock'
import { icons } from '../../lib/assets'
import { fmtSigned } from '../../lib/format'
import { spring, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'

const valueColor = (a: Activity) => (a.value > 0 ? 'text-ok-text' : a.kind === 'outbound' ? 'text-ink' : 'text-ink-2')

export function RecentActivity({ onOpenTransfer }: { onOpenTransfer: () => void }) {
  const { activities } = useStore()
  const navigate = useNavigate()

  return (
    <motion.section
      className="flex min-h-[568px] w-full flex-col gap-4 overflow-hidden rounded-3xl bg-surface p-5 lg:w-[348px] lg:shrink-0 xl:w-[372px] 2xl:w-[400px] 2xl:p-6"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0, transition: { ...springSoft, delay: 0.08 } }}
      viewport={{ once: true, margin: '-60px' }}
    >
      <div className="flex items-center">
        <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
          <p className="t-xl text-ink">Recent activity</p>
          <p className="t-sm text-ink-3">Today · all warehouses</p>
        </div>
        <IconButton src={icons.iconbtnMore} label="View all activity" size={32} whileHover={{ rotate: 45, scale: 1.06 }} onClick={() => navigate('/inventory')} />
      </div>

      <motion.ul layout className="flex flex-col gap-4">
        <AnimatePresence initial={false} mode="popLayout">
          {activities.map((a) => {
            const st = activityStyle[a.kind]
            const clickable = !!a.transferId
            return (
              <motion.li
                key={a.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
                transition={springSoft}
              >
                <motion.button
                  type="button"
                  disabled={!clickable}
                  onClick={onOpenTransfer}
                  whileHover={clickable ? 'hover' : undefined}
                  whileTap={clickable ? { scale: 0.98 } : undefined}
                  className="group relative -mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-0.5 text-left disabled:cursor-default"
                >
                  <span className="absolute inset-0 rounded-2xl bg-canvas opacity-0 transition-opacity duration-200 group-enabled:group-hover:opacity-100" />
                  <motion.span
                    className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ${st.bg}`}
                    variants={{ hover: { scale: 1.1 } }}
                    transition={spring}
                  >
                    <img src={st.icon} alt="" className="size-4" />
                  </motion.span>
                  <span className="relative flex min-w-px flex-1 flex-col gap-0.5">
                    <span className="t-md font-medium text-ink">{a.title}</span>
                    <span className="truncate t-sm text-ink-3">{a.meta}</span>
                  </span>
                  <span className={`relative t-md font-medium whitespace-nowrap tabular ${valueColor(a)}`}>{fmtSigned(a.value)}</span>
                </motion.button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </motion.ul>
    </motion.section>
  )
}
