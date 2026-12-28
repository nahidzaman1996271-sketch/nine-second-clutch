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

export const SPARK_TIME = 360

/** Short streaks that fly out of a hit target, slow down and drop a little. `seed` makes every hit look different. */
export function sparks(seed: number, age: number, radius: number): { x: number; y: number }[] {
  const share = Math.min(1, Math.max(0, age / SPARK_TIME))
  const out = 1 - (1 - share) ** 2
  // Two dots behind each other make a short streak, which is easier to see than one dot.
  return [0, 1].flatMap((behind) => Array.from({ length: 12 }, (_, i) => {
    const mix = (seed * 37 + i * 53) % 100 / 100
    const angle = ((i + mix * 0.8) / 12) * Math.PI * 2
    const reach = radius * (0.9 + (0.9 + mix) * out) - behind
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach + radius * 0.5 * share * share }
  }).filter((_, i) => share < 0.45 + (0.55 * ((seed + i * 5) % 12)) / 11))
}
