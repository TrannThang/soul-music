import { useEffect, useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { isSynced, type Lyrics } from '../player/lyrics'
import { TextButton } from './TextButton'

/** Bù thời gian phản xạ từ lúc nghe đến lúc bấm. */
const REACTION = 0.2
/** Tua lùi một đoạn khi làm tiếp hoặc sửa câu trước, để kịp bắt nhịp. */
const LEAD_IN = 4

interface Props {
  lyrics: Lyrics
  onChange: (lyrics: Lyrics) => void
  onExit: () => void
}

export function LyricsSync({ lyrics, onChange, onExit }: Props) {
  const { isPlaying, toggle, seek, getTime } = usePlayer()
  // Lời đã canh đủ thì giữ bản cũ cho tới khi canh lại xong hết.
  const [isRedo] = useState(() => isSynced(lyrics))
  const [times, setTimes] = useState<number[]>(() =>
    isRedo ? [] : lyrics.lines.flatMap((line) => (line.time === null ? [] : [line.time])),
  )
  const { lines } = lyrics
  const index = times.length

  const rewind = (marked: number[]) => seek(Math.max((marked.at(-1) ?? 0) - LEAD_IN, 0))

  useEffect(() => {
    rewind(times)
    if (!isPlaying) toggle()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi bắt đầu canh giờ
  }, [])

  const commit = (next: number[]) => {
    setTimes(next)
    const done = next.length === lines.length
    // Lưu từng câu để không mất công nếu bài hết hoặc đóng trang giữa chừng.
    if (done || !isRedo)
      onChange({ lines: lines.map(({ text }, i) => ({ text, time: next[i] ?? null })), offset: 0 })
    if (done) onExit()
  }

  const mark = () => commit([...times, Math.max(getTime() - REACTION, times.at(-1) ?? 0)])
  const undo = () => {
    const next = times.slice(0, -1)
    commit(next)
    rewind(next)
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-2 overflow-hidden">
        <p className="text-sm text-muted tabular-nums">
          Câu {index + 1} / {lines.length}
        </p>
        <p className="line-clamp-1 text-ink/50">{lines[index - 1]?.text ?? 'Chờ câu đầu tiên'}</p>
        <p
          aria-live="polite"
          className="line-clamp-2 text-3xl leading-snug font-medium text-pretty"
        >
          {lines[index]?.text || '♪'}
        </p>
        <p className="line-clamp-1 text-ink/50">{lines[index + 1]?.text}</p>
      </div>
      <TextButton
        primary
        onClick={mark}
        disabled={!isPlaying}
        className="mt-2 h-14! w-full text-base!"
      >
        {isPlaying ? 'Bấm khi câu này bắt đầu' : 'Phát nhạc để canh tiếp'}
      </TextButton>
      <div className="-mx-4 mt-1 flex justify-between">
        <TextButton onClick={undo} disabled={index === 0}>
          Lùi một câu
        </TextButton>
        <TextButton onClick={onExit}>{isRedo ? 'Hủy, giữ bản cũ' : 'Để sau'}</TextButton>
      </div>
    </>
  )
}
