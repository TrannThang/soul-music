import { Music2 } from 'lucide-react'
import { useState } from 'react'
import { assetUrl, type Song } from '../data/songs'

/** Ảnh bìa; tự chuyển sang biểu tượng nốt nhạc nếu thiếu file ảnh. */
export function Artwork({ song, className = '' }: { song: Song; className?: string }) {
  const [brokenCover, setBrokenCover] = useState<string>()

  return (
    <div className={`shrink-0 overflow-hidden bg-raised ${className}`}>
      {!song.cover || brokenCover === song.cover ? (
        <div className="grid size-full place-items-center text-muted">
          <Music2 aria-hidden className="size-1/3 max-h-40 max-w-40" strokeWidth={1.25} />
        </div>
      ) : (
        <img
          key={song.id}
          src={assetUrl(song.cover)}
          alt=""
          width={800}
          height={800}
          draggable={false}
          onError={() => setBrokenCover(song.cover)}
          className="size-full animate-[cover-in_700ms_var(--ease-soft)] object-cover"
        />
      )}
    </div>
  )
}
