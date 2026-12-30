import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatTime } from '../format'
import { usePlayer } from '../player/PlayerContext'
import { parseLyrics, type Lyrics } from '../player/lyrics'
import { confidentMatch, searchLyrics, type LyricsMatch } from '../player/lyricsSearch'
import { TextButton } from './TextButton'

interface Props {
  onFound: (lyrics: Lyrics) => void
  onExit: () => void
}

export function LyricsSearch({ onFound, onExit }: Props) {
  const { song, duration } = usePlayer()
  const [matches, setMatches] = useState<LyricsMatch[] | null>(null)
  const [failed, setFailed] = useState(false)

  const choose = (match: LyricsMatch) => {
    const lyrics = parseLyrics(match.text)
    if (lyrics) onFound(lyrics)
  }

  useEffect(() => {
    const controller = new AbortController()
    searchLyrics(song, duration, controller.signal).then(
      (found) => {
        if (controller.signal.aborted) return
        const best = confidentMatch(found, song, duration)
        if (best) choose(best)
        else setMatches(found)
      },
      () => !controller.signal.aborted && setFailed(true),
    )
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tìm một lần khi mở
  }, [])

  const message = failed
    ? 'Không kết nối được thư viện lời. Kiểm tra mạng rồi thử lại sau.'
    : matches?.length === 0
      ? 'Không tìm thấy lời cho bài này. Bạn có thể dán lời rồi tự canh giờ.'
      : ''

  return (
    <>
      <div aria-live="polite" className="flex min-h-0 flex-1 flex-col">
        {!matches && !failed ? (
          <p className="m-auto flex items-center gap-3 text-muted">
            <LoaderCircle aria-hidden className="size-5 animate-spin" />
            Đang tìm lời…
          </p>
        ) : message ? (
          <p className="m-auto max-w-xs text-center text-pretty text-muted">{message}</p>
        ) : (
          <>
            <p className="px-3 pb-2 text-sm text-muted">
              Chọn bản đúng ca sĩ. File của bạn dài {formatTime(duration)}.
            </p>
            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl bg-black/25 p-1.5">
              {matches?.map((match) => (
                <li key={match.id}>
                  <button
                    type="button"
                    onClick={() => choose(match)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-200 hover:bg-white/8"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{match.artist}</span>
                      <span className="block truncate text-sm text-muted">
                        {match.title}
                        {match.isSynced ? '' : ' · chưa có mốc giờ'}
                      </span>
                    </span>
                    <span className="text-sm text-muted tabular-nums">
                      {formatTime(match.duration)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="pl-3 text-[13px] text-muted">Nguồn: lrclib.net</span>
        <TextButton onClick={onExit}>Quay lại</TextButton>
      </div>
    </>
  )
}
