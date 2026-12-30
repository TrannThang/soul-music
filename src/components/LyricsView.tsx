import { useEffect, useRef, useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { activeLine, isSynced, type Lyrics } from '../player/lyrics'
import { TextButton } from './TextButton'

const NUDGE = 0.5
/** Người dùng tự cuộn thì tạm ngừng cuộn theo nhạc trong khoảng này. */
const MANUAL_SCROLL_MS = 3000

interface Props {
  lyrics: Lyrics
  onChange: (lyrics: Lyrics) => void
  onEdit: () => void
  onSync: () => void
  onSearch: () => void
}

export function LyricsView({ lyrics, onChange, onEdit, onSync, onSearch }: Props) {
  const { currentTime, isPlaying, getTime, seek } = usePlayer()
  const synced = isSynced(lyrics)
  const started = lyrics.lines.some((line) => line.time !== null)
  const [active, setActive] = useState(-1)
  const list = useRef<HTMLDivElement>(null)
  const scrolledAt = useRef(0)

  // currentTime chỉ cập nhật khoảng 4 lần/giây, nên khi đang phát thì đọc trực tiếp từng khung hình.
  useEffect(() => {
    if (!synced) return
    setActive(activeLine(lyrics, getTime()))
    if (!isPlaying) return
    let frame = requestAnimationFrame(function tick() {
      setActive(activeLine(lyrics, getTime()))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [synced, lyrics, isPlaying, getTime, isPlaying ? null : currentTime])

  useEffect(() => {
    const box = list.current
    const line = box?.children[active] as HTMLElement | undefined
    if (!box || !line || performance.now() - scrolledAt.current < MANUAL_SCROLL_MS) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({
      top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2,
      behavior: still ? 'auto' : 'smooth',
    })
  }, [active])

  const onManualScroll = () => {
    scrolledAt.current = performance.now()
  }
  const nudge = (seconds: number) => onChange({ ...lyrics, offset: lyrics.offset + seconds })

  return (
    <>
      <div className="-mx-3 flex shrink-0 flex-wrap">
        {synced && (
          <>
            <TextButton
              className="px-3!"
              onClick={() => nudge(-NUDGE)}
              title="Hiện lời sớm hơn 0,5 giây"
            >
              Sớm hơn
            </TextButton>
            <TextButton
              className="px-3!"
              onClick={() => nudge(NUDGE)}
              title="Hiện lời trễ hơn 0,5 giây"
            >
              Trễ hơn
            </TextButton>
          </>
        )}
        {!synced && (
          <TextButton className="px-3!" onClick={onSearch}>
            Tìm lời tự động
          </TextButton>
        )}
        <TextButton className="px-3!" onClick={onSync}>
          {synced ? 'Canh lại' : started ? 'Canh giờ tiếp' : 'Tự canh giờ'}
        </TextButton>
        <TextButton className="px-3!" onClick={onEdit}>
          Sửa lời
        </TextButton>
      </div>
      <div
        ref={list}
        tabIndex={0}
        role="group"
        aria-label="Lời bài hát"
        onWheel={onManualScroll}
        onTouchMove={onManualScroll}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-md pt-4 pb-16 [mask-image:linear-gradient(transparent,#000_1.5rem,#000_calc(100%-3.5rem),transparent)] [scrollbar-width:none]"
      >
        {lyrics.lines.map(({ text, time }, i) =>
          synced ? (
            <button
              key={i}
              type="button"
              aria-current={i === active || undefined}
              onClick={() => {
                scrolledAt.current = 0
                seek(Math.max((time ?? 0) + lyrics.offset, 0))
              }}
              className="block w-full rounded-md py-2 text-left text-2xl leading-snug font-medium text-pretty text-ink/50 transition-colors duration-300 hover:text-ink/80 aria-[current]:text-ink wide:text-[clamp(1.5rem,2vw,2rem)]"
            >
              {text || '♪'}
            </button>
          ) : (
            <p key={i} className="py-1 text-xl leading-relaxed text-pretty text-ink/90">
              {text}
            </p>
          ),
        )}
      </div>
    </>
  )
}
