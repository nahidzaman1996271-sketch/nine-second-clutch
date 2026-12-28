import { rank, readScore, type Score } from '../src/core/scores'

export interface ScoreStore {
  /** Saving the same score twice must leave one copy, because a phone may send it again after losing its connection. */
  put(score: Score): Promise<void>
  list(): Promise<Score[]>
}

const BODY_MAX = 1000

export class MemoryStore implements ScoreStore {
  private readonly scores = new Map<string, Score>()
  async put(score: Score): Promise<void> {
    this.scores.set(score.id, score)
  }
  async list(): Promise<Score[]> {
    return [...this.scores.values()]
  }
}

/** The leaderboard: GET gives the top ten, POST adds one score. */
export async function scoresApi(request: Request, store: ScoreStore, now = Date.now()): Promise<Response> {
  if (request.method === 'GET') return reply(200, { scores: rank(await store.list()) })
  if (request.method !== 'POST') return reply(405, { error: 'Use GET or POST.' })

  const body = await request.text()
  if (body.length > BODY_MAX) return reply(413, { error: 'That is too long for one score.' })
  let input: unknown
  try {
    input = JSON.parse(body)
  } catch {
    return reply(400, { error: 'Send one score as JSON.' })
  }
  const score = readScore(input, now)
  if (typeof score === 'string') return reply(400, { error: score })
  await store.put(score)
  return reply(201, { saved: true })
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}
