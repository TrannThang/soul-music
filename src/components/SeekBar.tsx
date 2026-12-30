import { useRef, useState, type CSSProperties } from 'react'
import { formatTime } from '../format'
import { usePlayer } from '../player/PlayerContext'

/** Kéo thì chỉ xem trước vị trí, thả tay mới tua, để nhạc không bị giật. */
export function SeekBar({ variant }: { variant: 'full' | 'edge' }) {
  const { currentTime, duration, hasError, seek } = usePlayer()
  const [draft, setDraft] = useState<number | null>(null)
  const pending = useRef<number | null>(null)
  const dragging = useRef(false)

  const shown = Math.min(draft ?? currentTime, duration)

  const startDrag = () => {
    dragging.current = true
    const finish = () => {
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      dragging.current = false
      if (pending.current !== null) seek(pending.current)
      pending.current = null
      setDraft(null)
    }
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }

  const input = (
    <input
      type="range"
      className={`slider ${variant === 'edge' ? 'slider-edge [--slider-color:var(--color-accent)]' : ''}`}
      style={{ '--fill': `${duration ? (shown / duration) * 100 : 0}%` } as CSSProperties}
      min={0}
      max={duration || 1}
      step={0.1}
      value={shown}
      disabled={hasError}
      aria-label="Vị trí phát"
      aria-valuetext={`${formatTime(shown)} trên ${formatTime(duration)}`}
      onPointerDown={startDrag}
      onKeyDown={(event) => {
        // Bước mặc định 0,1 giây quá nhỏ khi dùng phím mũi tên.
        const offset = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key]
        if (!offset) return
        event.preventDefault()
        seek(Math.min(Math.max(currentTime + offset, 0), duration))
      }}
      onChange={(event) => {
        const time = Number(event.target.value)
        if (dragging.current) {
          pending.current = time
          setDraft(time)
        } else seek(time)
      }}
    />
  )

  if (variant === 'edge') return input

  return (
    <div>
      {input}
      <div className="flex justify-between text-[13px] text-muted tabular-nums">
        <span>{formatTime(shown)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  )
}
