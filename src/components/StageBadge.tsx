import { STAGE_LABEL, type Stage } from '../lib/stage'

export default function StageBadge({ stage }: { stage: Stage }) {
  return <span className="badge">{STAGE_LABEL[stage]}</span>
}
