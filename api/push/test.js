import webpush from 'web-push'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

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

export default async function handler(req, res) {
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

  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || ''
  const privateKey = process.env.VAPID_PRIVATE_KEY || ''
  const subject = process.env.VAPID_SUBJECT || 'mailto:noreply@still-learning.app'

  if (!publicKey || !privateKey) {
    res.statusCode = 503
    res.end(JSON.stringify({ error: 'Web Push VAPID keys not configured' }))
    return
  }

  let body
  try {
    body = await readJson(req)
  } catch {
    res.statusCode = 400
    res.end(JSON.stringify({ error: 'Invalid JSON' }))
    return
  }

  const sub = body.subscription
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
    res.statusCode = 400
    res.end(JSON.stringify({ error: 'Invalid push subscription' }))
    return
  }

  const streak = Number.isFinite(Number(body.streak)) ? Math.max(0, Math.floor(Number(body.streak))) : 0
  const minutes = [5, 15, 20].includes(Number(body.minutes)) ? Number(body.minutes) : 5
  const streakLabel = streak > 0 ? ` de ${streak} ${streak === 1 ? 'dia' : 'dias'}` : ''

  webpush.setVapidDetails(subject, publicKey, privateKey)

  try {
    await webpush.sendNotification(
      sub,
      JSON.stringify({
        title: 'Hora da sua Missão Diária',
        body: `${minutes} minutos de inglês hoje mantêm sua ofensiva${streakLabel} viva.`,
        tag: 'still-learning-streak-test',
        actionTitle: 'Começar missão',
        url: '/?start=mission',
      }),
    )
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
  } catch (err) {
    res.statusCode = err?.statusCode === 410 || err?.statusCode === 404 ? 410 : 502
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Failed to deliver Web Push' }))
  }
}
