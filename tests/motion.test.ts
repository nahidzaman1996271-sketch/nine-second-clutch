import { describe, expect, it } from 'vitest'
import { textColumns } from '../src/board/font'
import { rollingDigits, scramble } from '../src/board/motion'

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
