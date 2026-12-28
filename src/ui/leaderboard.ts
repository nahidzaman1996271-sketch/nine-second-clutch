import type { RankedScore, Score } from '../core/scores'

const QUEUE_KEY = 'nsc-queue'
const SEEN_KEY = 'nsc-leaders'
const QUEUE_MAX = 200

export interface Storage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type SaveResult = { state: 'saved' } | { state: 'waiting' } | { state: 'refused'; reason: string }

/** Sends scores and reads the leaderboard. Scores wait on the device while there is no connection. */
export class Leaderboard {
  leaders: RankedScore[]
  private sending: Promise<void> | undefined
  private readonly refused = new Map<string, string>()

  constructor(
    private readonly storage: Storage,
    private readonly request: typeof fetch = (...args) => fetch(...args),
  ) {
    this.leaders = this.read(SEEN_KEY)
  }

  async save(score: Score): Promise<SaveResult> {
    this.write(QUEUE_KEY, [...this.queue, score].slice(-QUEUE_MAX))
    await this.sync()
    const reason = this.refused.get(score.id)
    if (reason) return { state: 'refused', reason }
    return this.queue.some(({ id }) => id === score.id) ? { state: 'waiting' } : { state: 'saved' }
  }

  /** Sends whatever is waiting, then reads the newest leaderboard. */
  async sync(): Promise<void> {
    // A score saved during a sync needs its own pass, so wait for the running one first.
    while (this.sending) await this.sending
    this.sending = this.run().finally(() => (this.sending = undefined))
    await this.sending
  }

  get queue(): Score[] {
    return this.read(QUEUE_KEY)
  }

  private async run(): Promise<void> {
    try {
      for (const score of this.queue) {
        const reply = await this.request('/api/scores', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(score),
        })
        // Busy or broken server: keep the score and try again later.
        if (reply.status === 429 || reply.status >= 500 || reply.status === 404) return
        if (!reply.ok) this.refused.set(score.id, ((await reply.json()) as { error?: string }).error ?? 'The score was refused.')
        this.write(QUEUE_KEY, this.queue.filter(({ id }) => id !== score.id))
      }
      const reply = await this.request('/api/scores')
      if (!reply.ok) return
      this.leaders = ((await reply.json()) as { scores: RankedScore[] }).scores
      this.write(SEEN_KEY, this.leaders)
    } catch {
      // Offline. Everything stays in the queue.
    }
  }

  private read<T>(key: string): T[] {
    try {
      const value: unknown = JSON.parse(this.storage.getItem(key) ?? '[]')
      return Array.isArray(value) ? (value as T[]) : []
    } catch {
      return []
    }
  }

  private write(key: string, value: unknown): void {
    try {
      this.storage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage is full or blocked.
    }
  }
}
