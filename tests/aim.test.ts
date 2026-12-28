import { describe, expect, it } from 'vitest'
import { AIM_TIME, AimRound, GAP, TARGET_LIFE, targetPoints, targetSize } from '../src/core/aim'

const start = () => {
  const round = new AimRound(0, () => 0)
  round.update(0)
  return round
}

describe('aim round', () => {
  it('pays more for a faster hit', () => {
    expect(targetPoints(200)).toBe(60)
    expect(targetPoints(TARGET_LIFE)).toBe(20)
    expect(targetPoints(600)).toBeGreaterThan(targetPoints(900))
  })

  it('counts a press on the target and shows the next one in another zone', () => {
    const round = start()
    const first = round.target!.zone
    expect(round.press(300, 0.5)).toBe(true)
    expect(round.score).toBe(60)
    round.update(300 + GAP)
    expect(round.target!.zone).not.toBe(first)
  })

  it('needs a closer press as the target shrinks', () => {
    expect(start().press(0, 1.1)).toBe(true)
    const late = start()
    expect(targetSize(1400)).toBeLessThan(0.5)
    expect(late.press(1400, 1.1)).toBe(false)
  })

  it('takes points for wrong presses, but never goes below zero', () => {
    const round = start()
    round.press(100, 5)
    round.press(110, 5)
    expect(round.wrong).toBe(2)
    expect(round.score).toBe(0)
    round.press(200, 0)
    expect(round.score).toBe(30)
  })

  it('works with one key for each zone', () => {
    const round = start()
    const { zone } = round.target!
    expect(round.pressZone(200, (zone + 1) % 9)).toBe(false)
    expect(round.pressZone(250, zone)).toBe(true)
  })

  it('lets a target go when nobody presses it', () => {
    const round = start()
    round.update(TARGET_LIFE)
    expect(round.escaped).toBe(1)
    expect(round.target).toBeUndefined()
  })

  it('stops after 15 seconds and never pays more than 1000', () => {
    const round = start()
    for (let now = 0; now < AIM_TIME; now += GAP) {
      round.update(now)
      if (round.target) round.press(now, 0)
    }
    round.update(AIM_TIME)
    expect(round.phase).toBe('done')
    expect(round.score).toBe(1000)
    expect(round.press(AIM_TIME + 1, 0)).toBe(false)
  })

  it('keeps the same time left after the page was hidden', () => {
    const round = start()
    round.skip(5000)
    expect(round.timeLeft(6000)).toBe(AIM_TIME - 1000)
    expect(round.target!.bornAt).toBe(5000)
  })
})
