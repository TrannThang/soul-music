import { useEffect, useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { loadLyrics, saveLyrics, type Lyrics } from '../player/lyrics'
import { onChange } from '../sync/changes'
import { LyricsEditor } from './LyricsEditor'
import { LyricsEmpty } from './LyricsEmpty'
import { LyricsSearch } from './LyricsSearch'
import { LyricsView } from './LyricsView'
import { TextButton } from './TextButton'

/** Đặt key={song.id} khi dùng để mỗi bài có trạng thái riêng. */
export function LyricsPanel() {
  const { song } = usePlayer()
  const [lyrics, setLyrics] = useState(() => loadLyrics(song.id))
  const [mode, setMode] = useState<'view' | 'edit' | 'search'>('view')
  /** Lời cũ vừa bị kết quả tìm kiếm thay, để hoàn tác. */
  const [replaced, setReplaced] = useState<Lyrics | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(
    () =>
      onChange('remote', (key) => {
        if (key !== `lyrics:${song.id}`) return
        setLyrics(loadLyrics(song.id))
        setReplaced(null)
      }),
    [song.id],
  )

  const update = (next: Lyrics | null) => {
    setLyrics(next)
    setSaveFailed(!saveLyrics(song.id, next))
  }

  return (
    <div className="flex h-full animate-[fade-in_400ms_ease-out] flex-col">
      {mode === 'search' ? (
        <LyricsSearch
          onFound={(found) => {
            setReplaced(lyrics)
            update(found)
            setMode('view')
          }}
          onExit={() => setMode('view')}
        />
      ) : mode === 'edit' ? (
        <LyricsEditor
          lyrics={lyrics}
          onSearch={() => setMode('search')}
          onSave={(next) => {
            setReplaced(null)
            update(next)
            setMode('view')
          }}
          onCancel={() => setMode('view')}
        />
      ) : !lyrics ? (
        <LyricsEmpty onSearch={() => setMode('search')} onEdit={() => setMode('edit')} />
      ) : (
        <LyricsView
          lyrics={lyrics}
          onEdit={() => setMode('edit')}
          onSearch={() => setMode('search')}
        />
      )}
      {replaced && mode === 'view' && (
        <p className="flex items-center text-sm text-muted">
          Đã thay lời cũ.
          <TextButton
            className="px-3! text-accent!"
            onClick={() => {
              update(replaced)
              setReplaced(null)
            }}
          >
            Hoàn tác
          </TextButton>
        </p>
      )}
      <p role="alert" className="mt-2 text-sm text-danger empty:hidden">
        {saveFailed && 'Trình duyệt không cho lưu, lời sẽ mất khi đóng trang.'}
      </p>
    </div>
  )
}
