import { SkipBack, SkipForward } from 'lucide-react'
import { formatTime } from '../format'
import { usePlayer } from '../player/PlayerContext'
import { Artwork } from './Artwork'
import { IconButton } from './IconButton'
import { PlayButton } from './PlayButton'
import { SeekBar } from './SeekBar'
import { VolumeControl } from './VolumeControl'

export function MiniPlayer() {
  const { song, currentTime, duration, next, previous } = usePlayer()

  return (
    <section
      aria-label="Trình phát thu nhỏ"
      className="fixed inset-x-0 bottom-0 z-20 animate-[rise-in_450ms_var(--ease-soft)] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6"
    >
      <div className="glass relative mx-auto max-w-4xl rounded-[20px]">
        <div className="absolute inset-x-5 -top-2.5">
          <SeekBar variant="edge" />
        </div>
        <div className="flex items-center gap-2 p-3 sm:gap-4">
          <a
            href="#home"
            title="Mở trình phát"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl"
          >
            <Artwork song={song} className="w-12 rounded-xl" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{song.title}</span>
              <span className="block truncate text-[13px] text-muted">{song.artist}</span>
            </span>
          </a>
          <span className="hidden text-[13px] text-muted tabular-nums md:block">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
          <VolumeControl className="hidden w-36 md:flex" />
          <div className="flex items-center gap-1">
            <IconButton label="Bài trước" onClick={previous} className="max-sm:hidden">
              <SkipBack aria-hidden className="size-5" fill="currentColor" />
            </IconButton>
            <PlayButton size="small" />
            <IconButton label="Bài tiếp theo" onClick={next}>
              <SkipForward aria-hidden className="size-5" fill="currentColor" />
            </IconButton>
          </div>
        </div>
      </div>
    </section>
  )
}
