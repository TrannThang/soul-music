import { Pause, Play } from 'lucide-react'
import { songs, type Song } from '../data/songs'
import { formatTime } from '../format'
import { usePlayer } from '../player/PlayerContext'
import { Artwork } from './Artwork'
import { EqualizerIcon } from './EqualizerIcon'
import { ErrorNotice } from './ErrorNotice'

export function LibraryView() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-3 pt-10 pb-40 sm:px-8 sm:pt-16">
      <div className="mb-6 flex items-baseline justify-between px-3 sm:mb-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Library</h1>
        <p className="text-sm text-muted">{songs.length} bài hát</p>
      </div>
      <ul className="flex flex-col gap-1">
        {songs.map((song) => (
          <SongRow key={song.id} song={song} />
        ))}
      </ul>
      <ErrorNotice />
    </main>
  )
}

function SongRow({ song }: { song: Song }) {
  const player = usePlayer()
  const isCurrent = player.song.id === song.id
  const isPlaying = isCurrent && player.isPlaying
  const Icon = isPlaying ? Pause : Play

  return (
    <li>
      <button
        type="button"
        onClick={() => player.playSong(song.id)}
        aria-label={`${isPlaying ? 'Tạm dừng' : 'Phát'} ${song.title}, ${song.artist}`}
        aria-current={isCurrent || undefined}
        className="group flex w-full items-center gap-4 rounded-2xl p-3 text-left transition-colors duration-200 hover:bg-white/6 aria-[current]:bg-white/8"
      >
        <span className="relative">
          <Artwork song={song} className="w-16 rounded-xl sm:w-18" />
          <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Icon aria-hidden className="size-6" fill="currentColor" strokeWidth={0} />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-lg font-medium ${isCurrent ? 'text-accent' : ''}`}>
            {song.title}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">{song.artist}</span>
        </span>
        {isCurrent && <EqualizerIcon playing={isPlaying} />}
        <span className="w-11 text-right text-sm text-muted tabular-nums">
          {formatTime(isCurrent ? player.duration : song.duration)}
        </span>
      </button>
    </li>
  )
}
