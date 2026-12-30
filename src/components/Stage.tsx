import { usePlayer } from '../player/PlayerContext'
import { Artwork } from './Artwork'

/** Ảnh bìa tràn mép; phần đáy tối dần để sóng nhạc phía trước luôn đọc được. */
export function Stage({ className = '' }: { className?: string }) {
  const { song } = usePlayer()
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Artwork song={song} className="size-full" />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-black/60 to-transparent"
      />
    </div>
  )
}
