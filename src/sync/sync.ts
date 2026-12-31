import { SYNC_URL } from '../data/sync'
import { applyLyrics, listLyrics } from '../player/lyrics'
import { applyTrack, listTracks, readTrack } from '../player/localTracks'
import { downloadFile, fetchItems, putItem, uploadFile, WrongCodeError, type RemoteItem } from './api'
import { announce, onChange } from './changes'

export type SyncStatus = 'off' | 'syncing' | 'done' | 'failed' | 'wrong-code'

const KEY = 'soul-sync-code'

function readCode() {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

let code = SYNC_URL ? readCode() : ''
let status: SyncStatus = code ? 'syncing' : 'off'
let running = false
let again = false
const listeners = new Set<() => void>()

function setStatus(next: SyncStatus) {
  status = next
  listeners.forEach((listener) => listener())
}

export const getStatus = () => status
export const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

interface LocalItem {
  updatedAt: number
  isDeleted: boolean
}

async function pull(item: RemoteItem) {
  if (item.kind === 'lyrics') applyLyrics(item.id, item.updatedAt, item.data)
  else {
    const file = item.data && (await downloadFile(code, item.id, item.updatedAt, item.data))
    await applyTrack(
      item.id,
      item.updatedAt,
      item.data && file && { title: item.data.title, duration: item.data.duration, file },
    )
  }
  announce('remote', `${item.kind}:${item.id}`)
}

async function pushTrack(id: string, { updatedAt, isDeleted }: LocalItem) {
  if (isDeleted) return putItem(code, { kind: 'track', id, updatedAt, data: null })
  const track = await readTrack(id)
  if (track?.addedAt !== updatedAt) return // vừa bị đổi, lượt sau xử lý
  const chunks = await uploadFile(code, id, updatedAt, track.file)
  const { title, duration, file } = track
  await putItem(code, {
    kind: 'track',
    id,
    updatedAt,
    data: { title, duration, type: file.type, chunks },
  })
}

/** Với mỗi mục, bản sửa sau cùng thắng, dù là thêm, sửa hay xóa. */
async function syncOnce() {
  const remote = await fetchItems(code)
  const tracks = await listTracks()
  const lyrics = listLyrics()
  const failures: unknown[] = []
  // Một bài lỗi (ví dụ điện thoại hết chỗ) không được chặn các bài còn lại.
  const attempt = async (action: () => unknown) => {
    try {
      await action()
    } catch (error) {
      if (error instanceof WrongCodeError) throw error
      failures.push(error)
    }
  }

  // Lời trước vì nhẹ, nhạc sau.
  remote.sort((a, b) => a.kind.localeCompare(b.kind))
  for (const item of remote) {
    const local = item.kind === 'track' ? tracks.get(item.id) : lyrics.get(item.id)
    if (item.updatedAt > (local?.updatedAt ?? -1)) await attempt(() => pull(item))
  }
  const remoteAt = new Map(remote.map((item) => [`${item.kind}:${item.id}`, item.updatedAt]))
  for (const [id, { updatedAt, data }] of lyrics)
    if (updatedAt > (remoteAt.get(`lyrics:${id}`) ?? -1))
      // Mốc 0 lên kho thành 1, để máy khác cũng đang ở mốc 0 nhận bản này.
      await attempt(() => putItem(code, { kind: 'lyrics', id, updatedAt: updatedAt || 1, data }))
  for (const [id, local] of tracks)
    if (local.updatedAt > (remoteAt.get(`track:${id}`) ?? -1))
      await attempt(() => pushTrack(id, local))
  if (failures.length > 0) throw failures[0]
}

export async function syncNow() {
  if (!code) return
  if (running) {
    again = true
    return
  }
  running = true
  setStatus('syncing')
  let result: SyncStatus = 'done'
  do {
    again = false
    try {
      await syncOnce()
      result = 'done'
    } catch (error) {
      result = error instanceof WrongCodeError ? 'wrong-code' : 'failed'
    }
  } while (again && code)
  running = false
  setStatus(code ? result : 'off')
}

export function connect(newCode: string) {
  code = newCode.trim()
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Không lưu được thì lần sau nhập lại.
  }
  return syncNow()
}

/** Nhạc và lời trên máy này vẫn còn, chỉ ngừng đồng bộ. */
export function disconnect() {
  code = ''
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Không có gì để xóa.
  }
  setStatus('off')
}

/** Đồng bộ khi mở trang, khi quay lại trang, khi có mạng lại và sau mỗi thay đổi. */
export function startSync() {
  if (!SYNC_URL) return () => {}
  const run = () => void syncNow()
  const onVisible = () => document.visibilityState === 'visible' && run()
  const stopListening = onChange('local', run)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', run)
  run()
  return () => {
    stopListening()
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', run)
  }
}
