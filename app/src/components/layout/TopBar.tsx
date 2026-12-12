import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { icons } from '../../lib/assets'
import { spring, springSnappy } from '../../lib/motion'
import { useUI } from '../../state/ui'
import { IconButton } from '../ui/Button'
import { navItems } from './nav'
import { useCurrentUser } from '../../state/auth'

/** App top bar: logo · centered icon nav · user (Figma "Top Bar"). */
export function TopBar() {
  const { pathname } = useLocation()
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [hovered, setHovered] = useState<string | null>(null)
  const { layer, toggle, open } = useUI()
  const activePath = navItems.find((n) => (n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)))?.path

  return (
    <header className="flex items-center justify-between gap-3 py-2">
      <NavLink to="/" className="group flex shrink-0 items-center gap-3" aria-label="Stokara home">
        <motion.span
          className="flex size-10 items-center justify-center rounded-full bg-brand"
          whileHover={{ rotate: -12, scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          transition={spring}
        >
          <img src={icons.logoBox} alt="" className="size-5" />
        </motion.span>
        <span className="t-h6 font-medium text-ink">Stokara</span>
      </NavLink>

      <nav className="hidden min-w-0 flex-1 items-center justify-center md:flex" aria-label="Modules">
        <div className="flex max-w-full items-center gap-1 rounded-full bg-white/48 p-1" onMouseLeave={() => setHovered(null)}>
          {navItems.map((item) => {
            const active = item.path === activePath
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onMouseEnter={() => setHovered(item.path)}
                aria-label={item.label}
                className="relative flex min-h-10 min-w-10 items-center justify-center rounded-full"
              >
                {hovered === item.path && !active && (
                  <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-full bg-white/70" transition={springSnappy} />
                )}
                {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-full bg-surface" transition={springSnappy} />}
                <motion.span
                  layout
                  transition={springSnappy}
                  className={`relative flex items-center gap-2 ${active ? 'px-4 py-2' : 'p-2'}`}
                >
                  <motion.img
                    layout="position"
                    src={active ? item.activeIcon : item.icon}
                    alt=""
                    className={active ? 'size-4' : 'size-[18px]'}
                    animate={{ scale: hovered === item.path && !active ? 1.08 : 1 }}
                    transition={spring}
                  />
                  <AnimatePresence initial={false} mode="popLayout">
                    {active && (
                      <motion.span
                        key="label"
                        initial={{ opacity: 0, filter: 'blur(4px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, filter: 'blur(4px)', transition: { duration: 0.12 } }}
                        transition={{ duration: 0.3, delay: 0.05 }}
                        className="t-md font-medium whitespace-nowrap text-ink"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.span>
                <AnimatePresence>
                  {hovered === item.path && !active && (
                    <motion.span
                      role="tooltip"
                      initial={{ opacity: 0, y: 4, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 2, transition: { duration: 0.1 } }}
                      transition={spring}
                      className="pointer-events-none absolute top-full left-1/2 z-40 mt-2 -translate-x-1/2 rounded-full bg-inverse px-3 py-1.5 t-sm font-medium whitespace-nowrap text-white"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </NavLink>
            )
          })}
        </div>
      </nav>

      <div className="flex shrink-0 items-center gap-2 2xl:gap-3">
        <motion.button
          type="button"
          onClick={() => toggle('account')}
          aria-label="Account menu"
          aria-expanded={layer === 'account'}
          whileHover="hover"
          whileTap={{ scale: 0.98 }}
          className="-my-1 -ml-1 flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-left transition-colors duration-200 hover:bg-white/60 2xl:gap-3 2xl:pr-4"
        >
          <motion.span className="size-10 overflow-hidden rounded-full" variants={{ hover: { scale: 1.06 } }} transition={spring}>
            <img src={icons.avatar} alt="" className="relative top-0 left-[-8.43%] h-[141%] w-[116.87%] max-w-none" />
          </motion.span>
          <span className="hidden flex-col whitespace-nowrap lg:flex">
            <span className="t-lg font-medium text-ink">{user.name}</span>
            <span className="t-sm text-ink-3">{user.role}</span>
          </span>
        </motion.button>
        <IconButton
          src={icons.iconbtnBell}
          label="Notifications"
          aria-expanded={layer === 'notifications'}
          onClick={() => toggle('notifications')}
          whileHover={{ rotate: [0, -14, 10, -6, 0], transition: { duration: 0.6 } }}
        />
        <IconButton
          src={icons.iconbtnSettings}
          label="Settings"
          whileHover={{ rotate: 60 }}
          className={pathname.startsWith('/settings') ? 'bg-inverse [&>img]:brightness-0 [&>img]:invert' : ''}
          onClick={() => navigate('/settings')}
        />
        <IconButton src={icons.iconbtnHelp} label="Search and commands (⌘K)" whileHover={{ scale: 1.08 }} onClick={() => open('palette')} />
      </div>
    </header>
  )
}

/** Phones and small tablets: module navigation moves to a floating bottom bar. */
export function BottomNav() {
  const { pathname } = useLocation()
  const activePath = navItems.find((n) => (n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)))?.path
  return (
    <nav
      aria-label="Modules"
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-1 rounded-full bg-surface/95 p-1.5 shadow-[0_8px_32px_-8px_rgb(18_22_20/0.25)] ring-1 ring-black/[0.04] backdrop-blur md:hidden"
      style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
    >
      {navItems.map((item) => {
        const active = item.path === activePath
        return (
          <NavLink
            key={item.path}
            to={item.path}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className="relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-full"
          >
            {active && <motion.span layoutId="bottom-nav-active" className="absolute inset-0 rounded-full bg-brand-subtle" transition={springSnappy} />}
            <img src={active ? item.activeIcon : item.icon} alt="" className="relative size-5" />
          </NavLink>
        )
      })}
    </nav>
  )
}
