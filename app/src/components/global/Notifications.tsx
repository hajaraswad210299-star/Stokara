import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { noticeStyle, type Notice } from '../../data/global'
import { g } from '../../lib/globalAssets'
import { easeSoft, spring, springSnappy, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { Button } from '../ui/Button'
import { Popover } from '../ui/Overlay'

type Tab = 'all' | 'alerts' | 'approvals'
const groups: Notice['group'][] = ['Today', 'Yesterday', 'Earlier']

export function NotificationsPanel() {
  const { layer, close, notices, setNotices, unread } = useUI()
  const { purchaseOrders, approvePO, showToast } = useStore()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('all')
  const isOpen = layer === 'notifications'

  useEffect(() => {
    if (isOpen) setTab('all')
  }, [isOpen])

  const liveNotices = notices.filter((n) => {
    if (n.kind !== 'approval') return true
    const poRef = n.title.split(' ')[0]
    const matched = purchaseOrders.find((p) => p.ref === poRef)
    return !matched || matched.status === 'awaiting_approval'
  })

  const inTab = (n: Notice) => tab === 'all' || noticeStyle[n.kind].tab === tab
  const counts = {
    all: liveNotices.length,
    alerts: liveNotices.filter((n) => noticeStyle[n.kind].tab === 'alerts').length,
    approvals: liveNotices.filter((n) => noticeStyle[n.kind].tab === 'approvals').length,
  }
  const list = liveNotices.filter(inTab)
  const empty = list.length === 0

  const markRead = (id: string) => setNotices((l) => l.map((n) => (n.id === id ? { ...n, unread: false } : n)))
  const go = (to: string) => {
    close()
    window.setTimeout(() => navigate(to), 120)
  }

  const poIdFor = (n: Notice) => {
    const poRef = n.title.split(' ')[0]
    return purchaseOrders.find((p) => p.ref === poRef)?.id
  }

  const approve = (n: Notice) => {
    const poRef = n.title.split(' ')[0]
    const matched = purchaseOrders.find((p) => p.ref === poRef)
    if (matched) {
      const undo = approvePO(matched.id)
      showToast({
        message: `${matched.ref} approved and sent to ${matched.supplierName}`,
        action: { label: 'Undo', onClick: undo },
      })
      return
    }
    const snapshot = notices
    setNotices((l) => l.filter((item) => item.id !== n.id))
    showToast({ message: `${poRef} approved`, action: { label: 'Undo', onClick: () => setNotices(snapshot) } })
  }

  return (
    <Popover open={isOpen} onClose={close} label="Notifications" width={440} className="gap-3 p-4">
      <div className="flex items-center gap-2 pl-2">
        <p className="min-w-px flex-1 t-h5 text-ink">Notifications</p>
        <AnimatePresence initial={false}>
          {unread > 0 && (
            <motion.span
              key="tag"
              layout
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={spring}
              className="overflow-hidden rounded-full bg-brand px-3 py-0.5 t-sm font-medium whitespace-nowrap text-ink"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={unread} className="inline-block tabular" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={springSnappy}>
                  {unread}
                </motion.span>
              </AnimatePresence>{' '}
              new
            </motion.span>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Notification settings"
          onClick={() => go('/settings?tab=notifications')}
          whileHover={{ rotate: 60 }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="size-8 shrink-0 rounded-full"
        >
          <img src={g.ntIconbtnSettings} alt="" className="size-8" />
        </motion.button>
      </div>

      <div className="flex self-start rounded-full bg-canvas p-1">
        {(['all', 'alerts', 'approvals'] as Tab[]).map((t) => {
          const on = tab === t
          return (
            <button key={t} type="button" onClick={() => setTab(t)} className="relative flex min-h-10 items-center gap-2 rounded-full px-5 py-2">
              {on && <motion.span layoutId="notif-tab" className="absolute inset-0 rounded-full bg-surface" transition={springSnappy} />}
              <span className={`relative t-md capitalize transition-colors duration-200 ${on ? 'font-medium text-ink' : 'text-ink-3'}`}>{t}</span>
              {notices.length > 0 && counts[t] > 0 && (
                <span className={`relative t-sm font-medium tabular transition-colors duration-200 ${on ? 'text-ink-2' : 'text-ink-3'}`}>{counts[t]}</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
        <AnimatePresence mode="wait" initial={false}>
          {empty ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
              transition={springSoft}
              className="flex flex-col items-center gap-3 px-6 py-12 text-center"
            >
              <motion.span
                className="flex size-16 items-center justify-center rounded-full bg-brand-subtle"
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: 0.05 }}
              >
                <motion.img
                  src={g.ntBell}
                  alt=""
                  className="size-7"
                  animate={{ rotate: [0, -16, 12, -8, 4, 0] }}
                  transition={{ duration: 0.9, delay: 0.25, ease: 'easeInOut' }}
                />
              </motion.span>
              <p className="t-h5 whitespace-nowrap text-ink">You’re all caught up</p>
              <p className="t-sm text-ink-3">We’ll let you know when stock runs low, POs need approval or transfers arrive.</p>
              <Button variant="soft" size="M" icon={g.ntSettingsSm} onClick={() => go('/settings')}>
                Notification settings
              </Button>
            </motion.div>
          ) : (
            <motion.div key={`list-${tab}`} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8, transition: { duration: 0.12 } }} transition={{ duration: 0.28, ease: easeSoft }} className="flex flex-col gap-3">
              {groups.map((grp) => {
                const items = list.filter((n) => n.group === grp)
                if (!items.length) return null
                return (
                  <motion.div key={grp} layout transition={springSoft} className="flex flex-col gap-3">
                    <p className="pl-2 t-sm font-medium text-ink-3 uppercase">{grp}</p>
                    <AnimatePresence initial={false} mode="popLayout">
                      {items.map((n, i) => (
                        <NoticeCard
                          key={n.id}
                          n={n}
                          index={i}
                          onRead={() => markRead(n.id)}
                          onApprove={() => approve(n)}
                          onReview={() => go(poIdFor(n) ? `/purchase-orders/${poIdFor(n)}` : '/purchase-orders')}
                          onCreatePO={() => go('/purchase-orders/new?product=p1&qty=200')}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!empty && (
        <div className="flex items-start justify-between">
          <Button variant="ghost" size="M" icon={g.ntCheckRead} disabled={unread === 0} onClick={() => setNotices((l) => l.map((n) => ({ ...n, unread: false })))}>
            Mark all as read
          </Button>
          <Button variant="soft" size="M" trailingIcon={g.ntArrowRight} onClick={() => go('/settings')}>
            View all
          </Button>
        </div>
      )}
    </Popover>
  )
}

function NoticeCard({ ref, n, index, onRead, onApprove, onReview, onCreatePO }: { ref?: React.Ref<HTMLDivElement>; n: Notice; index: number; onRead: () => void; onApprove: () => void; onReview: () => void; onCreatePO: () => void }) {
  const st = noticeStyle[n.kind]
  return (
    <motion.div
      ref={ref}
      layout
      role="button"
      tabIndex={0}
      onClick={onRead}
      onKeyDown={(e) => e.key === 'Enter' && onRead()}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.96, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      transition={{ ...springSoft, delay: index * 0.04 }}
      className={`group flex cursor-default items-start gap-3 rounded-2xl p-3 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-line ${n.unread ? 'bg-canvas' : 'hover:bg-canvas'}`}
    >
      <motion.span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${st.bg}`} whileHover={{ scale: 1.08, rotate: -6 }} transition={spring}>
        <img src={st.icon} alt="" className="size-[18px]" />
      </motion.span>
      <div className="flex min-w-px flex-1 flex-col gap-1">
        <p className="t-md font-medium text-ink">{n.title}</p>
        <p className="t-sm text-ink-2">{n.text}</p>
        <p className="t-sm whitespace-nowrap text-ink-3">{n.when}</p>
        {n.action === 'approve' && (
          <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="soft" size="M" className="min-w-px flex-1 !bg-transparent hover:!bg-hover" onClick={onReview}>
              Review
            </Button>
            <Button variant="dark" size="M" className="min-w-px flex-1" onClick={onApprove}>
              Approve
            </Button>
          </div>
        )}
        {n.action === 'create-po' && (
          <div className="flex pt-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="accent" size="M" accentIcon={g.ntArrowRightDark} onClick={onCreatePO}>
              Create PO
            </Button>
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {n.unread && (
          <motion.img
            key="dot"
            src={g.ntDotBrand}
            alt="Unread"
            className="size-2 shrink-0"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={spring}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
