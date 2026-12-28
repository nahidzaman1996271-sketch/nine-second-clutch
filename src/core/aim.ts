/** Round 2 rules. The field is a 3 by 3 grid of zones with one shrinking target at a time. */

export const AIM_TIME = 15_000
export const TARGET_LIFE = 1500
export const GAP = 150
export const ZONES = 9

const SMALLEST = 0.35
/** Fingers are wide, so a press just outside the target still counts. */
const FINGER_ROOM = 0.25
const BEST_POINTS = 60
const WORST_POINTS = 20
const FULL_POINTS_UNTIL = 350
const WRONG_PRESS_COST = 15
const MAX_SCORE = 1000

export interface Target {
  zone: number
  /** Where the target sits inside its zone, from -1 to 1 each way. */
  shiftX: number
  shiftY: number
  bornAt: number
}

export function targetPoints(age: number): number {
  const share = Math.min(1, Math.max(0, (age - FULL_POINTS_UNTIL) / (TARGET_LIFE - FULL_POINTS_UNTIL)))
  return Math.round(BEST_POINTS - share * (BEST_POINTS - WORST_POINTS))
}

/** 1 for a new target, shrinking until it disappears. */
export function targetSize(age: number): number {
  return 1 - (1 - SMALLEST) * Math.min(1, Math.max(0, age / TARGET_LIFE))
}

export class AimRound {
  phase: 'playing' | 'done' = 'playing'
  target: Target | undefined
  lastHit: { target: Target; at: number } | undefined
  hits = 0
  escaped = 0
  wrong = 0
  private points = 0
  private endsAt: number
  private nextAt: number

  constructor(
    now: number,
    private readonly random: () => number = Math.random,
  ) {
    this.endsAt = now + AIM_TIME
    this.nextAt = now
  }

  update(now: number): void {
    if (this.phase === 'done') return
    if (now >= this.endsAt) {
      this.phase = 'done'
      this.target = undefined
      return
    }
    if (this.target && now - this.target.bornAt >= TARGET_LIFE) {
      this.escaped++
      this.clear(now)
    }
    if (!this.target && now >= this.nextAt) this.target = this.pickTarget(now)
  }

  /** `distance` is measured from the target's middle, where 1 is the radius of a new target. */
  press(at: number, distance: number): boolean {
    if (this.phase === 'done') return false
    const target = this.target
    if (target && distance <= targetSize(at - target.bornAt) + FINGER_ROOM) return this.hit(target, at)
    this.wrong++
    return false
  }

  /** Keyboard play: one key for each zone. */
  pressZone(at: number, zone: number): boolean {
    return this.press(at, this.target?.zone === zone ? 0 : Infinity)
  }

  timeLeft(now: number): number {
    return Math.max(0, this.endsAt - now)
  }

  /** Moves the clock after the page was hidden. */
  skip(ms: number): void {
    this.endsAt += ms
    this.nextAt += ms
    if (this.target) this.target.bornAt += ms
  }

  get score(): number {
    return Math.min(MAX_SCORE, Math.max(0, this.points - this.wrong * WRONG_PRESS_COST))
  }

  private hit(target: Target, at: number): boolean {
    this.hits++
    this.points += targetPoints(at - target.bornAt)
    this.lastHit = { target, at }
    this.clear(at)
    return true
  }

  private clear(now: number): void {
    this.lastZone = this.target?.zone
    this.target = undefined
    this.nextAt = now + GAP
  }

  private lastZone: number | undefined

  private pickTarget(now: number): Target {
    // Skip the zone just used, so the player always has to move.
    const choices = Array.from({ length: ZONES }, (_, zone) => zone).filter((zone) => zone !== this.lastZone)
    const zone = choices[Math.min(choices.length - 1, Math.floor(this.random() * choices.length))]!
    return { zone, shiftX: this.random() * 2 - 1, shiftY: this.random() * 2 - 1, bornAt: now }
  }
}
