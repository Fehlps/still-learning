# Coding Standards

Judgement-call standards enforced during `/code-review`. Mechanical checks (TypeScript, build, `prefers-reduced-transparency` ban, data-layer import boundaries) live in `npm test` and `.github/workflows/ci.yml`.

## Domain Language

- Use the canonical Portuguese terms defined in `GLOSSARY.md` across UI copy, headings, and new modules (`Missão Diária`, `Etapa`, `Cartão`, `Teste de Nivelamento`, `Questão`, `História do Crux`, `Sincronização em Nuvem`). Replace synonyms listed under `_Avoid_`.

## Visual & Mobile Craft

- Keep **Dark Carbon Glass** consistent across all screens (see `docs/adr/0003-english-only-dark-only-v1.md`).
- Keep interactive touch targets at `>= 44×44px` on mobile (`320px–390px`) and avoid absolute positioning that can collide with dynamic text on `320px` screens.
- Visually verify UI changes with real Chrome screenshots at `390×844` before shipping.

## Shared Supabase Hygiene

- Prefix every RLS policy on `public.still_learning_progress` with `"Still Learning: ..."` so policies remain identifiable inside the shared Still Platform Supabase project (see `docs/adr/0002-shared-supabase-isolated-table.md`).
- Keep cloud sync pull-before-push and preserve deterministic merges (never overwrite newer local progress on initial hydration or token refresh).

## Audio & Content

- Keep TTS text sent to English synthesis 100% English (never mix Portuguese into spoken English strings).
- Ensure every component that triggers speech cleans up with `stopSpeech()` on unmount.
