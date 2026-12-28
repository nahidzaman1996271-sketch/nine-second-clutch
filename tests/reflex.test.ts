import { describe, expect, it } from 'vitest'
import { FASTEST_HUMAN, MAX_WAIT, MIN_WAIT, ReflexRound, reflexPoints, RESULT_TIME, TOO_SLOW, TRIES } from '../src/core/reflex'

/** With random at 0, the board always flips after the shortest wait. */
const start = () => new ReflexRound(0, () => 0)

function playTry(round: ReflexRound, from: number, reaction: number): number {
  const flip = from + MIN_WAIT
  round.update(flip)
  round.press(flip + reaction)
  const next = flip + reaction + RESULT_TIME
  round.update(next)
  return next
}

describe('points', () => {
  it('gives full points up to 180 ms and none from 700 ms', () => {
    expect(reflexPoints(120)).toBe(1000)
    expect(reflexPoints(180)).toBe(1000)
    expect(reflexPoints(440)).toBe(500)
    expect(reflexPoints(700)).toBe(0)
    expect(reflexPoints(1100)).toBe(0)
  })
})

describe('a round', () => {
  it('waits between the shortest and longest time', () => {
    const slowest = new ReflexRound(0, () => 1)
    slowest.update(MAX_WAIT - 1)
    expect(slowest.phase).toBe('waiting')
    slowest.update(MAX_WAIT)
    expect(slowest.phase).toBe('signal')
  })

  it('measures from the frame that showed the flip, not the planned time', () => {
    const round = start()
    round.update(MIN_WAIT + 12)
    round.press(MIN_WAIT + 12 + 250)
    expect(round.last).toEqual({ kind: 'hit', ms: 250, points: reflexPoints(250) })
  })

  it('gives nothing for a press before the flip', () => {
    const round = start()
    round.press(500)
    expect(round.last).toEqual({ kind: 'early', points: 0 })
  })

  it('treats a press faster than any human as a guess', () => {
    const round = start()
    round.update(MIN_WAIT)
    round.press(MIN_WAIT + FASTEST_HUMAN - 1)
    expect(round.last?.kind).toBe('early')
  })

  it('ends a try nobody answered', () => {
    const round = start()
    round.update(MIN_WAIT)
    round.update(MIN_WAIT + TOO_SLOW)
    expect(round.last?.kind).toBe('missed')
  })

  it('ignores extra presses while a result is showing', () => {
    const round = start()
    round.press(500)
    round.press(600)
    round.press(700)
    expect(round.results).toHaveLength(1)
  })

  it('averages three tries, counting an early press as zero', () => {
    const round = start()
    let now = playTry(round, 0, 180)
    now = playTry(round, now, 440)
    round.press(now + 10)
    round.update(now + 10 + RESULT_TIME)
    expect(round.results).toHaveLength(TRIES)
    expect(round.phase).toBe('done')
    expect(round.score).toBe(500)
    expect(round.bestMs).toBe(180)
  })

  it('restarts the try when the page was hidden', () => {
    const round = start()
    round.update(MIN_WAIT)
    round.interrupt(5000)
    expect(round.phase).toBe('waiting')
    expect(round.results).toHaveLength(0)
    round.update(5000 + MIN_WAIT)
    expect(round.phase).toBe('signal')
  })
})
