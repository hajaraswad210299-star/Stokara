import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/Feedback'
import { icons } from '../lib/assets'
import { springSoft } from '../lib/motion'

export function NotFound() {
  const navigate = useNavigate()
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
      className="flex min-h-[68vh] items-center justify-center rounded-3xl bg-surface p-8"
    >
      <EmptyState
        icon={icons.emptyBox}
        title="Page not found"
        text="This route doesn’t exist in Stokara. Jump back to Inventory Overview or search with ⌘K."
        actions={
          <Button
            variant="accent"
            size="L"
            accentIcon={icons.arrowRight}
            onClick={() => navigate('/')}
          >
            Back to Home
          </Button>
        }
      />
    </motion.div>
  )
}
