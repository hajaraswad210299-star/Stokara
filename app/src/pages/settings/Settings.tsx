import { AnimatePresence, motion } from 'motion/react'
import { Fragment, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { NumberStepper, SelectField, TextInput } from '../../components/ui/Form'
import { FormActionBar } from '../../components/ui/FormActionBar'
import { CountPill, FilterPill, SearchBar, FilterBar } from '../../components/ui/Pills'
import { HeaderCell } from '../../components/ui/Table'
import type { TeamRole, WorkspaceSettings } from '../../data/phase6'
import { icons } from '../../lib/assets'
import { spring, springSnappy, springSoft } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { InvitePeopleDrawer } from './InvitePeopleDrawer'
import { rd } from '../../lib/dates'

type SettingsTab = 'general' | 'users' | 'integrations' | 'notifications'

function normalizeTab(raw: string | null): SettingsTab {
  if (raw === 'users' || raw === 'integrations' || raw === 'notifications') return raw
  return 'general'
}

export function Settings() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    workspaceSettings,
    updateWorkspaceSettings,
    teamMembers,
    updateMemberRole,
    integrations,
    toggleIntegration,
    markIntegrationSynced,
    notificationMatrix,
    toggleNotificationChannel,
    showToast,
  } = useStore()

  const tab = normalizeTab(searchParams.get('tab'))
  const [draft, setDraft] = useState<WorkspaceSettings>(workspaceSettings)
  const [userQuery, setUserQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)

  function setTab(next: SettingsTab) {
    if (next === 'general') searchParams.delete('tab')
    else searchParams.set('tab', next)
    setSearchParams(searchParams, { replace: true })
  }

  // Track exact changed field count on General form so FormActionBar slides in only when dirty.
  const dirtyCount = useMemo(() => {
    const keys = Object.keys(workspaceSettings) as (keyof WorkspaceSettings)[]
    return keys.filter((k) => draft[k] !== workspaceSettings[k]).length
  }, [draft, workspaceSettings])

  const filteredMembers = useMemo(() => {
    const q = userQuery.trim().toLowerCase()
    return teamMembers.filter((m) => {
      if (roleFilter !== 'All' && m.role !== roleFilter) return false
      if (q && !m.name.toLowerCase().includes(q) && !m.email.toLowerCase().includes(q)) return false
      return true
    })
  }, [teamMembers, roleFilter, userQuery])

  const connectedCount = integrations.filter((i) => i.connected).length

  const sidebarGroups: {
    group: string
    items: { id: string; label: string; icon: string; tab?: SettingsTab; route?: string; toastMsg?: string }[]
  }[] = [
    {
      group: 'WORKSPACE',
      items: [
        { id: 'general', label: 'General', icon: p6Icons.navGeneral, tab: 'general' },
        { id: 'warehouses', label: 'Warehouses & locations', icon: p6Icons.navWarehouses, route: '/warehouses' },
        { id: 'units', label: 'Units & currency', icon: p6Icons.navUnits, tab: 'general', toastMsg: 'Units & currency managed in Regional preferences below' },
      ],
    },
    {
      group: 'TEAM',
      items: [
        { id: 'users', label: 'Users & roles', icon: p6Icons.navUsers, tab: 'users' },
        { id: 'notifications', label: 'Notifications', icon: p6Icons.navNotif, tab: 'notifications' },
      ],
    },
    {
      group: 'DATA',
      items: [
        { id: 'integrations', label: 'Integrations', icon: p6Icons.navIntegrations, tab: 'integrations' },
        { id: 'import', label: 'Import & export', icon: p6Icons.navImportExport, route: '/reports' },
        { id: 'audit', label: 'Audit log', icon: p6Icons.navAudit, route: '/analytics' },
      ],
    },
    {
      group: 'ACCOUNT',
      items: [
        { id: 'profile', label: 'Profile', icon: p6Icons.userOutline, tab: 'general', toastMsg: 'Viewing workspace & Claire Nakamura profile settings' },
        { id: 'security', label: 'Security', icon: p6Icons.navSecurity, tab: 'general', toastMsg: '2FA & SSO session active' },
        { id: 'billing', label: 'Billing', icon: p6Icons.navBilling, tab: 'general', toastMsg: 'Enterprise Indonesia plan · active until Dec 2026' },
      ],
    },
  ]

  const pendingInvites = teamMembers.filter((m) => m.status === 'Invited').length

  const headerMeta: Record<SettingsTab, { title: string; subtitle: string }> = {
    general: { title: 'General', subtitle: `Workspace · ${workspaceSettings.workspaceName}` },
    users: {
      title: 'Users & roles',
      subtitle: `${teamMembers.length} ${teamMembers.length === 1 ? 'member' : 'members'} · ${pendingInvites} pending ${pendingInvites === 1 ? 'invite' : 'invites'}`,
    },
    integrations: { title: 'Integrations', subtitle: `${connectedCount} connected · syncing every 15 min` },
    notifications: { title: 'Notifications', subtitle: 'Choose what reaches you and where' },
  }

  function handleRetrySync(id: string, name: string) {
    setRetryingId(id)
    window.setTimeout(() => {
      markIntegrationSynced(id)
      setRetryingId(null)
      showToast({ message: `${name} connected & stock synced` })
    }, 1200)
  }

  return (
    <>
      <PageHeader
        section="Settings"
        sectionIcon={p6Icons.settingsSection}
        title={headerMeta[tab].title}
        description={headerMeta[tab].subtitle}
        actions={
          tab === 'users' ? (
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => setInviteOpen(true)}
              >
                Invite people
              </Button>
            </HeaderAction>
          ) : null
        }
      />

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Left Settings Menu */}
        <aside className="flex w-full shrink-0 flex-col gap-5 rounded-3xl bg-surface p-4 xl:w-[252px]">
          {sidebarGroups.map((g) => (
            <div key={g.group} className="flex flex-col gap-1">
              <p className="px-3 pb-1 t-sm font-medium tracking-wide text-ink-3">{g.group}</p>
              {g.items.map((item) => {
                const active = item.tab === tab && !item.toastMsg
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.route) navigate(item.route)
                      else if (item.tab) {
                        setTab(item.tab)
                        if (item.toastMsg) showToast({ message: item.toastMsg })
                      }
                    }}
                    className={`relative flex h-10 items-center gap-3 rounded-full px-3.5 text-left t-md font-medium transition-colors ${
                      active ? 'text-white' : 'text-ink-2 hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-nav-pill"
                        transition={springSnappy}
                        className="absolute inset-0 rounded-full bg-inverse"
                      />
                    )}
                    <img
                      src={item.icon}
                      alt=""
                      className={`relative size-4 shrink-0 ${active ? 'brightness-0 invert' : 'brightness-0 opacity-75'}`}
                    />
                    <span className="relative truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {tab === 'general' && (
              <motion.div
                key="set-general"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={springSoft}
                className="flex flex-col gap-4"
              >
                <Card>
                  <div>
                    <h2 className="t-xl text-ink">Workspace profile</h2>
                    <p className="mt-1 t-sm text-ink-3">Shown on POs, transfers and reports</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand">
                      <img src={icons.logoBox} alt="" className="size-7" />
                    </span>
                    <div className="min-w-[160px]">
                      <p className="t-md font-medium text-ink">Workspace logo</p>
                      <p className="t-sm text-ink-3">PNG or SVG · min 256 × 256</p>
                    </div>
                    <Button
 variant="soft"
 size="M"

 onClick={() => showToast({ message: 'Workspace logo ready — SVG uploaded' })}
                    >
                      Upload
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextInput
                      label="Workspace name"
                      required
                      value={draft.workspaceName}
                      onChange={(e) => setDraft((d) => ({ ...d, workspaceName: e.target.value }))}
                    />
                    <TextInput
                      label="Legal name"
                      required
                      value={draft.legalName}
                      onChange={(e) => setDraft((d) => ({ ...d, legalName: e.target.value }))}
                    />
                    <TextInput
                      label="Tax ID (NPWP)"
                      required
                      value={draft.taxId}
                      onChange={(e) => setDraft((d) => ({ ...d, taxId: e.target.value }))}
                    />
                    <TextInput
                      label="Billing email"
                      required
                      leadingIcon={p6Icons.mailIcon}
                      value={draft.billingEmail}
                      onChange={(e) => setDraft((d) => ({ ...d, billingEmail: e.target.value }))}
                    />
                  </div>
                </Card>

                <Card>
                  <div>
                    <h2 className="t-xl text-ink">Regional</h2>
                    <p className="mt-1 t-sm text-ink-3">Formats used across the app</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Timezone"
                      required
                      value={draft.timezone}
                      options={[
                        { value: 'Asia/Jakarta (WIB, UTC+7)', label: 'Asia/Jakarta (WIB, UTC+7)' },
                        { value: 'Asia/Makassar (WITA, UTC+8)', label: 'Asia/Makassar (WITA, UTC+8)' },
                        { value: 'Asia/Jayapura (WIT, UTC+9)', label: 'Asia/Jayapura (WIT, UTC+9)' },
                      ]}
                      onChange={(v) => setDraft((d) => ({ ...d, timezone: v }))}
                    />
                    <SelectField
                      label="Currency"
                      required
                      value={draft.currency}
                      options={[
                        { value: 'IDR · Rupiah', label: 'IDR · Rupiah' },
                        { value: 'USD · US Dollar', label: 'USD · US Dollar' },
                      ]}
                      onChange={(v) => setDraft((d) => ({ ...d, currency: v }))}
                    />
                    <SelectField
                      label="Date format"
                      required
                      value={draft.dateFormat}
                      options={[
                        { value: `${rd(0, { year: true })}`, label: `${rd(0, { year: true })}` },
                        { value: '2026-10-22', label: '2026-10-22' },
                      ]}
                      onChange={(v) => setDraft((d) => ({ ...d, dateFormat: v }))}
                    />
                    <SelectField
                      label="Number format"
                      required
                      value={draft.numberFormat}
                      options={[
                        { value: '1,234.56', label: '1,234.56' },
                        { value: '1.234,56', label: '1.234,56' },
                      ]}
                      onChange={(v) => setDraft((d) => ({ ...d, numberFormat: v }))}
                    />
                  </div>
                </Card>

                <Card>
                  <div>
                    <h2 className="t-xl text-ink">Stock defaults</h2>
                    <p className="mt-1 t-sm text-ink-3">Applied to new products unless overridden</p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="t-md font-medium text-ink">Costing method</span>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {(
                        [
                          { id: 'FIFO', desc: 'First in, first out', icon: p6Icons.sortVertical },
                          { id: 'Weighted average', desc: 'Average cost per unit', icon: p6Icons.analyticsSection },
                          { id: 'FEFO', desc: 'First expiry, first out', icon: icons.calendar },
                        ] as const
                      ).map((cm) => {
                        const active = draft.costingMethod === cm.id
                        return (
                          <button
                            key={cm.id}
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, costingMethod: cm.id }))}
                            className={`flex items-start gap-3 rounded-2xl p-4 text-left transition-all ${
                              active ? 'border-2 border-ink bg-surface' : 'border-2 border-transparent bg-canvas hover:bg-hover'
                            }`}
                          >
                            <span
                              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                                active ? 'bg-brand' : 'bg-surface'
                              }`}
                            >
                              <img src={cm.icon} alt="" className="size-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="t-md font-medium text-ink">{cm.id}</span>
                                <span
                                  className={`size-4 rounded-full border-2 ${
                                    active ? 'border-ink bg-brand' : 'border-line-strong bg-surface'
                                  }`}
                                />
                              </div>
                              <p className="mt-0.5 t-sm text-ink-3">{cm.desc}</p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <NumberStepper
                      label="Safety stock"
                      unit="days"
                      value={draft.safetyStockDays}
                      min={1}
                      max={60}
                      onChange={(v) => setDraft((d) => ({ ...d, safetyStockDays: v }))}
                    />
                    <NumberStepper
                      label="Default lead time"
                      unit="days"
                      value={draft.defaultLeadTimeDays}
                      min={1}
                      max={90}
                      onChange={(v) => setDraft((d) => ({ ...d, defaultLeadTimeDays: v }))}
                    />
                    <NumberStepper
                      label="Approval above"
                      unit="M IDR"
                      value={draft.approvalAboveM}
                      min={1}
                      max={500}
                      onChange={(v) => setDraft((d) => ({ ...d, approvalAboveM: v }))}
                    />
                  </div>

                  <div className="flex flex-col gap-4 pt-2">
                    {[
                      {
                        key: 'allowNegativeStock' as const,
                        label: 'Allow negative stock',
                        desc: 'Picks can exceed on-hand (not recommended)',
                      },
                      {
                        key: 'requireReasonForAdjustments' as const,
                        label: 'Require reason for adjustments',
                        desc: 'Cycle count, damaged, returned, found, other',
                      },
                    ].map((row) => {
                      const on = draft[row.key]
                      return (
                        <div key={row.key} className="flex items-center justify-between gap-4">
                          <div>
                            <p className="t-md font-medium text-ink">{row.label}</p>
                            <p className="t-sm text-ink-3">{row.desc}</p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            aria-label={row.label}
                            onClick={() => setDraft((d) => ({ ...d, [row.key]: !on }))}
                            className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${
                              on ? 'bg-inverse' : 'bg-hover'
                            }`}
                          >
                            <span
                              className={`block size-5 rounded-full transition-transform ${
                                on ? 'translate-x-5 bg-brand' : 'translate-x-0 bg-surface shadow-xs'
                              }`}
                            />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </Card>

                <AnimatePresence>
                  {dirtyCount > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                    >
                      <FormActionBar
                        stepLabel="Unsaved changes"
                        autosave={`${dirtyCount} ${dirtyCount === 1 ? 'field' : 'fields'} changed`}
                        actions={
                          <>
                            <Button variant="ghost" size="L" onClick={() => setDraft(workspaceSettings)}>
                              Discard
                            </Button>
                            <Button
 variant="accent"
 size="L"

 accentIcon={icons.arrowRight}
 onClick={() => {
                                updateWorkspaceSettings(draft)
                                showToast({ message: 'Workspace settings saved' })
                              }}
                            >
                              Save changes
                            </Button>
                          </>
                        }
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {tab === 'users' && (
              <motion.div
                key="set-users"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={springSoft}
                className="flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { role: 'Admin', count: teamMembers.filter((m) => m.role === 'Admin').length, desc: 'Everything incl. billing', badgeCls: 'bg-brand text-ink' },
                    { role: 'Warehouse manager', count: teamMembers.filter((m) => m.role === 'Warehouse manager').length, desc: 'Stock, transfers, POs for their sites', badgeCls: 'bg-info-bg text-info-text' },
                    { role: 'Staff', count: teamMembers.filter((m) => m.role === 'Staff').length, desc: 'Receive, pick, count, transfer', badgeCls: 'bg-canvas text-ink' },
                    { role: 'Viewer', count: teamMembers.filter((m) => m.role === 'Viewer').length, desc: 'Read-only dashboards & reports', badgeCls: 'bg-canvas text-ink-3' },
                  ].map((rc, idx) => (
                    <motion.div
                      key={rc.role}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4, boxShadow: '0 14px 34px -4px rgb(18 22 20 / 0.09)' }}
                      whileTap={{ scale: 0.99 }}
                      transition={{ ...springSoft, delay: idx * 0.04 }}
                      onClick={() => setRoleFilter((cur) => (cur === rc.role ? 'All' : rc.role))}
                      className="flex cursor-pointer rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                    >
                      <Card className="w-full">
                        <div className="flex items-start justify-between gap-2">
                          <span className={`inline-flex rounded-full px-3 py-1 t-sm font-medium ${rc.badgeCls}`}>
                            {rc.role}
                          </span>
                          <motion.button
                            type="button"
                            aria-label={`Filter by ${rc.role}`}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            transition={spring}
                            onClick={(e) => {
                              e.stopPropagation()
                              setRoleFilter((cur) => (cur === rc.role ? 'All' : rc.role))
                            }}
                            className="flex size-8 items-center justify-center rounded-full bg-canvas hover:bg-hover"
                          >
                            <img src={icons.actPen} alt="" className="size-3.5" />
                          </motion.button>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="t-h2 font-light text-ink tabular">{rc.count}</span>
                          <span className="t-sm text-ink-3">members</span>
                        </div>
                        <p className="t-sm text-ink-3">{rc.desc}</p>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                <FilterBar>
                  <CountPill number={String(filteredMembers.length)} unit="Members" />
                  <SearchBar value={userQuery} onChange={setUserQuery} placeholder="Search name or email…" tone="surface" />
                  <FilterPill
                    label="Role"
                    value={roleFilter}
                    options={['All', 'Admin', 'Warehouse manager', 'Staff', 'Viewer']}
                    align="right"
                    onChange={setRoleFilter}
                  />
                </FilterBar>

                <div className="overflow-visible rounded-3xl bg-surface px-6 py-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
                  <div className="overflow-x-auto xl:overflow-visible">
                    <table className="w-full min-w-[760px] border-collapse">
                      <thead>
                        <tr className="h-12 text-left">
                          <th>
                            <HeaderCell filter={false}>Member</HeaderCell>
                          </th>
                          <th className="min-w-[216px]">
                            <HeaderCell>Role</HeaderCell>
                          </th>
                          <th className="w-[160px]">
                            <HeaderCell filter={false}>Warehouses</HeaderCell>
                          </th>
                          <th className="w-[120px]">
                            <HeaderCell filter={false}>Last active</HeaderCell>
                          </th>
                          <th className="w-[140px]">
                            <HeaderCell sort={false} filter={false}>
                              Status
                            </HeaderCell>
                          </th>
                          <th className="w-12" />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMembers.map((m, idx) => (
                          <motion.tr
                            key={m.id}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...springSoft, delay: idx * 0.025 }}
                            className="h-[72px] border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/40"
                          >
                            <td className="px-4 py-2">
                              <div className="flex items-center gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas">
                                  <img src={p6Icons.userOutline} alt="" className="size-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate t-md font-medium text-ink">{m.name}</p>
                                  <p className="truncate t-sm text-ink-3">{m.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4">
                              <FilterPill
                                label=""
                                value={m.role}
                                options={['Admin', 'Warehouse manager', 'Staff', 'Viewer'] as const}
                                tone="soft"
                                size="M"
                                onChange={(nextRole) => {
                                  updateMemberRole(m.id, nextRole as TeamRole)
                                  showToast({ message: `${m.name} role updated to ${nextRole}` })
                                }}
                              />
                            </td>
                            <td className="px-4 t-md text-ink-2">{m.warehouses}</td>
                            <td className="px-4 t-md text-ink-2">{m.lastActive}</td>
                            <td className="px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 t-sm font-medium ${
                                  m.status === 'Active'
                                    ? 'bg-ok-bg text-ok-text'
                                    : m.status === 'Invited'
                                      ? 'bg-info-bg text-info-text'
                                      : 'bg-err-bg text-err-text'
                                }`}
                              >
                                {m.status}
                              </span>
                            </td>
                            <td className="px-2 text-center">
                              <button
                                type="button"
                                aria-label={`Manage ${m.name}`}
                                onClick={() => showToast({ message: `${m.name} · ${m.warehouses} (${m.status})` })}
                                className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
                              >
                                <img src={p6Icons.moreDotsBtn} alt="" className="size-8" />
                              </button>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {tab === 'integrations' && (
              <motion.div
                key="set-integrations"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={springSoft}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
              >
                {integrations.map((intItem, idx) => {
                  const busy = retryingId === intItem.id
                  return (
                    <motion.div
                      key={intItem.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4, boxShadow: '0 14px 34px -4px rgb(18 22 20 / 0.09)' }}
                      transition={{ ...springSoft, delay: idx * 0.04 }}
                      className="flex rounded-3xl shadow-[0_2px_8px_0_rgb(18_22_20/0.04)] ring-1 ring-black/[0.04]"
                    >
                      <Card className="w-full">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex size-10 items-center justify-center rounded-full t-md font-medium ${
                              intItem.connected ? 'bg-brand-subtle text-ink' : 'bg-canvas text-ink-2'
                            }`}
                          >
                            {intItem.initials}
                          </span>
                          {intItem.hasSyncIssue ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-err-bg px-3 py-1 t-sm font-medium text-err-text">
                              <span className="size-1.5 rounded-full bg-err-text" />
                              Sync paused
                            </span>
                          ) : intItem.connected ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 t-sm font-medium text-ink">
                              <span className="size-1.5 rounded-full bg-ink" />
                              Connected
                            </span>
                          ) : null}
                        </div>

                        <div>
                          <h3 className="t-lg font-medium text-ink">{intItem.name}</h3>
                          <p className="mt-0.5 t-sm text-ink-3">{intItem.description}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <span className={`t-sm ${intItem.hasSyncIssue ? 'text-err-text' : 'text-ink-3'}`}>
                            {intItem.meta}
                          </span>
                          {intItem.hasSyncIssue ? (
                            <Button
                              variant="dark"
                              size="M"
                              disabled={busy}
                              onClick={() => handleRetrySync(intItem.id, intItem.name)}
                            >
                              {busy ? 'Syncing…' : 'Retry sync'}
                            </Button>
                          ) : intItem.connected ? (
                            <Button
                              variant="soft"
                              size="M"
                              onClick={() => {
                                toggleIntegration(intItem.id)
                                showToast({ message: `Disconnected ${intItem.name}` })
                              }}
                            >
                              Manage
                            </Button>
                          ) : (
                            <Button
                              variant="dark"
                              size="M"
                              onClick={() => {
                                toggleIntegration(intItem.id)
                                showToast({ message: `Connected ${intItem.name}` })
                              }}
                            >
                              Connect
                            </Button>
                          )}
                        </div>
                      </Card>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}

            {tab === 'notifications' && (
              <motion.div
                key="set-notifications"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={springSoft}
              >
                <Card>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse">
                      <thead>
                        <tr className="h-10 text-left t-sm text-ink-3">
                          <th className="px-4 font-normal">Event</th>
                          <th className="w-[104px] text-center font-normal">In-app</th>
                          <th className="w-[104px] text-center font-normal">Email</th>
                          <th className="w-[104px] text-center font-normal">WhatsApp</th>
                          <th className="w-[104px] text-center font-normal">Slack</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(['Stock', 'Purchasing', 'Transfers'] as const).map((group) => (
                          <Fragment key={group}>
                            <tr>
                              <td colSpan={5} className="px-4 pt-5 pb-2 t-lg font-medium text-ink">
                                {group}
                              </td>
                            </tr>
                            {notificationMatrix
                              .filter((row) => row.group === group)
                              .map((row) => (
                                <tr key={row.id} className="border-b-4 border-surface bg-canvas">
                                  <td className="rounded-l-2xl px-4 py-3.5">
                                    <p className="t-md font-medium text-ink">{row.label}</p>
                                    <p className="t-sm text-ink-3">{row.description}</p>
                                  </td>
                                  {(['inApp', 'email', 'whatsapp', 'slack'] as const).map((ch, idx) => {
                                    const on = row[ch]
                                    return (
                                      <td key={ch} className={`text-center ${idx === 3 ? 'rounded-r-2xl' : ''}`}>
                                        <button
                                          type="button"
                                          role="switch"
                                          aria-checked={on}
                                          aria-label={`${row.label} via ${ch}`}
                                          onClick={() => toggleNotificationChannel(row.id, ch)}
                                          className={`relative mx-auto inline-flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
                                            on ? 'bg-inverse' : 'bg-hover'
                                          }`}
                                        >
                                          <motion.span
                                            layout
                                            transition={springSnappy}
                                            className={`block size-5 rounded-full ${
                                              on ? 'ml-auto bg-brand' : 'bg-surface shadow-xs'
                                            }`}
                                          />
                                        </button>
                                      </td>
                                    )
                                  })}
                                </tr>
                              ))}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <InvitePeopleDrawer open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </>
  )
}
