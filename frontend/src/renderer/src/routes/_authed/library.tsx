import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { fetchEpisode, type ShowEpisode } from '@renderer/lib/nts-shows'
import { episodeId } from '@renderer/lib/episode-id'
import { ACTIVE_STATUSES, useLibrary } from '@renderer/stores/library/library'
import { EpisodeAction } from '@renderer/components/episode-action'
import { Trash2 } from 'lucide-react'
import type { DownloadJob, LibraryItem } from '../../../../preload/index.d'
import { Button } from '@renderer/components/ui/button'
import { downloadStage, stageSummary } from '@renderer/lib/download-stage'
import { PageLoader } from '@renderer/components/page-loader'

export const Route = createFileRoute('/_authed/library')({
  component: Library
})

// The bucket only knows aliases; titles and artwork come from NTS and are cached
// for the session so revisiting the page doesn't refetch every episode.
const metadataCache = new Map<string, Promise<ShowEpisode | null>>()

function episodeMetadata(item: LibraryItem): Promise<ShowEpisode | null> {
  const id = episodeId(item.showAlias, item.episodeAlias)
  let pending = metadataCache.get(id)
  if (!pending) {
    pending = fetchEpisode(item.showAlias, item.episodeAlias).catch(() => null)
    metadataCache.set(id, pending)
  }
  return pending
}

function Library() {
  const { items, jobs, loaded, error, refresh } = useLibrary()
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    // Always refetch here: auto-downloads land on the server without the app knowing.
    void refresh()
  }, [refresh])

  const onRefresh = async (): Promise<void> => {
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  const inProgress = Object.values(jobs).filter(
    (j) => ACTIVE_STATUSES.includes(j.status) || j.status === 'failed'
  )

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Library</h1>
        <Button variant="ghost" size="sm" onClick={() => void onRefresh()} disabled={refreshing}>
          Refresh
        </Button>
      </div>

      {error && <div className="alert alert-warning mb-4 text-sm">{error}</div>}

      {inProgress.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold opacity-70">Downloads</h2>
          <ul className="list rounded-box bg-base-200">
            {inProgress.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </ul>
        </section>
      )}

      {!loaded ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <p className="opacity-70">
          Nothing saved yet. Download episodes from a show page, or turn on auto-download for a
          favourite.
        </p>
      ) : (
        <ul className="list rounded-box bg-base-200">
          {items.map((item) => (
            <LibraryRow key={item.key} item={item} />
          ))}
        </ul>
      )}
    </div>
  )
}

function LibraryRow({ item }: { item: LibraryItem }) {
  const remove = useLibrary((s) => s.remove)
  const [meta, setMeta] = useState<ShowEpisode | null | undefined>(undefined)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    let cancelled = false
    void episodeMetadata(item).then((m) => !cancelled && setMeta(m))
    return () => {
      cancelled = true
    }
  }, [item])

  const title = meta?.title ?? item.episodeAlias
  const date = meta ? formatDate(meta.broadcast) : null

  const onRemove = async (): Promise<void> => {
    if (!window.confirm(`Delete "${title}" from your library?`)) return
    setRemoving(true)
    await remove(item.showAlias, item.episodeAlias)
    setRemoving(false)
  }

  return (
    <li className="list-row items-center">
      <div className="size-12 overflow-hidden rounded bg-base-300">
        {meta?.artwork && <img src={meta.artwork} alt="" className="size-full object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="truncate font-medium">
          {meta === undefined ? <span className="skeleton inline-block h-4 w-40" /> : title}
        </p>
        <p className="truncate text-xs opacity-60">
          <Link
            to="/shows/$showAlias"
            params={{ showAlias: item.showAlias }}
            className="link-hover"
          >
            {item.showAlias}
          </Link>
          {date && ` · ${date}`} · {formatSize(item.size)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <EpisodeAction
          downloadable
          track={{
            showAlias: item.showAlias,
            episodeAlias: item.episodeAlias,
            title,
            subtitle: date ?? undefined,
            artwork: meta?.artwork
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          shape="circle"
          onClick={() => void onRemove()}
          disabled={removing}
          aria-label={`Delete ${title}`}
          title="Delete from library"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  )
}

function JobRow({ job }: { job: DownloadJob }) {
  const download = useLibrary((s) => s.download)
  const stage = downloadStage(job.status)

  return (
    <li className="list-row items-center">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{job.title ?? job.episodeAlias}</p>
        {job.status === 'failed' ? (
          <p className="truncate text-xs text-error">Failed{job.error && ` · ${job.error}`}</p>
        ) : (
          stage && (
            <p className={`flex items-center gap-1 truncate text-xs ${stage.textClass}`}>
              <stage.icon className="size-3 shrink-0" strokeWidth={2.5} />
              {stageSummary(stage, job.progress)}
            </p>
          )
        )}
      </div>
      {job.status === 'failed' ? (
        <Button
          variant="ghost"
          size="xs"
          onClick={() => void download(job.showAlias, job.episodeAlias)}
        >
          Retry
        </Button>
      ) : (
        <progress
          className={`progress w-32 ${stage?.progressClass ?? ''}`}
          value={stage?.hasProgress ? job.progress : undefined}
          max={1}
        />
      )}
    </li>
  )
}

function formatDate(date: Date): string {
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatSize(bytes: number): string {
  return `${Math.round(bytes / 1e6)} MB`
}
