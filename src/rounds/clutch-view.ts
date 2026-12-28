import type { FlipBoard } from '../board/flip-board'
import { CHOOSE_TIME, type ClutchRound } from '../core/clutch'
import { FIELD, type Point } from '../core/situations'

const DOTS_PER_MS = 0.02
const BEAT_GAP = 350

export function drawClutch(board: FlipBoard, round: ClutchRound, now: number): void {
  const { situation, chosen } = round
  const left = Math.floor((board.cols - FIELD.width) / 2)
  const top = Math.max(1, Math.floor((board.rows - FIELD.height) / 2) - 1)
  const spent = now - round.phaseAt
  board.fill(false)

  for (const [x, y, width, height] of situation.walls) board.rect(left + x, top + y, width, height)
  if (situation.flag) drawFlag(board, left + situation.flag[0], top + situation.flag[1])

  const route: Point[] = [situation.you, ...(chosen?.path ?? [])]
  const arrives = routeLength(route) / DOTS_PER_MS
  const afterArrival = round.phase === 'outcome' ? spent - arrives : -1

  situation.rivals.forEach(([x, y], rival) => {
    const order = chosen?.beats.indexOf(rival) ?? -1
    const beaten = round.phase === 'outcome' && order >= 0 && afterArrival > (order + 1) * BEAT_GAP
    if (!beaten) drawRival(board, left + x, top + y)
  })

  const [x, y] = round.phase === 'outcome' ? along(route, spent * DOTS_PER_MS) : situation.you
  const lost = chosen?.verdict === 'poor' && afterArrival > BEAT_GAP
  if (!lost) board.rect(left + Math.round(x) - 1, top + Math.round(y) - 1, 3, 3)

  if (round.phase === 'choose') board.timeBar(1 - spent / CHOOSE_TIME)
}

function drawRival(board: FlipBoard, x: number, y: number): void {
  for (const step of [-1, 0, 1]) {
    board.set(x + step, y + step)
    board.set(x + step, y - step)
  }
}

function drawFlag(board: FlipBoard, x: number, y: number): void {
  board.rect(x, y - 3, 1, 6)
  board.rect(x + 1, y - 3, 3, 1)
  board.rect(x + 1, y - 2, 2, 1)
}

function routeLength(route: readonly Point[]): number {
  let length = 0
  for (let i = 1; i < route.length; i++) length += gap(route[i - 1]!, route[i]!)
  return length
}

function along(route: readonly Point[], distance: number): Point {
  let left = distance
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1]!
    const to = route[i]!
    const length = gap(from, to)
    if (left < length) {
      const share = left / length
      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
    }
    left -= length
  }
  return route[route.length - 1]!
}

const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1])

export function clutchMessage(round: ClutchRound): string {
  if (round.phase === 'look') return `You are the square. The crosses are rivals. ${round.situation.story}`
  if (round.phase === 'choose') return `What do you do? ${round.situation.story}`
  if (!round.chosen) return 'You ran out of time, and they found you.'
  return `${round.score} points. ${round.chosen.why}`
}
