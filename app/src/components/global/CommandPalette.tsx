import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { jumpTo, recent, suggested, type PaletteItem } from '../../data/global'
import { formatCompactIdr, formatIdr, type CatalogProduct } from '../../data/inventory'
import type { PurchaseOrderRecord } from '../../data/purchaseOrders'
import type { SupplierRecord } from '../../data/suppliers'
import type { TransferRecord } from '../../data/transfers'
import type { WarehouseRecord } from '../../data/warehouses'
import { g } from '../../lib/globalAssets'
import { easeSoft, spring, springSnappy } from '../../lib/motion'
import { useStore } from '../../state/store'
import { useUI } from '../../state/ui'
import { Kbd } from '../ui/Kbd'
import { Sheet } from '../ui/Overlay'

type Section = { title: string; items: PaletteItem[] }

const tagTone = {
  warn: 'bg-warn-bg text-warn-text',
  err: 'bg-err-bg text-err-text',
  neutral: 'bg-canvas text-ink-2',
}

const matches = (it: PaletteItem, q: string) => `${it.title} ${it.subtitle ?? ''} ${it.keywords ?? ''}`.toLowerCase().includes(q)

function buildSections(
  raw: string,
  storeProducts: CatalogProduct[],
  storeWarehouses: WarehouseRecord[],
  storeTransfers: TransferRecord[],
  storeSuppliers: SupplierRecord[],
  storeOrders: PurchaseOrderRecord[],
): Section[] {
  const q = raw.trim().toLowerCase()
  if (!q) {
    return [
      { title: 'Suggested actions', items: suggested },
      { title: 'Recent', items: recent },
      { title: 'Jump to', items: jumpTo },
    ]
  }
  const activeCatalog: PaletteItem[] = storeProducts
    .filter((p) => p.status === 'active')
    .map((p) => ({
      id: `prod-${p.id}`,
      title: `${p.name} · ${p.sku}`,
      subtitle: `${p.warehouse} Warehouse · ${p.zone} · ${p.onHand} ${p.unit} · ${formatIdr(p.unitCost)}`,
      keywords: `${p.barcode} ${p.category}`,
      icon: g.cpBox,
      tag:
        p.onHand === 0
          ? { label: 'Out of stock', tone: 'err' as const }
          : p.onHand <= p.rop
            ? { label: 'Low stock', tone: 'warn' as const }
            : undefined,
      action: { type: 'nav', to: `/inventory/${p.id}` },
    }))
  const liveTransfers: PaletteItem[] = storeTransfers.map((t) => ({
    id: `tr-${t.id}`,
    title: t.ref,
    subtitle: `${t.fromWarehouse} → ${t.toWarehouse} · ${t.unitsCount} units · ${t.status.replace('_', ' ')}`,
    keywords: `${t.carrier} ${t.assigneeName}`,
    icon: g.cpDelivery,
    meta: t.eta === '—' ? t.etaSub : `ETA ${t.eta}`,
    action: { type: 'nav', to: `/transfers/${t.id}` },
  }))
  const liveWarehouses: PaletteItem[] = storeWarehouses.map((w) => ({
    id: `wh-${w.id}`,
    title: `${w.name} (${w.code})`,
    subtitle: `${w.city} · ${w.utilization}% capacity · ${w.binsUsed}/${w.binsTotal} bins`,
    keywords: `${w.region} ${w.manager} ${w.type}`,
    icon: g.cpBox,
    tag: w.utilization >= 90 ? { label: 'Near capacity', tone: 'warn' as const } : undefined,
    action: { type: 'nav', to: `/warehouses/${w.id}` },
  }))
  const liveOrders: PaletteItem[] = storeOrders.map((po) => ({
    id: `po-${po.id}`,
    title: po.ref,
    subtitle: `${po.supplierName} → ${po.shipToWarehouse} · ${po.unitsOrderedDisplay} units · ${po.status.replace('_', ' ')}`,
    keywords: `${po.createdBy} ${po.paymentTerms}`,
    icon: g.cpBillList,
    meta: formatCompactIdr(po.totalOverride ?? Math.round(po.lines.reduce((s, l) => s + l.ordered * l.unitCost, 0) * 1.11)),
    action: { type: 'nav', to: `/purchase-orders/${po.id}` },
  }))
  const liveSuppliers: PaletteItem[] = storeSuppliers.map((s) => ({
    id: `sup-${s.id}`,
    title: s.name,
    subtitle: `${s.category} · ${s.city} · ${s.onTimePct}% on time · ★ ${s.rating.toFixed(1)}`,
    keywords: `${s.email} ${s.contactName}`,
    icon: g.cpBox,
    meta: s.spendLabel,
    action: { type: 'nav', to: `/suppliers/${s.id}` },
  }))
  const products = activeCatalog.filter((p) => matches(p, q))
  const supMatches = liveSuppliers.filter((s) => matches(s, q))
  const orders = liveOrders.filter((p) => matches(p, q))
  const transfers = liveTransfers.filter((p) => matches(p, q))
  const whMatches = liveWarehouses.filter((w) => matches(w, q))
  const pages = [...suggested, ...jumpTo].filter((p) => matches(p, q))
  const sections: Section[] = []
  if (products.length) sections.push({ title: `Products · ${products.length}`, items: products })
  if (supMatches.length) sections.push({ title: `Suppliers · ${supMatches.length}`, items: supMatches })
  if (whMatches.length) sections.push({ title: `Warehouses · ${whMatches.length}`, items: whMatches })
  if (orders.length) sections.push({ title: `Purchase orders · ${orders.length}`, items: orders })
  if (transfers.length) sections.push({ title: `Transfers · ${transfers.length}`, items: transfers })
  const actions: PaletteItem[] = []
  if (products.length) {
    const top = products[0]
    const pid = top.id.replace(/^prod-/, '')
    actions.push(
      { id: 'a-adjust', title: `Adjust stock for “${raw.trim()}”…`, icon: g.cpPen, keys: ['⌘', 'A'], action: { type: 'adjust', productId: pid } },
      { id: 'a-po', title: `Create PO with “${top.title.split(' · ')[0]}”`, icon: g.cpBillList, keys: ['⌘', 'O'], action: { type: 'nav', to: `/purchase-orders/new?product=${pid}` } },
    )
  }
  actions.push(...pages)
  if (actions.length) sections.push({ title: 'Actions', items: actions })
  return sections
}

export function CommandPalette() {
  const { layer, close, open, openAdjust, setTransferOpen } = useUI()
  const { products, warehouses, transfers, suppliers, purchaseOrders } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const isOpen = layer === 'palette'

  const sections = useMemo(
    () => buildSections(query, products, warehouses, transfers, suppliers, purchaseOrders),
    [query, products, warehouses, transfers, suppliers, purchaseOrders],
  )
  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setActive(0)
      const t = window.setTimeout(() => inputRef.current?.focus(), 40)
      return () => window.clearTimeout(t)
    }
  }, [isOpen])

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const run = (it: PaletteItem | undefined, newTab = false) => {
    if (!it) return
    const a = it.action
    if (a.type === 'nav' && newTab) {
      window.open(a.to, '_blank')
      return
    }
    close()
    // let the sheet start leaving before the next layer appears
    window.setTimeout(() => {
      if (a.type === 'nav') navigate(a.to)
      if (a.type === 'scan') open('scan')
      if (a.type === 'adjust') openAdjust(a.productId ?? 'p1')
      if (a.type === 'transfer') setTransferOpen(true)
    }, 120)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (flat.length ? (i + 1) % flat.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(flat[active], e.metaKey || e.ctrlKey)
    }
  }

  let index = -1
  return (
    <Sheet open={isOpen} onClose={close} label="Command palette" width={720} top={120}>
      <div onKeyDown={onKeyDown} className="flex min-h-0 flex-col">
        <div className="flex items-center gap-3 border-b-2 border-line-subtle px-6 py-5">
          <motion.img
            src={g.cpMagnifer}
            alt=""
            className="size-[22px] shrink-0"
            animate={{ rotate: query ? -12 : 0, scale: query ? 1.06 : 1 }}
            transition={spring}
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, orders, transfers or type a command…"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={flat[active] ? `pal-${flat[active].id}` : undefined}
            className="min-w-px flex-1 bg-transparent t-h5 text-ink outline-none placeholder:text-ink-3"
          />
          <button type="button" onClick={close} aria-label="Close">
            <Kbd className="transition-colors duration-200 hover:bg-hover">esc</Kbd>
          </button>
        </div>

        <div ref={listRef} id="palette-results" role="listbox" className="flex max-h-[min(540px,calc(100vh-280px))] flex-col gap-1 overflow-y-auto p-3 [scrollbar-width:none]">
          {flat.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: easeSoft }}
              className="flex flex-col items-center gap-1 px-6 py-12 text-center"
            >
              <p className="t-lg font-medium text-ink">No results for “{query.trim()}”</p>
              <p className="t-sm text-ink-3">Try a product name, SKU, PO or transfer number.</p>
            </motion.div>
          )}
          {sections.map((s) => (
            <div key={s.title.split(' · ')[0]} className="flex flex-col gap-1">
              <p className="pt-2 pb-1 pl-3 t-sm font-medium text-ink-3 uppercase">{s.title}</p>
              {s.items.map((it) => {
                index += 1
                const i = index
                const on = i === active
                return (
                  <motion.button
                    key={it.id}
                    id={`pal-${it.id}`}
                    data-index={i}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={(e) => run(it, e.metaKey || e.ctrlKey)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: easeSoft, delay: Math.min(i, 10) * 0.022 }}
                    className="relative flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
                  >
                    {on && <motion.span layoutId="palette-active" className="absolute inset-0 rounded-2xl bg-canvas" transition={springSnappy} />}
                    <motion.span
                      className="relative flex size-8 shrink-0 items-center justify-center rounded-full"
                      animate={{ backgroundColor: on ? '#1e2321' : '#f6f7f6', scale: on ? 1.04 : 1 }}
                      transition={{ duration: 0.2 }}
                    >
                      <img
                        src={on && it.iconActive ? it.iconActive : it.icon}
                        alt=""
                        className={`size-4 transition-[filter] duration-200 ${iconFilter(it, on)}`}
                      />
                    </motion.span>
                    <span className="relative flex min-w-px flex-1 flex-col whitespace-nowrap">
                      <span className="truncate t-md font-medium text-ink">{it.title}</span>
                      {it.subtitle && <span className="truncate t-sm text-ink-3">{it.subtitle}</span>}
                    </span>
                    {it.tag && <span className={`relative rounded-full px-3 py-0.5 t-sm font-medium whitespace-nowrap ${tagTone[it.tag.tone]}`}>{it.tag.label}</span>}
                    {it.meta && <span className="relative t-sm whitespace-nowrap text-ink-3">{it.meta}</span>}
                    {it.keys?.map((k, ki) => (
                      <Kbd key={ki} className={`relative transition-colors duration-200 ${on ? 'bg-transparent' : ''}`}>
                        {k}
                      </Kbd>
                    ))}
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.img
                          key="arrow"
                          src={g.cpArrowRight}
                          alt=""
                          className="relative size-4 shrink-0"
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -4, transition: { duration: 0.1 } }}
                          transition={spring}
                        />
                      )}
                    </AnimatePresence>
                  </motion.button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 bg-canvas px-6 py-3">
          {[
            ['↑↓', 'Navigate'],
            ['↵', 'Open'],
            ['⌘ ↵', 'Open in new tab'],
          ].map(([k, l]) => (
            <span key={l} className="flex items-center gap-2">
              <Kbd>{k}</Kbd>
              <span className="t-sm text-ink-3">{l}</span>
            </span>
          ))}
        </div>
      </div>
    </Sheet>
  )
}

/** Dark outline icons turn white on the highlighted (dark) circle; the white "add" icon goes dark when idle. */
function iconFilter(it: PaletteItem, on: boolean) {
  if (it.icon === g.cpAddWhite) return on ? '' : 'brightness-0'
  if (it.iconActive) return ''
  return on ? 'brightness-0 invert' : ''
}
