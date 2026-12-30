import { SkipForward } from 'lucide-react'
import { usePlayer } from '../player/PlayerContext'
import { Artwork } from './Artwork'
import { IconButton } from './IconButton'
import { PlayButton } from './PlayButton'
import { SeekBar } from './SeekBar'

/** Thanh thu nhỏ của bố cục hẹp, hiện khi rời trình phát chính. */
export function MiniPlayer() {
  const { song, next } = usePlayer()
  return (
    <section
      aria-label="Trình phát thu nhỏ"
      className="glass fixed inset-x-0 bottom-0 z-20 animate-[rise-in_350ms_var(--ease-soft)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="absolute inset-x-0 top-0 -translate-y-1/2">
        <SeekBar variant="edge" />
      </div>
      <div className="flex items-center gap-1 px-5 py-3">
        <a
          href="#home"
          title="Mở trình phát"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md"
        >
          <Artwork song={song} className="size-12 rounded-md" />
          <span className="min-w-0">
            <span className="block truncate font-medium">{song.title}</span>
            <span className="block truncate text-sm text-muted">{song.artist}</span>
          </span>
        </a>
        <PlayButton size="small" />
        <IconButton label="Bài tiếp theo" onClick={next} className="-mr-2">
          <SkipForward aria-hidden className="size-5" fill="currentColor" />
        </IconButton>
      </div>
    </section>
  )
}
