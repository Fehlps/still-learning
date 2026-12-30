const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])
const MAX_AUDIO_BASE64_CHARS = 5_500_000 // ~4 MB decoded
const DEFAULT_TIMEOUT_MS = 15_000

function isAllowedOrigin(req) {
  const source = req.headers?.origin || req.headers?.referer
  if (!source) return true
  const rawHost = String(req.headers?.host || '').trim()
  const requestHost = rawHost.replace(/:\d+$/, '').toLowerCase()
  try {
    const parsed = new URL(source)
    const originHost = parsed.hostname.toLowerCase()
    if (LOCAL_HOSTS.has(originHost)) return LOCAL_HOSTS.has(requestHost)
    return Boolean(requestHost && originHost === requestHost)
  } catch {
    return false
  }
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

function normalizeMimeType(raw) {
  const base = String(raw || 'audio/webm').split(';')[0].trim().toLowerCase()
  if (['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/mpeg', 'audio/aac', 'audio/x-m4a'].includes(base)) {
    return base === 'audio/x-m4a' ? 'audio/mp4' : base
  }
  return 'audio/webm'
}

function sanitizeAiResult(raw, target) {
  const score = Number.isFinite(Number(raw?.score))
    ? Math.max(0, Math.min(100, Math.round(Number(raw.score))))
    : 0
  const passed = typeof raw?.passed === 'boolean' ? raw.passed : score >= 70
  const heard = typeof raw?.heard === 'string' ? raw.heard.trim().slice(0, 300) : ''
  const tipPt =
    typeof raw?.tipPt === 'string' && raw.tipPt.trim()
      ? raw.tipPt.trim().slice(0, 320)
      : passed
        ? 'Boa pronúncia! Ritmo e clareza muito bons.'
        : 'Tente repetir mais devagar, destacando as sílabas principais.'

  const rawWords = Array.isArray(raw?.words) ? raw.words : []
  const words = rawWords
    .filter((w) => w && typeof w.word === 'string' && w.word.trim())
    .slice(0, 40)
    .map((w) => ({
      word: w.word.trim().slice(0, 40),
      status: w.status === 'ok' || w.status === 'improve' || w.status === 'missing' ? w.status : 'improve',
    }))

  return { score, passed, heard, words, tipPt, target }
}

export function createPronunciationHandler({
  fetchImpl = globalThis.fetch,
  getApiKey = () => process.env.GEMINI_API_KEY || '',
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      res.statusCode = 405
      res.end(JSON.stringify({ error: 'Method Not Allowed' }))
      return
    }

    if (!isAllowedOrigin(req)) {
      res.statusCode = 403
      res.end(JSON.stringify({ error: 'Forbidden' }))
      return
    }

    const apiKey = String(getApiKey() || '').trim()
    if (!apiKey) {
      res.statusCode = 503
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'AI pronunciation key not configured', code: 'NO_API_KEY' }))
      return
    }

    let body
    try {
      body = await readJson(req)
    } catch {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Invalid JSON' }))
      return
    }

    const target = typeof body.target === 'string' ? body.target.trim().slice(0, 240) : ''
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : ''
    const mimeType = normalizeMimeType(body.mimeType)
    const langName = body.lang === 'es' ? 'Spanish' : 'English'

    if (!target || !audioBase64 || audioBase64.length > MAX_AUDIO_BASE64_CHARS) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Missing or oversized audio/target' }))
      return
    }

    const prompt = [
      `You are a friendly, strict ${langName} pronunciation coach for a Brazilian Portuguese speaker.`,
      `Listen carefully to the attached audio and compare the speaker's actual spoken pronunciation against the target sentence: "${target}".`,
      `Evaluate real pronunciation quality (phonemes, vowel/consonant accuracy, stress, missing or extra words), NOT just whether it is barely understandable.`,
      `Return ONLY valid JSON matching this exact schema:`,
      `{"score": number (0-100), "passed": boolean (true if score >= 70), "heard": string (faithful transcription of what was spoken), "words": [{"word": string (each word in target sentence in order), "status": "ok" | "improve" | "missing"}], "tipPt": string (one concise, practical pronunciation tip in Brazilian Portuguese mentioning the specific sound or word to adjust, or praising what sounded natural)}`,
    ].join('\n')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: audioBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      })

      if (!response.ok) {
        res.statusCode = 502
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: 'AI pronunciation upstream failed' }))
        return
      }

      const payload = await response.json()
      const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const parsed = JSON.parse(text)
      const result = sanitizeAiResult(parsed, target)

      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(result))
    } catch {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'AI pronunciation evaluation failed' }))
    } finally {
      clearTimeout(timer)
    }
  }
}

export default createPronunciationHandler()
