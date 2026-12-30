import { useEffect, useRef } from 'react'
import { usePlayer } from '../player/PlayerContext'

const BAR = 3
const STEP = 7
const MIN_HZ = 60
const MAX_HZ = 9000
const DECIBEL_RANGE = 70 // khoảng mặc định của AnalyserNode: -100dB đến -30dB

/**
 * Sóng nhạc mọc từ đáy khung lên: âm trầm bên trái, âm cao bên phải, phần đã nghe
 * mang màu nhấn. Dùng phổ thật của bài hát; trên iOS không đọc được phổ
 * (xem platform.ts) nên thay bằng chuyển động mô phỏng.
 */
export function Visualizer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levels = useRef<number[]>([])
  const { isPlaying, volume, duration, getTime, getAnalyser } = usePlayer()
  const live = useRef({ volume, duration })

  useEffect(() => {
    live.current = { volume, duration }
  }, [volume, duration])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const style = getComputedStyle(canvas)
    const playedColor = style.getPropertyValue('--color-accent')
    const restColor = style.getPropertyValue('--color-ink')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMoving = isPlaying && !still
    let spectrum = new Uint8Array(0)
    let width = 0
    let height = 0
    let frame = 0

    const readLevel = (analyser: AnalyserNode | null, position: number, now: number) => {
      if (!analyser) {
        const t = now / 1000
        return (
          0.4 +
          0.25 * Math.sin(t * 3.1 + position * 9) +
          0.2 * Math.sin(t * 5.3 - position * 17) +
          0.1 * Math.sin(t * 8.7 + position * 31)
        )
      }
      const hz = MIN_HZ * (MAX_HZ / MIN_HZ) ** position
      // Nội suy giữa hai mốc tần số: ở âm trầm nhiều vạch rơi vào cùng một mốc.
      const bin = (hz * analyser.fftSize) / analyser.context.sampleRate
      const low = spectrum[Math.floor(bin)] ?? 0
      const raw = low + ((spectrum[Math.ceil(bin)] ?? low) - low) * (bin % 1)
      if (raw === 0 || live.current.volume === 0) return 0
      // Bù âm lượng: vặn nhỏ tiếng không làm hiệu ứng yếu đi.
      const boost = ((-20 * Math.log10(live.current.volume)) / DECIBEL_RANGE) * 255
      // Âm cao vốn yếu hơn âm trầm, nâng dần để nửa phải không bị phẳng.
      return Math.min(((raw + boost) / 255) * (1 + position * 0.35), 1) ** 2
    }

    const draw = (now: number) => {
      const analyser = isMoving ? getAnalyser() : null
      if (analyser) {
        if (spectrum.length !== analyser.frequencyBinCount)
          spectrum = new Uint8Array(analyser.frequencyBinCount)
        analyser.getByteFrequencyData(spectrum)
      }

      ctx.clearRect(0, 0, width, height)
      const count = Math.ceil(width / STEP)
      const playedUntil = (getTime() / (live.current.duration || 1)) * width
      let settling = false

      for (let i = 0; i < count; i++) {
        const target = isMoving ? readLevel(analyser, i / count, now) : 0
        const level = (levels.current[i] ?? 0) + (target - (levels.current[i] ?? 0)) * 0.22
        levels.current[i] = level
        if (level < 0.01) continue
        settling = true

        const x = i * STEP + (STEP - BAR) / 2
        const isPlayed = x < playedUntil
        ctx.fillStyle = isPlayed ? playedColor : restColor
        ctx.globalAlpha = isPlayed ? 0.9 : 0.32
        ctx.beginPath()
        ctx.roundRect(x, height - level * height, BAR, level * height, [BAR / 2, BAR / 2, 0, 0])
        ctx.fill()
      }
      frame = isMoving || settling ? requestAnimationFrame(draw) : 0
    }

    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      cancelAnimationFrame(frame)
      draw(performance.now())
    })
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [isPlaying, getTime, getAnalyser])

  return (
    <canvas ref={canvasRef} aria-hidden className={`pointer-events-none w-full ${className}`} />
  )
}
