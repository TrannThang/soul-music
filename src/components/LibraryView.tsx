import { Pause, Play, Trash2 } from 'lucide-react'
import type { Song } from '../data/songs'
import { formatTime } from '../format'
import { SYNC_URL } from '../data/sync'
import { hasPassword, lock } from '../lock'
import { usePlayer } from '../player/PlayerContext'
import { AddMusic } from './AddMusic'
import { Artwork } from './Artwork'
import { EqualizerIcon } from './EqualizerIcon'
import { ErrorNotice } from './ErrorNotice'
import { IconButton } from './IconButton'
import { SyncPanel, useSyncStatus } from './SyncPanel'
import { TextButton } from './TextButton'

export function LibraryView() {
  const { library } = usePlayer()
  return (
    <main className="w-full flex-1 px-2 pt-6 pb-32 wide:min-h-0 wide:overflow-y-auto wide:px-9 short:pt-0">
      <div className="mb-5 flex items-baseline justify-between px-3 wide:mb-7 short:mb-2">
        <h1 className="font-display text-[2rem] font-semibold tracking-tight wide:text-[clamp(2rem,4vw,3.75rem)] wide:leading-[1.04] wide:tracking-[-0.025em] wide:short:text-2xl">
          Library
        </h1>
        <p className="text-sm text-muted">{library.length} bài hát</p>
      </div>
      <ul className="flex flex-col gap-1">
        {library.map((song) => (
          <SongRow key={song.id} song={song} />
        ))}
      </ul>
      <ErrorNotice />
      <AddMusic />
      {SYNC_URL && <SyncPanel />}
      {hasPassword && (
        <TextButton onClick={lock} className="mt-4 -ml-1">
          Khóa trang
        </TextButton>
      )}
    </main>
  )
}

function SongRow({ song }: { song: Song }) {
  const player = usePlayer()
  const isSyncing = useSyncStatus() !== 'off'
  const isCurrent = player.song.id === song.id
  const isPlaying = isCurrent && player.isPlaying
  const Icon = isPlaying ? Pause : Play

  return (
    <li
      aria-current={isCurrent || undefined}
      className="flex items-center rounded-lg transition-colors duration-200 hover:bg-white/6 aria-[current]:bg-white/8"
    >
      <button
        type="button"
        onClick={() => player.playSong(song.id)}
        aria-label={`${isPlaying ? 'Tạm dừng' : 'Phát'} ${song.title}, ${song.artist}`}
        className="group flex min-w-0 flex-1 items-center gap-4 rounded-lg p-3 text-left"
      >
        <span className="relative">
          <Artwork song={song} className="size-14 rounded-md" />
          <span className="absolute inset-0 grid place-items-center rounded-md bg-black/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Icon aria-hidden className="size-5" fill="currentColor" strokeWidth={0} />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate font-medium sm:text-lg ${isCurrent ? 'text-accent' : ''}`}
          >
            {song.title}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">{song.artist}</span>
        </span>
        {isCurrent && <EqualizerIcon playing={isPlaying} />}
        <span className="w-9 text-right text-sm text-muted tabular-nums">
          {formatTime(isCurrent ? player.duration : song.duration)}
        </span>
      </button>
      {song.isLocal && (
        <IconButton
          label={`Xóa file ${song.title} khỏi ${isSyncing ? 'mọi máy đã đồng bộ' : 'trình duyệt này'}`}
          onClick={() => player.removeLocal(song.id)}
          className="-ml-1 text-muted! sm:mr-2 sm:ml-0"
        >
          <Trash2 aria-hidden className="size-4.5" />
        </IconButton>
      )}
    </li>
  )
}
