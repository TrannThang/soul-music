import { LOCAL_ARTIST, UNKNOWN_ARTIST, type Song } from '../data/songs'
import { normalize } from './localTracks'

/** Một kết quả từ lrclib.net, thư viện lời do cộng đồng đóng góp. */
export interface LyricsMatch {
  id: number
  title: string
  artist: string
  duration: number
  isSynced: boolean
  text: string
}

interface ApiRecord {
  id: number
  trackName: string
  artistName: string
  duration: number
  plainLyrics: string | null
  syncedLyrics: string | null
}

const ENDPOINT = 'https://lrclib.net/api/search'
const TIMEOUT_MS = 15_000
const MAX_RESULTS = 12
/** Lệch không quá chừng này thì coi là cùng một bản thu. */
const SAME_RECORDING_SECONDS = 2

/** So theo từ nguyên vẹn: "anh" không khớp với "nhanh". */
const containsWords = (text: string, words: string) => ` ${text} `.includes(` ${words} `)

const knownArtist = ({ artist }: Song) =>
  artist === UNKNOWN_ARTIST || artist === LOCAL_ARTIST ? '' : artist

/** Chỉ xét nghệ sĩ chính, vì mỗi nơi ghi phần "feat." một kiểu. */
function isByArtist(match: LyricsMatch, song: Song) {
  const [mainArtist] = knownArtist(song).split(',')
  return mainArtist !== '' && normalize(match.artist).includes(normalize(mainArtist))
}

async function request(params: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(`${ENDPOINT}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })
  if (!response.ok) throw new Error(`lrclib ${response.status}`)
  return (await response.json()) as ApiRecord[]
}

/** Chỉ gửi tên bài và nghệ sĩ. Xếp theo: đúng nghệ sĩ, có mốc giờ, thời lượng gần nhất. */
export async function searchLyrics(song: Song, duration: number, signal: AbortSignal) {
  // Bỏ phần như "(Official MV)" trong tên file.
  const title = song.title.replace(/[([][^)\]]*[)\]]/g, ' ').replace(/\s+/g, ' ').trim() || song.title
  const artist = knownArtist(song)
  const queries = [request({ q: `${title} ${artist}`.trim() }, signal)]
  if (artist) queries.push(request({ track_name: title }, signal))

  const settled = await Promise.allSettled(queries)
  const succeeded = settled.filter((result) => result.status === 'fulfilled')
  if (succeeded.length === 0) throw new Error('lrclib unavailable')

  const wanted = normalize(title)
  // Tên file nhạc thêm từ máy có thể kèm tên ca sĩ, nên xét cả chiều ngược lại.
  const isFileName = artist === '' && song.artist === LOCAL_ARTIST
  const matches = new Map<string, LyricsMatch>()
  for (const record of succeeded.flatMap((result) => result.value)) {
    const text = record.syncedLyrics || record.plainLyrics
    const found = normalize(record.trackName)
    const isSameTitle =
      containsWords(found, wanted) || (isFileName && found !== '' && containsWords(wanted, found))
    if (!text || !isSameTitle) continue
    // Thư viện có nhiều mục trùng: cùng ca sĩ, cùng thời lượng thì giữ một, ưu tiên có mốc giờ.
    const key = `${normalize(record.artistName)}|${Math.round(record.duration)}`
    if (matches.get(key)?.isSynced || (matches.has(key) && !record.syncedLyrics)) continue
    matches.set(key, {
      id: record.id,
      title: record.trackName,
      artist: record.artistName,
      duration: record.duration,
      isSynced: Boolean(record.syncedLyrics),
      text,
    })
  }

  const distance = (match: LyricsMatch) => Math.abs(match.duration - duration)
  return [...matches.values()]
    .sort(
      (a, b) =>
        Number(isByArtist(b, song)) - Number(isByArtist(a, song)) ||
        Number(b.isSynced) - Number(a.isSynced) ||
        distance(a) - distance(b),
    )
    .slice(0, MAX_RESULTS)
}

/** Kết quả đủ chắc để dùng ngay: đúng nghệ sĩ, có mốc giờ, cùng thời lượng. */
export function confidentMatch(matches: LyricsMatch[], song: Song, duration: number) {
  return matches.find(
    (match) =>
      match.isSynced &&
      Math.abs(match.duration - duration) <= SAME_RECORDING_SECONDS &&
      isByArtist(match, song),
  )
}
