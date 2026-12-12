import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { icons } from '../../lib/assets'
import { easeSoft } from '../../lib/motion'

export type BreadcrumbItem = {
  label: string
  to?: string
  icon?: string
}

/** Breadcrumb + light H1 + description, with an actions slot (Figma "Page Header"). */
export function PageHeader({
  section,
  sectionIcon = icons.sectionHome,
  sectionTo,
  trail,
  title,
  description,
  actions,
}: {
  section: string
  sectionIcon?: string
  sectionTo?: string
  trail?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pt-4 xl:flex-nowrap">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <motion.div
          className="flex min-w-0 flex-wrap items-center gap-2 t-md"
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: easeSoft }}
        >
          <img src={icons.folder} alt="" className="size-4" />
          <span className="text-ink-3">Workspaces</span>
          <span className="text-ink-disabled">/</span>
          <img src={sectionIcon} alt="" className="size-4" />
          {sectionTo ? (
            <Link to={sectionTo} className="text-ink-3 transition-colors hover:text-ink">
              {section}
            </Link>
          ) : (
            <span className="text-ink-3">{section}</span>
          )}
          {trail && (
            <>
              <span className="text-ink-disabled">/</span>
              <span className="text-ink-3">{trail}</span>
            </>
          )}
        </motion.div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={title}
            className="t-h1 font-light text-ink sm:whitespace-nowrap"
            initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
            transition={{ duration: 0.55, ease: easeSoft }}
          >
            {title}
          </motion.h1>
        </AnimatePresence>
        {description && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={description}
              className="t-lg text-ink-3 sm:whitespace-nowrap"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.4, ease: easeSoft, delay: 0.05 }}
            >
              {description}
            </motion.p>
          </AnimatePresence>
        )}
      </div>
      {actions && (
        <motion.div
          className="flex w-full flex-wrap items-center gap-2 sm:min-h-[72px] sm:w-auto sm:shrink-0 xl:h-[100px] xl:flex-nowrap"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}
        >
          {actions}
        </motion.div>
      )}
    </div>
  )
}

/** Wrap header actions so they stagger in. */
export function HeaderAction({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeSoft } } }}
    >
      {children}
    </motion.div>
  )
}
