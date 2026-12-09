import { ArrowDown, CloudUpload, Hourglass, type LucideIcon } from 'lucide-react'
import type { DownloadStatus } from '../../../preload/index.d'

type DownloadStage = {
  label: string
  /** 1-based step in the two-step download → save flow; null before it starts. */
  step: 1 | 2 | null
  /** The server resets progress per stage, so only these stages have a meaningful %. */
  hasProgress: boolean
  icon: LucideIcon
  // Colour is what separates the stages at a glance; otherwise progress
  // dropping back to 0 between them reads as the download restarting.
  textClass: string
  progressClass: string
}

const TOTAL_STEPS = 2

// Processing is grouped into step 2 so the counter never goes backwards: once
// the download finishes, everything that follows is "saving".
const STAGES: Partial<Record<DownloadStatus, DownloadStage>> = {
  queued: {
    label: 'Queued',
    step: null,
    hasProgress: false,
    icon: Hourglass,
    textClass: 'text-base-content/60',
    progressClass: ''
  },
  downloading: {
    label: 'Downloading',
    step: 1,
    hasProgress: true,
    icon: ArrowDown,
    textClass: 'text-primary',
    progressClass: 'progress-primary'
  },
  processing: {
    label: 'Processing',
    step: 2,
    hasProgress: false,
    icon: CloudUpload,
    textClass: 'text-secondary',
    progressClass: 'progress-secondary'
  },
  uploading: {
    label: 'Saving',
    step: 2,
    hasProgress: true,
    icon: CloudUpload,
    textClass: 'text-secondary',
    progressClass: 'progress-secondary'
  }
}

function downloadStage(status: DownloadStatus): DownloadStage | null {
  return STAGES[status] ?? null
}

function stageSummary(stage: DownloadStage, progress: number): string {
  const parts = [
    stage.step && `Step ${stage.step} of ${TOTAL_STEPS}`,
    stage.label,
    stage.hasProgress && `${Math.round(progress * 100)}%`
  ]
  return parts.filter(Boolean).join(' · ')
}

export { TOTAL_STEPS, downloadStage, stageSummary }
export type { DownloadStage }
