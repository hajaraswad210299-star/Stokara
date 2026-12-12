import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { g } from '../../lib/globalAssets'
import { easeSoft, spring } from '../../lib/motion'
import { useAuth, useCurrentUser } from '../../state/auth'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { Kbd } from '../ui/Kbd'
import { Popover } from '../ui/Overlay'

const item = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: easeSoft } },
}

export function AccountMenu() {
  const { layer, close, showShortcuts } = useUI()
  const { showToast } = useStore()
  const { signOut } = useAuth()
  const user = useCurrentUser()
  const navigate = useNavigate()

  const go = (to: string) => {
    close()
    window.setTimeout(() => navigate(to), 120)
  }

  const rows: { label: string; icon: string; kbd?: string; danger?: boolean; onClick: () => void; hover?: Record<string, number> }[] = [
    { label: 'Profile', icon: g.amUser, onClick: () => go('/settings'), hover: { y: -1 } },
    { label: 'Settings', icon: g.amSettings, kbd: '⌘ ,', onClick: () => go('/settings'), hover: { rotate: 60 } },
    { label: 'Keyboard shortcuts', icon: g.amKeyboard, kbd: '?', onClick: showShortcuts, hover: { scale: 1.12 } },
    {
      label: 'Help & docs',
      icon: g.amHelp,
      onClick: () => {
        close()
        showToast({ message: 'Press ⌘K anytime to search SKUs, POs, or jump modules' })
      },
      hover: { rotate: 15 },
    },
  ]

  return (
    <Popover open={layer === 'account'} onClose={close} label="Account menu" width={320} className="p-4">
      <motion.div className="flex flex-col gap-1" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } } }}>
        <motion.div variants={item} className="flex items-center gap-3 p-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle t-sm font-medium text-ink">{user.initials}</span>
          <span className="flex min-w-px flex-1 flex-col whitespace-nowrap">
            <span className="t-md font-medium text-ink">{user.name}</span>
            <span className="truncate t-sm text-ink-3">{user.email} · {user.role}</span>
          </span>
        </motion.div>

        <motion.button
          variants={item}
          type="button"
          onClick={() => {
            close()
            showToast({ message: 'Stokara Indonesia is your only workspace' })
          }}
          whileHover="hover"
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-3 rounded-2xl bg-canvas p-3 text-left transition-colors duration-200 hover:bg-hover"
        >
          <motion.span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand" variants={{ hover: { rotate: -10 } }} transition={spring}>
            <img src={g.amBox} alt="" className="size-4" />
          </motion.span>
          <span className="flex min-w-px flex-1 flex-col whitespace-nowrap">
            <span className="t-md font-medium text-ink">Stokara Indonesia</span>
            <span className="t-sm text-ink-3">5 warehouses · Pro plan</span>
          </span>
          <motion.img src={g.amSort} alt="" className="size-4" variants={{ hover: { y: [0, -2, 2, 0] } }} transition={{ duration: 0.5 }} />
        </motion.button>

        <motion.span variants={item} className="h-0.5 bg-line-subtle" />

        {rows.map((r) => (
          <MenuRow key={r.label} {...r} />
        ))}

        <motion.span variants={item} className="h-0.5 bg-line-subtle" />

        <MenuRow
          label="Log out"
          icon={g.amLogout}
          danger
          hover={{ x: 2 }}
          onClick={() => {
            close()
            signOut()
          }}
        />
      </motion.div>
    </Popover>
  )
}

function MenuRow({ label, icon, kbd, danger, onClick, hover }: { label: string; icon: string; kbd?: string; danger?: boolean; onClick: () => void; hover?: Record<string, number> }) {
  return (
    <motion.button
      variants={item}
      type="button"
      onClick={onClick}
      whileHover="hover"
      whileTap={{ scale: 0.98 }}
      className={`flex min-h-10 items-center gap-3 rounded-full px-3 py-2 text-left transition-colors duration-200 ${danger ? 'hover:bg-err-bg' : 'hover:bg-canvas'}`}
    >
      <motion.img src={icon} alt="" className="size-[18px] shrink-0" variants={{ hover: hover ?? {} }} transition={spring} />
      <span className={`min-w-px flex-1 t-md ${danger ? 'text-err-text' : 'text-ink'}`}>{label}</span>
      {kbd && <Kbd>{kbd}</Kbd>}
    </motion.button>
  )
}
