// Catalog service for the pet shop. Implements the API described in README.md.
// Bindings: DB (D1), PHOTOS (R2). Secrets: ADMIN_EMAIL, ADMIN_PASSWORD.

const SESSION_SECONDS = 12 * 60 * 60
const MAX_ATTEMPTS = 8
const ATTEMPT_WINDOW = 15 * 60
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const MAX_JSON_BYTES = 64 * 1024
const PHOTO_PATH = /^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
// Keep in step with src/data/pets.js and the CHECK in schema.sql.
const PET_TYPES = ['dog', 'cat', 'bird', 'fish', 'small-pet']

class ApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}
const fail = (status, message, code) => {
  throw new ApiError(status, message, code)
}

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const empty = (headers = {}) => new Response(null, { status: 204, headers })
const now = () => Math.floor(Date.now() / 1000)

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// ---------- Sign-in ----------

const isSecure = (url) => url.protocol === 'https:'
const cookieName = (url) => (isSecure(url) ? '__Host-admin' : 'admin')
const cookie = (url, value, maxAge) =>
  `${cookieName(url)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isSecure(url) ? '; Secure' : ''}`

function readToken(request, url) {
  const prefix = cookieName(url) + '='
  const part = (request.headers.get('Cookie') ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(prefix))
  return part ? part.slice(prefix.length) : ''
}

const adminEmail = (env) => String(env.ADMIN_EMAIL ?? '').trim().toLowerCase()
const isSetUp = (env) => Boolean(adminEmail(env) && env.ADMIN_PASSWORD)
// Changing the email or password signs every session out.
const passwordTag = (env) => sha256(JSON.stringify(['session', adminEmail(env), env.ADMIN_PASSWORD]))

async function hasSession(request, env, url) {
  const token = readToken(request, url)
  if (!token || !isSetUp(env)) return false
  const row = await env.DB.prepare('SELECT 1 FROM sessions WHERE token_hash = ? AND password_tag = ? AND expires_at > ?')
    .bind(await sha256(token), await passwordTag(env), now())
    .first()
  return Boolean(row)
}

async function login(request, env, url) {
  if (!isSetUp(env)) fail(503, 'Admin sign-in is not set up yet.')
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local'
  // Count the attempt before checking it, so parallel guesses are limited too.
  const attempt = await env.DB.prepare(
    `INSERT INTO login_attempts (ip, count, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT (ip) DO UPDATE SET
       count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
     RETURNING count`,
  ).bind(ip, now() + ATTEMPT_WINDOW, now()).first()
  if (attempt.count > MAX_ATTEMPTS) fail(429, 'Too many attempts. Try again in 15 minutes.')

  const data = await readJson(request)
  // Comparing fixed-length hashes avoids leaking the password through timing.
  const [given, expected] = await Promise.all(
    [[String(data.email ?? '').trim().toLowerCase(), String(data.password ?? '')], [adminEmail(env), env.ADMIN_PASSWORD]]
      .map((pair) => sha256(JSON.stringify(pair))),
  )
  if (given !== expected) fail(401, 'Wrong email or password.')

  const token = crypto.randomUUID() + crypto.randomUUID()
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now()),
    env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip),
    env.DB.prepare('INSERT INTO sessions (token_hash, password_tag, expires_at) VALUES (?, ?, ?)')
      .bind(await sha256(token), await passwordTag(env), now() + SESSION_SECONDS),
  ])
  return empty({ 'Set-Cookie': cookie(url, token, SESSION_SECONDS) })
}

// ---------- Input checks ----------

async function readBody(request, limit) {
  const tooBig = () => fail(413, 'That upload is too large.')
  if (Number(request.headers.get('Content-Length') ?? 0) > limit) tooBig()
  const chunks = []
  let size = 0
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength
    if (size > limit) tooBig()
    chunks.push(chunk)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

async function readJson(request) {
  const bytes = await readBody(request, MAX_JSON_BYTES)
  let data
  try {
    data = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    fail(400, 'The request was not valid.')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'The request was not valid.')
  return data
}

function text(value, label, max, required = false) {
  if (value === null || value === undefined || value === '') {
    if (required) fail(400, `Enter the ${label}.`)
    return null
  }
  if (typeof value !== 'string') fail(400, `The ${label} is not valid.`)
  const trimmed = value.trim()
  if (required && !trimmed) fail(400, `Enter the ${label}.`)
  if (trimmed.length > max) fail(400, `The ${label} is too long.`)
  return trimmed || null
}

function slug(value) {
  if (typeof value !== 'string' || value.length > 80 || !SLUG.test(value)) {
    fail(400, 'The web address may only use lowercase letters, numbers and dashes.')
  }
  return value
}

function integer(value) {
  if (!Number.isSafeInteger(value)) fail(400, 'The display order must be a whole number.')
  return value
}

function flag(value) {
  if (typeof value !== 'boolean') fail(400, 'The request was not valid.')
  return value ? 1 : 0
}

function list(value, label, max) {
  if (!Array.isArray(value) || value.length > max) fail(400, `Too many or invalid ${label}.`)
  return value
}

async function productFields(data, env) {
  if (typeof data.price !== 'number' || !Number.isFinite(data.price) || data.price < 0) fail(400, 'Enter a price of 0 or more.')
  const original = data.original_price ?? null
  if (original !== null && (typeof original !== 'number' || !Number.isFinite(original) || original < 0)) fail(400, 'Enter an original price of 0 or more, or leave it empty.')
  const variants = list(data.variants, 'options', 30).map((v) => {
    const hex = v?.hex ?? null
    if (hex !== null && !/^#[0-9a-fA-F]{6}$/.test(hex)) fail(400, 'An option swatch is not valid.')
    return { name: text(v?.name, 'option name', 60, true), hex }
  })
  const petType = data.pet_type ?? null
  if (petType !== null && !PET_TYPES.includes(petType)) fail(400, 'Choose a pet type from the list.')
  const images = list(data.images, 'photos', 8).map((i) => {
    if (typeof i?.path !== 'string' || !PHOTO_PATH.test(i.path)) fail(400, 'A photo is not valid.')
    return { path: i.path, alt: text(i.alt, 'photo description', 200) ?? '' }
  })
  const categoryId = text(data.category_id, 'category', 64)
  if (categoryId && !(await env.DB.prepare('SELECT 1 FROM categories WHERE id = ?').bind(categoryId).first())) {
    fail(400, 'That category no longer exists.')
  }
  return {
    slug: slug(data.slug),
    name: text(data.name, 'product name', 120, true),
    code: text(data.code, 'product code', 40, true),
    price: data.price,
    original_price: original,
    category_id: categoryId,
    pet_type: petType,
    brand: text(data.brand, 'brand', 80),
    pack_size: text(data.pack_size, 'pack size', 60),
    age_group: text(data.age_group, 'age group', 60),
    description: text(data.description, 'description', 5000),
    variants: JSON.stringify(variants),
    images: JSON.stringify(images),
    sold_out: flag(data.sold_out),
    featured: flag(data.featured),
    published: flag(data.published),
    sort_order: integer(data.sort_order),
  }
}

const toProduct = (row) => ({
  ...row,
  variants: JSON.parse(row.variants),
  images: JSON.parse(row.images),
  sold_out: Boolean(row.sold_out),
  featured: Boolean(row.featured),
  published: Boolean(row.published),
})

async function write(statement) {
  try {
    return await statement.run()
  } catch (error) {
    const message = String(error?.message)
    if (!message.includes('UNIQUE constraint')) throw error
    // The admin screens look for these words to explain which field clashed.
    const field = ['products.code', 'products.slug'].find((f) => message.includes(f))?.split('.')[1] ?? 'name'
    return fail(409, `Duplicate ${field}.`, '23505')
  }
}

const found = (result) => {
  if (!result.meta.changes) fail(404, 'This item no longer exists.')
}

// ---------- Catalog ----------

const ORDER = 'ORDER BY featured DESC, sort_order, created_at DESC'
const allCategories = async (env) => (await env.DB.prepare('SELECT * FROM categories ORDER BY sort_order, name').all()).results

async function categoryRoutes(request, env, id) {
  const method = request.method
  if (!id) {
    if (method === 'GET') return json(await allCategories(env))
    if (method !== 'POST') fail(405, 'Method not allowed.')
    const data = await readJson(request)
    const newId = crypto.randomUUID()
    await write(env.DB.prepare('INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?)')
      .bind(newId, text(data.name, 'category name', 60, true), slug(data.slug), integer(data.sort_order ?? 0)))
    return json({ id: newId }, 201)
  }
  if (method === 'DELETE') {
    const [, removed] = await env.DB.batch([
      env.DB.prepare('UPDATE products SET category_id = NULL WHERE category_id = ?').bind(id),
      env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id),
    ])
    found(removed)
    return empty()
  }
  if (method !== 'PATCH') fail(405, 'Method not allowed.')
  const data = await readJson(request)
  const changes = {}
  if ('name' in data) changes.name = text(data.name, 'category name', 60, true)
  if ('slug' in data) changes.slug = slug(data.slug)
  if ('sort_order' in data) changes.sort_order = integer(data.sort_order)
  const keys = Object.keys(changes)
  if (!keys.length) fail(400, 'Nothing to change.')
  found(await write(env.DB.prepare(`UPDATE categories SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
    .bind(...Object.values(changes), id)))
  return json({ id })
}

async function productRoutes(request, env, id) {
  const method = request.method
  if (!id) {
    if (method === 'GET') {
      const { results } = await env.DB.prepare(`SELECT * FROM products ${ORDER}`).all()
      return json(results.map(toProduct))
    }
    if (method !== 'POST') fail(405, 'Method not allowed.')
    const fields = await productFields(await readJson(request), env)
    const newId = crypto.randomUUID()
    const keys = ['id', ...Object.keys(fields)]
    await write(env.DB.prepare(`INSERT INTO products (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`)
      .bind(newId, ...Object.values(fields)))
    return json({ id: newId }, 201)
  }
  if (method === 'GET') {
    const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first()
    if (!row) fail(404, 'This product no longer exists.')
    return json(toProduct(row))
  }
  if (method === 'DELETE') {
    found(await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run())
    return empty()
  }
  let fields
  if (method === 'PUT') {
    fields = await productFields(await readJson(request), env)
  } else if (method === 'PATCH') {
    const data = await readJson(request)
    fields = {}
    for (const key of ['published', 'sold_out']) if (key in data) fields[key] = flag(data[key])
    if (!Object.keys(fields).length) fail(400, 'Nothing to change.')
  } else fail(405, 'Method not allowed.')
  const keys = Object.keys(fields)
  found(await write(env.DB.prepare(`UPDATE products SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
    .bind(...Object.values(fields), id)))
  return json({ id })
}

// ---------- Photos ----------

/** Identifies the image from its first bytes, not from what the browser claims. */
function imageType(b) {
  const starts = (bytes, at = 0) => bytes.every((v, i) => b[at + i] === v)
  if (starts([0xff, 0xd8, 0xff])) return ['jpg', 'image/jpeg']
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return ['png', 'image/png']
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return ['webp', 'image/webp']
  return null
}

const usedBy = (env, path, publishedOnly) =>
  env.DB.prepare(
    `SELECT 1 FROM products, json_each(products.images)
     WHERE json_extract(json_each.value, '$.path') = ? ${publishedOnly ? 'AND published = 1' : ''} LIMIT 1`,
  ).bind(path).first()

async function sendPhoto(env, path, cache) {
  const photo = await env.PHOTOS.get(path)
  if (!photo) fail(404, 'Photo not found.')
  return new Response(photo.body, {
    headers: {
      'Content-Type': photo.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

async function photoRoutes(request, env, path) {
  const method = request.method
  if (!path) {
    if (method !== 'POST') fail(405, 'Method not allowed.')
    const bytes = await readBody(request, MAX_PHOTO_BYTES)
    const type = imageType(bytes)
    if (!type) fail(415, 'Use a JPG, PNG or WebP photo.')
    const newPath = `products/${crypto.randomUUID()}.${type[0]}`
    await env.PHOTOS.put(newPath, bytes, { httpMetadata: { contentType: type[1] } })
    return json({ path: newPath }, 201)
  }
  if (!PHOTO_PATH.test(path)) fail(404, 'Photo not found.')
  if (method === 'GET') return sendPhoto(env, path, 'private, no-store')
  if (method !== 'DELETE') fail(405, 'Method not allowed.')
  if (await usedBy(env, path, false)) fail(409, 'This photo is still used by a product.')
  await env.PHOTOS.delete(path)
  return empty()
}

// ---------- Router ----------

const decode = (value) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return fail(400, 'The request was not valid.')
  }
}

async function handle(request, env) {
  const url = new URL(request.url)
  const method = request.method
  // /api/<area>/<a>/<b>
  const [, , area, a, b, ...rest] = url.pathname.split('/')
  if (rest.length) fail(404, 'Not found.')

  // Refuse changes that come from another website.
  if (!['GET', 'HEAD'].includes(method) && request.headers.get('Origin') !== url.origin) {
    fail(403, 'This request was blocked.')
  }

  if (area === 'catalog' && !a && method === 'GET') {
    const [categories, products] = await Promise.all([
      allCategories(env),
      env.DB.prepare(`SELECT * FROM products WHERE published = 1 ${ORDER}`).all(),
    ])
    return json({ categories, products: products.results.map(toProduct) })
  }
  if (area === 'photos' && a && !b && method === 'GET') {
    const path = decode(a)
    if (!PHOTO_PATH.test(path) || !(await usedBy(env, path, true))) fail(404, 'Photo not found.')
    return sendPhoto(env, path, 'public, max-age=300')
  }
  if (area !== 'admin') fail(404, 'Not found.')

  if (a === 'login' && !b && method === 'POST') return login(request, env, url)
  if (!(await hasSession(request, env, url))) fail(401, 'Sign in to continue.')

  if (a === 'session' && !b && method === 'GET') return json({ email: adminEmail(env) })
  if (a === 'logout' && !b && method === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(readToken(request, url))).run()
    return empty({ 'Set-Cookie': cookie(url, '', 0) })
  }
  const id = b ? decode(b) : ''
  if (a === 'categories') return categoryRoutes(request, env, id)
  if (a === 'products') return productRoutes(request, env, id)
  if (a === 'photos') return photoRoutes(request, env, id)
  return fail(404, 'Not found.')
}

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
}

function secured(response) {
  const result = new Response(response.body, response)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) result.headers.set(name, value)
  return result
}

export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    try {
      return secured(await handle(request, env))
    } catch (error) {
      if (error instanceof ApiError) return secured(json({ error: error.message, code: error.code }, error.status))
      console.error(error)
      return secured(json({ error: 'The server could not complete the request.' }, 500))
    }
  },
}
