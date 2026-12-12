import { motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { springSnappy } from '../../lib/motion'

export function AnalyticsModuleTabs({
  reorderCount,
  scenarioActive,
  onSelectScenarioTab,
}: {
  reorderCount: number
  scenarioActive?: boolean
  onSelectScenarioTab?: () => void
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const activeKey = scenarioActive
    ? 'scenarios'
    : pathname.startsWith('/analytics/forecast')
      ? 'forecast'
      : pathname.startsWith('/analytics/reorder')
        ? 'reorder'
        : 'overview'

  const tabs = [
    { key: 'overview', label: 'Overview', onClick: () => navigate('/analytics') },
    { key: 'forecast', label: 'Demand forecast', onClick: () => navigate('/analytics/forecast') },
    { key: 'reorder', label: 'Reorder suggestions', count: reorderCount, onClick: () => navigate('/analytics/reorder') },
    {
      key: 'scenarios',
      label: 'Scenarios',
      count: 3,
      onClick: () => {
        if (onSelectScenarioTab) onSelectScenarioTab()
        else navigate('/analytics?focus=scenarios')
      },
    },
  ]

  return (
    <div className="no-scrollbar flex w-full min-w-0 max-w-full justify-start overflow-x-auto">
      <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface p-1" role="tablist">
        {tabs.map((t) => {
          const on = t.key === activeKey
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={t.onClick}
              className="relative flex h-10 items-center gap-2 rounded-full px-4 t-md whitespace-nowrap"
            >
              {on && (
                <motion.span
                  layoutId="analytics-mod-tab"
                  className="absolute inset-0 rounded-full bg-canvas"
                  transition={springSnappy}
                />
              )}
              <span className={`relative transition-colors ${on ? 'font-medium text-ink' : 'text-ink-3 hover:text-ink'}`}>
                {t.label}
              </span>
              {t.count !== undefined && (
                <span className={`relative t-sm font-medium tabular ${on ? 'text-ink' : 'text-ink-3'}`}>
                  {t.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
