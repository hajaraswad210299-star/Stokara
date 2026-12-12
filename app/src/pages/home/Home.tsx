import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { DemoSwitcher } from '../../components/ui/DemoSwitcher'
import { AlertBanner } from '../../components/ui/Feedback'
import { FilterPill } from '../../components/ui/Pills'
import { lastWeekFor, scopeProducts, summarizeInventory, unitsOnHand } from '../../data/metrics'
import { periods, warehouses, type WarehouseKey } from '../../data/mock'
import { icons } from '../../lib/assets'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { HeroChart } from './HeroChart'
import { HomeEmpty } from './HomeEmpty'
import { Insights } from './Insights'
import { LowStockPanel } from './LowStockPanel'
import { RecentActivity } from './RecentActivity'
import { useCurrentUser } from '../../state/auth'

type View = 'default' | 'empty' | 'error'
const views: View[] = ['default', 'empty', 'error']

export function Home() {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const view = (views.includes(params.get('state') as View) ? params.get('state') : 'default') as View
  const setView = (v: View) => setParams(v === 'default' ? {} : { state: v }, { replace: true })

  const { products, reordered, showToast } = useStore()
  const { openAdjust, setTransferOpen } = useUI()
  const [warehouse, setWarehouse] = useState<WarehouseKey>('All')
  const [period, setPeriod] = useState(periods[0])
  const [exporting, setExporting] = useState(false)
  const [bannerOpen, setBannerOpen] = useState(true)

  const wh = warehouses.find((w) => w.key === warehouse)!
  const empty = view === 'empty'

  // Same source and scoping as the Inventory page, so Home and Inventory always show the same counts.
  const scopedProducts = scopeProducts(products, warehouse)
  const summary = summarizeInventory(scopedProducts, warehouse)
  const lastWeek = lastWeekFor(warehouse)
  const outCount = summary.out
  const belowRopCount = summary.low
  const firstReorderedId = [...reordered][0]

  const doExport = () => {
    setExporting(true)
    window.setTimeout(() => {
      setExporting(false)
      showToast({ message: `inventory-overview-${warehouse.toLowerCase()}.csv exported` })
    }, 1100)
  }

  return (
    <>
      <PageHeader
        section="Home"
        title={empty ? `Welcome, ${user.first}` : 'Inventory Overview'}
        description={empty ? 'Let’s set up your inventory' : warehouse === 'All' ? 'Live stock health across 5 warehouses' : `Live stock health · ${warehouse} Warehouse`}
        actions={
          <>
            <HeaderAction>
              <FilterPill label="Warehouse" value={warehouse} options={warehouses.map((w) => w.key)} onChange={setWarehouse} />
            </HeaderAction>
            <HeaderAction>
              <FilterPill label="Period" value={period} options={periods} onChange={setPeriod} icon={icons.calendar} />
            </HeaderAction>
            <HeaderAction>
              <Button variant="surface" icon={empty ? icons.exportDisabled : icons.exportBtn} disabled={empty || exporting} onClick={doExport}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={String(exporting)} className="inline-block" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    {exporting ? 'Exporting…' : 'Export'}
                  </motion.span>
                </AnimatePresence>
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
                variant="accent"
                accentIcon={empty ? icons.plusDisabled : icons.plus}
                accentMotion="rotate"
                disabled={empty}
                onClick={() => {
                  const target = firstReorderedId ? products.find((x) => x.id === firstReorderedId) : undefined
                  if (target) {
                    navigate(`/purchase-orders/new?product=${target.id}&qty=${target.suggest}`)
                  } else {
                    navigate('/purchase-orders/new')
                  }
                }}
              >
                Create PO
              </Button>
            </HeaderAction>
          </>
        }
      />

      <AnimatePresence mode="popLayout" initial={false}>
        {view === 'error' && bannerOpen && (
          <AlertBanner
            key="banner"
            title="ERP sync failed"
            text="Stock data is 2 hours old. Check the integration."
            action={
              <Button variant="surface" size="M" onClick={() => navigate('/settings?tab=integrations')}>
                View details
              </Button>
            }
            onDismiss={() => setBannerOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {empty ? (
          <HomeEmpty
            key="empty"
            onImported={() => {
              setView('default')
              showToast({ message: `${summarizeInventory(products).total} products imported from CSV` })
            }}
          />
        ) : (
          <motion.div key="content" className="flex flex-col gap-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <HeroChart share={wh.share} seed={wh.seed} summary={summary} lastWeek={lastWeek} unitsOnHand={unitsOnHand(scopedProducts, warehouse)} />
            <Insights outCount={outCount} belowRopCount={belowRopCount} warehouseScope={warehouse} />
            <div className="flex flex-col items-stretch gap-4 lg:flex-row">
              <LowStockPanel onOpenProduct={openAdjust} warehouseFilter={warehouse} />
              <RecentActivity onOpenTransfer={() => setTransferOpen(true)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DemoSwitcher
        view={view}
        onChange={(v) => {
          setBannerOpen(true)
          setView(v)
        }}
      />
    </>
  )
}
