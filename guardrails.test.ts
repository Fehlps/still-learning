import { describe, it, expect } from 'vitest'

const cssSources = import.meta.glob('./*.css', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>
const tsSources = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>
const tsxSources = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

describe('repo guardrails', () => {
  it('never disables glassmorphism via prefers-reduced-transparency in CSS', () => {
    const entries = Object.entries(cssSources)
    expect(entries.length).toBeGreaterThan(0)
    for (const [file, content] of entries) {
      expect(content, `${file} must not contain prefers-reduced-transparency`).not.toMatch(
        /prefers-reduced-transparency/i,
      )
    }
  })

  it('keeps data and sync modules free of imports from React UI components', () => {
    const uiModules = new Set(Object.keys(tsxSources).map((f) => f.replace(/^\.\//, '').replace(/\.tsx$/, '')))
    const dataModules = ['./profile.ts', './supabase.ts', './lessons.ts', './speech.ts']

    for (const file of dataModules) {
      const content = tsSources[file]
      expect(content, `missing ${file}`).toBeTruthy()
      const matches = [...content.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1])
      for (const target of matches) {
        expect(uiModules.has(target), `${file} must not import from UI component ./${target}`).toBe(false)
      }
    }
  })
})
