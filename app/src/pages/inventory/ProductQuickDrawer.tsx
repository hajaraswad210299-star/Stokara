import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Overlay'
import { StatusBadge, StockBar, inventoryStatusOf } from '../../components/ui/Stock'
import { formatIdr, type CatalogProduct, type ProductMovement } from '../../data/inventory'
import { icons } from '../../lib/assets'
import { fmt, fmtSigned } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { spring } from '../../lib/motion'

const movStyle: Record<ProductMovement['type'], { bg: string; icon: string; qtyCls: string }> = {
  pick: { bg: 'bg-err-bg', icon: invIcons.pdMovExport, qtyCls: 'text-err-text' },
  receive: { bg: 'bg-brand-subtle', icon: invIcons.pdMovImport, qtyCls: 'text-ok-text' },
  transfer: { bg: 'bg-info-bg', icon: invIcons.pdMovTransfer, qtyCls: 'text-ink-2' },
  adjust: { bg: 'bg-canvas', icon: icons.actPen, qtyCls: 'text-ink-2' },
}

export function ProductQuickDrawer({
  product,
  onClose,
  onAdjust,
}: {
  product: CatalogProduct | null
  onClose: () => void
  onAdjust: (id: string) => void
}) {
  const navigate = useNavigate()

  const go = (to: string) => {
    onClose()
    navigate(to)
  }

  return (
    <Drawer open={Boolean(product)} onClose={onClose} width={480} label={product ? product.name : 'Product detail'}>
      {product && (
        <>
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={inventoryStatusOf(product)} />
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                aria-label="Open full detail"
                onClick={() => go(`/inventory/${product.id}`)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={spring}
                className="flex size-10 items-center justify-center rounded-full"
              >
                <img src={invIcons.invOpenFull} alt="" className="size-10" />
              </motion.button>
              <motion.button
                type="button"
                aria-label="Edit product"
                onClick={() => go(`/inventory/new?step=1&edit=${product.id}`)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={spring}
                className="flex size-10 items-center justify-center rounded-full border border-line bg-surface transition-colors hover:bg-canvas"
              >
                <img src={icons.actPen} alt="" className="size-[18px]" />
              </motion.button>
              <motion.button
                type="button"
                aria-label="Close drawer"
                onClick={onClose}
                whileHover={{ rotate: 90, backgroundColor: '#f6f7f6' }}
                whileTap={{ scale: 0.9 }}
                transition={spring}
                className="flex size-10 items-center justify-center rounded-full border border-line bg-surface"
              >
                <img src={icons.drawerClose} alt="" className="size-4" />
              </motion.button>
            </div>
          </div>

          <div className="flex min-h-px flex-1 flex-col gap-5 overflow-y-auto pr-1">
            <div className="flex items-center gap-4">
              <div className="flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-canvas">
                {product.image ? (
                  <img src={product.image} alt={product.name} className="size-full object-cover" />
                ) : (
                  <img src={icons.productBox} alt="" className="size-7" />
                )}
              </div>
              <div className="flex min-w-px flex-1 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => go(`/inventory/${product.id}`)}
                  className="truncate text-left t-h5 font-medium text-ink transition-colors hover:text-ink-2"
                >
                  {product.name}
                </button>
                <p className="truncate t-code text-ink-3">
                  {product.sku} · {product.category}
                </p>
                <p className="t-sm text-ink-3">{formatIdr(product.unitCost)} per {product.unit}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-canvas p-4">
              <div className="flex flex-col gap-1">
                <span className="t-sm text-ink-3">On hand</span>
                <span className="t-h4 text-ink tabular">
                  {fmt(product.onHand)} <span className="t-sm text-ink-3">{product.unit}</span>
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="t-sm text-ink-3">Reserved</span>
                <span className="t-h4 text-ink tabular">
                  {fmt(product.reserved)} <span className="t-sm text-ink-3">{product.unit}</span>
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="t-sm text-ink-3">Available</span>
                <span className="t-h4 text-ink tabular">
                  {fmt(Math.max(0, product.onHand - product.reserved))} <span className="t-sm text-ink-3">{product.unit}</span>
                </span>
              </div>
            </div>

            <StockBar p={product} unit={product.unit} />

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="t-md font-medium text-ink">Stock by location</span>
                <button
                  type="button"
                  onClick={() => go(`/inventory/${product.id}?tab=stock`)}
                  className="t-sm font-medium text-ink-3 hover:text-ink"
                >
                  Manage bins →
                </button>
              </div>
              {product.locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => go(`/inventory/${product.id}?tab=stock`)}
                  className="flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3 text-left transition-colors hover:bg-hover"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface">
                    <img src={invIcons.invMapPoint} alt="" className="size-4" />
                  </span>
                  <div className="flex min-w-px flex-1 flex-col">
                    <span className="t-md font-medium text-ink">{loc.warehouse} Warehouse</span>
                    <span className="t-sm text-ink-3">
                      {loc.zone} · Bin {loc.bin}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="t-md font-medium text-ink tabular">{fmt(loc.qty)}</span>
                    <span className="ml-1 t-sm text-ink-3">{product.unit}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="t-md font-medium text-ink">Recent movement</span>
                <button
                  type="button"
                  onClick={() => go(`/inventory/${product.id}?tab=movements`)}
                  className="t-sm font-medium text-ink-3 hover:text-ink"
                >
                  View all →
                </button>
              </div>
              {product.movements.length === 0 ? (
                <p className="rounded-2xl bg-canvas px-4 py-5 text-center t-sm text-ink-3">
                  No stock movements recorded yet.
                </p>
              ) : (
                product.movements.slice(0, 3).map((m) => {
                  const st = movStyle[m.type]
                  return (
                    <div key={m.id} className="flex items-center gap-3 py-1.5">
                      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${st.bg}`}>
                        <img src={st.icon} alt="" className="size-[18px]" />
                      </span>
                      <div className="flex min-w-px flex-1 flex-col">
                        <span className="truncate t-md font-medium text-ink">{m.title}</span>
                        <span className="truncate t-sm text-ink-3">
                          {m.location} · {m.date}
                        </span>
                      </div>
                      <span className={`t-md font-medium whitespace-nowrap tabular ${st.qtyCls}`}>
                        {fmtSigned(m.qty)} {product.unit}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-line-subtle pt-4">
            <Button
 variant="soft"
 icon={invIcons.invTransferH}
 onClick={() => go(`/inventory/${product.id}?tab=stock&transfer=1`)}
              className="flex-1"
            >
              Transfer
            </Button>
            <Button
 variant="accent"
 accentIcon={icons.arrowRight}
 onClick={() => {
                onClose()
                onAdjust(product.id)
              }}
              className="flex-1"
            >
              Adjust stock
            </Button>
          </div>
        </>
      )}
    </Drawer>
  )
}
