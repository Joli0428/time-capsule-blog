import { STAGE_LABEL, type Stage } from '../lib/stage'
import { AnimatePresence, motion } from 'motion/react'

export default function StageBadge({ stage }: { stage: Stage }) {
  return <AnimatePresence mode="wait" initial={false}>
    <motion.span key={stage} className="badge" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {STAGE_LABEL[stage]}
    </motion.span>
  </AnimatePresence>
}
