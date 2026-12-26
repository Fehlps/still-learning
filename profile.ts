import type { CefrLevel, SrsSettings } from './lessons'

export type Lang = 'en' | 'es'
export type Log = {
  route?: 'city' | 'story'
  title?: string
  day: string
  mode: number
  minutes: number
}
export type Course = {
  step: number
  started: boolean
  minutes: number
  level?: CefrLevel
  srs?: SrsSettings
  log: Log[]
}
export type Profile = {
  lang: Lang
  name: string
  theme: 'Escuro'
  en: Course
  es: Course
}

export const emptyCourse: Course = { step: 0, started: false, minutes: 5, log: [] }

function cloneEmpty(): Course {
  return { step: 0, started: false, minutes: 5, log: [] }
}

export function readProfile(raw: string | null): Profile {
  const initial: Profile = {
    lang: 'en',
    name: '',
    theme: 'Escuro',
    en: cloneEmpty(),
    es: cloneEmpty(),
  }
  if (!raw) return initial
  try {
    const saved = JSON.parse(raw)
    if (!saved || !['en', 'es'].includes(saved.lang) || typeof saved.name !== 'string') {
      return initial
    }
    if (![saved.en, saved.es].every(c => Array.isArray(c?.log) && [0, 1, 2].includes(c.step))) {
      return initial
    }
    const en: Course = { ...saved.en }
    const es: Course = { ...saved.es }
    if (!saved.cityVersion) {
      for (const course of [en, es]) {
        course.started = false
        course.step = 0
      }
    }
    return {
      ...saved,
      lang: 'en',
      theme: 'Escuro',
      en,
      es,
    }
  } catch {
    return initial
  }
}

export function formatGreeting(name: string): string {
  const clean = name.trim()
  return clean ? `Olá, ${clean}` : 'Olá'
}

export function profileDisplayName(name: string): string {
  return name.trim() || 'Seu perfil'
}

export function profileInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || 'S'
}
