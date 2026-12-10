import { usePlayer, isSameTrack } from '@renderer/stores/player/player'
import type { EpisodeTrack } from '@renderer/stores/player/player.types'
import { ACTIVE_STATUSES, useLibrary } from '@renderer/stores/library/library'
import { Download, Pause, Play } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { downloadStage, stageSummary } from '@renderer/lib/download-stage'
import { episodeId } from '@renderer/lib/episode-id'

type EpisodeActionProps = {
  track: EpisodeTrack
  /** False when NTS has no audio for this episode, so there's nothing to download. */
  downloadable: boolean
  size?: 'sm' | 'xs'
}

function EpisodeAction({ track, downloadable, size = 'sm' }: EpisodeActionProps) {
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

  const stage = job && ACTIVE_STATUSES.includes(job.status) ? downloadStage(job.status) : null
  if (job && stage) {
    const StageIcon = stage.icon
    const summary = stageSummary(stage, job.progress)
    // Processing has no %, so its ring stays full and pulses rather than
    // sitting empty, which would look like nothing is happening.
    const value = stage.hasProgress
      ? Math.round(job.progress * 100)
      : job.status === 'processing'
        ? 100
        : 0
    return (
      <div
        className={`radial-progress ${stage.textClass} ${stage.hasProgress ? '' : 'animate-pulse'}`}
        style={
          {
            '--value': value,
            '--size': size === 'xs' ? '1.5rem' : '2rem',
            '--thickness': '3px'
          } as React.CSSProperties
        }
        role="progressbar"
        aria-valuenow={stage.hasProgress ? value : undefined}
        aria-label={summary}
        title={summary}
      >
        {job.status === 'queued' ? (
          <span className="loading loading-spinner loading-xs" />
        ) : (
          <StageIcon className={size === 'xs' ? 'size-3' : 'size-3.5'} strokeWidth={2.5} />
        )}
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

export { EpisodeAction }
