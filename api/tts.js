export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost')
  const rawLang = (url.searchParams.get('lang') || 'en').toLowerCase()
  const lang = rawLang === 'es' ? 'es' : 'en'
  const q = (url.searchParams.get('q') || '').trim().slice(0, 280)

  if (!q) {
    res.statusCode = 400
    res.end('Missing text')
    return
  }

  try {
    const upstream = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${lang}&q=${encodeURIComponent(q)}`
    const response = await fetch(upstream, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    })
    if (!response.ok) {
      res.statusCode = 502
      res.end('TTS upstream failed')
      return
    }
    const audio = Buffer.from(await response.arrayBuffer())
    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
    res.statusCode = 200
    res.end(audio)
  } catch {
    res.statusCode = 502
    res.end('TTS error')
  }
}
