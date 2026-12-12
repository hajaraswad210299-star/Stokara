import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { SelectField } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { icons } from '../../lib/assets'
import { p6Icons } from '../../lib/phase6Assets'
import { useStore } from '../../state/store'
import { rd } from '../../lib/dates'

type FormatOption = 'PDF' | 'XLSX' | 'CSV'

const formatCards: { id: FormatOption; title: string; sub: string; icon: string }[] = [
  { id: 'PDF', title: 'PDF', sub: 'Formatted, with charts', icon: p6Icons.pdfIcon },
  { id: 'XLSX', title: 'Excel', sub: 'Raw data + summary', icon: p6Icons.excelIcon },
  { id: 'CSV', title: 'CSV', sub: 'Raw rows only', icon: p6Icons.csvIcon },
]

export function ExportScheduleModal({
  open,
  reportName = 'Stock valuation',
  subtitle = `as of ${rd(0, { year: true })}`,
  onClose,
}: {
  open: boolean
  reportName?: string
  subtitle?: string
  onClose: () => void
}) {
  const { addSavedReport, showToast } = useStore()
  const [format, setFormat] = useState<FormatOption>('PDF')
  const [scheduled, setScheduled] = useState(true)
  const [frequency, setFrequency] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Quarterly'>('Monthly')
  const [sendOn, setSendOn] = useState('1st of month · 07:00')
  const [timezone, setTimezone] = useState('WIB (UTC+7)')
  const [recipients, setRecipients] = useState<string[]>([
    'claire@stokara.id',
    'dewi@stokara.id',
    'finance@stokara.id',
  ])
  const [emailDraft, setEmailDraft] = useState('')

  function addEmailChip() {
    const e = emailDraft.trim().replace(/,$/, '')
    if (!e || !e.includes('@') || recipients.includes(e)) return
    setRecipients((prev) => [...prev, e])
    setEmailDraft('')
  }

  function saveSchedule() {
    const schedLabel = scheduled
      ? `${frequency} · ${sendOn.split('·')[0].trim()}, ${sendOn.split('·')[1]?.trim() || '07:00'}`
      : '—'
    addSavedReport({
      title: `${reportName} (${frequency})`,
      subtitle: 'All warehouses · scheduled delivery',
      template: reportName,
      schedule: schedLabel,
      lastRun: 'Just now',
      format,
      owner: 'Claire',
      scheduled,
    })
    onClose()
    showToast({
      message: scheduled
        ? `Scheduled ${format} report (${frequency}) for ${recipients.length} recipients`
        : `Exported ${reportName} as ${format}`,
    })
  }

  return (
    <Modal open={open} onClose={onClose} label="Export & schedule" width={600}>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-subtle">
          <img src={p6Icons.downloadIcon} alt="" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="t-h4 text-ink">Export &amp; schedule</h2>
          <p className="t-sm text-ink-3">
            {reportName} · {subtitle}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-canvas"
        >
          <img src={icons.drawerClose} alt="" className="size-4" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain pr-1">
        <div className="flex flex-col gap-2">
          <span className="t-md font-medium text-ink">Format</span>
          <div className="grid grid-cols-3 gap-2.5">
            {formatCards.map((fc) => {
              const active = fc.id === format
              return (
                <button
                  key={fc.id}
                  type="button"
                  onClick={() => setFormat(fc.id)}
                  className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-left transition-all ${
                    active ? 'border-2 border-ink bg-surface' : 'border-2 border-transparent bg-canvas hover:bg-hover'
                  }`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                      active ? 'bg-brand' : 'bg-surface'
                    }`}
                  >
                    <img src={fc.icon} alt="" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="t-md font-medium text-ink">{fc.title}</span>
                      <span
                        className={`size-4 rounded-full border-2 ${
                          active ? 'border-ink bg-brand' : 'border-line-strong bg-surface'
                        }`}
                      />
                    </div>
                    <p className="mt-0.5 t-sm leading-4 text-ink-3">{fc.sub}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="t-md font-medium text-ink">Schedule this report</p>
            <p className="t-sm text-ink-3">Send automatically with fresh data</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scheduled}
            aria-label="Schedule this report"
            onClick={() => setScheduled((s) => !s)}
            className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${
              scheduled ? 'bg-inverse' : 'bg-hover'
            }`}
          >
            <span
              className={`block size-5 rounded-full transition-transform ${
                scheduled ? 'translate-x-5 bg-brand' : 'translate-x-0 bg-surface shadow-xs'
              }`}
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {scheduled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-col gap-4 overflow-hidden"
            >
              <div className="flex flex-col gap-2">
                <span className="t-md font-medium text-ink">Frequency</span>
                <div className="flex flex-wrap gap-2">
                  {(['Daily', 'Weekly', 'Monthly', 'Quarterly'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFrequency(f)}
                      className={`h-10 rounded-full px-4 t-md font-medium transition-colors ${
                        frequency === f ? 'bg-inverse text-white' : 'bg-surface text-ink hover:bg-canvas'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectField
                  label="Send on"
                  required
                  value={sendOn}
                  options={[
                    { value: '1st of month · 07:00', label: '1st of month · 07:00' },
                    { value: 'Every Mon · 08:00', label: 'Every Mon · 08:00' },
                    { value: 'Every Fri · 17:00', label: 'Every Fri · 17:00' },
                  ]}
                  onChange={setSendOn}
                />
                <SelectField
                  label="Timezone"
                  required
                  value={timezone}
                  options={[
                    { value: 'WIB (UTC+7)', label: 'WIB (UTC+7)' },
                    { value: 'WITA (UTC+8)', label: 'WITA (UTC+8)' },
                    { value: 'WIT (UTC+9)', label: 'WIT (UTC+9)' },
                  ]}
                  onChange={setTimezone}
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="t-md font-medium text-ink">Recipients</span>
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-canvas p-3">
                  {recipients.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 t-sm font-medium text-ink shadow-xs"
                    >
                      {email}
                      <button
                        type="button"
                        aria-label={`Remove ${email}`}
                        onClick={() => setRecipients((prev) => prev.filter((x) => x !== email))}
                        className="flex size-4 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100"
                      >
                        <img src={icons.toastClose} alt="" className="size-2.5 brightness-0" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="email"
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault()
                        addEmailChip()
                      }
                    }}
                    onBlur={addEmailChip}
                    placeholder="Add email…"
                    className="min-w-[140px] flex-1 bg-transparent px-1 t-md text-ink outline-none placeholder:text-ink-3"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-line-subtle pt-4">
        <Button
 variant="ghost"
 size="L"
 icon={p6Icons.downloadIcon}
 onClick={() => {
            onClose()
            showToast({ message: `Downloaded ${reportName}.${format.toLowerCase()}` })
          }}
        >
          Download once
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="soft" size="L" onClick={onClose}>
            Cancel
          </Button>
          <Button
 variant="accent"
 size="L"

 accentIcon={p6Icons.checkDark}
 onClick={saveSchedule}
>
            {scheduled ? 'Save schedule' : 'Export now'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
