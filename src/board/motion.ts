const LETTERS = 'ABCDEFGHJKLNOPRSTUXYZ'

/** Letters that are still being decoded show a random one. They settle from left to right. `step` picks the next set of random letters. */
export function scramble(word: string, share: number, step: number): string {
  const settled = Math.floor(Math.max(0, share) * (word.length + 1))
  return [...word].map((letter, i) => (i < settled || letter === ' ' ? letter : LETTERS[(step * 7 + i * 5 + step * i) % LETTERS.length]!)).join('')
}

/** Where each digit of a counter stands: 3.5 is halfway between 3 and 4. Digits stop from left to right. */
export function rollingDigits(value: number, share: number): number[] {
  const digits = [...String(value)].map(Number)
  return digits.map((digit, i) => {
    const stopsAt = 0.55 + (0.45 * (i + 1)) / digits.length
    const progress = Math.min(1, Math.max(0, share / stopsAt))
    const travel = digit + 10 * (i + 1)
    return travel * (1 - (1 - progress) ** 3)
  })
}
