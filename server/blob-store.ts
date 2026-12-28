import type { Score } from '../src/core/scores'
import type { ScoreStore } from './scores-api'

/** The two calls we need from Netlify Blobs. */
export interface Blobs {
  set(key: string, value: string): Promise<unknown>
  list(): Promise<{ blobs: { key: string }[] }>
}

/** Keeps each score in the name of its own blob. One list call then reads the whole leaderboard, and two players finishing together can't overwrite each other. */
export class BlobStore implements ScoreStore {
  constructor(private readonly blobs: Blobs) {}

  async put(score: Score): Promise<void> {
    await this.blobs.set(toKey(score), '1')
  }

  async list(): Promise<Score[]> {
    const { blobs } = await this.blobs.list()
    const scores = new Map<string, Score>()
    for (const { key } of blobs) {
      const score = fromKey(key)
      if (score) scores.set(score.id, score)
    }
    return [...scores.values()]
  }
}

export function toKey({ id, name, rounds, playedAt }: Score): string {
  const hexName = Array.from(new TextEncoder().encode(name), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [id, playedAt, ...rounds, hexName].join('.')
}

export function fromKey(key: string): Score | undefined {
  const [id, playedAt, reflex, aim, clutch, hexName] = key.split('.')
  if (!id || !playedAt || !reflex || !aim || !clutch || !hexName) return undefined
  const bytes = Uint8Array.from(hexName.match(/../g) ?? [], (pair) => parseInt(pair, 16))
  return { id, playedAt: Number(playedAt), rounds: [Number(reflex), Number(aim), Number(clutch)], name: new TextDecoder().decode(bytes) }
}
