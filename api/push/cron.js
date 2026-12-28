import webpush from 'web-push'

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

function localDayString(now, timezoneOffsetMinutes) {
  const offset = Number.isFinite(timezoneOffsetMinutes) ? timezoneOffsetMinutes : 180
  const local = new Date(now.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function buildPayload(row, stage) {
  const streak = Math.max(0, Math.floor(Number(row.streak) || 0))
  const minutes = [5, 15, 20].includes(Number(row.minutes)) ? Number(row.minutes) : 5
  const streakLabel = streak > 0 ? ` de ${streak} ${streak === 1 ? 'dia' : 'dias'}` : ''

  if (stage === 2) {
    return {
      title: streak > 0 ? `Sua ofensiva${streakLabel} vence hoje` : 'Não deixe sua prática de hoje passar',
      body: 'Falta 1 missão rápida para não zerar sua sequência.',
      tag: 'still-learning-streak-urgent',
      actionTitle: 'Salvar ofensiva',
      url: '/?start=mission',
    }
  }

  return {
    title: 'Hora da sua Missão Diária',
    body: `${minutes} minutos de inglês hoje mantêm sua ofensiva${streakLabel} viva.`,
    tag: 'still-learning-streak-daily',
    actionTitle: 'Começar missão',
    url: '/?start=mission',
  }
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')

  const cronSecret = process.env.CRON_SECRET || ''
  const authHeader = String(req.headers?.authorization || '')
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    res.statusCode = 401
    res.end(JSON.stringify({ error: 'Unauthorized' }))
    return
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || ''
  const privateKey = process.env.VAPID_PRIVATE_KEY || ''
  const subject = process.env.VAPID_SUBJECT || 'mailto:noreply@still-learning.app'
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

  if (!publicKey || !privateKey || !supabaseUrl || !serviceKey) {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true, skipped: true, reason: 'Push cron env not fully configured' }))
    return
  }

  webpush.setVapidDetails(subject, publicKey, privateKey)
  const now = new Date()

  const listResp = await fetch(
    `${supabaseUrl}/rest/v1/still_learning_push_subscriptions?enabled=eq.true&select=*`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    },
  )

  if (!listResp.ok) {
    res.statusCode = 502
    res.end(JSON.stringify({ error: 'Failed to load push subscriptions' }))
    return
  }

  const rows = await listResp.json()
  let sent = 0
  let skippedCompleted = 0
  let removed = 0

  for (const row of rows) {
    const today = localDayString(now, row.timezone_offset)
    if (row.last_completed_day === today) {
      skippedCompleted += 1
      continue
    }

    const stage = row.stage === 2 ? 2 : 1
    const nextStage = stage === 1 ? 2 : 1
    const payload = buildPayload(row, stage)

    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(payload),
      )
      sent += 1

      await fetch(
        `${supabaseUrl}/rest/v1/still_learning_push_subscriptions?endpoint=eq.${encodeURIComponent(row.endpoint)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stage: nextStage,
            last_notified_at: now.toISOString(),
            next_reminder_at: new Date(now.getTime() + TWELVE_HOURS_MS).toISOString(),
            updated_at: now.toISOString(),
          }),
        },
      )
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        removed += 1
        await fetch(
          `${supabaseUrl}/rest/v1/still_learning_push_subscriptions?endpoint=eq.${encodeURIComponent(row.endpoint)}`,
          {
            method: 'DELETE',
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
            },
          },
        ).catch(() => {})
      }
    }
  }

  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ ok: true, sent, skippedCompleted, removed }))
}
