import { describe, expect, it } from 'vitest'
import { CHOOSE_TIME, ClutchRound, clutchPoints, LOOK_TIME, OUTCOME_TIME, READ_LOCK } from '../src/core/clutch'
import { FIELD, type Point, SITUATIONS } from '../src/core/situations'

const choosing = () => {
  const round = new ClutchRound(0, () => 0.4)
  round.update(LOOK_TIME)
  return round
}

describe('clutch round', () => {
  it('pays 1000 for an instant best play, less for a slow one', () => {
    expect(clutchPoints('best', 0)).toBe(1000)
    expect(clutchPoints('best', CHOOSE_TIME)).toBe(800)
    expect(clutchPoints('fair', 0)).toBe(400)
    expect(clutchPoints('poor', 0)).toBe(0)
  })

  it('ignores a choice made while still looking', () => {
    const round = new ClutchRound(0)
    round.choose(100, 0)
    expect(round.phase).toBe('look')
    expect(round.chosen).toBeUndefined()
  })

  it('takes one choice only', () => {
    const round = choosing()
    round.choose(LOOK_TIME + 1000, 0)
    const { chosen, score } = round
    round.choose(LOOK_TIME + 1100, 1)
    expect(round.chosen).toBe(chosen)
    expect(round.score).toBe(score)
  })

  it('gives nothing when time runs out', () => {
    const round = choosing()
    round.update(LOOK_TIME + CHOOSE_TIME)
    expect(round.phase).toBe('outcome')
    expect(round.score).toBe(0)
  })

  it('leaves time to read, then moves on by itself or with a press', () => {
    const round = choosing()
    round.choose(LOOK_TIME, 0)
    round.press(LOOK_TIME + READ_LOCK - 1)
    expect(round.phase).toBe('outcome')
    round.press(LOOK_TIME + READ_LOCK)
    expect(round.phase).toBe('done')

    const patient = choosing()
    patient.choose(LOOK_TIME, 0)
    patient.update(LOOK_TIME + OUTCOME_TIME)
    expect(patient.phase).toBe('done')
  })
})

describe.each(SITUATIONS)('situation $id', (situation) => {
  const inWall = ([x, y]: Point) => situation.walls.some(([wx, wy, w, h]) => x >= wx && x < wx + w && y >= wy && y < wy + h)

  it('has one best, one fair and one poor play', () => {
    expect(situation.plays.map((play) => play.verdict).sort()).toEqual(['best', 'fair', 'poor'])
  })

  it('keeps every player inside the field and every path out of the walls', () => {
    for (const [x, y] of [situation.you, ...situation.rivals]) {
      expect(x >= 1 && x < FIELD.width - 1 && y >= 1 && y < FIELD.height - 1).toBe(true)
    }
    for (const play of situation.plays) {
      let from = situation.you
      for (const to of play.path) {
        for (let step = 0; step <= 100; step++) {
          const point: Point = [Math.round(from[0] + ((to[0] - from[0]) * step) / 100), Math.round(from[1] + ((to[1] - from[1]) * step) / 100)]
          expect(inWall(point), `${play.label} at ${point}`).toBe(false)
        }
        from = to
      }
    }
  })
})
