import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { readProfile, type Course, type Log, type Profile } from './profile'
import { VALID_RETENTIONS, type CefrLevel, type SrsRetention, type SrsSettings } from './lessons'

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

export type MergedCloudSnapshot = {
  profile: Profile
  srs_en: Record<string, unknown>
  srs_es: Record<string, unknown>
  lessons: Record<string, number>
  stories_done: number[]
  updated_at?: string
}

export type PullResult =
  | { ok: true; data: CloudSnapshot | null }
  | { ok: false; error: string }

export type PushResult = { ok: boolean; error?: string }

const VALID_LEVELS = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2'])
const LESSON_STORAGE_KEYS: Record<string, string> = {
  phrase_en: 'still:phrase-lesson:en',
  phrase_es: 'still:phrase-lesson:es',
  speak_en: 'still:speak-lesson:en',
  speak_es: 'still:speak-lesson:es',
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function validateLogEntry(raw: unknown): Log | null {
  if (!isPlainObject(raw)) return null
  if (typeof raw.day !== 'string' || !raw.day.trim()) return null
  const mode = finiteNumber(raw.mode)
  const minutes = finiteNumber(raw.minutes)
  if (mode === null || minutes === null) return null
  const entry: Log = {
    day: raw.day,
    mode,
    minutes,
  }
  if (raw.route === 'city' || raw.route === 'story') entry.route = raw.route
  if (typeof raw.title === 'string' && raw.title.trim()) entry.title = raw.title
  return entry
}

function validateCourse(raw: unknown): Course | null {
  if (!isPlainObject(raw)) return null
  const step = finiteNumber(raw.step)
  if (step === null || ![0, 1, 2].includes(step)) return null
  if (typeof raw.started !== 'boolean') return null
  const minutes = finiteNumber(raw.minutes)
  if (minutes === null || minutes <= 0) return null
  if (!Array.isArray(raw.log)) return null

  const log: Log[] = []
  for (const item of raw.log) {
    const valid = validateLogEntry(item)
    if (valid) log.push(valid)
  }

  const course: Course = {
    step,
    started: raw.started,
    minutes,
    log,
  }
  if (typeof raw.level === 'string' && VALID_LEVELS.has(raw.level as CefrLevel)) {
    course.level = raw.level as CefrLevel
  }
  if (isPlainObject(raw.srs)) {
    const retention = raw.srs.retention
    if (typeof retention === 'number' && VALID_RETENTIONS.includes(retention as SrsRetention)) {
      const srs: SrsSettings = { retention: retention as SrsRetention }
      const newPerDay = finiteNumber(raw.srs.newPerDay)
      if (newPerDay !== null && Number.isInteger(newPerDay) && newPerDay >= 1 && newPerDay <= 50) {
        srs.newPerDay = newPerDay
      }
      course.srs = srs
    }
  }
  return course
}

export function validateCloudProfile(raw: unknown): Profile | null {
  if (!isPlainObject(raw)) return null
  if (typeof raw.name !== 'string') return null
  const en = validateCourse(raw.en)
  const es = validateCourse(raw.es)
  if (!en || !es) return null

  return {
    lang: 'en',
    name: raw.name,
    theme: 'Escuro',
    en,
    es,
  }
}

function logKey(entry: Log): string {
  return `${entry.day}|${entry.route ?? ''}|${entry.title ?? ''}|${entry.mode}|${entry.minutes}`
}

function mergeLogs(localLog: Log[], cloudLog: Log[]): Log[] {
  const seen = new Map<string, Log>()
  for (const entry of [...localLog, ...cloudLog]) {
    const key = logKey(entry)
    if (!seen.has(key)) seen.set(key, entry)
  }
  return Array.from(seen.values()).sort((a, b) => b.day.localeCompare(a.day))
}

function mergeCourse(local: Course, cloud: Course): Course {
  const merged: Course = {
    step: Math.max(local.step, cloud.step),
    started: local.started || cloud.started,
    minutes: local.minutes !== 5 ? local.minutes : cloud.minutes,
    log: mergeLogs(local.log, cloud.log),
  }
  const level = local.level ?? cloud.level
  if (level) merged.level = level
  const srs = local.srs ?? cloud.srs
  if (srs) merged.srs = srs
  return merged
}

function pickBetterSrsEntry(localEntry: unknown, cloudEntry: unknown): unknown {
  const localObj = isPlainObject(localEntry) ? localEntry : null
  const cloudObj = isPlainObject(cloudEntry) ? cloudEntry : null
  if (!localObj) return cloudObj
  if (!cloudObj) return localObj

  const localReviewed = finiteNumber(localObj.lastReviewed)
  const cloudReviewed = finiteNumber(cloudObj.lastReviewed)
  if (localReviewed !== cloudReviewed) {
    return (localReviewed ?? -1) > (cloudReviewed ?? -1) ? localObj : cloudObj
  }

  const localReps = finiteNumber(localObj.reps) ?? 0
  const cloudReps = finiteNumber(cloudObj.reps) ?? 0
  if (localReps !== cloudReps) {
    return localReps > cloudReps ? localObj : cloudObj
  }

  const localDue = finiteNumber(localObj.nextDue) ?? 0
  const cloudDue = finiteNumber(cloudObj.nextDue) ?? 0
  if (localDue !== cloudDue) {
    return localDue > cloudDue ? localObj : cloudObj
  }

  return localObj
}

function mergeSrsMaps(
  localMap: Record<string, unknown> | undefined,
  cloudMap: Record<string, unknown> | undefined
): Record<string, unknown> {
  const safeLocal = isPlainObject(localMap) ? localMap : {}
  const safeCloud = isPlainObject(cloudMap) ? cloudMap : {}
  const keys = new Set([...Object.keys(safeLocal), ...Object.keys(safeCloud)])
  const merged: Record<string, unknown> = {}
  for (const word of keys) {
    const picked = pickBetterSrsEntry(safeLocal[word], safeCloud[word])
    if (picked) merged[word] = picked
  }
  return merged
}

function mergeLessons(
  localLessons: Record<string, number> | undefined,
  cloudLessons: Record<string, number> | undefined
): Record<string, number> {
  const safeLocal = isPlainObject(localLessons) ? localLessons : {}
  const safeCloud = isPlainObject(cloudLessons) ? cloudLessons : {}
  const merged: Record<string, number> = {}
  for (const field of Object.keys(LESSON_STORAGE_KEYS)) {
    const l = Math.max(0, finiteNumber(safeLocal[field]) ?? 0)
    const c = Math.max(0, finiteNumber(safeCloud[field]) ?? 0)
    merged[field] = Math.max(l, c)
  }
  return merged
}

function mergeStoriesDone(localStories: unknown, cloudStories: unknown): number[] {
  const set = new Set<number>()
  for (const list of [localStories, cloudStories]) {
    if (!Array.isArray(list)) continue
    for (const id of list) {
      if (Number.isInteger(id) && id > 0) set.add(id)
    }
  }
  return Array.from(set).sort((a, b) => a - b)
}

export function mergeCloudSnapshot(
  local: CloudSnapshot,
  cloud: CloudSnapshot | null
): MergedCloudSnapshot {
  const localProfile = validateCloudProfile(local.profile) ?? readProfile(null)
  const cloudProfile = cloud ? validateCloudProfile(cloud.profile) : null

  const profile: Profile = cloudProfile
    ? {
        lang: 'en',
        name: localProfile.name.trim() ? localProfile.name : cloudProfile.name,
        theme: 'Escuro',
        en: mergeCourse(localProfile.en, cloudProfile.en),
        es: mergeCourse(localProfile.es, cloudProfile.es),
      }
    : localProfile

  return {
    profile,
    srs_en: mergeSrsMaps(local.srs_en, cloud?.srs_en),
    srs_es: mergeSrsMaps(local.srs_es, cloud?.srs_es),
    lessons: mergeLessons(local.lessons, cloud?.lessons),
    stories_done: mergeStoriesDone(local.stories_done, cloud?.stories_done),
    updated_at: cloud?.updated_at ?? local.updated_at,
  }
}

export function readLocalSnapshot(profile: Profile): CloudSnapshot {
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

export function applyCloudSnapshot(snap: MergedCloudSnapshot) {
  try {
    localStorage.setItem('still:srs-v1:en', JSON.stringify(snap.srs_en))
    localStorage.setItem('still:srs-v1:es', JSON.stringify(snap.srs_es))
    for (const [field, storageKey] of Object.entries(LESSON_STORAGE_KEYS)) {
      localStorage.setItem(storageKey, String(snap.lessons[field] ?? 0))
    }
    localStorage.setItem('still:stories-done-v1', JSON.stringify(snap.stories_done))
  } catch { /* Storage unavailable */ }
}

export function clearLocalProgress(storage: Storage = localStorage): Profile {
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (k && (k === 'still.v1' || k.startsWith('still:'))) {
        keysToRemove.push(k)
      }
    }
    for (const k of keysToRemove) {
      storage.removeItem(k)
    }
  } catch { /* Storage unavailable */ }
  return readProfile(null)
}

export async function pullCloudProgress(userId: string): Promise<PullResult> {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' }
  const { data, error } = await supabase
    .from('still_learning_progress')
    .select('profile, srs_en, srs_es, lessons, stories_done, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) return { ok: false, error: error.message }
  return { ok: true, data: (data as CloudSnapshot | null) ?? null }
}

export async function pushCloudProgress(
  userId: string,
  snapshot: CloudSnapshot
): Promise<PushResult> {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' }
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
  return error ? { ok: false, error: error.message } : { ok: true }
}

export async function deleteCloudProgress(
  userId: string,
  client: SupabaseClient | null = supabase
): Promise<{ ok: boolean; error?: string }> {
  if (!client) return { ok: false, error: 'Supabase ainda não configurado neste ambiente.' }
  if (!userId.trim()) return { ok: false, error: 'Usuário inválido.' }
  const { error } = await client
    .from('still_learning_progress')
    .delete()
    .eq('user_id', userId)
  return error ? { ok: false, error: error.message } : { ok: true }
}

export function formatAuthError(message: string): string {
  if (/signups?\s+not\s+allowed/i.test(message)) {
    return 'Novos cadastros estão desativados no servidor de autenticação no momento. Tente novamente em breve.'
  }
  return message
}

export async function sendMagicLink(email: string): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase ainda não configurado neste ambiente.' }
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: window.location.origin },
  })
  return error ? { error: formatAuthError(error.message) } : {}
}

export async function signOutCloud(): Promise<Profile> {
  try {
    if (supabase) await supabase.auth.signOut()
  } catch { /* Proceed to clear local data even if network fails */ }
  return clearLocalProgress()
}

export function parseAuthCallbackError(search: string, hash: string): string | null {
  const hashQuery = hash.startsWith('#') ? hash.slice(1) : hash
  const searchQuery = search.startsWith('?') ? search.slice(1) : search
  for (const raw of [hashQuery, searchQuery]) {
    if (!raw) continue
    const params = new URLSearchParams(raw)
    const code = params.get('error_code') || ''
    const err = params.get('error') || ''
    const desc = params.get('error_description') || ''
    if (!code && !err && !desc) continue
    if (code === 'otp_expired' || /expired/i.test(desc)) {
      return 'Seu link de acesso expirou ou já foi usado. Solicite um novo link abaixo.'
    }
    return desc || `Não foi possível concluir o login (${code || err}).`
  }
  return null
}

export type AuthSession = Session
