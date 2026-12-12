import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { Navigate, useLocation, useOutlet } from 'react-router-dom'
import { easeSoft } from '../../lib/motion'
import { AdjustStockModal } from '../../pages/home/AdjustStockModal'
import { TransferDrawer } from '../../pages/home/TransferDrawer'
import { useAuth } from '../../state/auth'
import { useStore } from '../../state/store'
import { UIProvider, useUI } from '../../state/ui'
import { AccountMenu } from '../global/AccountMenu'
import { CommandPalette } from '../global/CommandPalette'
import { NotificationsPanel } from '../global/Notifications'
import { QuickScan } from '../global/QuickScan'
import { ToastHost } from '../ui/Toast'
import { BottomNav, TopBar } from './TopBar'
import { titleForPath } from './nav'

/** Canvas + top bar; pages cross-fade with a soft rise when the route changes. */
export function AppShell() {
  const { user, signedOut } = useAuth()
  const location = useLocation()
  // Route guard: the dashboard is only reachable with a (demo) session.
  if (!user) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={signedOut || next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`} replace />
  }
  return (
    <UIProvider>
      <Shell />
    </UIProvider>
  )
}

/** Overlays reachable from anywhere: palette, notifications, account, scan, plus the stock modal and transfer drawer. */
function GlobalLayers() {
  const { products } = useStore()
  const { adjustId, closeAdjust, transferOpen, setTransferOpen } = useUI()
  return (
    <>
      <CommandPalette />
      <NotificationsPanel />
      <AccountMenu />
      <QuickScan />
      <AdjustStockModal product={products.find((p) => p.id === adjustId) ?? null} onClose={closeAdjust} />
      <TransferDrawer open={transferOpen} onClose={() => setTransferOpen(false)} />
    </>
  )
}

function Shell() {
  const location = useLocation()
  const outlet = useOutlet()
  useEffect(() => {
    document.title = titleForPath(location.pathname)
  }, [location.pathname])
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-6 px-4 pt-4 pb-28 sm:px-5 sm:pt-6 md:pb-8 2xl:px-8">
      <TopBar />
      <BottomNav />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          className="flex min-w-0 flex-col gap-6"
          initial={{ opacity: 0.35, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.1, ease: [0.4, 0, 1, 1] } }}
          transition={{ duration: 0.28, ease: easeSoft }}
          onAnimationStart={() => window.scrollTo({ top: 0 })}
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <GlobalLayers />
      <ToastHost />
    </div>
  )
}
