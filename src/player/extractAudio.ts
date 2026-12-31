/**
 * Bỏ phần hình của MP4, chép nguyên phần tiếng sang file M4A (không nén lại).
 * Trả về null nếu file không có hình hoặc có cấu trúc lạ; khi đó cứ dùng file gốc.
 */
type Bytes = Uint8Array<ArrayBuffer>

interface Box {
  type: string
  /** Cả hộp, gồm phần đầu. */
  bytes: Bytes
  body: Bytes
}

const viewOf = (bytes: Bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
const typeAt = (bytes: Bytes, offset: number) =>
  String.fromCharCode(...bytes.subarray(offset, offset + 4))

/** Đọc phần đầu hộp tại vị trí 0 của `bytes`; `available` là số byte còn lại của file. */
function readHeader(bytes: Bytes, available: number) {
  if (bytes.length < 8) throw new Error('bad box')
  const view = viewOf(bytes)
  let size = view.getUint32(0)
  let header = 8
  if (size === 1) {
    size = Number(view.getBigUint64(8))
    header = 16
  } else if (size === 0) size = available
  if (size < header || size > available) throw new Error('bad box')
  return { type: typeAt(bytes, 4), size, header }
}

function readBoxes(bytes: Bytes) {
  const boxes: Box[] = []
  for (let offset = 0; offset < bytes.length; ) {
    const { type, size, header } = readHeader(bytes.subarray(offset), bytes.length - offset)
    const box = bytes.subarray(offset, offset + size)
    boxes.push({ type, bytes: box, body: box.subarray(header) })
    offset += size
  }
  return boxes
}

function find(bytes: Bytes, ...path: string[]): Bytes {
  const [type, ...rest] = path
  const box = readBoxes(bytes).find((child) => child.type === type)
  if (!box) throw new Error(`missing ${type}`)
  return rest.length > 0 ? find(box.body, ...rest) : box.body
}

function concat(parts: Bytes[]) {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

function makeBox(type: string, ...parts: Bytes[]) {
  const box = concat([new Uint8Array(8), ...parts])
  viewOf(box).setUint32(0, box.length)
  for (let i = 0; i < 4; i++) box[4 + i] = type.charCodeAt(i)
  return box
}

const handlerOf = (track: Box) => typeAt(find(track.body, 'mdia', 'hdlr'), 8)

/** Vị trí và độ dài từng đoạn dữ liệu của một track trong file gốc. */
function readChunks(table: Bytes) {
  const boxes = readBoxes(table)
  const wide = boxes.find((box) => box.type === 'co64')
  const offsets = viewOf(wide?.body ?? find(table, 'stco'))
  const runs = viewOf(find(table, 'stsc'))
  const sizes = viewOf(find(table, 'stsz'))
  const sameSize = sizes.getUint32(4)
  const runCount = runs.getUint32(4)

  const chunks: { start: number; size: number }[] = []
  let sample = 0
  let run = 0
  for (let i = 0; i < offsets.getUint32(4); i++) {
    while (run + 1 < runCount && runs.getUint32(8 + (run + 1) * 12) <= i + 1) run++
    let size = 0
    for (let n = runs.getUint32(8 + run * 12 + 4); n > 0; n--, sample++)
      size += sameSize || sizes.getUint32(12 + sample * 4)
    const start = wide ? Number(offsets.getBigUint64(8 + i * 8)) : offsets.getUint32(8 + i * 4)
    chunks.push({ start, size })
  }
  if (sample !== sizes.getUint32(8)) throw new Error('bad sample table')
  return chunks
}

/** Dựng lại track với bảng vị trí mới, các phần khác giữ nguyên. */
function replaceOffsets({ type, bytes, body }: Box, table: Bytes): Bytes {
  if (type === 'stco' || type === 'co64') return table
  if (!['trak', 'mdia', 'minf', 'stbl'].includes(type)) return bytes
  const kept = readBoxes(body).filter((child) => child.type !== 'tref') // trỏ tới track đã bỏ
  return makeBox(type, ...kept.map((child) => replaceOffsets(child, table)))
}

/** Thời lượng chung lấy theo phần tiếng, vì phần hình có thể dài hơn. */
function withDuration(header: Box, track: Box) {
  const copy = header.bytes.slice()
  const trackHeader = find(track.body, 'tkhd')
  if (copy[8] === 0 && trackHeader[0] === 0)
    viewOf(copy).setUint32(24, viewOf(trackHeader).getUint32(20))
  return copy
}

function makeOffsets(chunks: { size: number }[], first: number) {
  const table = new Uint8Array(8 + chunks.length * 4)
  const view = viewOf(table)
  view.setUint32(4, chunks.length)
  let offset = first
  chunks.forEach(({ size }, i) => {
    view.setUint32(8 + i * 4, offset)
    offset += size
  })
  return makeBox('stco', table)
}

const readSlice = async (file: Blob, start: number, end: number) =>
  new Uint8Array(await file.slice(start, end).arrayBuffer())

async function readMovie(file: Blob) {
  let movie: Bytes | null = null
  for (let offset = 0; offset < file.size; ) {
    const { type, size, header } = readHeader(
      await readSlice(file, offset, offset + 16),
      file.size - offset,
    )
    if (offset === 0 && type !== 'ftyp') return null
    if (type === 'moof') return null // MP4 chia đoạn: vị trí dữ liệu nằm rải rác
    if (type === 'moov') movie = await readSlice(file, offset + header, offset + size)
    offset += size
  }
  return movie
}

export async function extractAudio(file: Blob): Promise<Blob | null> {
  try {
    const movie = await readMovie(file)
    if (!movie) return null
    const boxes = readBoxes(movie)
    const tracks = boxes.filter((box) => box.type === 'trak')
    const track = tracks.find((box) => handlerOf(box) === 'soun')
    const header = boxes.find((box) => box.type === 'mvhd')
    if (!track || !header || !tracks.some((box) => handlerOf(box) === 'vide')) return null

    const chunks = readChunks(find(track.body, 'mdia', 'minf', 'stbl'))
    const brand = new TextEncoder().encode('M4A \0\0\0\0M4A mp42isom')
    const fileType = makeBox('ftyp', brand)
    const buildMovie = (first: number) =>
      makeBox('moov', withDuration(header, track), replaceOffsets(track, makeOffsets(chunks, first)))
    // Độ dài moov không phụ thuộc vị trí bên trong, nên dựng thử một lần để biết chỗ bắt đầu.
    const dataStart = fileType.length + buildMovie(0).length + 8
    const dataHeader = makeBox('mdat')
    viewOf(dataHeader).setUint32(0, 8 + chunks.reduce((total, { size }) => total + size, 0))

    return new Blob(
      [
        fileType,
        buildMovie(dataStart),
        dataHeader,
        ...chunks.map(({ start, size }) => file.slice(start, start + size)),
      ],
      { type: 'audio/mp4' },
    )
  } catch {
    return null
  }
}
