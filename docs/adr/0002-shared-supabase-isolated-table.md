# Share Supabase project via isolated table with pull-before-push sync

Still Learning shares the existing Still Platform Supabase project (`tlxhkoybzohguvqydqaq.supabase.co`) using an isolated `public.still_learning_progress` table protected by Row Level Security (`SELECT`, `INSERT`, `UPDATE`, `DELETE` scoped to `auth.uid() = user_id`), rather than provisioning a separate Supabase project. Client sync always completes `pull` before arming `push`, merges **Diário**, **Histórias do Crux**, and **Repetição Espaçada (SRS)** without overwriting newer local work, clears `localStorage` on sign-out, and supports user-initiated cloud deletion for LGPD compliance.

## Considered Options

- **Dedicated Supabase project for Still Learning**: rejected because the workspace is already at Supabase's 2-project free-tier limit, and sharing auth unifies user accounts across the Still product family.
- **Cloud-always-wins overwrite**: rejected because learners switch between phone (often offline or on flaky 4G) and desktop; blind overwrites cause silent data loss.
