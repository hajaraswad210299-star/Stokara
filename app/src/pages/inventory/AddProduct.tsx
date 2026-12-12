import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useBlocker, useNavigate, useSearchParams } from 'react-router-dom'
import { HeaderAction, PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/Feedback'
import {
  Chip,
  Dropzone,
  Field,
  NumberStepper,
  OptionCard,
  SelectField,
  TextArea,
  TextInput,
  Toggle,
} from '../../components/ui/Form'
import { FormActionBar } from '../../components/ui/FormActionBar'
import { Steps, type StepItem } from '../../components/ui/Steps'
import { Cell, HeaderCell } from '../../components/ui/Table'
import { Tag } from '../../components/ui/Tag'
import {
  categories,
  formatIdr,
  supplierDirectory,
  taxes,
  units,
  warehouseNames,
  type BinSlot,
  type CategoryKey,
  type WarehouseName,
} from '../../data/inventory'
import { icons } from '../../lib/assets'
import { fmt } from '../../lib/format'
import { invIcons } from '../../lib/inventoryAssets'
import { easeSoft, spring, springSoft } from '../../lib/motion'
import { useStore } from '../../state/store'
import { DiscardModal } from './DiscardModal'
import { SelectBinDrawer } from './SelectBinDrawer'

type LocRow = {
  id: string
  warehouse: WarehouseName
  zone: BinSlot['zone']
  bin: string
  qty: number
}

type VariantOption = {
  id: string
  name: string
  values: string[]
}

type DraftVariantRow = {
  id: string
  name: string
  sku: string
  barcode: string
  unitCost: number
  qty: number
}

type WizardState = {
  productType: 'stock' | 'non_stock' | 'kit'
  name: string
  sku: string
  barcode: string
  category: string
  unit: string
  description: string
  imageUrl: string

  unitCost: number
  sellingPrice: number
  tax: string
  defaultSupplierId: string
  leadTime: number
  moq: number
  supplierSku: string
  autoSuggestPo: boolean
  altSupplierIds: string[]

  minLevel: number
  rop: number
  maxLevel: number
  trackBatches: boolean
  trackSerials: boolean
  locations: LocRow[]

  hasVariants: boolean
  options: VariantOption[]
  variants: DraftVariantRow[]

  dirty: boolean
}

const STEPS_META = [
  { id: 1, title: 'Basic info', description: 'Type, name, identifiers' },
  { id: 2, title: 'Pricing & supplier', description: 'Cost, price, supplier' },
  { id: 3, title: 'Stock & locations', description: 'Rules and initial stock' },
  { id: 4, title: 'Variants', description: 'Options and SKUs' },
  { id: 5, title: 'Review', description: 'Check and publish' },
] as const

function makeVariants(
  options: VariantOption[],
  baseSku: string,
  baseBarcode: string,
  unitCost: number,
  prev: DraftVariantRow[],
): DraftVariantRow[] {
  const valid = options.filter((o) => o.values.length > 0)
  if (valid.length === 0) return []
  const combos = valid.reduce<string[][]>(
    (acc, opt) => acc.flatMap((prefix) => opt.values.map((v) => [...prefix, v])),
    [[]],
  )
  const stem = (baseSku || 'SKU-NEW-001').replace(/-\d+$/, '')
  const bcStem = (baseBarcode || '89912345680').slice(0, 10)
  return combos.map((parts, idx) => {
    const label = parts.join(' · ')
    const existing = prev.find((p) => p.name === label)
    if (existing) return existing
    return {
      id: `var-${idx + 1}`,
      name: label,
      sku: `${stem}-${String(idx + 11).padStart(3, '0')}`,
      barcode: `${bcStem}${String(801 + idx).padStart(3, '0')}`,
      unitCost: unitCost || 42500,
      qty: 18,
    }
  })
}

const initialState: WizardState = {
  productType: 'stock',
  name: '',
  sku: '',
  barcode: '',
  category: '',
  unit: 'roll',
  description: '',
  imageUrl: '',

  unitCost: 0,
  sellingPrice: 0,
  tax: 'VAT 11%',
  defaultSupplierId: '',
  leadTime: 5,
  moq: 24,
  supplierSku: '',
  autoSuggestPo: true,
  altSupplierIds: ['s2'],

  minLevel: 50,
  rop: 120,
  maxLevel: 500,
  trackBatches: true,
  trackSerials: false,
  locations: [
    { id: 'loc-1', warehouse: 'Surabaya', zone: 'Zone B', bin: 'B-04', qty: 48 },
    { id: 'loc-2', warehouse: 'Semarang', zone: 'Zone A', bin: 'A-12', qty: 24 },
  ],

  hasVariants: false,
  options: [
    { id: 'opt-1', name: 'Width', values: ['300 mm', '500 mm'] },
    { id: 'opt-2', name: 'Thickness', values: ['17 µm', '23 µm'] },
  ],
  variants: makeVariants(
    [
      { id: 'opt-1', name: 'Width', values: ['300 mm', '500 mm'] },
      { id: 'opt-2', name: 'Thickness', values: ['17 µm', '23 µm'] },
    ],
    'SKU-SF-500-014',
    '8991234568',
    42500,
    [],
  ),
  dirty: false,
}

type Action =
  | { type: 'patch'; patch: Partial<WizardState>; markDirty?: boolean }
  | { type: 'loadSample' }
  | { type: 'reset'; state: WizardState }

function reducer(state: WizardState, action: Action): WizardState {
  if (action.type === 'reset') return action.state
  if (action.type === 'loadSample') {
    const sku = 'SKU-SF-500-028'
    const barcode = '8991234568901'
    return {
      ...state,
      productType: 'stock',
      name: 'Stretch Film 500mm UV',
      sku,
      barcode,
      category: 'Packaging',
      unit: 'roll',
      description: 'UV-stabilized industrial pallet wrap for outdoor yard storage.',
      imageUrl: invIcons.apSampleProduct,
      unitCost: 42500,
      sellingPrice: 55000,
      defaultSupplierId: 's1',
      supplierSku: 'SL-SF-500UV',
      hasVariants: true,
      variants: makeVariants(state.options, sku, barcode, 42500, []),
      dirty: true,
    }
  }
  return {
    ...state,
    ...action.patch,
    dirty: action.markDirty === false ? state.dirty : true,
  }
}

export function AddProduct() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { products, addProduct, showToast } = useStore()

  const editId = params.get('edit')
  const editingProduct = useMemo(
    () => (editId ? products.find((p) => p.id === editId) : undefined),
    [editId, products],
  )

  const stepParam = Number(params.get('step') || '1')
  const step = stepParam >= 1 && stepParam <= 5 ? stepParam : 1

  const [state, dispatch] = useReducer(reducer, initialState)
  const [direction, setDirection] = useState(1)
  const [maxVisited, setMaxVisited] = useState(editId ? 5 : 1)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [stepBanner, setStepBanner] = useState<{ title: string; detail: string } | null>(null)
  const [shakeTick, setShakeTick] = useState(0)
  const [autosaveText, setAutosaveText] = useState('Not saved yet')
  const [publishing, setPublishing] = useState(false)
  const [previewPulse, setPreviewPulse] = useState(false)
  const [binPickerRowId, setBinPickerRowId] = useState<string | null>(null)
  const [optionInputs, setOptionInputs] = useState<Record<string, string>>({})
  const [altPickerOpen, setAltPickerOpen] = useState(false)
  const [bulkEditing, setBulkEditing] = useState(false)
  const [bulkCost, setBulkCost] = useState('42500')
  const [discardOpen, setDiscardOpen] = useState(false)

  const allowExitRef = useRef(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const categoryRef = useRef<HTMLButtonElement>(null)
  const barcodeRef = useRef<HTMLInputElement>(null)
  const costRef = useRef<HTMLInputElement>(null)
  const supplierRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!editingProduct) return
    dispatch({
      type: 'reset',
      state: {
        productType: editingProduct.productType,
        name: editingProduct.name,
        sku: editingProduct.sku,
        barcode: editingProduct.barcode,
        category: editingProduct.category,
        unit: editingProduct.unit,
        description: editingProduct.description,
        imageUrl: editingProduct.image ?? '',
        unitCost: editingProduct.unitCost,
        sellingPrice: editingProduct.sellingPrice,
        tax: editingProduct.tax,
        defaultSupplierId: editingProduct.suppliers.find((s) => s.preferred)?.id ?? 's1',
        leadTime: editingProduct.suppliers[0]?.leadTime ?? 5,
        moq: editingProduct.suppliers[0]?.moq ?? 24,
        supplierSku: editingProduct.suppliers[0]?.sku ?? '',
        autoSuggestPo: editingProduct.autoSuggestPo ?? true,
        altSupplierIds: editingProduct.suppliers.filter((s) => !s.preferred).map((s) => s.id),
        minLevel: editingProduct.minQty,
        rop: editingProduct.rop,
        maxLevel: editingProduct.max,
        trackBatches: true,
        trackSerials: false,
        locations: editingProduct.locations.map((l) => ({
          id: l.id,
          warehouse: l.warehouse,
          zone: (l.zone as BinSlot['zone']) || 'Zone A',
          bin: l.bin,
          qty: l.qty,
        })),
        hasVariants: editingProduct.variants.length > 0,
        options: editingProduct.variantOptions?.map((o, i) => ({ id: `opt-${i + 1}`, name: o.name, values: o.values })) ?? initialState.options,
        variants: editingProduct.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          barcode: v.barcode,
          unitCost: v.unitCost,
          qty: v.onHand,
        })),
        dirty: false,
      },
    })
  }, [editingProduct])

  // Only guard real exits from the wizard: step changes rewrite ?step= on the same path and must pass through.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      state.dirty && !allowExitRef.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!state.dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowExitRef.current) return
      e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [state.dirty])
  const showDiscardModal = discardOpen || blocker.state === 'blocked'

  const goStep = (next: number) => {
    setDirection(next >= step ? 1 : -1)
    setMaxVisited((m) => Math.max(m, next))
    setErrors({})
    setStepBanner(null)
    const nextParams = new URLSearchParams(params)
    nextParams.set('step', String(next))
    setParams(nextParams, { replace: true })
  }

  const validateStep = (s: number): { ok: boolean; errs: Record<string, string>; banner?: { title: string; detail: string } } => {
    const errs: Record<string, string> = {}
    if (s === 1) {
      if (!state.name.trim()) errs.name = 'Enter a product name'
      if (!state.category) errs.category = 'Choose a category'
      if (!state.unit) errs.unit = 'Choose a unit of measure'
      if (!state.barcode.trim() && !state.sku.trim()) errs.barcode = 'Add a barcode or SKU'
      if (Object.keys(errs).length) {
        return {
          ok: false,
          errs,
          banner: {
            title: `${Object.keys(errs).length} field${Object.keys(errs).length > 1 ? 's' : ''} need attention`,
            detail: 'Fix the highlighted fields to continue.',
          },
        }
      }
    }
    if (s === 2) {
      if (!(state.unitCost > 0)) errs.unitCost = 'Enter a unit cost greater than 0'
      if (!state.defaultSupplierId) errs.defaultSupplierId = 'Choose a default supplier'
      if (Object.keys(errs).length) {
        return {
          ok: false,
          errs,
          banner: {
            title: `${Object.keys(errs).length} field${Object.keys(errs).length > 1 ? 's' : ''} need attention`,
            detail: 'Add a unit cost and choose a default supplier to continue.',
          },
        }
      }
    }
    if (s === 3) {
      if (state.maxLevel <= state.rop) errs.maxLevel = `Must be above reorder point (${state.rop})`
      state.locations.forEach((loc) => {
        if (!loc.bin.trim()) errs[`bin-${loc.id}`] = 'Select a bin'
      })
      if (Object.keys(errs).length) {
        return {
          ok: false,
          errs,
          banner: {
            title: `${Object.keys(errs).length} field${Object.keys(errs).length > 1 ? 's' : ''} need attention`,
            detail: 'Max level must be above the reorder point, and every location needs a bin.',
          },
        }
      }
    }
    if (s === 4 && state.hasVariants) {
      const existingBarcodes = new Set(
        products.filter((p) => p.id !== editId).map((p) => p.barcode),
      )
      const seen = new Set<string>()
      state.variants.forEach((v) => {
        if (!v.barcode.trim()) errs[`vbc-${v.id}`] = 'Missing barcode'
        else if (existingBarcodes.has(v.barcode.trim()) || seen.has(v.barcode.trim())) {
          errs[`vbc-${v.id}`] = `Barcode ${v.barcode} is already in use`
        }
        seen.add(v.barcode.trim())
      })
      if (Object.keys(errs).length) {
        const firstErr = Object.values(errs)[0]
        return {
          ok: false,
          errs,
          banner: {
            title: `${Object.keys(errs).length} variant${Object.keys(errs).length > 1 ? 's' : ''} need attention`,
            detail: `${firstErr}. Each variant needs a unique barcode.`,
          },
        }
      }
    }
    return { ok: true, errs: {} }
  }

  const handleContinue = () => {
    const res = validateStep(step)
    if (!res.ok) {
      setErrors(res.errs)
      setStepBanner(res.banner ?? null)
      setShakeTick((t) => t + 1)
      if (res.errs.name) nameRef.current?.focus()
      else if (res.errs.category) categoryRef.current?.focus()
      else if (res.errs.barcode) barcodeRef.current?.focus()
      else if (res.errs.unitCost) costRef.current?.focus()
      else if (res.errs.defaultSupplierId) supplierRef.current?.focus()
      return
    }
    if (step < 5) goStep(step + 1)
    else handlePublish()
  }

  const buildCatalogPayload = (status: 'active' | 'draft') => {
    const finalName = state.name.trim() || 'Untitled draft product'
    const finalSku =
      state.sku.trim() ||
      `SKU-${finalName
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase() || 'NEW'}-${Math.floor(100 + Math.random() * 899)}`
    const finalBarcode = state.barcode.trim() || `899${Math.floor(1000000000 + Math.random() * 8999999999)}`
    const totalLocQty = state.locations.reduce((s, l) => s + l.qty, 0)
    const totalVarQty = state.hasVariants ? state.variants.reduce((s, v) => s + v.qty, 0) : 0
    const onHand = state.hasVariants && state.variants.length > 0 ? totalVarQty : totalLocQty
    const primaryLoc = state.locations[0] ?? {
      id: 'loc-1',
      warehouse: 'Surabaya' as WarehouseName,
      zone: 'Zone A' as BinSlot['zone'],
      bin: 'A-01',
      qty: onHand,
    }
    const defSup = supplierDirectory.find((s) => s.id === state.defaultSupplierId) ?? supplierDirectory[0]

    return {
      id: editId ?? undefined,
      name: finalName,
      sku: finalSku,
      barcode: finalBarcode,
      warehouse: primaryLoc.warehouse,
      zone: primaryLoc.zone,
      bin: primaryLoc.bin,
      unit: state.unit || 'roll',
      onHand,
      max: state.maxLevel,
      rop: state.rop,
      suggest: onHand <= state.rop ? Math.max(state.moq, state.maxLevel - onHand) : 0,
      category: (state.category || 'Packaging') as CategoryKey,
      productType: state.productType,
      status,
      description: state.description || `${finalName} created from product wizard.`,
      minQty: state.minLevel,
      reserved: 0,
      incoming: 0,
      unitCost: state.unitCost || 42500,
      sellingPrice: state.sellingPrice || Math.round((state.unitCost || 42500) * 1.28),
      tax: state.tax,
      dimensions: '500 mm × 300 m',
      tracking: state.trackBatches ? 'Batches & expiry' : state.trackSerials ? 'Serial numbers' : 'Standard',
      image: state.imageUrl || undefined,
      images: state.imageUrl ? [state.imageUrl] : [],
      locations: state.locations.map((l) => ({
        id: l.id,
        warehouse: l.warehouse,
        zone: l.zone,
        bin: l.bin || 'A-01',
        batch: 'BATCH-2026-01',
        expiry: '2027-12-31',
        qty: l.qty,
        max: Math.max(50, Math.round(state.maxLevel * 0.5)),
        reserved: 0,
      })),
      variants: state.hasVariants
        ? state.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku,
            barcode: v.barcode,
            unitCost: v.unitCost,
            onHand: v.qty,
            max: Math.max(60, Math.round(state.maxLevel / Math.max(1, state.variants.length))),
            rop: Math.round(state.rop / Math.max(1, state.variants.length)),
          }))
        : [],
      variantOptions: state.hasVariants ? state.options.map((o) => ({ name: o.name, values: o.values })) : undefined,
      suppliers: [
        {
          id: defSup.id,
          name: defSup.name,
          initials: defSup.initials,
          sku: state.supplierSku || `SUP-${finalSku.replace('SKU-', '')}`,
          unitCost: state.unitCost || 42500,
          leadTime: state.leadTime,
          moq: state.moq,
          lastPo: 'Not ordered yet',
          preferred: true,
        },
        ...state.altSupplierIds
          .filter((id) => id !== defSup.id)
          .map((id) => {
            const alt = supplierDirectory.find((s) => s.id === id)
            return {
              id,
              name: alt?.name ?? 'Alternate supplier',
              initials: alt?.initials ?? 'AS',
              sku: `ALT-${finalSku.replace('SKU-', '')}`,
              unitCost: Math.round((state.unitCost || 42500) * 1.05),
              leadTime: (alt?.leadTime ?? 6) + 1,
              moq: alt?.moq ?? 24,
              lastPo: 'Not ordered yet',
              preferred: false,
            }
          }),
      ],
      autoSuggestPo: state.autoSuggestPo,
    }
  }

  const handleSaveDraft = (leaveAfter = false) => {
    if (!state.name.trim()) {
      if (blocker.state === 'blocked') blocker.reset()
      setDiscardOpen(false)
      if (step !== 1) goStep(1)
      setErrors((e) => ({ ...e, name: 'Enter a product name to save a draft' }))
      setStepBanner({ title: 'Name your draft first', detail: 'A product name is required before the draft can be saved.' })
      setShakeTick((t) => t + 1)
      window.setTimeout(() => nameRef.current?.focus(), 50)
      return
    }
    const id = addProduct(buildCatalogPayload('draft'))
    dispatch({ type: 'patch', patch: {}, markDirty: false })
    setAutosaveText('Draft saved just now')
    showToast({
      message: `Saved “${state.name.trim() || 'Untitled draft'}” as draft`,
      action: { label: 'Inventory', onClick: () => navigate('/inventory?tab=drafts') },
    })
    if (leaveAfter) {
      allowExitRef.current = true
      if (blocker.state === 'blocked') blocker.proceed()
      else navigate(`/inventory?tab=drafts&draft=${id}`)
    }
  }

  const handlePublish = () => {
    if (publishing) return
    setPublishing(true)
    window.setTimeout(() => {
      const payload = buildCatalogPayload('active')
      const id = addProduct(payload)
      allowExitRef.current = true
      setPublishing(false)
      const vSuffix = payload.variants.length > 0 ? ` · ${payload.variants.length} variants` : ''
      showToast({
        message: `${payload.name} published${vSuffix}`,
        action: { label: 'View', onClick: () => navigate(`/inventory/${id}`) },
      })
      navigate('/inventory')
    }, 1050)
  }

  const checklist = [
    { key: 'type', label: 'Product type', done: Boolean(state.productType), err: false },
    { key: 'name', label: 'Product name', done: Boolean(state.name.trim()), err: Boolean(errors.name) },
    { key: 'cat', label: 'Category', done: Boolean(state.category), err: Boolean(errors.category) },
    { key: 'unit', label: 'Unit of measure', done: Boolean(state.unit), err: Boolean(errors.unit) },
    {
      key: 'id',
      label: 'Barcode or SKU',
      done: Boolean(state.barcode.trim() || state.sku.trim()),
      err: Boolean(errors.barcode),
    },
  ]
  const doneCount = checklist.filter((c) => c.done).length

  const marginPct =
    state.sellingPrice > 0 && state.unitCost > 0
      ? (((state.sellingPrice - state.unitCost) / state.sellingPrice) * 100).toFixed(1)
      : null

  const stepperItems: StepItem[] = STEPS_META.map((s) => {
    const hasErr = s.id === step && stepBanner !== null
    return {
      id: s.id,
      title: s.title,
      description: s.description,
      status: hasErr ? 'error' : s.id === step ? 'current' : s.id < step ? 'done' : 'upcoming',
      errorText: hasErr ? stepBanner.title : undefined,
      clickable: s.id <= maxVisited || Boolean(editId),
    }
  })

  const activeBinRow = state.locations.find((l) => l.id === binPickerRowId)

  return (
    <>
      <PageHeader
        section="Inventory"
        sectionIcon={invIcons.invSection}
        sectionTo="/inventory"
        title={editId ? 'Edit product' : 'Add product'}
        description={`New ${state.productType.replace('_', ' ')} item · ${editingProduct?.status === 'active' ? 'editing live SKU' : 'draft'}`}
        actions={
          <>
            <HeaderAction>
              <Button
 variant="ghost"

 onClick={() => {
                  if (state.dirty) setDiscardOpen(true)
                  else navigate('/inventory')
                }}
              >
                Cancel
              </Button>
            </HeaderAction>
            <HeaderAction>
              <Button
 variant="surface"
 icon={icons.eye}

 onClick={() => {
                  setPreviewPulse(true)
                  window.setTimeout(() => setPreviewPulse(false), 900)
                  showToast({ message: 'Live preview updated in the right panel' })
                }}
              >
                Preview
              </Button>
            </HeaderAction>
          </>
        }
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start xl:flex-nowrap">
        <Steps items={stepperItems} onSelect={goStep} />

        <div className="min-w-px flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{
                opacity: 1,
                x: shakeTick > 0 ? [0, -6, 6, -4, 4, 0] : 0,
              }}
              exit={{ opacity: 0, x: direction * -16, transition: { duration: 0.16 } }}
              transition={{ duration: 0.28, ease: easeSoft }}
              className="flex flex-col gap-4"
            >
              {stepBanner && (
                <AlertBanner
                  title={stepBanner.title}
                  text={stepBanner.detail}
                  onDismiss={() => setStepBanner(null)}
                />
              )}

              {step === 1 && (
                <>
                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex flex-col gap-0.5">
                        <h2 className="t-xl text-ink">Product type</h2>
                        <p className="t-sm text-ink-3">How this product is tracked</p>
                      </div>
                      {!state.name && (
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'loadSample' })
                            setErrors({})
                            setStepBanner(null)
                          }}
                          className="rounded-full bg-canvas px-3.5 py-1.5 t-sm font-medium text-ink transition-colors hover:bg-hover"
                        >
                          Prefill sample
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <OptionCard
                        icon={invIcons.apStockBox}
                        title="Stock item"
                        description="Tracked quantity per location"
                        selected={state.productType === 'stock'}
                        onSelect={() => dispatch({ type: 'patch', patch: { productType: 'stock' } })}
                      />
                      <OptionCard
                        icon={invIcons.apNonstockTag}
                        title="Non-stock"
                        description="Consumables, no quantity tracking"
                        selected={state.productType === 'non_stock'}
                        onSelect={() => dispatch({ type: 'patch', patch: { productType: 'non_stock' } })}
                      />
                      <OptionCard
                        icon={invIcons.apKitBox}
                        title="Kit / bundle"
                        description="Built from other products"
                        selected={state.productType === 'kit'}
                        onSelect={() => dispatch({ type: 'patch', patch: { productType: 'kit' } })}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Details</h2>
                      <p className="t-sm text-ink-3">Identifiers and catalog metadata</p>
                    </div>
                    <TextInput
                      ref={nameRef}
                      label="Product name"
                      required
                      placeholder="e.g. Stretch Film 500mm"
                      value={state.name}
                      error={errors.name}
                      onChange={(e) => {
                        setErrors((er) => ({ ...er, name: '' }))
                        dispatch({ type: 'patch', patch: { name: e.target.value } })
                      }}
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextInput
                        label="SKU"
                        hint="Optional · auto-generated"
                        mono
                        placeholder="SKU-SF-500-014"
                        value={state.sku}
                        onChange={(e) => dispatch({ type: 'patch', patch: { sku: e.target.value } })}
                      />
                      <TextInput
                        ref={barcodeRef}
                        label="Barcode"
                        required
                        mono
                        placeholder="8991234567890"
                        value={state.barcode}
                        error={errors.barcode}
                        onChange={(e) => {
                          setErrors((er) => ({ ...er, barcode: '' }))
                          dispatch({ type: 'patch', patch: { barcode: e.target.value } })
                        }}
                        trailing={
                          <button
                            type="button"
                            aria-label="Generate barcode"
                            onClick={() => {
                              setErrors((er) => ({ ...er, barcode: '' }))
                              dispatch({
                                type: 'patch',
                                patch: {
                                  barcode: `89912345${Math.floor(10000 + Math.random() * 89999)}`,
                                },
                              })
                            }}
                            className="flex size-8 items-center justify-center rounded-full bg-surface text-ink-2 transition-colors hover:bg-hover"
                          >
                            <img src={icons.barcode} alt="" className="size-4" />
                          </button>
                        }
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <SelectField
                        ref={categoryRef}
                        label="Category"
                        required
                        placeholder="Select category…"
                        value={state.category}
                        error={errors.category}
                        options={categories}
                        onChange={(val) => {
                          setErrors((er) => ({ ...er, category: '' }))
                          dispatch({ type: 'patch', patch: { category: val } })
                        }}
                      />
                      <SelectField
                        label="Unit of measure"
                        required
                        value={state.unit}
                        error={errors.unit}
                        options={units}
                        onChange={(val) => dispatch({ type: 'patch', patch: { unit: val } })}
                      />
                    </div>
                    <TextArea
                      label="Description"
                      hint="Optional"
                      placeholder="Short internal notes, handling rules, or storage guidance…"
                      value={state.description}
                      onChange={(e) => dispatch({ type: 'patch', patch: { description: e.target.value } })}
                    />
                  </div>

                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Images</h2>
                      <p className="t-sm text-ink-3">Product photos for picking and catalog cards</p>
                    </div>
                    <Dropzone
                      previewUrl={state.imageUrl}
                      onUpload={() => dispatch({ type: 'patch', patch: { imageUrl: invIcons.apSampleProduct } })}
                      onClear={() => dispatch({ type: 'patch', patch: { imageUrl: '' } })}
                    />
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Pricing</h2>
                      <p className="t-sm text-ink-3">Cost basis and default selling price</p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextInput
                        ref={costRef}
                        label="Unit cost"
                        required
                        type="number"
                        placeholder="42500"
                        value={state.unitCost || ''}
                        error={errors.unitCost}
                        onChange={(e) => {
                          setErrors((er) => ({ ...er, unitCost: '' }))
                          dispatch({ type: 'patch', patch: { unitCost: Number(e.target.value) || 0 } })
                        }}
                        trailing={<span className="t-sm text-ink-3">IDR</span>}
                      />
                      <TextInput
                        label="Selling price"
                        hint={marginPct ? `Margin ${marginPct}%` : 'Optional'}
                        type="number"
                        placeholder="55000"
                        value={state.sellingPrice || ''}
                        onChange={(e) => dispatch({ type: 'patch', patch: { sellingPrice: Number(e.target.value) || 0 } })}
                        trailing={<span className="t-sm text-ink-3">IDR</span>}
                      />
                    </div>
                    <SelectField
                      label="Tax"
                      required
                      value={state.tax}
                      options={taxes}
                      onChange={(val) => dispatch({ type: 'patch', patch: { tax: val } })}
                    />
                  </div>

                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Default supplier</h2>
                      <p className="t-sm text-ink-3">Used when generating purchase orders</p>
                    </div>
                    <SelectField
                      ref={supplierRef}
                      label="Default supplier"
                      required
                      placeholder="Select supplier…"
                      value={state.defaultSupplierId}
                      error={errors.defaultSupplierId}
                      options={supplierDirectory.map((s) => ({
                        value: s.id,
                        label: s.name,
                        helper: `${s.leadTime}d lead · MOQ ${s.moq}`,
                      }))}
                      onChange={(id) => {
                        setErrors((er) => ({ ...er, defaultSupplierId: '' }))
                        const sup = supplierDirectory.find((s) => s.id === id)
                        dispatch({
                          type: 'patch',
                          patch: {
                            defaultSupplierId: id,
                            leadTime: sup?.leadTime ?? state.leadTime,
                            moq: sup?.moq ?? state.moq,
                          },
                        })
                      }}
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <NumberStepper
                        label="Lead time"
                        value={state.leadTime}
                        unit="days"
                        min={1}
                        onChange={(leadTime) => dispatch({ type: 'patch', patch: { leadTime } })}
                      />
                      <NumberStepper
                        label="Minimum order qty"
                        value={state.moq}
                        unit={state.unit || 'units'}
                        min={1}
                        onChange={(moq) => dispatch({ type: 'patch', patch: { moq } })}
                      />
                    </div>
                    <TextInput
                      label="Supplier SKU"
                      hint="Optional"
                      mono
                      placeholder="SL-SF-500"
                      value={state.supplierSku}
                      onChange={(e) => dispatch({ type: 'patch', patch: { supplierSku: e.target.value } })}
                    />
                    <Toggle
                      label="Auto-suggest PO at reorder point"
                      description="Queue a purchase order suggestion as soon as available falls below ROP"
                      checked={state.autoSuggestPo}
                      onChange={(autoSuggestPo) => dispatch({ type: 'patch', patch: { autoSuggestPo } })}
                    />
                  </div>

                  <div className="flex flex-col gap-4 rounded-3xl bg-surface p-6">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <h2 className="t-xl text-ink">Alternate suppliers</h2>
                        <p className="t-sm text-ink-3">Backup vendors if primary lead time slips</p>
                      </div>
                      <Button variant="soft" icon={icons.plus} onClick={() => setAltPickerOpen((o) => !o)}>
                        Add supplier
                      </Button>
                    </div>
                    {altPickerOpen && (
                      <div className="flex flex-wrap gap-2 rounded-2xl bg-canvas p-3">
                        {supplierDirectory
                          .filter((s) => s.id !== state.defaultSupplierId && !state.altSupplierIds.includes(s.id))
                          .map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                dispatch({ type: 'patch', patch: { altSupplierIds: [...state.altSupplierIds, s.id] } })
                                setAltPickerOpen(false)
                              }}
                              className="rounded-full bg-surface px-3.5 py-1.5 t-sm font-medium text-ink shadow-xs hover:bg-hover"
                            >
                              + {s.name}
                            </button>
                          ))}
                      </div>
                    )}
                    <div className="flex flex-col gap-2">
                      {state.altSupplierIds.map((id) => {
                        const sup = supplierDirectory.find((s) => s.id === id)
                        if (!sup) return null
                        return (
                          <div key={id} className="flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3">
                            <span className="flex size-10 items-center justify-center rounded-full bg-surface t-sm font-medium text-ink">
                              {sup.initials}
                            </span>
                            <div className="flex min-w-px flex-1 flex-col">
                              <span className="t-md font-medium text-ink">{sup.name}</span>
                              <span className="t-sm text-ink-3">
                                {sup.leadTime + 1} days lead · MOQ {sup.moq} {state.unit}s
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${sup.name}`}
                              onClick={() =>
                                dispatch({
                                  type: 'patch',
                                  patch: { altSupplierIds: state.altSupplierIds.filter((x) => x !== id) },
                                })
                              }
                              className="size-10 rounded-full transition-opacity hover:opacity-80"
                            >
                              <img src={invIcons.apTrash} alt="" className="size-10" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Stock rules</h2>
                      <p className="t-sm text-ink-3">Drives low-stock alerts and reorder suggestions</p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <NumberStepper
                        label="Min level"
                        value={state.minLevel}
                        min={0}
                        onChange={(minLevel) => dispatch({ type: 'patch', patch: { minLevel } })}
                      />
                      <NumberStepper
                        label="Reorder point"
                        value={state.rop}
                        min={0}
                        onChange={(rop) => dispatch({ type: 'patch', patch: { rop } })}
                      />
                      <NumberStepper
                        label="Max level"
                        value={state.maxLevel}
                        min={1}
                        error={errors.maxLevel}
                        onChange={(maxLevel) => {
                          setErrors((er) => ({ ...er, maxLevel: '' }))
                          dispatch({ type: 'patch', patch: { maxLevel } })
                        }}
                      />
                    </div>
                    <Toggle
                      label="Track batches & expiry"
                      description="Require batch number and expiry date on receiving"
                      checked={state.trackBatches}
                      onChange={(trackBatches) => dispatch({ type: 'patch', patch: { trackBatches } })}
                    />
                    <Toggle
                      label="Track serial numbers"
                      description="One serial per unit — for equipment and spare parts"
                      checked={state.trackSerials}
                      onChange={(trackSerials) => dispatch({ type: 'patch', patch: { trackSerials } })}
                    />
                  </div>

                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <h2 className="t-xl text-ink">Initial stock</h2>
                        <p className="t-sm text-ink-3">Assign warehouse bins and opening quantities</p>
                      </div>
                      <Button
 variant="soft"
 icon={icons.plus}
 onClick={() =>
                          dispatch({
                            type: 'patch',
                            patch: {
                              locations: [
                                ...state.locations,
                                {
                                  id: `loc-${Date.now()}`,
                                  warehouse: warehouseNames[state.locations.length % warehouseNames.length],
                                  zone: 'Zone A',
                                  bin: '',
                                  qty: 12,
                                },
                              ],
                            },
                          })
                        }
                      >
                        Add location
                      </Button>
                    </div>

                    <div className="flex flex-col gap-4">
                      {state.locations.map((loc) => (
                        <div key={loc.id} className="flex flex-wrap items-end gap-3 md:flex-nowrap">
                          <SelectField
                            className="w-full min-w-px flex-1 md:w-auto"
                            label="Warehouse"
                            required
                            value={loc.warehouse}
                            options={warehouseNames.map((w) => ({ value: w, label: `${w} Warehouse` }))}
                            onChange={(val) =>
                              dispatch({
                                type: 'patch',
                                patch: {
                                  locations: state.locations.map((r) =>
                                    r.id === loc.id ? { ...r, warehouse: val as WarehouseName } : r,
                                  ),
                                },
                              })
                            }
                          />
                          <div className="min-w-0 flex-1 md:w-[210px] md:flex-none md:shrink-0">
                            <Field label="Bin location" required error={errors[`bin-${loc.id}`]}>
                              <button
                                type="button"
                                onClick={() => setBinPickerRowId(loc.id)}
                                className={`flex min-h-12 w-full items-center gap-2 rounded-2xl px-4 py-3 text-left transition-all ${
                                  errors[`bin-${loc.id}`]
                                    ? 'bg-err-bg ring-2 ring-err'
                                    : 'bg-canvas hover:bg-hover'
                                }`}
                              >
                                <img src={invIcons.apMapPoint} alt="" className="size-4 shrink-0" />
                                <span className={`min-w-px flex-1 truncate t-md ${loc.bin ? 'text-ink' : 'text-ink-3'}`}>
                                  {loc.bin ? `${loc.zone} · ${loc.bin}` : 'Pick bin…'}
                                </span>
                                <img src={icons.chevronDown} alt="" className="size-4 shrink-0" />
                              </button>
                            </Field>
                          </div>
                          <div className="min-w-0 flex-1 md:w-[180px] md:flex-none md:shrink-0">
                            <NumberStepper
                              label="Quantity"
                              value={loc.qty}
                              unit={state.unit}
                              min={0}
                              onChange={(qty) =>
                                dispatch({
                                  type: 'patch',
                                  patch: {
                                    locations: state.locations.map((r) => (r.id === loc.id ? { ...r, qty } : r)),
                                  },
                                })
                              }
                            />
                          </div>
                          <button
                            type="button"
                            aria-label="Remove location"
                            disabled={state.locations.length <= 1}
                            onClick={() =>
                              dispatch({
                                type: 'patch',
                                patch: { locations: state.locations.filter((r) => r.id !== loc.id) },
                              })
                            }
                            className="mb-1 size-10 shrink-0 rounded-full transition-opacity hover:opacity-80 disabled:opacity-35"
                          >
                            <img src={invIcons.apTrash} alt="" className="size-10" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="t-xl text-ink">Variants</h2>
                      <p className="t-sm text-ink-3">Create one SKU per combination of options</p>
                    </div>
                    <Toggle
                      label="This product has variants"
                      description="e.g. width, thickness, color"
                      checked={state.hasVariants}
                      onChange={(hasVariants) => dispatch({ type: 'patch', patch: { hasVariants } })}
                    />

                    {state.hasVariants && (
                      <div className="flex flex-col gap-4 pt-1">
                        {state.options.map((opt) => (
                          <div key={opt.id} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="sm:w-[200px] sm:shrink-0">
                              <TextInput
                                label="Option"
                                required
                                value={opt.name}
                                onChange={(e) => {
                                  const nextOpts = state.options.map((o) =>
                                    o.id === opt.id ? { ...o, name: e.target.value } : o,
                                  )
                                  dispatch({
                                    type: 'patch',
                                    patch: {
                                      options: nextOpts,
                                      variants: makeVariants(
                                        nextOpts,
                                        state.sku,
                                        state.barcode,
                                        state.unitCost,
                                        state.variants,
                                      ),
                                    },
                                  })
                                }}
                              />
                            </div>
                            <Field label="Values" className="min-w-px flex-1">
                              <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-full bg-canvas p-1.5">
                                {opt.values.map((val) => (
                                  <Chip
                                    key={val}
                                    label={val}
                                    onRemove={() => {
                                      const nextOpts = state.options.map((o) =>
                                        o.id === opt.id ? { ...o, values: o.values.filter((v) => v !== val) } : o,
                                      )
                                      dispatch({
                                        type: 'patch',
                                        patch: {
                                          options: nextOpts,
                                          variants: makeVariants(
                                            nextOpts,
                                            state.sku,
                                            state.barcode,
                                            state.unitCost,
                                            state.variants,
                                          ),
                                        },
                                      })
                                    }}
                                  />
                                ))}
                                <input
                                  type="text"
                                  placeholder="Add value…"
                                  value={optionInputs[opt.id] ?? ''}
                                  onChange={(e) =>
                                    setOptionInputs((m) => ({ ...m, [opt.id]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      const val = (optionInputs[opt.id] ?? '').trim()
                                      if (!val || opt.values.includes(val)) return
                                      const nextOpts = state.options.map((o) =>
                                        o.id === opt.id ? { ...o, values: [...o.values, val] } : o,
                                      )
                                      setOptionInputs((m) => ({ ...m, [opt.id]: '' }))
                                      dispatch({
                                        type: 'patch',
                                        patch: {
                                          options: nextOpts,
                                          variants: makeVariants(
                                            nextOpts,
                                            state.sku,
                                            state.barcode,
                                            state.unitCost,
                                            state.variants,
                                          ),
                                        },
                                      })
                                    }
                                  }}
                                  className="min-w-[90px] flex-1 bg-transparent px-2 t-md text-ink outline-none placeholder:text-ink-3"
                                />
                              </div>
                            </Field>
                            <button
                              type="button"
                              aria-label={`Remove ${opt.name}`}
                              disabled={state.options.length <= 1}
                              onClick={() => {
                                const nextOpts = state.options.filter((o) => o.id !== opt.id)
                                dispatch({
                                  type: 'patch',
                                  patch: {
                                    options: nextOpts,
                                    variants: makeVariants(
                                      nextOpts,
                                      state.sku,
                                      state.barcode,
                                      state.unitCost,
                                      state.variants,
                                    ),
                                  },
                                })
                              }}
                              className="mb-1 size-10 shrink-0 rounded-full hover:opacity-80 disabled:opacity-35"
                            >
                              <img src={invIcons.apTrash} alt="" className="size-10" />
                            </button>
                          </div>
                        ))}
                        <div>
                          <Button
 variant="ghost"
 icon={icons.plus}
 onClick={() => {
                              const nextOpts = [
                                ...state.options,
                                { id: `opt-${Date.now()}`, name: 'Color', values: ['Clear'] },
                              ]
                              dispatch({
                                type: 'patch',
                                patch: {
                                  options: nextOpts,
                                  variants: makeVariants(
                                    nextOpts,
                                    state.sku,
                                    state.barcode,
                                    state.unitCost,
                                    state.variants,
                                  ),
                                },
                              })
                            }}
                          >
                            Add option
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {state.hasVariants && (
                    <div className="flex flex-col gap-4 rounded-3xl bg-surface p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <h2 className="t-xl text-ink">{state.variants.length} variants</h2>
                          <p className="t-sm text-ink-3">Edit SKU, cost and opening stock per variant</p>
                        </div>
                        <Button
 variant="soft"
 icon={invIcons.apSlider}
 onClick={() => setBulkEditing((b) => !b)}
                        >
                          Bulk edit
                        </Button>
                      </div>

                      {bulkEditing && (
                        <div className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
                          <span className="t-md font-medium text-ink">Set all unit costs:</span>
                          <input
                            type="number"
                            value={bulkCost}
                            onChange={(e) => setBulkCost(e.target.value)}
                            className="w-36 rounded-xl bg-surface px-3 py-2 t-md text-ink outline-none ring-1 ring-line"
                          />
                          <Button
 variant="dark"
 onClick={() => {
                              const nextCost = Number(bulkCost) || 0
                              dispatch({
                                type: 'patch',
                                patch: {
                                  variants: state.variants.map((v) => ({ ...v, unitCost: nextCost })),
                                },
                              })
                              setBulkEditing(false)
                              showToast({ message: `Updated cost for ${state.variants.length} variants` })
                            }}
                          >
                            Apply to all
                          </Button>
                        </div>
                      )}

                      <div className="-mx-1 overflow-x-auto px-1">
                      <div className="flex min-w-[600px] flex-col">
                        <div className="flex items-center">
                          <HeaderCell sort={false}>Variant</HeaderCell>
                          <HeaderCell w={164} sort={false}>
                            Barcode
                          </HeaderCell>
                          <HeaderCell w={120} right sort={false}>
                            Unit cost
                          </HeaderCell>
                          <HeaderCell w={116} right sort={false}>
                            Opening qty
                          </HeaderCell>
                          <div className="h-12 w-12 shrink-0" />
                        </div>
                        {state.variants.map((v) => {
                          const bcErr = errors[`vbc-${v.id}`]
                          return (
                            <div key={v.id} className="flex items-center border-b-2 border-line-subtle">
                              <Cell>
                                <div className="flex flex-col">
                                  <span className="t-md font-medium text-ink">{v.name}</span>
                                  <span className="t-code text-ink-3">{v.sku}</span>
                                </div>
                              </Cell>
                              <Cell w={164}>
                                <input
                                  type="text"
                                  value={v.barcode}
                                  onChange={(e) => {
                                    setErrors((er) => ({ ...er, [`vbc-${v.id}`]: '' }))
                                    dispatch({
                                      type: 'patch',
                                      patch: {
                                        variants: state.variants.map((r) =>
                                          r.id === v.id ? { ...r, barcode: e.target.value } : r,
                                        ),
                                      },
                                    })
                                  }}
                                  className={`w-full rounded-xl px-2.5 py-1.5 t-code outline-none ${
                                    bcErr ? 'bg-err-bg text-err-text ring-2 ring-err' : 'bg-canvas text-ink'
                                  }`}
                                />
                              </Cell>
                              <Cell w={120} right>
                                <input
                                  type="number"
                                  value={v.unitCost}
                                  onChange={(e) =>
                                    dispatch({
                                      type: 'patch',
                                      patch: {
                                        variants: state.variants.map((r) =>
                                          r.id === v.id ? { ...r, unitCost: Number(e.target.value) || 0 } : r,
                                        ),
                                      },
                                    })
                                  }
                                  className="w-24 rounded-xl bg-canvas px-2.5 py-1.5 text-right t-md text-ink tabular outline-none"
                                />
                              </Cell>
                              <Cell w={116} right>
                                <input
                                  type="number"
                                  value={v.qty}
                                  onChange={(e) =>
                                    dispatch({
                                      type: 'patch',
                                      patch: {
                                        variants: state.variants.map((r) =>
                                          r.id === v.id ? { ...r, qty: Math.max(0, Number(e.target.value) || 0) } : r,
                                        ),
                                      },
                                    })
                                  }
                                  className="w-20 rounded-xl bg-canvas px-2.5 py-1.5 text-right t-md text-ink tabular outline-none"
                                />
                              </Cell>
                              <div className="flex h-[72px] w-12 shrink-0 items-center justify-center">
                                <button
                                  type="button"
                                  aria-label={`Remove ${v.name}`}
                                  onClick={() =>
                                    dispatch({
                                      type: 'patch',
                                      patch: { variants: state.variants.filter((r) => r.id !== v.id) },
                                    })
                                  }
                                  className="size-8 rounded-full opacity-70 hover:opacity-100"
                                >
                                  <img src={invIcons.apTrash} alt="" className="size-8" />
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {step === 5 && (
                <>
                  {[
                    {
                      s: 1,
                      title: 'Basic info',
                      rows: [
                        [
                          ['Type', state.productType === 'stock' ? 'Stock item' : state.productType === 'kit' ? 'Kit / bundle' : 'Non-stock'],
                          ['Name', state.name || '—'],
                        ],
                        [
                          ['SKU', state.sku || 'Auto-generated'],
                          ['Barcode', state.barcode || '—'],
                        ],
                        [
                          ['Category', state.category || '—'],
                          ['Unit', state.unit || '—'],
                        ],
                      ],
                    },
                    {
                      s: 2,
                      title: 'Pricing & supplier',
                      rows: [
                        [
                          ['Unit cost', formatIdr(state.unitCost)],
                          [
                            'Selling price',
                            state.sellingPrice
                              ? `${formatIdr(state.sellingPrice)}${marginPct ? ` · margin ${marginPct}%` : ''}`
                              : '—',
                          ],
                        ],
                        [
                          ['Tax', state.tax],
                          [
                            'Default supplier',
                            supplierDirectory.find((x) => x.id === state.defaultSupplierId)?.name || '—',
                          ],
                        ],
                        [
                          ['Lead time', `${state.leadTime} days`],
                          ['MOQ', `${state.moq} ${state.unit}s`],
                        ],
                      ],
                    },
                    {
                      s: 3,
                      title: 'Stock & locations',
                      rows: [
                        [
                          ['Min / ROP / Max', `${state.minLevel} / ${state.rop} / ${state.maxLevel} ${state.unit}s`],
                          [
                            'Tracking',
                            state.trackBatches ? 'Batches & expiry' : state.trackSerials ? 'Serial numbers' : 'Standard',
                          ],
                        ],
                        state.locations.slice(0, 2).map((l) => [
                          `${l.warehouse} Warehouse`,
                          `${l.zone} · Bin ${l.bin || '—'} · ${fmt(l.qty)} ${state.unit}s`,
                        ]),
                      ],
                    },
                    {
                      s: 4,
                      title: 'Variants',
                      rows: [
                        state.hasVariants
                          ? [
                              [
                                'Options',
                                state.options.map((o) => `${o.name} (${o.values.length})`).join(' · '),
                              ],
                              [
                                'Variants',
                                `${state.variants.length} SKUs · ${fmt(
                                  state.variants.reduce((acc, v) => acc + v.qty, 0),
                                )} ${state.unit}s opening stock`,
                              ],
                            ]
                          : [
                              ['Options', 'Single SKU product'],
                              [
                                'Opening stock',
                                `${fmt(state.locations.reduce((acc, l) => acc + l.qty, 0))} ${state.unit}s`,
                              ],
                            ],
                      ],
                    },
                  ].map((card) => (
                    <div key={card.s} className="flex flex-col gap-5 rounded-3xl bg-surface p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <h2 className="t-xl text-ink">{card.title}</h2>
                          <span className="t-sm text-ink-3">Step {card.s}</span>
                        </div>
                        <Button variant="soft" icon={icons.actPen} onClick={() => goStep(card.s)}>
                          Edit
                        </Button>
                      </div>
                      <div className="flex flex-col gap-3">
                        {card.rows.map((pair, idx) => (
                          <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
                            {pair.map(([k, v]) => (
                              <div key={k} className="flex flex-col gap-0.5">
                                <span className="t-sm text-ink-3">{k}</span>
                                <span className="t-md font-medium text-ink">{v}</span>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-4 xl:sticky xl:top-6 xl:w-[352px]">
          <motion.div
            animate={previewPulse ? { scale: [1, 1.02, 1] } : { scale: 1 }}
            transition={spring}
            className="flex flex-col gap-4 rounded-3xl bg-surface p-4"
          >
            <div className="flex items-center justify-between">
              <span className="t-lg font-medium text-ink">Live preview</span>
              <Tag tone="neutral">{editingProduct?.status === 'active' ? 'Live SKU' : 'Draft'}</Tag>
            </div>
            <div className="flex h-[200px] items-center justify-center overflow-hidden rounded-2xl bg-canvas">
              {state.imageUrl ? (
                <img src={state.imageUrl} alt="Product preview" className="size-full object-cover" />
              ) : (
                <img src={invIcons.apUploadGallery} alt="" className="size-8 opacity-60" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={state.name.trim() ? 'named' : 'empty'}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className={`truncate t-h5 ${state.name.trim() ? 'text-ink' : 'text-ink-3'}`}
                >
                  {state.name.trim() || 'Product name'}
                </motion.span>
              </AnimatePresence>
              <span className="t-code text-ink-3">{state.sku.trim() || 'SKU will be generated'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span
                className={`rounded-full bg-canvas px-3 py-1 t-sm font-medium ${state.category ? 'text-ink-2' : 'text-ink-3'}`}
              >
                {state.category || 'No category'}
              </span>
              <span
                className={`t-lg font-medium tabular ${state.sellingPrice > 0 || state.unitCost > 0 ? 'text-ink' : 'text-ink-3'}`}
              >
                {state.sellingPrice > 0
                  ? formatIdr(state.sellingPrice)
                  : state.unitCost > 0
                    ? formatIdr(state.unitCost)
                    : 'IDR —'}
              </span>
            </div>
          </motion.div>

          <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4">
            <span className="t-md font-medium text-ink tabular">
              Required to publish · {doneCount}/5
            </span>
            <div className="h-1 w-full overflow-hidden rounded-full bg-line">
              <motion.span
                className="block h-full rounded-full bg-inverse"
                animate={{ width: `${(doneCount / 5) * 100}%` }}
                transition={springSoft}
              />
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              {checklist.map((item) => (
                <div key={item.key} className="flex items-center gap-2">
                  <img
                    src={
                      item.done
                        ? invIcons.apChecklistCheck
                        : item.err
                          ? invIcons.apChecklistDanger
                          : invIcons.apChecklistCircle
                    }
                    alt=""
                    className="size-[18px] shrink-0"
                  />
                  <span
                    className={`t-sm transition-colors ${
                      item.err && !item.done ? 'text-err-text' : item.done ? 'text-ink' : 'text-ink-3'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <FormActionBar
        stepLabel={`Step ${step} of 5 · ${STEPS_META[step - 1].title}`}
        autosave={step === 5 && doneCount === 5 ? 'All required fields complete' : state.dirty ? 'Unsaved draft changes' : autosaveText}
        actions={
          <>
            {step > 1 && (
              <Button variant="ghost" icon={invIcons.apArrowLeft} onClick={() => goStep(step - 1)} aria-label="Back" className="max-sm:px-3">
                <span className="max-sm:hidden">Back</span>
              </Button>
            )}
            <Button variant="soft" onClick={() => handleSaveDraft(false)} className="max-sm:px-4">
              <span className="max-sm:hidden">Save draft</span>
              <span className="sm:hidden">Save</span>
            </Button>
            <Button
 variant="accent"
 accentIcon={icons.arrowRight}

 disabled={publishing}
 onClick={handleContinue}
>
              {step === 5 ? (
                publishing ? 'Publishing…' : (
                  <>
                    Publish<span className="max-sm:hidden"> product</span>
                  </>
                )
              ) : (
                'Continue'
              )}
            </Button>
          </>
        }
      />

      <SelectBinDrawer
        open={Boolean(binPickerRowId)}
        warehouse={activeBinRow?.warehouse ?? 'Surabaya'}
        initialZone={activeBinRow?.zone ?? 'Zone A'}
        initialBin={activeBinRow?.bin || 'A-14'}
        onClose={() => setBinPickerRowId(null)}
        onSelect={(zone, bin) => {
          if (!binPickerRowId) return
          setErrors((er) => ({ ...er, [`bin-${binPickerRowId}`]: '' }))
          dispatch({
            type: 'patch',
            patch: {
              locations: state.locations.map((r) =>
                r.id === binPickerRowId ? { ...r, zone, bin } : r,
              ),
            },
          })
        }}
      />

      <DiscardModal
        open={showDiscardModal}
        onKeepEditing={() => {
          setDiscardOpen(false)
          if (blocker.state === 'blocked') blocker.reset()
        }}
        onSaveDraft={() => {
          setDiscardOpen(false)
          handleSaveDraft(true)
        }}
        onDiscard={() => {
          setDiscardOpen(false)
          allowExitRef.current = true
          if (blocker.state === 'blocked') blocker.proceed()
          else navigate('/inventory')
        }}
      />
    </>
  )
}
