import { assetUrl } from '../data/songs'
import { usePlayer } from '../player/PlayerContext'

/** Ánh sáng nền lấy từ ảnh bìa đang phát. */
export function Backdrop() {
  const { song } = usePlayer()
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ground">
      <div
        key={song.id}
        className="absolute -inset-[15%] animate-[fade-in_1.2s_ease-out] bg-cover bg-center opacity-30 blur-[90px]"
        style={song.cover ? { backgroundImage: `url("${assetUrl(song.cover)}")` } : undefined}
      />
      <div className="absolute inset-0 bg-linear-to-b from-ground/30 via-ground/45 to-ground" />
    </div>
  )
}
