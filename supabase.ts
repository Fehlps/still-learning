import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export type CloudSnapshot = {
  profile: unknown
  srs_en: Record<string, unknown>
  srs_es: Record<string, unknown>
  lessons: Record<string, number>
  stories_done?: number[]
  updated_at?: string
}

export function readLocalSnapshot(profile: unknown): CloudSnapshot {
  const safeParse = (k: string, fallback: string) => {
    try { return JSON.parse(localStorage.getItem(k) || fallback) } catch { return JSON.parse(fallback) }
  }
  const safeNum = (k: string) => {
    try { return Number(localStorage.getItem(k) || '0') || 0 } catch { return 0 }
  }
  return {
    profile,
    srs_en: safeParse('still:srs-v1:en', '{}'),
    srs_es: safeParse('still:srs-v1:es', '{}'),
    stories_done: safeParse('still:stories-done-v1', '[]'),
    lessons: {
      phrase_en: safeNum('still:phrase-lesson:en'),
      phrase_es: safeNum('still:phrase-lesson:es'),
      speak_en: safeNum('still:speak-lesson:en'),
      speak_es: safeNum('still:speak-lesson:es'),
    },
  }
}

export function applyCloudSnapshot(snap: CloudSnapshot) {
  try {
    if (snap.srs_en && typeof snap.srs_en === 'object') {
      const merged = { ...JSON.parse(localStorage.getItem('still:srs-v1:en') || '{}'), ...snap.srs_en }
      localStorage.setItem('still:srs-v1:en', JSON.stringify(merged))
    }
    if (snap.srs_es && typeof snap.srs_es === 'object') {
      const merged = { ...JSON.parse(localStorage.getItem('still:srs-v1:es') || '{}'), ...snap.srs_es }
      localStorage.setItem('still:srs-v1:es', JSON.stringify(merged))
    }
    if (snap.lessons && typeof snap.lessons === 'object') {
      const map: Record<string, string> = {
        phrase_en: 'still:phrase-lesson:en',
        phrase_es: 'still:phrase-lesson:es',
        speak_en: 'still:speak-lesson:en',
        speak_es: 'still:speak-lesson:es',
      }
      for (const [field, storageKey] of Object.entries(map)) {
        const remote = Number(snap.lessons[field] || 0)
        const local = Number(localStorage.getItem(storageKey) || '0') || 0
        localStorage.setItem(storageKey, String(Math.max(remote, local)))
      }
    }
    if (Array.isArray(snap.stories_done)) {
      const local = JSON.parse(localStorage.getItem('still:stories-done-v1') || '[]')
      const merged = Array.from(new Set([...(Array.isArray(local) ? local : []), ...snap.stories_done]))
      localStorage.setItem('still:stories-done-v1', JSON.stringify(merged))
    }
  } catch { /* Storage unavailable */ }
}

export async function pullCloudProgress(userId: string): Promise<CloudSnapshot | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('still_learning_progress')
    .select('profile, srs_en, srs_es, lessons, stories_done, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data) return null
  return data as CloudSnapshot
}

export async function pushCloudProgress(userId: string, snapshot: CloudSnapshot): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.from('still_learning_progress').upsert(
    {
      user_id: userId,
      profile: snapshot.profile,
      srs_en: snapshot.srs_en,
      srs_es: snapshot.srs_es,
      lessons: snapshot.lessons,
      stories_done: snapshot.stories_done ?? [],
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )
  return !error
}

export async function sendMagicLink(email: string): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase ainda não configurado neste ambiente.' }
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: window.location.origin },
  })
  return error ? { error: error.message } : {}
}

export async function signOutCloud() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export type AuthSession = Session
