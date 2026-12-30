import { MicVocal } from 'lucide-react'
import { useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { useWide } from '../useWide'
import { ErrorNotice } from './ErrorNotice'
import { LyricsPanel } from './LyricsPanel'
import { SeekBar } from './SeekBar'
import { Stage } from './Stage'
import { Transport } from './Transport'
import { Visualizer } from './Visualizer'
import { VolumeControl } from './VolumeControl'

export function HomeView() {
  const { song } = usePlayer()
  const [showLyrics, setShowLyrics] = useState(false)
  const isWide = useWide()

  const heading = (
    <div key={song.id} className="animate-[fade-in_500ms_ease-out]">
      <h1 className="font-display text-[2rem] leading-[1.1] font-semibold tracking-tight text-balance break-words wide:text-[clamp(2rem,4vw,3.75rem)] wide:leading-[1.04] wide:tracking-[-0.025em] wide:short:text-2xl">
        {song.title}
      </h1>
      <p className="mt-1.5 text-muted wide:mt-3 wide:text-lg wide:short:mt-0 wide:short:text-sm">
        {song.artist}
      </p>
    </div>
  )

  // Rộng: ảnh bìa và nút điều khiển nằm ngoài, cột này dành cho tên bài và lời.
  if (isWide)
    return (
      <main className="flex min-h-0 flex-1 flex-col px-12 pt-6 short:pt-0">
        {heading}
        <ErrorNotice />
        <div className="mt-6 min-h-0 flex-1 pb-24 short:mt-1 short:pb-10">
          <LyricsPanel key={song.id} />
        </div>
      </main>
    )

  return (
    <main className="flex flex-1 flex-col pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="relative h-[clamp(11rem,100svh-26rem,min(100vw,34rem))]">
        {showLyrics ? (
          <div className="h-full px-5">
            <LyricsPanel key={song.id} />
          </div>
        ) : (
          <>
            <Stage className="h-full" />
            <Visualizer className="absolute inset-x-0 bottom-0 h-20" />
          </>
        )}
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-evenly px-5 pt-5">
        <div>
          {heading}
          <ErrorNotice />
        </div>
        <SeekBar variant="full" />
        <Transport className="-mx-3 justify-between" />
        <div className="-mx-3 flex items-center justify-between gap-4">
          <VolumeControl className="w-40" />
          <button
            type="button"
            aria-pressed={showLyrics}
            onClick={() => setShowLyrics(!showLyrics)}
            className="ml-auto flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-muted transition duration-200 hover:text-ink active:scale-98 aria-pressed:text-accent"
          >
            <MicVocal aria-hidden className="size-5" />
            Lời bài hát
          </button>
        </div>
      </div>
    </main>
  )
}
