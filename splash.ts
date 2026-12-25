const SPLASH_KEY = 'still-learning-splashed'

function buildWave(cx: number, cy: number, r: number, fill: number, ph: number, amp: number, ey = 0) {
  const top = cy - r - 3
  const bot = cy + r + 4
  const y = bot - fill * (bot - top) + ey
  const x0 = cx - r - 6
  const x1 = cx + r + 6
  let d = `M ${x0.toFixed(1)} ${y.toFixed(1)}`
  let l = d
  for (let i = 1; i <= 14; i++) {
    const t = i / 14
    const x = x0 + (x1 - x0) * t
    const wy = y + Math.sin(t * Math.PI * 2.2 + ph) * amp
    const s = ` L ${x.toFixed(1)} ${wy.toFixed(1)}`
    d += s
    l += s
  }
  return {
    d: `${d} L ${x1.toFixed(1)} ${(bot + 12).toFixed(1)} L ${x0.toFixed(1)} ${(bot + 12).toFixed(1)} Z`,
    l,
  }
}

export function playSplash(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    sessionStorage.getItem(SPLASH_KEY) ||
    document.getElementById('stillSplash')
  ) {
    return
  }

  try {
    sessionStorage.setItem(SPLASH_KEY, '1')
  } catch {
    /* ignore private mode storage errors */
  }

  const el = document.createElement('div')
  el.id = 'stillSplash'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = `<div class="splashAmbient"></div><div class="splashGlow"></div><div class="splashMark"><svg viewBox="0 0 160 160"><defs>
  <radialGradient id="spLiq" cx="0.36" cy="0.30" r="0.85"><stop offset="0" stop-color="#e4f9ff"/><stop offset="0.30" stop-color="#93ddff"/><stop offset="0.62" stop-color="#56bafa"/><stop offset="1" stop-color="#175b96"/></radialGradient>
  <linearGradient id="spBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8" stop-opacity="0.82"/><stop offset="1" stop-color="#0c3c6b" stop-opacity="0.95"/></linearGradient>
  <radialGradient id="spShell" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.11"/><stop offset="0.55" stop-color="#1a1a1d" stop-opacity="0.55"/><stop offset="1" stop-color="#0b0b0d" stop-opacity="0.92"/></radialGradient>
  <linearGradient id="spShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.34"/></linearGradient>
  <linearGradient id="spSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.30"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.05"/><stop offset="0.7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.10"/></linearGradient>
  <mask id="spOut"><rect width="160" height="160" fill="#fff"/><rect x="82" y="12" width="32" height="136" fill="#000"/></mask>
  <clipPath id="spDisc"><circle cx="70" cy="84" r="44"/></clipPath>
  <clipPath id="spSlab"><rect x="82" y="12" width="32" height="136"/></clipPath>
  <clipPath id="spRefDisc"><circle cx="64" cy="94" r="46"/></clipPath>
  <filter id="spSoft" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="1.45"/></filter>
 </defs>
 <g mask="url(#spOut)"><circle cx="70" cy="84" r="44" fill="url(#spShell)" stroke="rgba(255,255,255,0.14)" stroke-width="0.9"/></g>
 <g mask="url(#spOut)" clip-path="url(#spDisc)"><path class="spWB" fill="url(#spBack)"/><path class="spWF" fill="url(#spLiq)"/><path class="spMen" fill="none" stroke="#e4f9ff" stroke-opacity="0.78" stroke-width="1.3" stroke-linecap="round"/></g>
 <g clip-path="url(#spSlab)"><g filter="url(#spSoft)"><circle cx="64" cy="94" r="46" fill="url(#spShell)"/><g clip-path="url(#spRefDisc)"><path class="spRB" fill="url(#spBack)"/><path class="spRF" fill="url(#spLiq)"/></g></g></g>
 <rect x="72" y="40" width="10" height="88" fill="url(#spShade)" clip-path="url(#spDisc)"/>
 <rect x="82" y="12" width="32" height="136" fill="#d3efff" fill-opacity="0.08"/>
 <rect x="82" y="12" width="32" height="136" fill="url(#spSheen)"/>
 <path d="M82.5 12V148" stroke="#ffffff" stroke-opacity="0.62"/><path d="M113.5 12V148" stroke="#ffffff" stroke-opacity="0.2"/><path d="M82 12.5H114" stroke="#ffffff" stroke-opacity="0.5"/><path d="M82 147.5H114" stroke="#ffffff" stroke-opacity="0.2"/></svg></div><div class="splashBrand">Still <span>Learning</span></div>`

  document.body.append(el)

  const wb = el.querySelector('.spWB')
  const wf = el.querySelector('.spWF')
  const men = el.querySelector('.spMen')
  const rb = el.querySelector('.spRB')
  const rf = el.querySelector('.spRF')
  const glow = el.querySelector<HTMLElement>('.splashGlow')

  const start = performance.now()
  const dur = 1550

  function tick(now: number) {
    const raw = Math.min(1, (now - start) / dur)
    const p = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
    const t = (now - start) / 1000
    const env = Math.sin(p * Math.PI)
    const af = 3.1 * env + (p > 0 && p < 1 ? 0.5 : 0)
    const ab = 2.2 * env

    const mf = buildWave(70, 84, 44, p, t * 5.2, af)
    const mb = buildWave(70, 84, 44, p, -t * 3.8 + 1.4, ab, -1.1 * env)
    wf?.setAttribute('d', mf.d)
    wb?.setAttribute('d', mb.d)
    men?.setAttribute('d', p > 0.02 && p < 0.98 ? mf.l : '')

    const rfw = buildWave(64, 94, 46, p, t * 5.2 + 0.35, af * 1.1)
    const rbw = buildWave(64, 94, 46, p, -t * 3.8 + 1.8, ab, -1.1 * env)
    rf?.setAttribute('d', rfw.d)
    rb?.setAttribute('d', rbw.d)

    if (glow) {
      glow.style.opacity = (0.08 + p * 0.54).toFixed(3)
      glow.style.transform = `translate(-10px,-10px) scale(${(0.84 + p * 0.22).toFixed(3)})`
    }

    if (raw < 1) {
      requestAnimationFrame(tick)
    } else {
      window.setTimeout(() => {
        el.classList.add('is-done')
        window.setTimeout(() => el.remove(), 420)
      }, 180)
    }
  }

  requestAnimationFrame(tick)
}
