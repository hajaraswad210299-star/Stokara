import { useMemo, useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { NumberStepper } from '../../components/ui/Form'
import { Drawer } from '../../components/ui/Overlay'
import { SearchBar } from '../../components/ui/Pills'
import type { WarehouseName } from '../../data/inventory'
import { productUnitWeightKg, warehouseStockForProduct, type TransferLine } from '../../data/transfers'
import { icons } from '../../lib/assets'
import { useStore } from '../../state/store'

export function AddItemsDrawer({
  open,
  onClose,
  fromWarehouse,
  toWarehouse,
  existingLines,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  fromWarehouse: string
  toWarehouse: string
  existingLines: TransferLine[]
  onConfirm: (lines: TransferLine[]) => void
}) {
  const { products } = useStore()
  const [query, setQuery] = useState('')

  const initialSelected = useMemo(() => {
    const map: Record<string, number> = {}
    existingLines.forEach((l) => {
      map[l.productId] = l.shipped
    })
    return map
  }, [existingLines])

  const [selectedQty, setSelectedQty] = useState<Record<string, number>>(initialSelected)

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products
      .filter((p) => p.status === 'active')
      .map((p) => {
        const src = warehouseStockForProduct(p, fromWarehouse as WarehouseName)
        const dst = warehouseStockForProduct(p, toWarehouse as WarehouseName)
        return { product: p, srcQty: src.qty, srcBin: src.bin, dstQty: dst.qty }
      })
      .filter(({ product }) =>
        q ? `${product.name} ${product.sku} ${product.barcode}`.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => b.srcQty - a.srcQty)
  }, [products, fromWarehouse, toWarehouse, query])

  function toggleProduct(id: string, maxQty: number) {
    if (maxQty <= 0) return
    setSelectedQty((prev) => {
      if (prev[id]) {
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: Math.min(24, maxQty) }
    })
  }

  const chosenEntries = useMemo(() => {
    return Object.entries(selectedQty)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => {
        const match = candidates.find((c) => c.product.id === id) ?? {
          product: products.find((p) => p.id === id)!,
          srcQty: q,
          srcBin: 'A-01',
          dstQty: 0,
        }
        return { ...match, qty: q }
      })
      .filter((e) => e.product)
  }, [selectedQty, candidates, products])

  const totalUnits = chosenEntries.reduce((s, e) => s + e.qty, 0)
  const estWeight = Math.round(
    chosenEntries.reduce((s, e) => s + e.qty * productUnitWeightKg(e.product.id), 0),
  )

  function applySelection() {
    const nextLines: TransferLine[] = chosenEntries.map(({ product, srcBin, qty }) => {
      const prevLine = existingLines.find((l) => l.productId === product.id)
      return {
        id: prevLine?.id ?? `line-${product.id}`,
        productId: product.id,
        sku: product.sku,
        name: product.name,
        unit: product.unit,
        unitCost: product.unitCost,
        weightKg: productUnitWeightKg(product.id),
        batch: prevLine?.batch ?? 'B-2410-02',
        fromBin: srcBin === '—' ? product.bin : srcBin,
        shipped: qty,
        received: null,
      }
    })
    onConfirm(nextLines)
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} label="Add items to transfer" width={560}>
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="t-h4 text-ink">Add items</h2>
          <p className="mt-1 t-md text-ink-3">Available stock in {fromWarehouse} Warehouse</p>
        </div>
        <IconButton src={icons.close} label="Close" size={40} onClick={onClose} />
      </div>

      <div className="pt-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search by product, SKU or barcode…"
          shortcut={false}
          tone="soft"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto py-4 pr-1">
        {candidates.map(({ product, srcQty, srcBin, dstQty }) => {
          const checked = (selectedQty[product.id] ?? 0) > 0
          const disabled = srcQty <= 0
          const lowAtDest = dstQty <= Math.round(product.rop * 0.4)
          return (
            <div
              key={product.id}
              onClick={() => !disabled && toggleProduct(product.id, srcQty)}
              className={`flex items-center gap-3 rounded-2xl p-3 transition-colors ${
                disabled
                  ? 'cursor-not-allowed bg-canvas/70 opacity-65'
                  : checked
                    ? 'cursor-pointer bg-brand-subtle'
                    : 'cursor-pointer bg-canvas hover:bg-hover'
              }`}
            >
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-[4px] ${
                  checked ? 'bg-ink' : 'border-2 border-line-strong bg-transparent'
                }`}
              >
                {checked && <img src={icons.checkWhite} alt="" className="size-3.5" />}
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface">
                <img src={icons.productBox} alt="" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate t-md font-medium text-ink">{product.name}</p>
                <p className="truncate font-mono text-[12px] text-ink-3">
                  {product.sku} · {srcBin}
                </p>
                <p className={`t-sm ${lowAtDest && !disabled ? 'text-warn-text' : 'text-ink-3'}`}>
                  {disabled
                    ? `0 ${product.unit} available · Out of stock here`
                    : `${srcQty} ${product.unit} available · ${
                        lowAtDest ? `Low in ${toWarehouse} · ${dstQty}` : `${toWarehouse} has ${dstQty}`
                      }`}
                </p>
              </div>
              {checked && (
                <div className="w-[180px] shrink-0" onClick={(e) => e.stopPropagation()}>
                  <NumberStepper
                    value={selectedQty[product.id]}
                    unit={product.unit}
                    min={1}
                    max={srcQty}
                    step={2}
                    onChange={(v) => setSelectedQty((prev) => ({ ...prev, [product.id]: v }))}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex items-center gap-3 border-t border-line pt-4">
        <div className="min-w-0 flex-1">
          <p className="t-md font-medium text-ink">{chosenEntries.length} selected</p>
          <p className="t-sm text-ink-3">
            {totalUnits} units · est. {estWeight} kg
          </p>
        </div>
        <Button variant="soft" size="L" onClick={onClose}>
          Cancel
        </Button>
        <Button
 variant="accent"
 size="L"
 accentIcon={icons.plus}
 accentMotion="rotate"
 disabled={chosenEntries.length === 0}
 onClick={applySelection}
>
          Add to transfer
        </Button>
      </div>
    </Drawer>
  )
}
