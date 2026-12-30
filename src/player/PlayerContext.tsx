import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { assetUrl, songs, type Song } from '../data/songs'
import { isIOS } from './platform'
import { loadSaved, save } from './storage'

export type RepeatMode = 'off' | 'all' | 'one'

interface Player {
  song: Song
  isPlaying: boolean
  isLoading: boolean
  hasError: boolean
  currentTime: number
  duration: number
  volume: number
  shuffle: boolean
  repeat: RepeatMode
  toggle: () => void
  next: () => void
  previous: () => void
  playSong: (id: string) => void
  seek: (time: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  /** null trên iOS hoặc trước lần phát đầu tiên. */
  getAnalyser: () => AnalyserNode | null
}

const PlayerContext = createContext<Player | null>(null)

export function usePlayer() {
  const player = useContext(PlayerContext)
  if (!player) throw new Error('usePlayer phải nằm trong PlayerProvider')
  return player
}

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' }

const allIds = () => songs.map((s) => s.id)

/** Trộn ngẫu nhiên, giữ bài hiện tại ở đầu để không bị lặp lại ngay. */
function shuffledFrom(currentId: string) {
  const rest = allIds().filter((id) => id !== currentId)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  return [currentId, ...rest]
}

function createAudio() {
  const audio = new Audio()
  audio.preload = 'metadata'
  return audio
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [audio] = useState(createAudio)
  const [saved] = useState(loadSaved)

  const [song, setSong] = useState(() => songs.find((s) => s.id === saved.songId) ?? songs[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(song.duration)
  const [volume, setVolume] = useState(saved.volume ?? 0.8)
  const [queue, setQueue] = useState(allIds)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')

  const lastVolume = useRef(volume || 0.8)
  const graph = useRef<{ context: AudioContext; analyser: AnalyserNode } | null>(null)

  /** Chỉ gọi sau thao tác của người dùng, nếu không trình duyệt sẽ chặn AudioContext. */
  const wakeAnalyser = useCallback(() => {
    if (isIOS) return
    if (!graph.current) {
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.82
      context.createMediaElementSource(audio).connect(analyser)
      analyser.connect(context.destination)
      graph.current = { context, analyser }
    }
    void graph.current.context.resume()
  }, [audio])

  const play = useCallback(() => {
    wakeAnalyser()
    // File lỗi đi qua sự kiện "error"; còn lại (bị ngắt do đổi bài, bị trình duyệt
    // chặn) thì đồng bộ lại nút bấm với trạng thái thật của audio.
    audio.play().catch(() => setIsPlaying(!audio.paused && !audio.error))
  }, [audio, wakeAnalyser])

  const load = useCallback(
    (target: Song) => {
      setSong(target)
      setHasError(false)
      setIsLoading(false)
      setCurrentTime(0)
      setDuration(target.duration)
      audio.src = assetUrl(target.audio)
    },
    [audio],
  )

  const step = useCallback(
    (offset: 1 | -1) => {
      const index = queue.indexOf(song.id) + offset
      const id = queue[(index + queue.length) % queue.length]
      load(songs.find((s) => s.id === id) ?? songs[0])
      play()
    },
    [queue, song, load, play],
  )

  const next = useCallback(() => step(1), [step])

  const seek = useCallback(
    (time: number) => {
      if (audio.readyState === 0) return
      audio.currentTime = time
      setCurrentTime(time)
    },
    [audio],
  )

  const previous = useCallback(() => {
    // Như các player quen thuộc: đang nghe dở thì về đầu bài trước.
    if (audio.currentTime > 3) seek(0)
    else step(-1)
  }, [audio, seek, step])

  const toggle = useCallback(() => {
    if (hasError) {
      load(song)
      play()
    } else if (audio.paused) play()
    else audio.pause()
  }, [audio, hasError, song, load, play])

  const playSong = useCallback(
    (id: string) => {
      const target = songs.find((s) => s.id === id)
      if (!target) return
      if (target.id === song.id) return toggle()
      load(target)
      play()
    },
    [song, toggle, load, play],
  )

  const toggleMute = useCallback(() => {
    if (volume > 0) {
      lastVolume.current = volume
      setVolume(0)
    } else setVolume(lastVolume.current)
  }, [volume])

  const toggleShuffle = useCallback(() => {
    setQueue(shuffle ? allIds() : shuffledFrom(song.id))
    setShuffle(!shuffle)
  }, [shuffle, song])

  const cycleRepeat = useCallback(() => setRepeat((mode) => NEXT_REPEAT[mode]), [])

  const getAnalyser = useCallback(() => graph.current?.analyser ?? null, [])

  // Nạp sẵn bài đã lưu khi mở trang, không tự phát.
  useEffect(() => {
    audio.src = assetUrl(song.audio)
    return () => audio.pause()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần
  }, [audio])

  useEffect(() => {
    audio.volume = volume
  }, [audio, volume])

  useEffect(() => save({ songId: song.id, volume }), [song, volume])

  useEffect(() => {
    const onEnded = () => {
      const isLast = queue.indexOf(song.id) === queue.length - 1
      if (repeat === 'one') {
        seek(0)
        play()
      } else if (!isLast || repeat === 'all') next()
    }
    const onError = () => {
      setHasError(true)
      setIsPlaying(false)
      setIsLoading(false)
    }
    const onDuration = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    }
    const handlers: Record<string, () => void> = {
      play: () => setIsPlaying(true),
      pause: () => setIsPlaying(false),
      waiting: () => setIsLoading(true),
      playing: () => setIsLoading(false),
      timeupdate: () => setCurrentTime(audio.currentTime),
      durationchange: onDuration,
      ended: onEnded,
      error: onError,
    }
    for (const [name, handler] of Object.entries(handlers)) audio.addEventListener(name, handler)
    return () => {
      for (const [name, handler] of Object.entries(handlers))
        audio.removeEventListener(name, handler)
    }
  }, [audio, queue, song, repeat, next, play, seek])

  const value = useMemo<Player>(
    () => ({
      song,
      isPlaying,
      isLoading,
      hasError,
      currentTime,
      duration,
      volume,
      shuffle,
      repeat,
      toggle,
      next,
      previous,
      playSong,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      getAnalyser,
    }),
    [
      song,
      isPlaying,
      isLoading,
      hasError,
      currentTime,
      duration,
      volume,
      shuffle,
      repeat,
      toggle,
      next,
      previous,
      playSong,
      seek,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      getAnalyser,
    ],
  )

  return <PlayerContext value={value}>{children}</PlayerContext>
}
