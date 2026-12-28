/** Round 1 rules. No drawing and no clock of its own, so tests can feed it any times. All times are milliseconds. */

export const TRIES = 3
export const MIN_WAIT = 1200
export const MAX_WAIT = 3200
/** Nobody reacts faster than this. A quicker press was a guess. */
export const FASTEST_HUMAN = 100
/** After this long without a press, the try is over. */
export const TOO_SLOW = 1200
export const RESULT_TIME = 1300

const FULL_SCORE_AT = 180
const NO_SCORE_AT = 700
const MAX_POINTS = 1000

export type TryResult =
  | { kind: 'hit'; ms: number; points: number }
  | { kind: 'early'; points: 0 }
  | { kind: 'missed'; points: 0 }

export type ReflexPhase = 'waiting' | 'signal' | 'result' | 'done'

export function reflexPoints(ms: number): number {
  const share = (NO_SCORE_AT - ms) / (NO_SCORE_AT - FULL_SCORE_AT)
  return Math.round(MAX_POINTS * Math.min(1, Math.max(0, share)))
}

export class ReflexRound {
  phase: ReflexPhase = 'waiting'
  readonly results: TryResult[] = []
  private signalAt: number
  private resultUntil = 0

  constructor(
    now: number,
    private readonly random: () => number = Math.random,
  ) {
    this.signalAt = this.pickSignalTime(now)
  }

  /** Call once per frame. */
  update(now: number): void {
    if (this.phase === 'waiting' && now >= this.signalAt) {
      this.phase = 'signal'
      // The player sees the flip on this frame, not at the time we planned.
      this.signalAt = now
    } else if (this.phase === 'signal' && now - this.signalAt >= TOO_SLOW) {
      this.finishTry({ kind: 'missed', points: 0 }, now)
    } else if (this.phase === 'result' && now >= this.resultUntil) {
      if (this.results.length === TRIES) {
        this.phase = 'done'
      } else {
        this.startTry(now)
      }
    }
  }

  press(at: number): void {
    if (this.phase === 'waiting') {
      this.finishTry({ kind: 'early', points: 0 }, at)
    } else if (this.phase === 'signal') {
      const ms = Math.round(at - this.signalAt)
      this.finishTry(ms < FASTEST_HUMAN ? { kind: 'early', points: 0 } : { kind: 'hit', ms, points: reflexPoints(ms) }, at)
    }
  }

  /** The page was hidden, so the current try would be unfair. Start it again. */
  interrupt(now: number): void {
    if (this.phase === 'waiting' || this.phase === 'signal') this.startTry(now)
  }

  get last(): TryResult | undefined {
    return this.results.at(-1)
  }

  /** Average of all three tries, so one early press costs a third of the round. */
  get score(): number {
    return Math.round(this.results.reduce((sum, r) => sum + r.points, 0) / TRIES)
  }

  get bestMs(): number | undefined {
    const times = this.results.flatMap((r) => (r.kind === 'hit' ? [r.ms] : []))
    return times.length ? Math.min(...times) : undefined
  }

  private startTry(now: number): void {
    this.phase = 'waiting'
    this.signalAt = this.pickSignalTime(now)
  }

  private finishTry(result: TryResult, now: number): void {
    this.results.push(result)
    this.phase = 'result'
    this.resultUntil = now + RESULT_TIME
  }

  private pickSignalTime(now: number): number {
    return now + MIN_WAIT + this.random() * (MAX_WAIT - MIN_WAIT)
  }
}
