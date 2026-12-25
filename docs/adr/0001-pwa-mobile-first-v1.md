# Deliver v1.0 as a mobile-first PWA on Vercel

Still Learning targets Android and iOS learners, so we decided to ship v1.0 as a mobile-first Progressive Web App hosted on Vercel (`manifest.json`, iOS `apple-touch-icon`, `viewport-fit=cover` safe-area support, and HTTP-based Playwright tests at 390×844) and retire the single-file `Still Learning.html` build. This avoids App Store/Play Store review delays and native toolchain overhead while keeping the React + Vite codebase ready to wrap with Capacitor in v1.1 if store distribution is needed.

## Considered Options

- **Single-file `Still Learning.html` (`file://`)**: dropped because external JSON catalogs (`/anki-4000.json`, `/stories-100.json`) and `/api/tts` fail over `file://`, and running Playwright against it masked real production bugs.
- **Native packaging (Capacitor / Expo) in v1.0**: deferred to v1.1 because it adds store fees, Xcode/signing setup, and release latency before validating the core learning loop with real users.
