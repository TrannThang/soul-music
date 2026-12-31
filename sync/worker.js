/**
 * Kho đồng bộ riêng cho một người: nhạc và lời nằm trong D1, mọi yêu cầu phải kèm mã đồng bộ.
 *
 *   GET    /items                              danh sách nhạc và lời
 *   PUT    /items/:kind/:id                    { updatedAt, data } (data null để xóa)
 *   GET    /chunks/:id/:version/:position      một phần file nhạc (base64)
 *   PUT    /chunks/:id/:version/:position
 */
const MIN_CODE_LENGTH = 16
const MAX_CHUNK = 1_900_000 // D1 cho tối đa 2.000.000 byte mỗi dòng
const MAX_ITEM = 500_000

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const digest = (text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))

async function authorize(request, env) {
  if (!env.SYNC_CODE || env.SYNC_CODE.length < MIN_CODE_LENGTH)
    throw new HttpError(503, 'SYNC_CODE is not set')
  const sent = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  const [a, b] = await Promise.all([digest(sent), digest(env.SYNC_CODE)])
  if (!crypto.subtle.timingSafeEqual(a, b)) throw new HttpError(401, 'wrong code')
}

const toInteger = (value) => {
  const number = Number(value)
  if (!Number.isSafeInteger(number) || number < 0) throw new HttpError(400, 'bad number')
  return number
}

async function readBody(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) throw new HttpError(413, 'too large')
  const text = await request.text()
  if (text.length > limit) throw new HttpError(413, 'too large')
  return text
}

async function listItems(db) {
  const { results } = await db.prepare('SELECT kind, id, updated_at, data FROM items').all()
  return results.map((row) => ({
    kind: row.kind,
    id: row.id,
    updatedAt: row.updated_at,
    data: row.data === null ? null : JSON.parse(row.data),
  }))
}

async function putItem(db, kind, id, request) {
  if (kind !== 'track' && kind !== 'lyrics') throw new HttpError(404, 'not found')
  let body
  try {
    body = JSON.parse(await readBody(request, MAX_ITEM))
  } catch (error) {
    throw error instanceof HttpError ? error : new HttpError(400, 'bad json')
  }
  const updatedAt = toInteger(body?.updatedAt)
  const data = body.data ?? null

  if (kind === 'track' && data) {
    const stored = await db
      .prepare('SELECT COUNT(*) AS total FROM chunks WHERE track_id = ? AND version = ?')
      .bind(id, updatedAt)
      .first('total')
    if (stored !== toInteger(data.chunks)) throw new HttpError(409, 'missing chunks')
  }

  const statements = [
    db
      .prepare(
        `INSERT INTO items (kind, id, updated_at, data) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (kind, id) DO UPDATE SET updated_at = ?3, data = ?4
         WHERE ?3 > items.updated_at`,
      )
      .bind(kind, id, updatedAt, data && JSON.stringify(data)),
  ]
  // Dọn file cũ. Bản mới hơn đang được tải lên thì để nguyên.
  if (kind === 'track')
    statements.push(
      db
        .prepare(
          `DELETE FROM chunks WHERE track_id = ?1 AND (
             version < (SELECT updated_at FROM items WHERE kind = 'track' AND id = ?1)
             OR (version = ?2 AND ?3))`,
        )
        .bind(id, updatedAt, data ? 0 : 1),
    )
  await db.batch(statements)
}

async function handle(request, env) {
  await authorize(request, env)
  const [resource, ...rest] = new URL(request.url).pathname.slice(1).split('/')
  const parts = rest.map(decodeURIComponent)
  const { method } = request

  if (resource === 'items' && parts.length === 0 && method === 'GET')
    return Response.json(await listItems(env.DB))

  if (resource === 'items' && parts.length === 2 && method === 'PUT') {
    await putItem(env.DB, parts[0], parts[1], request)
    return new Response(null, { status: 204 })
  }

  if (resource === 'chunks' && parts.length === 3) {
    const key = [parts[0], toInteger(parts[1]), toInteger(parts[2])]
    if (method === 'GET') {
      const data = await env.DB.prepare(
        'SELECT data FROM chunks WHERE track_id = ? AND version = ? AND position = ?',
      )
        .bind(...key)
        .first('data')
      if (data === null) throw new HttpError(404, 'not found')
      return new Response(data)
    }
    if (method === 'PUT') {
      await env.DB.prepare(
        'INSERT OR REPLACE INTO chunks (track_id, version, position, data) VALUES (?, ?, ?, ?)',
      )
        .bind(...key, await readBody(request, MAX_CHUNK))
        .run()
      return new Response(null, { status: 204 })
    }
  }
  throw new HttpError(404, 'not found')
}

export default {
  async fetch(request, env) {
    let response
    if (request.method === 'OPTIONS') response = new Response(null, { status: 204 })
    else
      try {
        response = await handle(request, env)
      } catch (error) {
        if (!(error instanceof HttpError)) console.error(error)
        response = new Response(error instanceof HttpError ? error.message : 'server error', {
          status: error instanceof HttpError ? error.status : 500,
        })
      }
    response.headers.set('access-control-allow-origin', env.ALLOWED_ORIGIN)
    response.headers.set('access-control-allow-methods', 'GET, PUT')
    response.headers.set('access-control-allow-headers', 'authorization, content-type')
    response.headers.set('access-control-max-age', '86400')
    response.headers.set('cache-control', 'no-store')
    return response
  },
}
