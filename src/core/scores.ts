import { checkNickname } from './nickname'

export interface Score {
  id: string
  name: string
  /** Reflex, aim and clutch, 0 to 1000 each. */
  rounds: [number, number, number]
  playedAt: number
}

export interface RankedScore {
  name: string
  total: number
  id: string
}

const ROUND_MAX = 1000
const DAY = 24 * 60 * 60 * 1000
/** Booth screens can be offline for a while, but not longer than an event. */
const OLDEST = 7 * DAY

export const total = (rounds: readonly number[]): number => rounds.reduce((sum, points) => sum + points, 0)

/** Checks a score sent by a browser. Returns a clean copy, or a sentence saying what is wrong. */
export function readScore(input: unknown, now: number): Score | string {
  if (typeof input !== 'object' || input === null) return 'Send one score as JSON.'
  const { id, name, rounds, playedAt } = input as Record<string, unknown>
  if (typeof id !== 'string' || !/^[a-z0-9]{12,32}$/.test(id)) return 'The score id is not valid.'
  if (typeof name !== 'string') return 'The nickname is missing.'
  const nickname = checkNickname(name)
  if (!nickname.ok) return nickname.reason
  if (!Array.isArray(rounds) || rounds.length !== 3 || !rounds.every((p) => Number.isInteger(p) && p >= 0 && p <= ROUND_MAX)) {
    return 'Each round must be a whole number from 0 to 1000.'
  }
  if (typeof playedAt !== 'number' || !Number.isInteger(playedAt) || playedAt > now + DAY || playedAt < now - OLDEST) {
    return 'The time of the game is not valid.'
  }
  return { id, name: nickname.name, rounds: rounds as [number, number, number], playedAt }
}

/** Highest first. On equal points, whoever played first stays ahead. */
export function rank(scores: readonly Score[], limit = 10): RankedScore[] {
  return [...scores]
    .sort((a, b) => total(b.rounds) - total(a.rounds) || a.playedAt - b.playedAt)
    .slice(0, limit)
    .map(({ id, name, rounds }) => ({ id, name, total: total(rounds) }))
}
