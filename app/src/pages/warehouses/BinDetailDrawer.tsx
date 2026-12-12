import { useNavigate } from 'react-router-dom'
import { Button, IconButton } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Overlay'
import { SegmentedBar } from '../../components/ui/Stock'
import type { WarehouseBin } from '../../data/warehouses'
import { icons } from '../../lib/assets'
import { whIcons } from '../../lib/warehouseAssets'
import { useStore } from '../../state/store'
import { rd } from '../../lib/dates'

export function BinDetailDrawer({
  open,
  onClose,
  warehouseId,
  warehouseName,
  warehouseShortName,
  zoneId,
  zoneName,
  bin,
}: {
  open: boolean
  onClose: () => void
  warehouseId: string
  warehouseName: string
  warehouseShortName: string
  zoneId: string
  zoneName: string
  bin: WarehouseBin | null
}) {
  const navigate = useNavigate()
  const { toggleBinHold, showToast } = useStore()

  if (!bin) return null

  const wtPct = Math.min(100, Math.round((bin.weightUsed / bin.weightMax) * 100))
  const rackKind = zoneName.includes('Zone B') ? 'Bulk floor' : zoneName.includes('Zone D') ? 'Cold storage' : 'Racking'
  const statusChip = bin.state === 'hold' ? 'On hold' : 'Pick face'

  return (
    <Drawer open={open} onClose={onClose} label={`Bin ${bin.code}`} width={520}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="t-h4 text-ink tabular">Bin {bin.code}</h2>
          <p className="mt-1 t-sm text-ink-3">
            {warehouseName} · {zoneName} · {bin.level}
          </p>
        </div>
        <IconButton src={icons.close} label="Close bin detail" size={40} onClick={onClose} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {[
          rackKind,
          `Max ${bin.volumeMax} m³`,
          `Max ${bin.weightMax.toLocaleString('en-US')} kg`,
          statusChip,
        ].map((chip) => (
          <span
            key={chip}
            className="rounded-full bg-canvas px-3 py-1 t-sm font-medium text-ink-2"
          >
            {chip}
          </span>
        ))}
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto py-5 pr-1">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2 rounded-2xl bg-canvas p-4">
            <span className="t-sm text-ink-3">Volume</span>
            <p className="flex items-baseline gap-1.5 tabular">
              <span className="t-h3 font-light text-ink">{bin.volumeUsed}</span>
              <span className="t-sm text-ink-3">of {bin.volumeMax} m³</span>
            </p>
            <SegmentedBar
              pct={bin.pct}
              segments={40}
              heightClass="h-4"
              tone={bin.state === 'hold' ? 'muted' : bin.pct >= 95 ? 'err' : 'ok'}
            />
          </div>
          <div className="flex flex-col gap-2 rounded-2xl bg-canvas p-4">
            <span className="t-sm text-ink-3">Weight</span>
            <p className="flex items-baseline gap-1.5 tabular">
              <span className="t-h3 font-light text-ink">{bin.weightUsed}</span>
              <span className="t-sm text-ink-3">of {bin.weightMax.toLocaleString('en-US')} kg</span>
            </p>
            <SegmentedBar
              pct={wtPct}
              segments={40}
              heightClass="h-4"
              tone={bin.state === 'hold' ? 'muted' : 'ok'}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="t-lg font-medium text-ink">
            {bin.skus.length === 0 ? 'No SKUs stored in this bin' : `Contents · ${bin.skus.length} SKUs`}
          </span>
          {bin.skus.length === 0 ? (
            <div className="rounded-2xl bg-canvas p-4 t-sm text-ink-3">
              {bin.state === 'hold'
                ? 'Bin is currently on hold for cycle inspection. Release hold before putting away new stock.'
                : 'Available for put-away from staging or incoming transfers.'}
            </div>
          ) : (
            bin.skus.map((item) => (
              <button
                key={`${item.productId}-${item.sku}`}
                type="button"
                onClick={() => {
                  onClose()
                  navigate(`/inventory/${item.productId}`)
                }}
                className="flex items-center gap-3 rounded-2xl bg-canvas p-3 text-left transition-colors hover:bg-hover"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface">
                  <img src={whIcons.box} alt="" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate t-md font-medium text-ink">{item.name}</span>
                  <span className="block font-mono text-[12px] text-ink-3">{item.sku}</span>
                  <span className="block t-sm text-ink-3">
                    {item.batch}
                    {item.expiry && item.expiry !== '—' ? ` · exp ${item.expiry}` : ''}
                  </span>
                </span>
                <span className="shrink-0 t-md font-medium text-ink tabular">
                  {item.qty} {item.unit}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex flex-col gap-3">
          <span className="t-lg font-medium text-ink">Recent activity</span>
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-info-bg">
              <img src={whIcons.arrowLeftDown} alt="" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="t-md font-medium text-ink">TR-0182 put away</p>
              <p className="t-sm text-ink-3">{rd(0)}, 10:12 · Budi S.</p>
            </div>
            <span className="t-md font-medium text-ok-text tabular">+24</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-err-bg">
              <img src={whIcons.exportIcon} alt="" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="t-md font-medium text-ink">SO-2215 picked</p>
              <p className="t-sm text-ink-3">{rd(-1)}, 15:40 · Rina A.</p>
            </div>
            <span className="t-md font-medium text-ink tabular">−48</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas">
              <img src={whIcons.pen} alt="" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="t-md font-medium text-ink">Cycle count</p>
              <p className="t-sm text-ink-3">{rd(-4)}, 08:05 · Dewi K.</p>
            </div>
            <span className="t-md font-medium text-ink-2 tabular">0</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <IconButton
          src={whIcons.printer}
          label={`Print label for Bin ${bin.code}`}
          size={40}
          className="bg-canvas p-3 hover:bg-hover"
          onClick={() => showToast({ message: `Bin label ${bin.code}.pdf sent to printer` })}
        />
        <Button
 variant="soft"
 size="L"
 className="flex-1"
 onClick={() => {
            toggleBinHold(warehouseId, zoneId, bin.code)
            showToast({
              message: bin.state === 'hold' ? `Bin ${bin.code} released from hold` : `Bin ${bin.code} put on hold`,
            })
          }}
        >
          {bin.state === 'hold' ? 'Release hold' : 'Put on hold'}
        </Button>
        <Button
 variant="accent"
 size="L"
 className="flex-1"
 accentIcon={whIcons.transferH}
 onClick={() => {
            onClose()
            navigate(`/transfers/new?from=${encodeURIComponent(warehouseShortName)}`)
          }}
        >
          Move items
        </Button>
      </div>
    </Drawer>
  )
}
