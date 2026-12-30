import { MicVocal, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePlayer, type RepeatMode } from '../player/PlayerContext'
import { Artwork } from './Artwork'
import { ErrorNotice } from './ErrorNotice'
import { IconButton } from './IconButton'
import { LyricsPanel } from './LyricsPanel'
import { PlayButton } from './PlayButton'
import { SeekBar } from './SeekBar'
import { Visualizer } from './Visualizer'
import { VolumeControl } from './VolumeControl'

const REPEAT_LABEL: Record<RepeatMode, string> = {
  off: 'Lặp lại: tắt',
  all: 'Lặp lại: tất cả',
  one: 'Lặp lại: một bài',
}

export function HomeView({ onControlsVisible }: { onControlsVisible: (visible: boolean) => void }) {
  const { song, isPlaying, shuffle, repeat, next, previous, toggleShuffle, cycleRepeat } =
    usePlayer()
  const [showLyrics, setShowLyrics] = useState(false)
  const artworkRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => onControlsVisible(entry.isIntersecting), {
      threshold: 0.5,
    })
    observer.observe(controlsRef.current!)
    return () => observer.disconnect()
  }, [onControlsVisible])

  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="relative flex w-full justify-center">
        <Visualizer artwork={artworkRef} />
        <div
          ref={artworkRef}
          className={`relative ${
            showLyrics
              ? 'h-[clamp(15rem,100svh-28rem,25rem)] w-full max-w-xl'
              : 'w-[clamp(10rem,min(68vw,100svh-28rem),25rem)]'
          }`}
        >
          {showLyrics ? (
            <LyricsPanel key={song.id} />
          ) : (
            <Artwork
              song={song}
              className={`w-full rounded-3xl shadow-[0_32px_70px_-20px_rgb(0_0_0/0.75)] transition-transform duration-700 ease-soft ${
                isPlaying ? '' : 'scale-95'
              }`}
            />
          )}
        </div>
      </div>

      <div className="mt-6 w-full max-w-md sm:mt-8">
        <div key={song.id} className="animate-[fade-in_500ms_ease-out] text-center">
          <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            {song.title}
          </h1>
          <p className="mt-1.5 text-muted">{song.artist}</p>
        </div>
        <ErrorNotice />

        <div className="mt-4 sm:mt-5">
          <SeekBar variant="full" />
        </div>

        <div ref={controlsRef} className="-mx-3 mt-2 flex items-center justify-between">
          <IconButton label="Phát ngẫu nhiên" active={shuffle} onClick={toggleShuffle}>
            <Shuffle aria-hidden className="size-5" />
          </IconButton>
          <div className="flex items-center gap-4 sm:gap-6">
            <IconButton label="Bài trước" onClick={previous}>
              <SkipBack aria-hidden className="size-6" fill="currentColor" />
            </IconButton>
            <PlayButton size="large" />
            <IconButton label="Bài tiếp theo" onClick={next}>
              <SkipForward aria-hidden className="size-6" fill="currentColor" />
            </IconButton>
          </div>
          <IconButton label={REPEAT_LABEL[repeat]} active={repeat !== 'off'} onClick={cycleRepeat}>
            <RepeatIcon aria-hidden className="size-5" />
          </IconButton>
        </div>

        <div className="-mx-3 mt-3 flex items-center justify-center gap-4">
          <VolumeControl className="w-40" />
          <button
            type="button"
            aria-pressed={showLyrics}
            onClick={() => setShowLyrics(!showLyrics)}
            className="flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium whitespace-nowrap text-muted transition duration-200 hover:bg-white/8 hover:text-ink active:scale-97 aria-pressed:text-accent"
          >
            <MicVocal aria-hidden className="size-4.5" />
            Lời bài hát
          </button>
        </div>
      </div>
    </main>
  )
}
