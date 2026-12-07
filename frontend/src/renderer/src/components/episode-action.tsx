import { usePlayer, isSameTrack, type EpisodeTrack } from '@renderer/stores/player'
import { ACTIVE_STATUSES, episodeId, useLibrary } from '@renderer/stores/library'
import { Download, Pause, Play } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'

const STATUS_LABELS = {
  queued: 'Queued',
  downloading: 'Downloading',
  processing: 'Processing',
  uploading: 'Saving'
} as const

type EpisodeActionProps = {
  track: EpisodeTrack
  /** False when NTS has no audio for this episode, so there's nothing to download. */
  downloadable: boolean
  size?: 'sm' | 'xs'
}

export function EpisodeAction({ track, downloadable, size = 'sm' }: EpisodeActionProps) {
  const id = episodeId(track.showAlias, track.episodeAlias)
  const isSaved = useLibrary((s) => s.saved.has(id))
  const job = useLibrary((s) => s.jobs[id])
  const download = useLibrary((s) => s.download)
  const isCurrent = usePlayer(
    (s) => s.source?.kind === 'episode' && isSameTrack(s.source.track, track)
  )
  const status = usePlayer((s) => s.status)

  const icon = size === 'xs' ? 'size-3.5' : 'size-4'

  if (isSaved) {
    const isActive = isCurrent && (status === 'playing' || status === 'loading')
    const onClick = (): void => {
      const player = usePlayer.getState()
      if (isCurrent) void player.toggle()
      else void player.playEpisode(track)
    }
    return (
      <Button
        variant={isCurrent ? 'primary' : 'ghost'}
        size={size}
        shape="circle"
        onClick={onClick}
        aria-label={isActive ? `Pause ${track.title}` : `Play ${track.title}`}
        title={isActive ? 'Pause' : 'Play'}
      >
        {isCurrent && status === 'loading' ? (
          <span className="loading loading-spinner loading-xs" />
        ) : isActive ? (
          <Pause className={icon} fill="currentColor" />
        ) : (
          <Play className={icon} fill="currentColor" />
        )}
      </Button>
    )
  }

  if (job && ACTIVE_STATUSES.includes(job.status)) {
    const label = STATUS_LABELS[job.status as keyof typeof STATUS_LABELS]
    const pct = Math.round(job.progress * 100)
    const showPct = job.status === 'downloading' || job.status === 'uploading'
    return (
      <div
        className={`radial-progress text-primary ${size === 'xs' ? 'text-[8px]' : 'text-[10px]'}`}
        style={
          {
            '--value': showPct ? pct : 0,
            '--size': size === 'xs' ? '1.5rem' : '2rem',
            '--thickness': '3px'
          } as React.CSSProperties
        }
        role="progressbar"
        aria-label={`${label} ${showPct ? `${pct}%` : ''}`}
        title={showPct ? `${label} · ${pct}%` : label}
      >
        {showPct ? pct : <span className="loading loading-spinner loading-xs" />}
      </div>
    )
  }

  return (
    <Button
      variant="ghost"
      size={size}
      shape="circle"
      onClick={() => void download(track.showAlias, track.episodeAlias)}
      disabled={!downloadable}
      aria-label={`Download ${track.title}`}
      title={
        !downloadable
          ? 'No audio on NTS yet'
          : job?.status === 'failed'
            ? `Download failed: ${job.error ?? 'unknown error'}. Click to retry.`
            : 'Download to your library'
      }
    >
      <Download className={`${icon} ${job?.status === 'failed' ? 'text-error' : ''}`} />
    </Button>
  )
}
