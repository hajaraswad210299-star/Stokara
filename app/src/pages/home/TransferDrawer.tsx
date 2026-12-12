import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Drawer } from '../../components/ui/Overlay'
import { transferDetail as t } from '../../data/mock'
import { useCurrentUser } from '../../state/auth'
import { icons } from '../../lib/assets'
import { easeSoft, spring, springSnappy, springSoft } from '../../lib/motion'

type View = 'timeline' | 'documents'

function HeaderTab({ active, count, label, onClick }: { active: boolean; count: number; label: string; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className="relative flex h-10 items-center gap-2 rounded-full bg-white/70 pr-5 pl-1 transition-colors hover:bg-canvas"
    >
      <span className="relative flex size-8 items-center justify-center rounded-full bg-info-bg">
        {active && <motion.span layoutId="drawer-count" className="absolute inset-0 rounded-full bg-chart-1" transition={springSnappy} />}
        <span className={`relative t-sm font-medium transition-colors duration-200 ${active ? 'text-white' : 'text-info-text'}`}>{count}</span>
      </span>
      <span className="t-md text-ink">{label}</span>
    </motion.button>
  )
}

function Heart({ liked, onToggle }: { liked: boolean; onToggle: () => void }) {
  return (
    <motion.button type="button" aria-label={liked ? 'Unlike' : 'Like'} aria-pressed={liked} onClick={onToggle} whileTap={{ scale: 0.8 }} className="relative size-3.5">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={String(liked)}
          src={liked ? icons.heartFilled : icons.heartOutline}
          alt=""
          className="absolute inset-0 size-3.5"
          initial={{ scale: liked ? 0.2 : 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 600, damping: 15 }}
        />
      </AnimatePresence>
      <AnimatePresence>
        {liked && (
          <motion.span
            key="burst"
            className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-err/50"
            initial={{ scale: 0.4, opacity: 1 }}
            animate={{ scale: 1.5, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: easeSoft }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function TransferDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useCurrentUser()
  const [view, setView] = useState<View>('timeline')
  const [feed, setFeed] = useState(t.feed)
  const [draft, setDraft] = useState('')

  const send = () => {
    const text = draft.trim()
    if (!text) return
    const when = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    setFeed((f) => [...f, { id: `f${Date.now()}`, initials: user.initials, name: user.name, when, text, liked: false, tint: true }])
    setDraft('')
    setView('timeline')
  }

  return (
    <Drawer open={open} onClose={onClose} label={`Transfer ${t.id}`}>
      <div className="flex items-center gap-2">
        <HeaderTab active={view === 'timeline'} count={1} label="Timeline" onClick={() => setView('timeline')} />
        <HeaderTab active={view === 'documents'} count={t.documents.length} label="Documents" onClick={() => setView('documents')} />
        <span className="flex-1" />
        <motion.button
          type="button"
          aria-label="Close"
          onClick={onClose}
          whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-10 items-center justify-center rounded-full bg-surface"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <motion.div
        className="flex flex-col items-center gap-2 text-center whitespace-nowrap"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: easeSoft, delay: 0.12 }}
      >
        <p className="t-sm text-ink-3">
          Transfer {t.id} · {t.status}
        </p>
        <p className="t-h2 font-light text-ink">
          {t.from} → {t.to}
        </p>
        <p className="t-md text-ink-2">{t.summary}</p>
      </motion.div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {t.stages.map((s, i) => (
          <motion.div
            key={s.label}
            className="relative flex h-28 min-w-[120px] flex-1 flex-col gap-1 overflow-hidden rounded-2xl bg-canvas p-3"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            transition={{ ...springSoft, delay: 0.18 + i * 0.07 }}
          >
            {!s.done && (
              <motion.span
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(196,228,58,0.18)_50%,transparent_70%)]"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}
              />
            )}
            <p className="relative t-md font-medium text-ink">{s.label}</p>
            <p className="relative t-sm text-ink-2">{s.when}</p>
            <span className="flex-1" />
            <div className="relative flex items-center justify-between">
              <img src={s.icon} alt="" className="size-5" />
              {s.done && (
                <motion.img
                  src={icons.checkCircle}
                  alt=""
                  className="size-4"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ ...spring, delay: 0.45 + i * 0.1 }}
                />
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <span className="h-0.5 min-w-px flex-1 bg-line" />
        <span className="t-sm whitespace-nowrap text-ink-3">{view === 'timeline' ? 'Activity on this transfer' : 'Documents on this transfer'}</span>
        <span className="h-0.5 min-w-px flex-1 bg-line" />
      </div>

      <div className="flex min-h-px flex-1 flex-col overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          {view === 'timeline' ? (
            <motion.ul
              key="timeline"
              className="flex flex-col gap-5"
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, x: -10, transition: { duration: 0.15 } }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.25 } } }}
            >
              <AnimatePresence initial={false}>
                {feed.map((f) => (
                  <motion.li
                    key={f.id}
                    layout
                    className="flex items-start gap-3"
                    variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                    initial="hidden"
                    animate="show"
                    transition={springSoft}
                  >
                    <span className={`flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-3 t-sm font-medium text-ink ${f.tint ? 'bg-brand-subtle' : 'bg-canvas'}`}>
                      {f.initials}
                    </span>
                    <div className="flex min-w-px flex-1 flex-col gap-1">
                      <div className="flex items-start justify-between">
                        <span className="t-md font-medium whitespace-nowrap text-ink">{f.name}</span>
                        <span className="flex items-center gap-1 t-sm whitespace-nowrap text-ink-3">
                          <img src={icons.eye} alt="" className="size-3.5" />
                          {f.when}
                        </span>
                      </div>
                      <p className="t-sm text-ink-2">{f.text}</p>
                      <div className="flex items-center gap-3">
                        <motion.img src={icons.link} alt="" className="size-3.5 cursor-pointer" whileHover={{ scale: 1.2 }} />
                        <Heart liked={f.liked} onToggle={() => setFeed((list) => list.map((x) => (x.id === f.id ? { ...x, liked: !x.liked } : x)))} />
                        <motion.img src={icons.penSm} alt="" className="size-3.5 cursor-pointer" whileHover={{ scale: 1.2, rotate: -12 }} />
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          ) : (
            <motion.ul
              key="docs"
              className="flex flex-col gap-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10, transition: { duration: 0.15 } }}
              transition={{ duration: 0.35, ease: easeSoft }}
            >
              {t.documents.map((d) => (
                <motion.li key={d.id} whileHover={{ x: 2 }} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-canvas p-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-surface">
                    <img src={icons.fileText} alt="" className="size-4" />
                  </span>
                  <span className="flex min-w-px flex-1 flex-col">
                    <span className="truncate t-md font-medium text-ink">{d.name}</span>
                    <span className="t-sm text-ink-3">{d.meta}</span>
                  </span>
                  <img src={icons.reorderArrow} alt="" className="size-4" />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-start gap-2">
        <div className="flex min-w-px flex-1 items-center gap-2">
          {[
            { label: 'Files', icon: icons.fileText },
            { label: 'Images', icon: icons.gallery },
            { label: 'Scan', icon: icons.barcode },
          ].map((a) => (
            <motion.button
              key={a.label}
              type="button"
              whileHover={{ y: -1, backgroundColor: '#f6f7f6' }}
              whileTap={{ scale: 0.95 }}
              transition={spring}
              className="flex h-10 items-center gap-2 rounded-full bg-white/80 pr-4 pl-3"
            >
              <img src={a.icon} alt="" className="size-4" />
              <span className="t-sm font-medium text-ink">{a.label}</span>
            </motion.button>
          ))}
        </div>
        <motion.button
          type="button"
          aria-label="Add attachment"
          whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className="flex size-10 items-center justify-center rounded-full bg-surface"
        >
          <img src={icons.drawerAdd} alt="" className="size-4" />
        </motion.button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="flex items-center rounded-full bg-surface py-2 pr-2 pl-5 ring-2 ring-transparent transition-shadow duration-300 focus-within:ring-line-subtle"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a note to this transfer…"
          className="min-w-px flex-1 bg-transparent t-md text-ink outline-none placeholder:text-ink-3"
        />
        <motion.button
          type="submit"
          aria-label="Send note"
          disabled={!draft.trim()}
          animate={{ scale: draft.trim() ? 1 : 0.92, opacity: draft.trim() ? 1 : 0.6 }}
          whileHover={draft.trim() ? { rotate: -12 } : undefined}
          whileTap={{ scale: 0.88 }}
          transition={spring}
          className="flex size-10 items-center justify-center rounded-full bg-inverse"
        >
          <img src={icons.send} alt="" className="size-4" />
        </motion.button>
      </form>
    </Drawer>
  )
}
