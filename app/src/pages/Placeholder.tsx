import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/Feedback'
import { icons } from '../lib/assets'
import { springSoft } from '../lib/motion'

/** Stand-in for modules scheduled in later phases, so navigation already feels real. */
export function Placeholder({ label, phase, icon }: { label: string; phase: number; icon?: string }) {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader section={label} sectionIcon={icon} title={label} description={`Scheduled for phase ${phase}`} />
      <motion.section
        className="flex flex-col items-center rounded-3xl bg-surface px-6 py-16"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springSoft, delay: 0.1 }}
      >
        <EmptyState
          icon={icons.emptyBox}
          title={`${label} is on its way`}
          text={`This module is built in phase ${phase}. Home is fully interactive in the meantime.`}
          actions={
            <Button variant="accent" size="M" accentIcon={icons.arrowRightSm} onClick={() => navigate('/')}>
              Back to Home
            </Button>
          }
        />
      </motion.section>
    </>
  )
}
