import { beforeEach, describe, expect, it } from 'vitest'
import { BlobStore, fromKey, toKey } from '../server/blob-store'
import { MemoryStore, type ScoreStore, scoresApi } from '../server/scores-api'
import type { Score } from '../src/core/scores'
import { Leaderboard } from '../src/ui/leaderboard'

const NOW = 1_800_000_000_000
const score = (number: number, rounds: Score['rounds'] = [500, 600, 700], name = 'Nahid'): Score => ({
  id: String(number).padStart(24, '0'),
  name,
  rounds,
  playedAt: NOW - 1000 + number,
})

const post = (store: ScoreStore, body: unknown) =>
  scoresApi(new Request('http://x/api/scores', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), store, NOW)
const top = async (store: ScoreStore) => (await (await scoresApi(new Request('http://x/api/scores'), store, NOW)).json()).scores

function blobStore(): ScoreStore {
  const keys = new Set<string>()
  return new BlobStore({ set: async (key) => keys.add(key), list: async () => ({ blobs: [...keys].map((key) => ({ key })) }) })
}

describe.each([
  ['in memory', () => new MemoryStore()],
  ['on Netlify Blobs', blobStore],
])('leaderboard API %s', (_, makeStore) => {
  let store: ScoreStore
  beforeEach(() => {
    store = makeStore()
  })

  it('ranks by total points, then by who played first', async () => {
    await post(store, score(2, [500, 500, 500], 'Later'))
    await post(store, score(1, [500, 500, 500], 'Earlier'))
    await post(store, score(3, [900, 900, 900], 'Best'))
    expect((await top(store)).map((s: { name: string }) => s.name)).toEqual(['Best', 'Earlier', 'Later'])
  })

  it('shows ten scores at most', async () => {
    for (let i = 0; i < 14; i++) await post(store, score(i))
    expect(await top(store)).toHaveLength(10)
  })

  it('keeps one copy when a score is sent twice', async () => {
    await post(store, score(1))
    await post(store, score(1))
    expect(await top(store)).toHaveLength(1)
  })

  it.each([
    ['too many points', { ...score(1), rounds: [1001, 0, 0] }],
    ['a missing round', { ...score(1), rounds: [1, 2] }],
    ['points that are not whole', { ...score(1), rounds: [1.5, 0, 0] }],
    ['a rude name', { ...score(1), name: 'sh1t' }],
    ['a strange id', { ...score(1), id: '../../x' }],
    ['a time in the future', { ...score(1), playedAt: NOW * 2 }],
    ['broken JSON', '{'],
    ['nothing useful', 'null'],
  ])('refuses %s', async (_, body) => {
    const reply = await post(store, body)
    expect(reply.status).toBe(400)
    expect((await reply.json()).error).toBeTruthy()
    expect(await top(store)).toHaveLength(0)
  })

  it('refuses very long input and other methods', async () => {
    expect((await post(store, 'x'.repeat(1001))).status).toBe(413)
    expect((await scoresApi(new Request('http://x/', { method: 'DELETE' }), store)).status).toBe(405)
  })
})

describe('blob names', () => {
  it('keeps a Bangla nickname intact', () => {
    const saved = score(7, [1, 2, 3], 'নাহিদ')
    expect(fromKey(toKey(saved))).toEqual(saved)
    expect(toKey(saved)).toMatch(/^[a-z0-9.]+$/)
  })
  it('skips names it does not understand', () => {
    expect(fromKey('something-else')).toBeUndefined()
  })
})

describe('scores without a connection', () => {
  const memory = () => {
    const data = new Map<string, string>()
    return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) }
  }
  const store = new MemoryStore()
  const online = ((_: string, init?: RequestInit) => scoresApi(new Request('http://x/api/scores', init), store, NOW)) as typeof fetch

  it('waits on the device, then goes up once', async () => {
    let connected = false
    const board = new Leaderboard(memory(), ((...args: Parameters<typeof fetch>) => (connected ? online(...args) : Promise.reject(new TypeError('offline')))) as typeof fetch)
    expect(await board.save(score(1))).toEqual({ state: 'waiting' })
    expect(board.queue).toHaveLength(1)
    connected = true
    await board.sync()
    await board.sync()
    expect(board.queue).toHaveLength(0)
    expect(board.leaders).toHaveLength(1)
  })

  it('says why a score was refused and does not send it again', async () => {
    const board = new Leaderboard(memory(), online)
    expect(await board.save(score(2, [5000, 0, 0]))).toMatchObject({ state: 'refused' })
    expect(board.queue).toHaveLength(0)
  })

  it('keeps the score when the server is broken', async () => {
    const board = new Leaderboard(memory(), (async () => new Response('', { status: 503 })) as typeof fetch)
    expect(await board.save(score(3))).toEqual({ state: 'waiting' })
  })

  it('saves both scores when two are sent at the same moment', async () => {
    const board = new Leaderboard(memory(), online)
    const results = await Promise.all([board.save(score(4)), board.save(score(5))])
    expect(results).toEqual([{ state: 'saved' }, { state: 'saved' }])
  })
})
