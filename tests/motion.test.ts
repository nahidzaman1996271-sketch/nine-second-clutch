import { describe, expect, it } from 'vitest'
import { textColumns } from '../src/board/font'
import { lightLevel, LIGHT_LEVELS } from '../src/board/light'
import { rollingDigits, scramble, SPARK_TIME, sparks } from '../src/board/motion'

describe('text decode', () => {
  it('ends as the real word and keeps its length on the way', () => {
    expect(scramble('CLUTCH', 1, 9)).toBe('CLUTCH')
    for (let step = 0; step < 60; step++) {
      const text = scramble('REFLEX', step / 60, step)
      expect(text).toHaveLength(6)
      expect(() => textColumns(text)).not.toThrow()
    }
  })
})

describe('score counter', () => {
  it.each([0, 7, 950, 2617, 3000])('stops on exactly %i', (value) => {
    expect(rollingDigits(value, 1).map((digit) => digit % 10).join('')).toBe(String(value))
    expect(rollingDigits(value, 5)).toEqual(rollingDigits(value, 1))
  })

  it('starts at zero and never rolls backwards', () => {
    expect(rollingDigits(2617, 0)).toEqual([0, 0, 0, 0])
    let before = [0, 0, 0, 0]
    for (let share = 0; share <= 1; share += 0.05) {
      const now = rollingDigits(2617, share)
      now.forEach((digit, i) => expect(digit).toBeGreaterThanOrEqual(before[i]!))
      before = now
    }
  })
})

describe('sparks', () => {
  it('start at the target, spread out and are gone at the end', () => {
    const reach = (age: number) => Math.max(...sparks(3, age, 5).map((dot) => Math.hypot(dot.x, dot.y)))
    expect(sparks(3, 0, 5)).toHaveLength(24)
    expect(reach(150)).toBeGreaterThan(reach(0))
    expect(sparks(3, SPARK_TIME * 0.9, 5).length).toBeLessThan(12)
    expect(sparks(3, SPARK_TIME, 5)).toHaveLength(0)
  })
})

describe('light', () => {
  it('is brightest near the top left and never leaves the range', () => {
    expect(lightLevel(0.25, 0)).toBeLessThan(lightLevel(1, 1))
    for (let x = 0; x <= 1; x += 0.1) for (let y = 0; y <= 1; y += 0.1) expect(lightLevel(x, y)).toBeLessThan(LIGHT_LEVELS)
  })
})
