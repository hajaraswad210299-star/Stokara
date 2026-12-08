import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoSwitcher, type DemoView } from '../../components/ui/DemoSwitcher'
import { AlertBanner, EmptyState } from '../../components/ui/Feedback'
import { CountPill, FilterPill, SearchBar } from '../../components/ui/Pills'
import { HeaderCell } from '../../components/ui/Table'
import { reportTemplates, type ReportTemplate } from '../../data/phase6'
import { icons } from '../../lib/assets'
import { fadeUp, spring, springSoft, stagger } from '../../lib/motion'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { ExportScheduleModal } from './ExportScheduleModal'

const tplIcons: Record<ReportTemplate['iconKey'], string> = {
  wallet: p6Icons.tplWallet,
  aging: p6Icons.tplAging,
  movement: p6Icons.tplMovement,
  lowStock: p6Icons.tplLowStock,
  supplier: p6Icons.buildings,
  poSummary: p6Icons.tplPoSummary,
  transferLead: p6Icons.tplTransferLead,
  abc: p6Icons.tplAbc,
}

export function Reports() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { savedReports, showToast } = useStore()

  const stateParam = searchParams.get('state')
  const view: DemoView = stateParam === 'empty' || stateParam === 'error' ? stateParam : 'default'

  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [query, setQuery] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('Anyone')
  const [scheduleFilter, setScheduleFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)

  function setDemoState(next: DemoView) {
    setBannerDismissed(false)
    if (next === 'default') searchParams.delete('state')
    else searchParams.set('state', next)
    setSearchParams(searchParams, { replace: true })
  }

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase()
    return savedReports.filter((r) => {
      if (ownerFilter !== 'Anyone' && r.owner !== ownerFilter) return false
      if (scheduleFilter === 'Scheduled only' && !r.scheduled) return false
      if (scheduleFilter === 'Ad-hoc only' && r.scheduled) return false
      if (q && !r.title.toLowerCase().includes(q) && !r.template.toLowerCase().includes(q) && !r.subtitle.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [savedReports, ownerFilter, scheduleFilter, query])

  function openTemplate(tpl: ReportTemplate) {
    if (tpl.route) navigate(tpl.route)
    else showToast({ message: `Template “${tpl.title}” — opening interactive builder preview`, action: { label: 'Valuation', onClick: () => navigate('/reports/stock-valuation') } })
  }

  const scheduledCount = savedReports.filter((r) => r.scheduled).length + 0

  return (
    <>
      <PageHeader
        section="Reports"
        sectionIcon={p6Icons.reportsSection}
        title="Reports"
        description={
          view === 'empty'
            ? 'No saved reports yet'
            : `8 templates · ${savedReports.length + 6} saved · ${scheduledCount} scheduled`
        }
        actions={
          <>
            {view !== 'empty' && (
              <HeaderAction>
                <Button
 variant="surface"
 size="L"

 icon={p6Icons.scheduledCal}
 onClick={() => {
                    setScheduleFilter((cur) => (cur === 'Scheduled only' ? 'All' : 'Scheduled only'))
                    showToast({ message: 'Filtered saved reports to scheduled deliveries' })
                  }}
                >
                  Scheduled
                </Button>
              </HeaderAction>
            )}
            <HeaderAction>
              <Button
 variant="accent"
 size="L"

 accentIcon={icons.plus}
 accentMotion="rotate"
 onClick={() => setModalOpen(true)}
              >
                New report
              </Button>
            </HeaderAction>
          </>
        }
      />

      {view === 'error' && !bannerDismissed && (
        <AlertBanner
          title="Couldn’t load reports"
          text="The server didn’t respond in time. Your data is safe — try again in a moment."
          action={
            <Button variant="surface" size="M" onClick={() => setDemoState('default')}>
              Status page
            </Button>
          }
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {view === 'empty' ? (
          <motion.div
            key="rep-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[480px] flex-col items-center justify-center gap-8 rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={p6Icons.reportsSection}
              title="Start from a template"
              text="Run a report once, save it, or schedule it to arrive in your inbox every week."
            />
            <div className="grid w-full max-w-[920px] grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {reportTemplates.slice(0, 4).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => openTemplate(tpl)}
                  className="flex flex-col items-start gap-3 rounded-2xl bg-canvas p-4 text-left transition-colors hover:bg-hover"
                >
                  <span className={`flex size-10 items-center justify-center rounded-full ${tpl.iconBg}`}>
                    <img src={tplIcons[tpl.iconKey]} alt="" className="size-4" />
                  </span>
                  <div>
                    <p className="t-md font-medium text-ink">{tpl.title}</p>
                    <p className="mt-0.5 t-sm text-ink-3">{tpl.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : view === 'error' ? (
          <motion.div
            key="rep-error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springSoft}
            className="flex min-h-[440px] items-center justify-center rounded-3xl bg-surface p-8"
          >
            <EmptyState
              icon={icons.productBox}
              title="Couldn’t load reports"
              text="Check your connection and try again. If it keeps happening, contact your admin."
              actions={
                <Button variant="dark" size="L" icon={icons.actRefresh} onClick={() => setDemoState('default')}>
                  Try again
                </Button>
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="rep-default"
            variants={stagger(0.06, 0.03)}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Ready-made Templates Grid */}
            <motion.div variants={fadeUp}>
              <Card>
                <div>
                  <h2 className="t-xl text-ink">Templates</h2>
                  <p className="mt-1 t-sm text-ink-3">Start from a ready-made report</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {reportTemplates.map((tpl, idx) => (
                    <motion.button
                      key={tpl.id}
                      type="button"
                      onClick={() => openTemplate(tpl)}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4, boxShadow: '0 10px 24px 0 rgb(18 22 20 / 0.06)' }}
                      transition={{ ...springSoft, delay: idx * 0.04 }}
                      className="group flex flex-col justify-between gap-4 rounded-2xl bg-canvas p-4 text-left transition-colors hover:bg-hover"
                    >
                      <div className="flex w-full items-start justify-between">
                        <span className={`flex size-10 items-center justify-center rounded-full ${tpl.iconBg}`}>
                          <img
                            src={tplIcons[tpl.iconKey]}
                            alt=""
                            className={`size-4 ${tpl.iconKey === 'supplier' ? 'brightness-0 invert' : ''}`}
                          />
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-full bg-surface transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#eefac0]">
                          <img src={icons.arrowRightUp} alt="" className="size-4" />
                        </span>
                      </div>
                      <div>
                        <p className="t-md font-medium text-ink">{tpl.title}</p>
                        <p className="mt-1 t-sm text-ink-3">{tpl.description}</p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </Card>
            </motion.div>

            {/* Saved Reports Toolbar */}
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
              <CountPill number={String(savedReports.length + 6)} unit="Saved reports" />
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search saved reports…"
                tone="surface"
              />
              <FilterPill
                label="Owner"
                value={ownerFilter}
                options={['Anyone', 'Claire', 'Dewi', 'Finance']}
                onChange={setOwnerFilter}
              />
              <FilterPill
                label="Schedule"
                value={scheduleFilter}
                options={['All', 'Scheduled only', 'Ad-hoc only']}
                onChange={setScheduleFilter}
              />
            </motion.div>

            {/* Saved Reports Table */}
            <motion.div variants={fadeUp} className="overflow-hidden rounded-3xl bg-surface px-6 py-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_0_rgb(18_22_20/0.06)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse">
                  <thead>
                    <tr className="h-12 text-left">
                      <th>
                        <HeaderCell filter={false}>Report</HeaderCell>
                      </th>
                      <th className="w-[180px]">
                        <HeaderCell>Template</HeaderCell>
                      </th>
                      <th className="w-[180px]">
                        <HeaderCell filter={false}>Schedule</HeaderCell>
                      </th>
                      <th className="w-[140px]">
                        <HeaderCell filter={false}>Last run</HeaderCell>
                      </th>
                      <th className="w-[96px]">
                        <HeaderCell filter={false}>Format</HeaderCell>
                      </th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center t-md text-ink-3">
                          No saved reports match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredReports.map((rep, idx) => (
                        <motion.tr
                          key={rep.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...springSoft, delay: idx * 0.025 }}
                          onClick={() => navigate('/reports/stock-valuation')}
                          className="h-[72px] cursor-pointer border-b-2 border-line-subtle transition-colors last:border-b-0 hover:bg-canvas/70"
                        >
                          <td className="px-4 py-3">
                            <p className="t-md font-medium text-ink">{rep.title}</p>
                            <p className="t-sm text-ink-3">{rep.subtitle}</p>
                          </td>
                          <td className="px-4 t-md text-ink">{rep.template}</td>
                          <td className="px-4 t-md text-ink-2">{rep.schedule}</td>
                          <td className="px-4 t-md text-ink-2 tabular">{rep.lastRun}</td>
                          <td className="px-4 t-md font-medium text-ink">{rep.format}</td>
                          <td className="px-2 text-center" onClick={(e) => e.stopPropagation()}>
                            <motion.button
                              type="button"
                              aria-label={`Download ${rep.title}`}
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              transition={spring}
                              onClick={() => showToast({ message: `Downloaded ${rep.title}.${rep.format.toLowerCase()}` })}
                              className="inline-flex size-8 items-center justify-center rounded-full hover:bg-canvas"
                            >
                              <img src={p6Icons.moreDotsBtn} alt="" className="size-8" />
                            </motion.button>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ExportScheduleModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <DemoSwitcher view={view} onChange={setDemoState} />
    </>
  )
}
