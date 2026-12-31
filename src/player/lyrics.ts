import { announce } from '../sync/changes'

/** Lời bài hát do người dùng tự thêm: nằm trong localStorage, và trên kho đồng bộ nếu đã bật. */
export interface LyricLine {
  text: string
  /** Giây; null là câu không có mốc thời gian. */
  time: number | null
}

export interface Lyrics {
  lines: LyricLine[]
  /** Số giây cộng thêm vào mọi mốc: âm là hiện sớm hơn. */
  offset: number
}

const KEY = 'soul-lyrics'
/** Lúc sửa lời gần nhất theo từng bài, kể cả khi xóa lời; dùng khi đồng bộ. */
const TIMES_KEY = 'soul-lyrics-times'

function read<T>(key: string): Record<string, T> {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, T> | null) ?? {}
  } catch {
    return {}
  }
}

export const loadLyrics = (songId: string): Lyrics | null => read<Lyrics>(KEY)[songId] ?? null

/** null để xóa. Trả về false nếu trình duyệt không cho lưu. */
export function saveLyrics(songId: string, lyrics: Lyrics | null) {
  const saved = store(songId, lyrics, Date.now())
  if (saved) announce('local', `lyrics:${songId}`)
  return saved
}

function store(songId: string, lyrics: Lyrics | null, updatedAt: number) {
  const all = read<Lyrics>(KEY)
  if (lyrics) all[songId] = lyrics
  else delete all[songId]
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
    localStorage.setItem(TIMES_KEY, JSON.stringify({ ...read<number>(TIMES_KEY), [songId]: updatedAt }))
    return true
  } catch {
    return false
  }
}

/** Mọi lời đã lưu hoặc đã xóa. Lời có từ trước khi có đồng bộ mang mốc 0 nên nhường bản trên kho. */
export function listLyrics() {
  const all = read<Lyrics>(KEY)
  const times = read<number>(TIMES_KEY)
  const ids = new Set([...Object.keys(all), ...Object.keys(times)])
  return new Map(
    [...ids].map((id) => [id, { updatedAt: times[id] ?? 0, data: all[id] ?? null }] as const),
  )
}

/** Ghi bản nhận từ máy khác, trừ khi máy này vừa có bản mới hơn. */
export function applyLyrics(songId: string, updatedAt: number, lyrics: Lyrics | null) {
  if ((listLyrics().get(songId)?.updatedAt ?? -1) >= updatedAt) return
  if (!store(songId, lyrics, updatedAt)) throw new Error('storage full')
}

export const isSynced = ({ lines }: Lyrics) => lines.every((line) => line.time !== null)

const TIMESTAMP = /\[(\d+):(\d+(?:[.:]\d+)?)\]/g

/** Nhận cả lời thường lẫn định dạng LRC ("[01:23.45] câu hát"). */
export function parseLyrics(source: string): Lyrics | null {
  const rows = source.replace(/^\uFEFF/, '').split(/\r?\n/)
  const timed: { text: string; time: number }[] = []
  // Chuẩn LRC: offset tính bằng mili giây, số dương là hiện sớm hơn.
  const shift = Number(/^\[offset:\s*([+-]?\d+)\s*\]/im.exec(source)?.[1] ?? 0) / 1000

  for (const row of rows) {
    const text = row.replace(TIMESTAMP, '').replace(/<\d+:[\d.:]+>/g, '').trim()
    for (const [, minutes, seconds] of row.matchAll(TIMESTAMP))
      timed.push({ text, time: Number(minutes) * 60 + Number(seconds.replace(':', '.')) - shift })
  }
  if (timed.length > 0) return { lines: timed.sort((a, b) => a.time - b.time), offset: 0 }

  const lines = rows
    .map((row) => row.trim())
    .filter((row) => row && !/^\[[a-z]+:.*\]$/i.test(row))
    .map((text) => ({ text, time: null }))
  return lines.length > 0 ? { lines, offset: 0 } : null
}

function formatTimestamp(seconds: number) {
  const hundredths = Math.round(Math.max(seconds, 0) * 100)
  const minutes = String(Math.floor(hundredths / 6000)).padStart(2, '0')
  return `[${minutes}:${((hundredths % 6000) / 100).toFixed(2).padStart(5, '0')}]`
}

/** Chuyển ngược thành chữ để sửa; giữ mốc thời gian nếu đã canh đủ. */
export function lyricsToText(lyrics: Lyrics) {
  const synced = isSynced(lyrics)
  return lyrics.lines
    .map(({ text, time }) =>
      synced && time !== null ? `${formatTimestamp(time + lyrics.offset)} ${text}`.trim() : text,
    )
    .join('\n')
}

/** Câu đang hát tại thời điểm `time`; -1 nếu chưa tới câu đầu. */
export const activeLine = ({ lines, offset }: Lyrics, time: number) =>
  lines.findLastIndex((line) => line.time !== null && line.time + offset <= time)
