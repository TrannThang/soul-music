import { LoaderCircle, Pause, Play } from 'lucide-react'
import { usePlayer } from '../player/PlayerContext'

export function PlayButton({ size }: { size: 'large' | 'small' }) {
  const { isPlaying, isLoading, toggle } = usePlayer()
  const label = isPlaying ? 'Tạm dừng' : 'Phát'
  const icon = size === 'large' ? 'size-6' : 'size-5'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={`${label} (Space)`}
      className={`grid shrink-0 place-items-center rounded-full bg-ink text-ground transition duration-200 hover:bg-white active:scale-94 ${
        size === 'large' ? 'size-15' : 'size-11'
      }`}
    >
      {isPlaying && isLoading ? (
        <LoaderCircle aria-hidden className={`${icon} animate-spin`} />
      ) : isPlaying ? (
        <Pause aria-hidden className={icon} fill="currentColor" strokeWidth={0} />
      ) : (
        <Play
          aria-hidden
          className={`${icon} translate-x-[6%]`}
          fill="currentColor"
          strokeWidth={0}
        />
      )}
    </button>
  )
}
