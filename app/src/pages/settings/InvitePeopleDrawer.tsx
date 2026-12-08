import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Overlay'
import { TableCheckbox } from '../../components/ui/Table'
import type { TeamRole } from '../../data/phase6'
import { icons } from '../../lib/assets'
import { fadeUp, springSnappy, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'

const roleCards: { id: TeamRole; label: string; desc: string; icon: string }[] = [
  { id: 'Admin', label: 'Admin', desc: 'Full access incl. billing', icon: p6Icons.roleShield },
  { id: 'Warehouse manager', label: 'Warehouse manager', desc: 'Manage assigned sites', icon: p6Icons.warehouseOutline },
  { id: 'Staff', label: 'Staff', desc: 'Receive, pick, count', icon: icons.productBox },
  { id: 'Viewer', label: 'Viewer', desc: 'Read-only', icon: p6Icons.roleEye },
]

const siteNames = [
  'Surabaya Warehouse',
  'Semarang Warehouse',
  'Jakarta Warehouse',
  'Medan Warehouse',
  'Bandung Warehouse',
]

export function InvitePeopleDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { inviteTeamMembers, showToast, workspaceSettings } = useStore()
  const [emails, setEmails] = useState<string[]>([
    'siti@stokara.id',
    'agus@stokara.id',
    'lina@stokara.id',
  ])
  const [draft, setDraft] = useState('')
  const [role, setRole] = useState<TeamRole>('Staff')
  const [selectedSites, setSelectedSites] = useState<Set<string>>(
    () => new Set(['Surabaya Warehouse', 'Semarang Warehouse']),
  )
  const [err, setErr] = useState('')

  function commitEmail() {
    const raw = draft.trim().replace(/,$/, '')
    if (!raw) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      setErr('Enter a valid email address before adding.')
      return
    }
    setErr('')
    if (!emails.includes(raw) && emails.length < 20) {
      setEmails((prev) => [...prev, raw])
    }
    setDraft('')
  }

  function toggleSite(name: string) {
    setSelectedSites((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  function sendInvites() {
    if (draft.trim()) {
      const raw = draft.trim().replace(/,$/, '')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        setErr('Enter a valid email address.')
        return
      }
      if (!emails.includes(raw)) emails.push(raw)
    }
    if (emails.length === 0) {
      setErr('Add at least one email address.')
      return
    }
    const shortSites =
      selectedSites.size === siteNames.length
        ? 'All'
        : selectedSites.size === 0
          ? 'Unassigned'
          : Array.from(selectedSites)
              .map((s) => s.replace(' Warehouse', ''))
              .join(', ')
    inviteTeamMembers(emails, role, shortSites)
    onClose()
    showToast({
      message: `${emails.length} invite${emails.length === 1 ? '' : 's'} sent · email links expire in 7 days`,
    })
  }

  return (
    <Drawer open={open} onClose={onClose} label="Invite people" width={560}>
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h2 className="t-h4 text-ink">Invite people</h2>
          <p className="mt-1 t-sm text-ink-3">They get an email to join {workspaceSettings.workspaceName}</p>
        </div>
        <motion.button
          type="button"
          aria-label="Close drawer"
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          transition={springSnappy}
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-canvas"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <motion.div
        variants={stagger(0.05, 0.02)}
        initial="hidden"
        animate="show"
        className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain pr-1"
      >
        <motion.div variants={fadeUp} className="flex flex-col gap-1.5">
          <span className="t-md font-medium text-ink">Email addresses</span>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-info bg-surface p-3">
            <AnimatePresence initial={false}>
              {emails.map((email) => (
                <motion.span
                  key={email}
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={springSnappy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 t-sm font-medium text-ink"
                >
                  {email}
                  <button
                    type="button"
                    aria-label={`Remove ${email}`}
                    onClick={() => setEmails((prev) => prev.filter((x) => x !== email))}
                    className="flex size-4 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100"
                  >
                    <img src={icons.toastClose} alt="" className="size-2.5 brightness-0" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            <input
              type="email"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                if (err) setErr('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault()
                  commitEmail()
                }
              }}
              onBlur={commitEmail}
              placeholder="Add email…"
              className="min-w-[140px] flex-1 bg-transparent px-1 t-md text-ink outline-none placeholder:text-ink-3"
            />
          </div>
          {err ? (
            <p className="t-sm text-err-text">{err}</p>
          ) : (
            <p className="t-sm text-ink-3">Separate with comma or Enter · up to 20</p>
          )}
        </motion.div>

        <motion.div variants={fadeUp} className="flex flex-col gap-2">
          <span className="t-md font-medium text-ink">Role</span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {roleCards.map((rc) => {
              const active = rc.id === role
              return (
                <motion.button
                  key={rc.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setRole(rc.id)}
                  className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-left transition-all ${
                    active ? 'border-2 border-ink bg-surface' : 'border-2 border-transparent bg-canvas hover:bg-hover'
                  }`}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                      active ? 'bg-brand' : 'bg-surface'
                    }`}
                  >
                    <img src={rc.icon} alt="" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="t-md font-medium text-ink">{rc.label}</span>
                      <span
                        className={`size-4 shrink-0 rounded-full border-2 ${
                          active ? 'border-ink bg-brand' : 'border-line-strong bg-surface'
                        }`}
                      />
                    </div>
                    <p className="mt-0.5 t-sm text-ink-3">{rc.desc}</p>
                  </div>
                </motion.button>
              )
            })}
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="flex flex-col gap-2">
          <span className="t-md font-medium text-ink">Warehouse access</span>
          <div className="flex flex-col gap-2">
            {siteNames.map((site) => {
              const checked = selectedSites.has(site)
              return (
                <div
                  key={site}
                  onClick={() => toggleSite(site)}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 transition-colors ${
                    checked ? 'bg-brand-subtle' : 'bg-canvas hover:bg-hover'
                  }`}
                >
                  <TableCheckbox checked={checked} onChange={() => toggleSite(site)} label={site} />
                  <img src={p6Icons.warehouseOutline} alt="" className="size-4 shrink-0" />
                  <span className="t-md font-medium text-ink">{site}</span>
                </div>
              )
            })}
          </div>
        </motion.div>
      </motion.div>

      <div className="flex shrink-0 items-center gap-3 border-t-2 border-line-subtle pt-4">
        <Button variant="ghost" size="L" onClick={onClose}>
          Cancel
        </Button>
        <Button
 variant="accent"
 size="L"
 className="flex-1"
 accentIcon={icons.send}
 onClick={sendInvites}
>
          {`Send ${emails.length} ${emails.length === 1 ? 'invite' : 'invites'}`}
        </Button>
      </div>
    </Drawer>
  )
}
