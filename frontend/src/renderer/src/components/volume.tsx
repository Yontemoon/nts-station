import { usePlayer } from '@renderer/stores/player/player'
import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { Range } from '@renderer/components/ui/range'

// Shared by the player bar and the mini player so the two can't drift apart.
function MuteButton({ size = 'sm' }: { size?: 'xs' | 'sm' }) {
  const silent = usePlayer((s) => s.muted || s.volume === 0)
  const toggleMute = usePlayer((s) => s.toggleMute)
  const label = silent ? 'Unmute' : 'Mute'
  const Icon = silent ? VolumeX : Volume2

  return (
    <Button
      variant="ghost"
      size={size}
      shape="square"
      onClick={toggleMute}
      aria-label={label}
      title={label}
    >
      <Icon className={size === 'xs' ? 'size-4' : 'size-5'} />
    </Button>
  )
}

function VolumeSlider({ className }: { className?: string }) {
  const volume = usePlayer((s) => (s.muted ? 0 : s.volume))
  const setVolume = usePlayer((s) => s.setVolume)

  return (
    <Range
      size="xs"
      min={0}
      max={1}
      step={0.01}
      value={volume}
      onChange={(e) => setVolume(Number(e.target.value))}
      className={className}
      aria-label="Volume"
    />
  )
}

export { MuteButton, VolumeSlider }
