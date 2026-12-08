import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, IconButton } from '../../components/ui/Button'
import { NumberStepper, SelectField, TextInput, Toggle } from '../../components/ui/Form'
import { Drawer } from '../../components/ui/Overlay'
import type { WarehouseRecord, WarehouseType } from '../../data/warehouses'
import { icons } from '../../lib/assets'
import { whIcons } from '../../lib/warehouseAssets'
import { useStore } from '../../state/store'

const typeOptions: { value: WarehouseType; label: string; desc: string; icon: string }[] = [
  { value: 'Distribution center', label: 'Distribution', desc: 'Pick, pack, ship', icon: whIcons.delivery },
  { value: 'Cold storage', label: 'Cold storage', desc: 'Temperature controlled', icon: whIcons.coldSnow },
  { value: 'Cross-dock', label: 'Cross-dock', desc: 'No long-term storage', icon: whIcons.transferH },
]

const managers = ['Andi Rahman', 'Budi Santoso', 'Dewi Kartika', 'Rina Aditya', 'Hendra Wijaya', 'Claire N.']
const hoursList = ['Mon–Sat · 07:00–19:00', '24/7', 'Mon–Fri · 08:00–17:00']

export function AddWarehouseDrawer({
  open,
  onClose,
  editWarehouse = null,
}: {
  open: boolean
  onClose: () => void
  editWarehouse?: WarehouseRecord | null
}) {
  const { addWarehouse, updateWarehouse, showToast } = useStore()
  const navigate = useNavigate()
  const isEditing = Boolean(editWarehouse)

  const [type, setType] = useState<WarehouseType>(editWarehouse?.type ?? 'Distribution center')
  const [name, setName] = useState(editWarehouse?.name ?? 'Gudang Makassar')
  const [code, setCode] = useState(editWarehouse?.code ?? 'WH-MKS')
  const [address, setAddress] = useState(editWarehouse?.address ?? 'Jl. Kima Raya 12, KIMA, Makassar')
  const [manager, setManager] = useState(editWarehouse?.manager ?? 'Andi Rahman')
  const [hours, setHours] = useState(editWarehouse?.hours ?? 'Mon–Sat · 07:00–19:00')
  const [floorArea, setFloorArea] = useState(
    editWarehouse ? String(editWarehouse.floorArea) : '3,200 m²',
  )
  const [binsTotal, setBinsTotal] = useState(editWarehouse?.binsTotal ?? 240)
  const [docks, setDocks] = useState(editWarehouse?.docks ?? 3)
  const [useBins, setUseBins] = useState(editWarehouse?.useBins ?? true)
  const [allowNegative, setAllowNegative] = useState(editWarehouse?.allowNegative ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handleSave() {
    const nextErrors: Record<string, string> = {}
    if (!name.trim()) nextErrors.name = 'Warehouse name is required'
    if (!code.trim()) nextErrors.code = 'Warehouse code is required'
    if (!address.trim()) nextErrors.address = 'Address is required'
    const areaNum = Number(floorArea.replace(/[^\d]/g, ''))
    if (!areaNum || areaNum <= 0) nextErrors.floorArea = 'Enter a valid floor area'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setErrors({})

    if (editWarehouse) {
      updateWarehouse(editWarehouse.id, {
        type,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        address: address.trim(),
        manager,
        hours,
        floorArea: areaNum,
        binsTotal,
        docks,
        useBins,
        allowNegative,
      })
      showToast({ message: `${name.trim()} updated` })
      onClose()
      return
    }

    const createdId = addWarehouse({
      type,
      name: name.trim(),
      code: code.trim(),
      address: address.trim(),
      manager,
      hours,
      floorArea: areaNum,
      binsTotal,
      docks,
      useBins,
      allowNegative,
    })
    showToast({
      message: `${name.trim()} added · Ready to configure zones`,
      action: { label: 'Open zones', onClick: () => navigate(`/warehouses/${createdId}?tab=zones`) },
    })
    onClose()
    navigate(`/warehouses/${createdId}?tab=zones`)
  }

  return (
    <Drawer open={open} onClose={onClose} label={isEditing ? 'Edit warehouse' : 'Add warehouse'} width={560}>
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="t-h4 text-ink">{isEditing ? 'Edit warehouse' : 'Add warehouse'}</h2>
          <p className="mt-1 t-sm text-ink-3">
            {isEditing ? `${editWarehouse?.code} · Update details, docks & bin settings` : 'Zones and bins can be added after saving'}
          </p>
        </div>
        <IconButton src={icons.close} label="Close drawer" size={40} onClick={onClose} />
      </div>

      <div className="flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto py-5 pr-1">
        <div className="flex flex-col gap-3">
          <span className="t-lg font-medium text-ink">Type</span>
          <div className="flex flex-col gap-2">
            {typeOptions.map((opt) => {
              const active = type === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setType(opt.value)}
                  className={`flex items-start gap-3 rounded-2xl p-4 text-left transition-colors ${
                    active ? 'border-2 border-ink bg-surface' : 'border-2 border-transparent bg-canvas hover:bg-hover'
                  }`}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                      active ? 'bg-brand' : 'bg-surface'
                    }`}
                  >
                    <img src={opt.icon} alt="" className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block t-md font-medium text-ink">{opt.label}</span>
                    <span className="block t-sm text-ink-3">{opt.desc}</span>
                  </span>
                  <span
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                      active ? 'bg-ink' : 'border-2 border-line-strong bg-transparent'
                    }`}
                  >
                    {active && <span className="size-2 rounded-full bg-brand" />}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="t-lg font-medium text-ink">Details</span>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <TextInput
                label="Warehouse name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (errors.name) setErrors((err) => ({ ...err, name: '' }))
                }}
                placeholder="Gudang Makassar"
                error={errors.name}
              />
            </div>
            <div className="w-[168px] shrink-0">
              <TextInput
                label="Code"
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase())
                  if (errors.code) setErrors((err) => ({ ...err, code: '' }))
                }}
                placeholder="WH-MKS"
                helper="Used on labels and documents"
                error={errors.code}
              />
            </div>
          </div>

          <TextInput
            label="Address"
            required
            leadingIcon={whIcons.mapPoint}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value)
              if (errors.address) setErrors((err) => ({ ...err, address: '' }))
            }}
            placeholder="Street, industrial estate, city"
            error={errors.address}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Manager"
              required
              leadingIcon={whIcons.userIcon}
              value={manager}
              options={managers}
              onChange={setManager}
            />
            <SelectField
              label="Operating hours"
              required
              leadingIcon={whIcons.clockCircle}
              value={hours}
              options={hoursList}
              onChange={setHours}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="t-lg font-medium text-ink">Capacity</span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)]">
            <TextInput
              label="Floor area"
              required
              leadingIcon={whIcons.ruler}
              value={floorArea}
              onChange={(e) => setFloorArea(e.target.value)}
              error={errors.floorArea}
            />
            <NumberStepper
              label="Pallet positions"
              value={binsTotal}
              unit="bins"
              min={16}
              max={2000}
              step={20}
              onChange={setBinsTotal}
            />
            <NumberStepper
              label="Docks"
              value={docks}
              unit="docks"
              min={1}
              max={24}
              step={1}
              onChange={setDocks}
            />
          </div>
          <Toggle
            label="Use bin locations"
            description="Track stock per bin (recommended for racking)"
            checked={useBins}
            onChange={setUseBins}
          />
          <Toggle
            label="Allow negative stock"
            description="Not recommended — picks can exceed on-hand"
            checked={allowNegative}
            onChange={setAllowNegative}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line pt-4">
        <Button variant="soft" size="L" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="accent" size="L" className="flex-1" accentIcon={icons.arrowRight} onClick={handleSave}>
          {isEditing ? 'Save changes' : 'Save & add zones'}
        </Button>
      </div>
    </Drawer>
  )
}
