import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useOutlet } from 'react-router-dom'
import { easeSoft } from '../../lib/motion'
import { AdjustStockModal } from '../../pages/home/AdjustStockModal'
import { TransferDrawer } from '../../pages/home/TransferDrawer'
import { useStore } from '../../state/store'
import { UIProvider, useUI } from '../../state/ui'
import { AccountMenu } from '../global/AccountMenu'
import { CommandPalette } from '../global/CommandPalette'
import { NotificationsPanel } from '../global/Notifications'
import { QuickScan } from '../global/QuickScan'
import { ToastHost } from '../ui/Toast'
import { TopBar } from './TopBar'

/** Canvas + top bar; pages cross-fade with a soft rise when the route changes. */
export function AppShell() {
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
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-6 px-5 pt-6 pb-8 2xl:px-8">
      <TopBar />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          className="flex flex-col gap-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
          transition={{ duration: 0.5, ease: easeSoft }}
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
