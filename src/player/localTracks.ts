import { LOCAL_ARTIST, localSongs, type Song } from '../data/songs'
import { announce } from '../sync/changes'
import { extractAudio } from './extractAudio'

/** Nhạc người dùng thêm từ máy: nằm trong IndexedDB, và trên kho đồng bộ riêng nếu đã bật. */
interface StoredTrack {
  /** Trùng id bài có sẵn thì thay file nhạc của bài đó. */
  id: string
  title: string
  duration: number
  addedAt: number
  file: Blob
}

export interface LocalTrack extends Omit<StoredTrack, 'file'> {
  url: string
}

const STORE = 'tracks'
/** Bài đã xóa và lúc xóa, để máy khác xóa theo khi đồng bộ. */
const DELETED_KEY = 'soul-deleted-tracks'

function readDeleted(): Record<string, number> {
  try {
    return (JSON.parse(localStorage.getItem(DELETED_KEY) ?? '{}') as Record<string, number> | null) ?? {}
  } catch {
    return {}
  }
}

function markDeleted(id: string, time: number | null) {
  const { [id]: _, ...rest } = readDeleted()
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify(time === null ? rest : { ...rest, [id]: time }))
  } catch {
    // Không ghi được thì chỉ xóa trên máy này.
  }
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('soul-music', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

const toLocal = ({ file, ...rest }: StoredTrack): LocalTrack => ({
  ...rest,
  url: URL.createObjectURL(file),
})

export async function loadTracks() {
  const stored = await run<StoredTrack[]>('readonly', (store) => store.getAll())
  return stored.sort((a, b) => a.addedAt - b.addedAt).map(toLocal)
}

export async function loadTrack(id: string) {
  const track = await readTrack(id)
  return track && toLocal(track)
}

export const readTrack = (id: string) =>
  run<StoredTrack | undefined>('readonly', (store) => store.get(id))

export async function deleteTrack(id: string) {
  await run('readwrite', (store) => store.delete(id))
  markDeleted(id, Date.now())
  announce('local', `track:${id}`)
}

/** Mọi bài đang có hoặc đã xóa, kèm lúc thay đổi gần nhất. */
export async function listTracks() {
  const stored = await run<StoredTrack[]>('readonly', (store) => store.getAll())
  return new Map<string, { updatedAt: number; isDeleted: boolean }>([
    ...Object.entries(readDeleted()).map(
      ([id, updatedAt]) => [id, { updatedAt, isDeleted: true }] as const,
    ),
    ...stored.map(({ id, addedAt }) => [id, { updatedAt: addedAt, isDeleted: false }] as const),
  ])
}

/** Ghi bản nhận từ máy khác (null là đã xóa), trừ khi máy này vừa có bản mới hơn. */
export async function applyTrack(
  id: string,
  updatedAt: number,
  track: Pick<StoredTrack, 'title' | 'duration' | 'file'> | null,
) {
  if (((await listTracks()).get(id)?.updatedAt ?? -1) >= updatedAt) return
  if (track) await run('readwrite', (store) => store.put({ ...track, id, addedAt: updatedAt }))
  else await run('readwrite', (store) => store.delete(id))
  markDeleted(id, track ? null : updatedAt)
}

/** Đọc thử file; báo lỗi nếu trình duyệt không phát được định dạng này. */
function readDuration(file: Blob) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    const finish = (settle: () => void) => {
      URL.revokeObjectURL(url)
      settle()
    }
    audio.onloadedmetadata = () => {
      const { duration } = audio
      finish(() => resolve(Number.isFinite(duration) ? duration : 0))
    }
    audio.onerror = () => finish(() => reject(new Error('unsupported')))
    audio.src = url
  })
}

/** Bản chỉ có tiếng nếu tách được và vẫn phát đúng độ dài, không thì file gốc. */
async function slimDown(file: Blob, duration: number) {
  const audio = await extractAudio(file)
  if (!audio) return file
  const kept = await readDuration(audio).catch(() => 0)
  return Math.abs(kept - duration) <= 1 ? audio : file
}

/** "Thế Giới Của Anh" và "the_gioi_cua_anh" đều thành "the gioi cua anh". */
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export async function addTrack(file: File, songs: Song[]): Promise<LocalTrack> {
  const duration = await readDuration(file)
  const name = file.name.replace(/\.[^.]+$/, '')
  // Tên file chứa tên bài có sẵn thì dùng luôn ảnh bìa và tên của bài đó.
  const match =
    songs.find((song) => normalize(name).includes(normalize(song.title))) ??
    localSongs.find((song) => `${normalize(name)} `.startsWith(`${normalize(song.title)} `))
  const track: StoredTrack = {
    id: match?.id ?? `local-${normalize(name).replaceAll(' ', '-') || Date.now()}`,
    title: match?.title ?? name.replaceAll('_', ' ').trim(),
    duration,
    addedAt: Date.now(),
    file: await slimDown(file, duration),
  }
  await run('readwrite', (store) => store.put(track))
  markDeleted(track.id, null)
  announce('local', `track:${track.id}`)
  return toLocal(track)
}

/** Ghép nhạc trên máy vào danh sách có sẵn. */
export function mergeLibrary(songs: Song[], tracks: LocalTrack[]): Song[] {
  const byId = new Map(tracks.map((track) => [track.id, track]))
  const builtIn = songs.map((song) => {
    const track = byId.get(song.id)
    byId.delete(song.id)
    return track ? { ...song, audio: track.url, duration: track.duration, isLocal: true } : song
  })
  const added = [...byId.values()].map((track) => ({
    id: track.id,
    title: track.title,
    artist: LOCAL_ARTIST,
    cover: '',
    ...localSongs.find((song) => song.id === track.id),
    audio: track.url,
    duration: track.duration,
    isLocal: true,
  }))
  return [...builtIn, ...added]
}
