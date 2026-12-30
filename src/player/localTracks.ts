import { LOCAL_ARTIST, type Song } from '../data/songs'

/** Nhạc người dùng thêm từ máy: chỉ nằm trong IndexedDB của trình duyệt này, không tải lên đâu cả. */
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

export const deleteTrack = (id: string) => run('readwrite', (store) => store.delete(id))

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
  const match = songs.find((song) => normalize(name).includes(normalize(song.title)))
  const track: StoredTrack = {
    id: match?.id ?? `local-${normalize(name).replaceAll(' ', '-') || Date.now()}`,
    title: match?.title ?? name.replaceAll('_', ' ').trim(),
    duration,
    addedAt: Date.now(),
    file,
  }
  await run('readwrite', (store) => store.put(track))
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
    audio: track.url,
    duration: track.duration,
    isLocal: true,
  }))
  return [...builtIn, ...added]
}
