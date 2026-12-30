import { Volume1, Volume2, VolumeX } from 'lucide-react'
import type { CSSProperties } from 'react'
import { isIOS } from '../player/platform'
import { usePlayer } from '../player/PlayerContext'
import { IconButton } from './IconButton'

export function VolumeControl({ className = '' }: { className?: string }) {
  const { volume, setVolume, toggleMute } = usePlayer()
  // iOS chỉ cho chỉnh bằng phím cứng, thanh trượt sẽ không có tác dụng.
  if (isIOS) return null

  const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <IconButton
        label={volume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
        onClick={toggleMute}
        className="text-muted!"
      >
        <Icon aria-hidden className="size-4.5" />
      </IconButton>
      <input
        type="range"
        className="slider"
        style={{ '--fill': `${volume * 100}%` } as CSSProperties}
        min={0}
        max={1}
        step={0.01}
        value={volume}
        aria-label="Âm lượng"
        aria-valuetext={`${Math.round(volume * 100)}%`}
        onChange={(event) => setVolume(Number(event.target.value))}
      />
    </div>
  )
}
