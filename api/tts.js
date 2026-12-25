const MAX_QUERY_LENGTH = 200
const DEFAULT_TIMEOUT_MS = 6000
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

function readHeader(headers, name) {
  if (!headers) return ''
  const raw = headers[name] ?? headers[name.toLowerCase()]
  if (Array.isArray(raw)) return String(raw[0] ?? '').trim()
  return typeof raw === 'string' ? raw.trim() : ''
}

function extractHostname(host) {
  try {
    return new URL(`http://${host}`).hostname.toLowerCase()
  } catch {
    return ''
  }
}

function isAllowedOrigin(req) {
  const origin = readHeader(req.headers, 'origin')
  const referer = readHeader(req.headers, 'referer')
  const source = origin || referer
  if (!source) return true

  let parsed
  try {
    parsed = new URL(source)
  } catch {
    return false
  }

  const forwardedHost = readHeader(req.headers, 'x-forwarded-host').split(',')[0].trim()
  const requestHost = (forwardedHost || readHeader(req.headers, 'host')).toLowerCase()
  if (!requestHost) return false

  if (parsed.host.toLowerCase() === requestHost) return true

  const requestHostname = extractHostname(requestHost)
  return LOCAL_HOSTS.has(parsed.hostname.toLowerCase()) && LOCAL_HOSTS.has(requestHostname)
}

export function createTtsHandler({ fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  return async function handler(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')

    const method = (req.method || 'GET').toUpperCase()
    if (method !== 'GET') {
      res.setHeader('Allow', 'GET')
      res.setHeader('Cache-Control', 'no-store')
      res.statusCode = 405
      res.end('Method Not Allowed')
      return
    }

    if (!isAllowedOrigin(req)) {
      res.setHeader('Cache-Control', 'no-store')
      res.statusCode = 403
      res.end('Forbidden')
      return
    }

    const url = new URL(req.url || '/', 'http://localhost')
    const rawLang = (url.searchParams.get('lang') || 'en').toLowerCase()
    const lang = rawLang === 'es' ? 'es' : 'en'
    const q = (url.searchParams.get('q') || '').trim().slice(0, MAX_QUERY_LENGTH)

    if (!q) {
      res.setHeader('Cache-Control', 'no-store')
      res.statusCode = 400
      res.end('Missing text')
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const upstream = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${lang}&q=${encodeURIComponent(q)}`
      const response = await fetchImpl(upstream, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: controller.signal,
      })

      const contentType = (response.headers?.get?.('content-type') || '').toLowerCase()
      if (!response.ok || !contentType.startsWith('audio/')) {
        res.setHeader('Cache-Control', 'no-store')
        res.statusCode = 502
        res.end('TTS upstream failed')
        return
      }

      const audio = Buffer.from(await response.arrayBuffer())
      if (audio.length === 0) {
        res.setHeader('Cache-Control', 'no-store')
        res.statusCode = 502
        res.end('TTS upstream empty')
        return
      }

      res.setHeader('Content-Type', 'audio/mpeg')
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
      res.statusCode = 200
      res.end(audio)
    } catch {
      res.setHeader('Cache-Control', 'no-store')
      res.statusCode = 502
      res.end('TTS error')
    } finally {
      clearTimeout(timer)
    }
  }
}

export default createTtsHandler()
