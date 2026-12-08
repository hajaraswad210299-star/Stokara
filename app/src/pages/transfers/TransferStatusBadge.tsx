import { transferStatusMeta, type TransferStatus } from '../../data/transfers'
import { trIcons } from '../../lib/transferAssets'

const statusIcons: Record<TransferStatus, string> = {
  draft: trIcons.fileText,
  picking: trIcons.boxAmber,
  in_transit: trIcons.deliveryBlue,
  receiving: trIcons.importWhite,
  discrepancy: trIcons.dangerTriangle,
  completed: trIcons.checkDark,
  cancelled: trIcons.closeCircleErr,
}

export function TransferStatusBadge({
  status,
  showLabel = true,
  size = 'md',
}: {
  status: TransferStatus
  showLabel?: boolean
  size?: 'sm' | 'md'
}) {
  const meta = transferStatusMeta[status]
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full ${
          size === 'sm' ? 'size-6' : 'size-8'
        } ${meta.badgeClass}`}
      >
        <img src={statusIcons[status]} alt="" className="size-4" />
      </span>
      {showLabel && <span className="t-md text-ink">{meta.label}</span>}
    </span>
  )
}
