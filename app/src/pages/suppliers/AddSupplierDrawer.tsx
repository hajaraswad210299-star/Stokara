import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { NumberStepper, SelectField, TextInput, Toggle } from '../../components/ui/Form'
import { Drawer } from '../../components/ui/Overlay'
import { icons } from '../../lib/assets'
import { fadeUp, springSnappy, stagger } from '../../lib/motion'
import { poIcons } from '../../lib/poAssets'
import { supIcons } from '../../lib/supplierAssets'
import { useStore } from '../../state/store'

const supplierCategories = [
  'Packaging',
  'Packaging & films',
  'Material handling',
  'Safety & PPE',
  'Spare parts',
  'Consumables',
  'Tools & hardware',
] as const

const paymentTermOptions = ['NET 30', 'NET 15', 'NET 45', 'COD'] as const
const currencyOptions = ['IDR', 'USD'] as const

export function AddSupplierDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated?: (id: string, name: string) => void
}) {
  const { addSupplier, showToast } = useStore()

  const [name, setName] = useState('PT Kemasan Nusantara')
  const [taxId, setTaxId] = useState('02.345.678.9-512.000')
  const [category, setCategory] = useState<string>('Packaging')
  const [contactName, setContactName] = useState('Siti Rahma')
  const [phone, setPhone] = useState('+62 31 845 2210')
  const [email, setEmail] = useState('')
  const [paymentTerms, setPaymentTerms] = useState<string>('NET 30')
  const [currency, setCurrency] = useState<'IDR' | 'USD'>('IDR')
  const [leadTimeDays, setLeadTimeDays] = useState(7)
  const [minOrderText, setMinOrderText] = useState('IDR 1,500,000')
  const [preferred, setPreferred] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function submit() {
    const nextErr: Record<string, string> = {}
    if (!name.trim()) nextErr.name = 'Company name is required'
    if (!taxId.trim()) nextErr.taxId = 'Tax ID (NPWP) is required'
    if (!contactName.trim()) nextErr.contactName = 'Contact person is required'
    if (!phone.trim()) nextErr.phone = 'Phone number is required'
    if (!email.trim() || !email.includes('@')) nextErr.email = 'Enter a valid work email'

    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr)
      return
    }
    setErrors({})

    const numericMin = Number(minOrderText.replace(/\D/g, '')) || 1500000
    const createdId = addSupplier({
      name,
      taxId,
      category,
      contactName,
      phone,
      email,
      paymentTerms,
      currency,
      leadTimeDays,
      minOrder: numericMin,
      preferred,
    })

    showToast({
      message: `${name.trim()} added to suppliers`,
      action: onCreated ? { label: 'View supplier', onClick: () => onCreated(createdId, name.trim()) } : undefined,
    })
    onCreated?.(createdId, name.trim())
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} label="Add supplier" width={560}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="t-h4 text-ink">Add supplier</h2>
          <p className="mt-1 t-sm text-ink-3">Products and prices can be linked after saving</p>
        </div>
        <motion.button
          type="button"
          aria-label="Close add supplier"
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          transition={springSnappy}
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface transition-colors hover:bg-canvas"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </motion.button>
      </div>

      <motion.div variants={stagger(0.05, 0.02)} initial="hidden" animate="show" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
        <motion.div variants={fadeUp} className="flex flex-col gap-3">
          <h3 className="t-lg font-medium text-ink">Company</h3>
          <TextInput
            label="Company name"
            required
            value={name}
            error={errors.name}
            onChange={(e) => {
              setName(e.target.value)
              setErrors((prev) => ({ ...prev, name: '' }))
            }}
            placeholder="e.g. PT Kemasan Nusantara"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              label="Tax ID (NPWP)"
              required
              value={taxId}
              error={errors.taxId}
              onChange={(e) => {
                setTaxId(e.target.value)
                setErrors((prev) => ({ ...prev, taxId: '' }))
              }}
              placeholder="02.345.678.9-512.000"
            />
            <SelectField
              label="Category"
              required
              value={category}
              options={supplierCategories}
              onChange={setCategory}
            />
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="flex flex-col gap-3">
          <h3 className="t-lg font-medium text-ink">Contact</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              label="Contact person"
              required
              leadingIcon={supIcons.userOutline}
              value={contactName}
              error={errors.contactName}
              onChange={(e) => {
                setContactName(e.target.value)
                setErrors((prev) => ({ ...prev, contactName: '' }))
              }}
              placeholder="Full name"
            />
            <TextInput
              label="Phone"
              required
              leadingIcon={supIcons.phoneForm}
              value={phone}
              error={errors.phone}
              onChange={(e) => {
                setPhone(e.target.value)
                setErrors((prev) => ({ ...prev, phone: '' }))
              }}
              placeholder="+62 31 845 2210"
            />
          </div>
          <TextInput
            label="Email"
            required
            type="email"
            leadingIcon={supIcons.mailForm}
            value={email}
            error={errors.email}
            onChange={(e) => {
              setEmail(e.target.value)
              setErrors((prev) => ({ ...prev, email: '' }))
            }}
            placeholder="name@company.com"
          />
        </motion.div>

        <motion.div variants={fadeUp} className="flex flex-col gap-3">
          <h3 className="t-lg font-medium text-ink">Terms</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Payment terms"
              required
              value={paymentTerms}
              options={paymentTermOptions}
              onChange={setPaymentTerms}
            />
            <SelectField
              label="Currency"
              required
              value={currency}
              options={currencyOptions}
              onChange={(v) => setCurrency(v as 'IDR' | 'USD')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberStepper
              label="Lead time"
              value={leadTimeDays}
              unit="days"
              min={1}
              max={60}
              onChange={setLeadTimeDays}
            />
            <TextInput
              label="Minimum order"
              required
              value={minOrderText}
              onChange={(e) => setMinOrderText(e.target.value)}
              placeholder="IDR 1,500,000"
            />
          </div>
          <div className="pt-1">
            <Toggle
              label="Mark as preferred"
              description="Suggested first in reorder and PO creation"
              checked={preferred}
              onChange={setPreferred}
            />
          </div>
        </motion.div>
      </motion.div>

      <div className="flex items-center gap-3 pt-2">
        <Button variant="soft" size="L" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button
 variant="accent"
 size="L"
 className="flex-1"
 accentIcon={poIcons.checkDark}
 onClick={submit}
>
          Save supplier
        </Button>
      </div>
    </Drawer>
  )
}
