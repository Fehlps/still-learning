import { describe, it, expect } from 'vitest'
import {
  readProfile,
  formatGreeting,
  profileDisplayName,
  profileInitial,
  emptyCourse,
} from './profile'

describe('profile domain rules (v1.0 English-only & Dark Carbon Glass)', () => {
  it('returns a neutral default profile without hardcoded personal name', () => {
    const profile = readProfile(null)
    expect(profile.name).toBe('')
    expect(profile.lang).toBe('en')
    expect(profile.theme).toBe('Escuro')
    expect(profile.en).toEqual(emptyCourse)
    expect(profile.es).toEqual(emptyCourse)
  })

  it('locks saved Light/Sistema theme to Escuro and saved Spanish lang to English while preserving stored es progress', () => {
    const legacy = JSON.stringify({
      lang: 'es',
      name: 'Ana',
      theme: 'Claro',
      cityVersion: 1,
      en: { step: 1, started: true, minutes: 15, log: [{ route: 'city', day: '2026-01-01', mode: -1, minutes: 15 }] },
      es: { step: 2, started: false, minutes: 5, log: [{ route: 'city', day: '2026-01-02', mode: 0, minutes: 5 }] },
    })

    const profile = readProfile(legacy)
    expect(profile.lang).toBe('en')
    expect(profile.theme).toBe('Escuro')
    expect(profile.name).toBe('Ana')
    expect(profile.en.step).toBe(1)
    expect(profile.es.step).toBe(2)
    expect(profile.es.log).toHaveLength(1)
  })

  it('falls back to default profile when storage JSON is corrupted or invalid', () => {
    expect(readProfile('{not-json')).toEqual(readProfile(null))
    expect(readProfile(JSON.stringify({ lang: 'fr', name: 123 }))).toEqual(readProfile(null))
  })

  it('formats greeting neutrally when name is empty or whitespace', () => {
    expect(formatGreeting('')).toBe('Olá')
    expect(formatGreeting('   ')).toBe('Olá')
    expect(formatGreeting('Marina')).toBe('Olá, Marina')
    expect(formatGreeting('  Carlos  ')).toBe('Olá, Carlos')
  })

  it('provides neutral profile display name and avatar initial when name is empty', () => {
    expect(profileDisplayName('')).toBe('Seu perfil')
    expect(profileDisplayName('  ')).toBe('Seu perfil')
    expect(profileDisplayName('Marina')).toBe('Marina')
    expect(profileInitial('')).toBe('S')
    expect(profileInitial('marina')).toBe('M')
  })
})
