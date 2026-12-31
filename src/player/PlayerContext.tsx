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
import { onChange } from '../sync/changes'
import { startSync } from '../sync/sync'
import {
  addTrack,
  deleteTrack,
  loadTrack,
  loadTracks,
  mergeLibrary,
  type LocalTrack,
} from './localTracks'
import { isIOS } from './platform'
import { loadSaved, save } from './storage'

export type RepeatMode = 'off' | 'all' | 'one'

interface Player {
  library: Song[]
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
  /** Trả về tên các file không thêm được. */
  addFiles: (files: File[]) => Promise<string[]>
  removeLocal: (id: string) => void
  /** Vị trí chính xác lúc gọi; currentTime chỉ cập nhật khoảng 4 lần/giây. */
  getTime: () => number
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

/** Trộn ngẫu nhiên, giữ bài hiện tại ở đầu để không bị lặp lại ngay. */
function shuffledFrom(currentId: string, ids: string[]) {
  const rest = ids.filter((id) => id !== currentId)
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

  const [tracks, setTracks] = useState<LocalTrack[]>([])
  const library = useMemo(() => mergeLibrary(songs, tracks), [tracks])
  const [songId, setSongId] = useState(saved.songId)
  // Bài đã lưu có thể là nhạc trên máy, chỉ xuất hiện sau khi đọc xong IndexedDB.
  const song = library.find((s) => s.id === songId) ?? library[0]
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(song.duration)
  const [volume, setVolume] = useState(saved.volume ?? 0.8)
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null)
  const shuffle = shuffledIds !== null
  const queue = useMemo(() => {
    const ids = library.map((s) => s.id)
    if (!shuffledIds) return ids
    const kept = shuffledIds.filter((id) => ids.includes(id))
    return [...kept, ...ids.filter((id) => !kept.includes(id))]
  }, [library, shuffledIds])
  const [repeat, setRepeat] = useState<RepeatMode>('off')

  const lastVolume = useRef(volume || 0.8)
  const loadedAudio = useRef<string>(undefined)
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

  const prepare = useCallback(
    (target: Song) => {
      setHasError(false)
      setIsLoading(false)
      setCurrentTime(0)
      setDuration(target.duration)
      loadedAudio.current = target.audio
      audio.src = assetUrl(target.audio)
    },
    [audio],
  )

  const load = useCallback(
    (target: Song) => {
      setSongId(target.id)
      prepare(target)
    },
    [prepare],
  )

  const step = useCallback(
    (offset: 1 | -1) => {
      const index = queue.indexOf(song.id) + offset
      const id = queue[(index + queue.length) % queue.length]
      load(library.find((s) => s.id === id) ?? library[0])
      play()
    },
    [queue, song, library, load, play],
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
      const target = library.find((s) => s.id === id)
      if (!target) return
      if (target.id === song.id) return toggle()
      load(target)
      play()
    },
    [library, song, toggle, load, play],
  )

  const toggleMute = useCallback(() => {
    if (volume > 0) {
      lastVolume.current = volume
      setVolume(0)
    } else setVolume(lastVolume.current)
  }, [volume])

  const toggleShuffle = useCallback(() => {
    setShuffledIds(shuffle ? null : shuffledFrom(song.id, queue))
  }, [shuffle, song, queue])

  const cycleRepeat = useCallback(() => setRepeat((mode) => NEXT_REPEAT[mode]), [])

  const getTime = useCallback(() => audio.currentTime, [audio])

  const getAnalyser = useCallback(() => graph.current?.analyser ?? null, [])

  const addFiles = useCallback(async (files: File[]) => {
    const failed: string[] = []
    for (const file of files) {
      try {
        const track = await addTrack(file, songs)
        setTracks((current) => [...current.filter((t) => t.id !== track.id), track])
      } catch {
        failed.push(file.name)
      }
    }
    // Xin trình duyệt không tự dọn nhạc khi máy gần hết bộ nhớ.
    if (failed.length < files.length) void navigator.storage?.persist?.().catch(() => false)
    return failed
  }, [])

  const forget = useCallback((id: string) => {
    setTracks((current) => current.filter((t) => t.id !== id))
    if (!songs.some((s) => s.id === id))
      setSongId((current) => (current === id ? songs[0].id : current))
  }, [])

  const removeLocal = useCallback(
    (id: string) => {
      // Không xóa được thì bài vẫn còn trong danh sách.
      deleteTrack(id).then(
        () => forget(id),
        () => {},
      )
    },
    [forget],
  )

  useEffect(() => {
    let cancelled = false
    // Trình duyệt chặn IndexedDB thì vẫn dùng được các bài có sẵn.
    let stopSync = () => {}
    // Chỉ nạp lại bài vừa nhận, để bài đang phát không bị ngắt.
    const stopListening = onChange('remote', (key) => {
      if (!key.startsWith('track:')) return
      const id = key.slice('track:'.length)
      loadTrack(id).then(
        (track) => {
          if (cancelled) return
          if (track) setTracks((current) => [...current.filter((t) => t.id !== id), track])
          else forget(id)
        },
        () => {},
      )
    })
    loadTracks()
      .then(
        (loaded) => !cancelled && setTracks(loaded),
        () => {},
      )
      .then(() => {
        if (!cancelled) stopSync = startSync()
      })
    return () => {
      cancelled = true
      stopListening()
      stopSync()
    }
  }, [forget])

  // Nạp sẵn (không phát) khi mở trang, và khi bài hiện tại bị thay file hoặc bị xóa.
  useEffect(() => {
    if (loadedAudio.current !== song.audio) prepare(song)
  }, [song, prepare])

  useEffect(() => () => audio.pause(), [audio])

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
      library,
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
      addFiles,
      removeLocal,
      getTime,
      getAnalyser,
    }),
    [
      library,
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
      addFiles,
      removeLocal,
      getTime,
      getAnalyser,
    ],
  )

  return <PlayerContext value={value}>{children}</PlayerContext>
}
