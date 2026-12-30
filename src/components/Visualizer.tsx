import { useEffect, useRef, type RefObject } from 'react'
import { usePlayer } from '../player/PlayerContext'

const BAR = 3
const STEP = 8
const MIN_HZ = 60
const MAX_HZ = 9000
const DECIBEL_RANGE = 70 // khoảng mặc định của AnalyserNode: -100dB đến -30dB

/**
 * "Đường âm thanh" tỏa ra hai bên từ mép ảnh bìa: âm trầm sát ảnh, âm cao ra xa.
 * Dùng phổ thật của bài hát. Trên iOS không đọc được phổ (xem platform.ts) nên
 * thay bằng chuyển động mô phỏng.
 */
export function Visualizer({ artwork }: { artwork: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levels = useRef<number[]>([])
  const volumeRef = useRef(1)
  const { isPlaying, volume, getAnalyser } = usePlayer()

  useEffect(() => {
    volumeRef.current = volume
  }, [volume])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const color = getComputedStyle(canvas).color
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let spectrum = new Uint8Array(0)
    let width = 0
    let height = 0
    let gap = 0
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
      const bin = Math.round((hz * analyser.fftSize) / analyser.context.sampleRate)
      const raw = spectrum[bin] ?? 0
      if (raw === 0 || volumeRef.current === 0) return 0
      // Bù âm lượng: vặn nhỏ tiếng không làm hiệu ứng yếu đi.
      const boost = ((-20 * Math.log10(volumeRef.current)) / DECIBEL_RANGE) * 255
      return Math.min((raw + boost) / 255, 1) ** 1.8
    }

    const draw = (now: number) => {
      const analyser = isPlaying && !still ? getAnalyser() : null
      if (analyser) {
        if (spectrum.length !== analyser.frequencyBinCount)
          spectrum = new Uint8Array(analyser.frequencyBinCount)
        analyser.getByteFrequencyData(spectrum)
      }

      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = color
      const count = Math.max(Math.floor((width / 2 - gap) / STEP), 0)
      let moving = false

      for (let i = 0; i < count; i++) {
        const position = i / count
        const target = isPlaying && !still ? readLevel(analyser, position, now) : 0
        const level = (levels.current[i] ?? 0) + (target - (levels.current[i] ?? 0)) * 0.22
        levels.current[i] = level
        if (level > 0.004) moving = true

        const fade = 1 - position
        const barHeight = BAR + level * (height - BAR) * (0.35 + 0.65 * fade)
        ctx.globalAlpha = fade * (0.28 + 0.62 * Math.min(level * 1.6, 1))
        ctx.beginPath()
        for (const x of [width / 2 + gap + i * STEP, width / 2 - gap - i * STEP - BAR])
          ctx.roundRect(x, (height - barHeight) / 2, BAR, barHeight, BAR / 2)
        ctx.fill()
      }
      frame = (isPlaying && !still) || moving ? requestAnimationFrame(draw) : 0
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      gap = (artwork.current?.offsetWidth ?? 0) / 2 + 14
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      cancelAnimationFrame(frame)
      draw(performance.now())
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    if (artwork.current) observer.observe(artwork.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [artwork, isPlaying, getAnalyser])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 h-3/5 w-screen -translate-1/2 text-accent"
    />
  )
}
