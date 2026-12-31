import { SYNC_URL } from '../data/sync'
import type { Lyrics } from '../player/lyrics'

export interface TrackInfo {
  title: string
  duration: number
  type: string
  chunks: number
}

export type RemoteItem = { id: string; updatedAt: number } & (
  | { kind: 'track'; data: TrackInfo | null }
  | { kind: 'lyrics'; data: Lyrics | null }
)

export class WrongCodeError extends Error {}

/** Base64 dài thêm 1/3; phải dưới giới hạn 2 MB mỗi dòng của D1. Chia hết cho 3 để không có "=". */
const CHUNK_BYTES = 1_200_000
const TIMEOUT_MS = 60_000

async function request(code: string, path: string, init?: RequestInit) {
  const response = await fetch(SYNC_URL + path, {
    ...init,
    headers: { authorization: `Bearer ${code}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 401) throw new WrongCodeError()
  if (!response.ok) throw new Error(`sync ${response.status}`)
  return response
}

export const fetchItems = async (code: string) =>
  (await (await request(code, '/items')).json()) as RemoteItem[]

export const putItem = (code: string, { kind, id, updatedAt, data }: RemoteItem) =>
  request(code, `/items/${kind}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ updatedAt, data }),
  })

const chunkPath = (id: string, version: number, position: number) =>
  `/chunks/${encodeURIComponent(id)}/${version}/${position}`

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

function fromBase64(text: string) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Trả về số phần đã tải lên. */
export async function uploadFile(code: string, id: string, version: number, file: Blob) {
  const chunks = Math.ceil(file.size / CHUNK_BYTES)
  for (let i = 0; i < chunks; i++) {
    const body = await toBase64(file.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES))
    await request(code, chunkPath(id, version, i), { method: 'PUT', body })
  }
  return chunks
}

export async function downloadFile(code: string, id: string, version: number, info: TrackInfo) {
  const parts: Uint8Array<ArrayBuffer>[] = []
  for (let i = 0; i < info.chunks; i++)
    parts.push(fromBase64(await (await request(code, chunkPath(id, version, i))).text()))
  return new Blob(parts, { type: info.type })
}
