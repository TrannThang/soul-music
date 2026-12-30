import { useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { loadLyrics, saveLyrics, type Lyrics } from '../player/lyrics'
import { LyricsEditor } from './LyricsEditor'
import { LyricsSync } from './LyricsSync'
import { LyricsView } from './LyricsView'

/** Đặt key={song.id} khi dùng để mỗi bài có trạng thái riêng. */
export function LyricsPanel() {
  const { song } = usePlayer()
  const [lyrics, setLyrics] = useState(() => loadLyrics(song.id))
  const [mode, setMode] = useState<'view' | 'edit' | 'sync'>('view')
  const [saveFailed, setSaveFailed] = useState(false)

  const update = (next: Lyrics | null) => {
    setLyrics(next)
    setSaveFailed(!saveLyrics(song.id, next))
  }

  return (
    <div className="flex h-full animate-[fade-in_400ms_ease-out] flex-col">
      {!lyrics || mode === 'edit' ? (
        <LyricsEditor
          lyrics={lyrics}
          onSave={(next) => {
            update(next)
            setMode('view')
          }}
          onCancel={() => setMode('view')}
        />
      ) : mode === 'sync' ? (
        <LyricsSync lyrics={lyrics} onChange={update} onExit={() => setMode('view')} />
      ) : (
        <LyricsView
          lyrics={lyrics}
          onChange={update}
          onEdit={() => setMode('edit')}
          onSync={() => setMode('sync')}
        />
      )}
      <p role="alert" className="mt-2 text-center text-sm text-danger empty:hidden">
        {saveFailed && 'Trình duyệt không cho lưu, lời sẽ mất khi đóng trang.'}
      </p>
    </div>
  )
}
