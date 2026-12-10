import type { ChannelId, LiveChannel } from '@renderer/lib/nts'

type TLiveStore = {
  channels: Partial<Record<ChannelId, LiveChannel>>
  error: string | null
  lastUpdated: Date | null
  refresh: () => Promise<void>
}

export type { TLiveStore }
