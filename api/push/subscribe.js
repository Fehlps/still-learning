const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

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

  let body
  try {
    body = await readJson(req)
  } catch {
    res.statusCode = 400
    res.end(JSON.stringify({ error: 'Invalid JSON' }))
    return
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

  if (body.action === 'unsubscribe') {
    const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : ''
    if (!endpoint) {
      res.statusCode = 400
      res.end(JSON.stringify({ error: 'Missing endpoint' }))
      return
    }
    if (supabaseUrl && serviceKey) {
      await fetch(
        `${supabaseUrl}/rest/v1/still_learning_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
        {
          method: 'DELETE',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        },
      ).catch(() => {})
    }
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true, persisted: Boolean(supabaseUrl && serviceKey) }))
    return
  }

  const sub = body.subscription
  const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint.trim() : ''
  const p256dh = typeof sub?.keys?.p256dh === 'string' ? sub.keys.p256dh.trim() : ''
  const auth = typeof sub?.keys?.auth === 'string' ? sub.keys.auth.trim() : ''

  if (!endpoint || !p256dh || !auth) {
    res.statusCode = 400
    res.end(JSON.stringify({ error: 'Invalid push subscription' }))
    return
  }

  let persisted = false
  if (supabaseUrl && serviceKey) {
    const now = new Date()
    const nextReminder = new Date(now.getTime() + TWELVE_HOURS_MS).toISOString()
    const row = {
      endpoint,
      p256dh,
      auth,
      streak: Number.isFinite(Number(body.streak)) ? Math.max(0, Math.floor(Number(body.streak))) : 0,
      minutes: [5, 15, 20].includes(Number(body.minutes)) ? Number(body.minutes) : 5,
      last_completed_day: typeof body.lastCompletedDay === 'string' ? body.lastCompletedDay : null,
      timezone_offset: Number.isFinite(Number(body.timezoneOffset)) ? Number(body.timezoneOffset) : 180,
      next_reminder_at: nextReminder,
      enabled: true,
      updated_at: now.toISOString(),
    }

    const resp = await fetch(`${supabaseUrl}/rest/v1/still_learning_push_subscriptions`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(row),
    }).catch(() => null)
    persisted = Boolean(resp && resp.ok)
  }

  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ ok: true, persisted }))
}
