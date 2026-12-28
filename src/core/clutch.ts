import { type Play, type Situation, SITUATIONS, type Verdict } from './situations'

/** Round 3 rules: look at the field, then pick one of three plays before time runs out. */

export const LOOK_TIME = 4000
export const CHOOSE_TIME = 5000
export const OUTCOME_TIME = 6500
/** Stops a quick second tap from skipping the explanation. */
export const READ_LOCK = 1500

const BASE_POINTS: Record<Verdict, number> = { best: 800, fair: 400, poor: 0 }
const SPEED_BONUS = 200

export function clutchPoints(verdict: Verdict, tookMs: number): number {
  if (verdict !== 'best') return BASE_POINTS[verdict]
  const timeLeft = Math.min(1, Math.max(0, 1 - tookMs / CHOOSE_TIME))
  return BASE_POINTS.best + Math.round(SPEED_BONUS * timeLeft)
}

export class ClutchRound {
  phase: 'look' | 'choose' | 'outcome' | 'done' = 'look'
  readonly situation: Situation
  /** The plays in the order the player sees them. */
  readonly plays: readonly Play[]
  chosen: Play | undefined
  score = 0
  phaseAt: number

  constructor(now: number, random: () => number = Math.random, situations: readonly Situation[] = SITUATIONS) {
    this.phaseAt = now
    this.situation = situations[Math.min(situations.length - 1, Math.floor(random() * situations.length))]!
    this.plays = shuffle(this.situation.plays, random)
  }

  update(now: number): void {
    const spent = now - this.phaseAt
    if (this.phase === 'look' && spent >= LOOK_TIME) this.enter('choose', now)
    else if (this.phase === 'choose' && spent >= CHOOSE_TIME) this.enter('outcome', now)
    else if (this.phase === 'outcome' && spent >= OUTCOME_TIME) this.enter('done', now)
  }

  choose(at: number, index: number): void {
    const play = this.plays[index]
    if (this.phase !== 'choose' || !play) return
    this.chosen = play
    this.score = clutchPoints(play.verdict, at - this.phaseAt)
    this.enter('outcome', at)
  }

  /** A press after reading the explanation moves on. */
  press(at: number): void {
    if (this.phase === 'outcome' && at - this.phaseAt >= READ_LOCK) this.enter('done', at)
  }

  skip(ms: number): void {
    this.phaseAt += ms
  }

  private enter(phase: ClutchRound['phase'], now: number): void {
    this.phase = phase
    this.phaseAt = now
  }
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const mixed = [...items]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)))
    ;[mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!]
  }
  return mixed
}
