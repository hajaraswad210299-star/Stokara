import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/Feedback'
import { icons } from '../../lib/assets'
import { spring, springSoft } from '../../lib/motion'

const steps = [
  { title: 'Add a warehouse', text: 'Semarang Warehouse added', done: true },
  { title: 'Import products', text: 'CSV or XLSX, up to 5,000 rows', done: false },
  { title: 'Set reorder points', text: 'Min / ROP / Max per SKU', done: false },
]

export function HomeEmpty({ onImported }: { onImported: () => void }) {
  const navigate = useNavigate()
  const [importing, setImporting] = useState(false)

  const runImport = () => {
    setImporting(true)
    window.setTimeout(onImported, 1600)
  }

  return (
    <motion.section
      className="flex flex-col items-center gap-8 rounded-3xl bg-surface px-6 py-16"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={springSoft}
    >
      <EmptyState
        icon={icons.emptyBox}
        title="Let’s set up your inventory"
        text="Add a warehouse, import products and set reorder points. Your stock health shows up here right after."
        actions={
          <>
            <Button variant="accent" size="M" accentIcon={icons.arrowRightSm} onClick={runImport} disabled={importing} className="!bg-inverse !text-white">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={String(importing)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="inline-block">
                  {importing ? 'Importing…' : 'Import CSV'}
                </motion.span>
              </AnimatePresence>
            </Button>
            <Button variant="soft" size="M" onClick={() => navigate('/inventory')}>
              Add product
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-4">
        {steps.map((s, i) => {
          const active = s.done || (importing && i === 1)
          return (
            <motion.div
              key={s.title}
              className="flex w-[296px] items-center gap-3 rounded-2xl bg-canvas p-4"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{ ...springSoft, delay: 0.2 + i * 0.08 }}
            >
              <motion.span
                className="relative flex size-10 shrink-0 items-center justify-center rounded-full t-md font-medium text-ink"
                animate={{ backgroundColor: active ? '#c4e43a' : '#ffffff' }}
                transition={{ duration: 0.4 }}
              >
                {importing && i === 1 && (
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-inverse/80 border-t-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                  />
                )}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={String(s.done)} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring}>
                    {s.done ? '✓' : i + 1}
                  </motion.span>
                </AnimatePresence>
              </motion.span>
              <div className="flex min-w-px flex-1 flex-col whitespace-nowrap">
                <span className="t-md font-medium text-ink">{s.title}</span>
                <span className="t-sm text-ink-3">{s.text}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.section>
  )
}
