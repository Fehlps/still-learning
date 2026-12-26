// Free Spaced Repetition Scheduler (FSRS-4.5 DSR model)
// Reference: Jarrett Ye / Open Spaced Repetition — Difficulty, Stability, Retrievability

export type FsrsGrade = 1 | 2 | 3 | 4 // 1=Again, 2=Hard, 3=Good, 4=Easy
export type SrsRetention = 0.85 | 0.9 | 0.92

export const DEFAULT_RETENTION: SrsRetention = 0.9
export const VALID_RETENTIONS: readonly SrsRetention[] = [0.85, 0.9, 0.92]

const FACTOR = 19 / 81
const DECAY = -0.5

// Official FSRS-4.5 default weights (w0..w16), with w3 calibrated for vocabulary cards
const W = [
  0.4072, // w0: S0(Again)
  1.1829, // w1: S0(Hard)
  3.1262, // w2: S0(Good)
  7.0,    // w3: S0(Easy) — capped from 15.47 for safer initial vocab spacing
  7.2102, // w4: D0 base
  0.5316, // w5: D0 grade slope
  1.0651, // w6: difficulty delta per grade
  0.0234, // w7: mean reversion weight (prevents SM-2 ease hell)
  1.616,  // w8: recall stability growth base
  0.1544, // w9: stability decay exponent
  1.0824, // w10: retrievability gain factor
  1.9813, // w11: lapse stability base
  0.0953, // w12: lapse difficulty exponent
  0.2975, // w13: lapse stability exponent
  2.2042, // w14: lapse retrievability factor
  0.2407, // w15: hard penalty
  2.9466, // w16: easy bonus
] as const

const DAY_MS = 86_400_000
const MAX_INTERVAL_DAYS = 365

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round4(value: number): number {
  return Number(value.toFixed(4))
}

export function retrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0
  const t = Math.max(0, elapsedDays)
  return Math.pow(1 + (FACTOR * t) / stability, DECAY)
}

export function nextIntervalDays(stability: number, desiredRetention: SrsRetention = DEFAULT_RETENTION): number {
  const raw = (stability / FACTOR) * (Math.pow(desiredRetention, 1 / DECAY) - 1)
  return clamp(Math.round(raw), 1, MAX_INTERVAL_DAYS)
}

function initDifficulty(grade: FsrsGrade): number {
  return clamp(W[4] - (grade - 3) * W[5], 1, 10)
}

function nextDifficulty(d: number, grade: FsrsGrade): number {
  const d0Good = initDifficulty(3)
  const delta = d - W[6] * (grade - 3)
  return clamp(W[7] * d0Good + (1 - W[7]) * delta, 1, 10)
}

function nextRecallStability(d: number, s: number, r: number, grade: 2 | 3 | 4): number {
  const hardPenalty = grade === 2 ? W[15] : 1
  const easyBonus = grade === 4 ? W[16] : 1
  const growth =
    Math.exp(W[8]) *
      (11 - d) *
      Math.pow(s, -W[9]) *
      (Math.exp(W[10] * (1 - r)) - 1) *
      hardPenalty *
      easyBonus +
    1
  return Math.max(0.1, s * growth)
}

function nextForgetStability(d: number, s: number, r: number): number {
  const sf =
    W[11] *
    Math.pow(d, -W[12]) *
    (Math.pow(s + 1, W[13]) - 1) *
    Math.exp(W[14] * (1 - r))
  return clamp(sf, 0.1, s)
}

export type FsrsInput = {
  reps: number
  interval: number
  ease: number
  stability?: number
  difficulty?: number
  lapses?: number
  lastReviewed?: number
}

export type FsrsOutput = {
  reps: number
  interval: number
  ease: number
  stability: number
  difficulty: number
  lapses: number
  nextDue: number
  lastReviewed: number
}

export function scheduleFsrs(
  prev: FsrsInput | undefined,
  grade: FsrsGrade,
  now = Date.now(),
  desiredRetention: SrsRetention = DEFAULT_RETENTION,
): FsrsOutput {
  const isNew = !prev || prev.reps === 0

  if (isNew) {
    const s0 = W[grade - 1]
    const d0 = initDifficulty(grade)
    if (grade === 1) {
      return {
        reps: 0,
        interval: 0.01,
        ease: round4(Math.max(1.3, (prev?.ease ?? 2.5) - 0.2)),
        stability: round4(s0),
        difficulty: round4(d0),
        lapses: (prev?.lapses ?? 0) + 1,
        nextDue: now + 0.01 * DAY_MS,
        lastReviewed: now,
      }
    }
    const interval = grade === 2 ? 1 : nextIntervalDays(s0, desiredRetention)
    const easeDelta = grade === 2 ? -0.1 : grade === 4 ? 0.15 : 0
    return {
      reps: 1,
      interval,
      ease: round4(clamp((prev?.ease ?? 2.5) + easeDelta, 1.3, 3.0)),
      stability: round4(s0),
      difficulty: round4(d0),
      lapses: prev?.lapses ?? 0,
      nextDue: now + interval * DAY_MS,
      lastReviewed: now,
    }
  }

  // Migrate legacy SM-2 records smoothly when stability/difficulty are absent
  const prevS = Math.max(0.4, prev.stability ?? Math.max(1, prev.interval))
  const prevD = clamp(prev.difficulty ?? 5 - (prev.ease - 2.5) * 3, 1, 10)
  const elapsedDays = prev.lastReviewed
    ? Math.max(0, (now - prev.lastReviewed) / DAY_MS)
    : Math.max(0, prev.interval)
  const r = retrievability(elapsedDays, prevS)
  const d = nextDifficulty(prevD, grade)

  if (grade === 1) {
    const sf = nextForgetStability(d, prevS, r)
    return {
      reps: 0,
      interval: 0.01,
      ease: round4(Math.max(1.3, prev.ease - 0.2)),
      stability: round4(sf),
      difficulty: round4(d),
      lapses: (prev.lapses ?? 0) + 1,
      nextDue: now + 0.01 * DAY_MS,
      lastReviewed: now,
    }
  }

  const s = nextRecallStability(d, prevS, r, grade)
  let interval = nextIntervalDays(s, desiredRetention)

  // Guarantee intuitive monotonic spacing: hard <= good < easy
  if (grade === 2) {
    interval = Math.max(1, Math.min(interval, Math.max(1, Math.round(prev.interval * 1.2))))
  } else if (grade === 3) {
    const hardInterval = Math.max(1, Math.round(prev.interval * 1.2))
    interval = Math.max(interval, hardInterval + 1)
  } else {
    const goodS = nextRecallStability(nextDifficulty(prevD, 3), prevS, r, 3)
    const goodInterval = Math.max(nextIntervalDays(goodS, desiredRetention), Math.max(1, Math.round(prev.interval * 1.2)) + 1)
    interval = Math.min(MAX_INTERVAL_DAYS, Math.max(interval, goodInterval + 1))
  }

  const easeDelta = grade === 2 ? -0.1 : grade === 4 ? 0.15 : 0.05
  return {
    reps: prev.reps + 1,
    interval,
    ease: round4(clamp(prev.ease + easeDelta, 1.3, 3.0)),
    stability: round4(s),
    difficulty: round4(d),
    lapses: prev.lapses ?? 0,
    nextDue: now + interval * DAY_MS,
    lastReviewed: now,
  }
}
