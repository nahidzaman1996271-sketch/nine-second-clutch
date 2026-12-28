import type { FlipBoard } from '../board/flip-board'
import { SPARK_TIME, sparks } from '../board/motion'
import { AIM_TIME, type AimRound, type Target, targetSize } from '../core/aim'

const RING_TIME = 220

/** The middle and full radius of a target, in dots. */
export function targetPlace(board: FlipBoard, target: Target): { x: number; y: number; radius: number } {
  const zoneWidth = board.cols / 3
  const zoneHeight = (board.rows - 2) / 3
  const radius = Math.max(2.5, Math.min(zoneWidth, zoneHeight, 13) / 2 - 0.5)
  const roomX = Math.max(0, zoneWidth / 2 - radius - 0.5)
  const roomY = Math.max(0, zoneHeight / 2 - radius - 0.5)
  return {
    x: ((target.zone % 3) + 0.5) * zoneWidth - 0.5 + target.shiftX * roomX,
    y: (Math.floor(target.zone / 3) + 0.5) * zoneHeight - 0.5 + target.shiftY * roomY,
    radius,
  }
}

export function drawAim(board: FlipBoard, round: AimRound, now: number, lessMotion: boolean): void {
  board.fill(false)
  const hit = round.lastHit
  if (hit && now - hit.at < RING_TIME) {
    const { x, y, radius } = targetPlace(board, hit.target)
    const spread = radius * (0.7 + ((now - hit.at) / RING_TIME) * 0.7)
    board.disc(x, y, spread)
    board.disc(x, y, spread - 1.2, false)
  }
  if (hit && !lessMotion && now - hit.at < SPARK_TIME) {
    const { x, y, radius } = targetPlace(board, hit.target)
    for (const spark of sparks(round.hits, now - hit.at, radius)) board.set(Math.round(x + spark.x), Math.round(y + spark.y))
  }
  if (round.target) {
    const { x, y, radius } = targetPlace(board, round.target)
    board.disc(x, y, radius * targetSize(now - round.target.bornAt))
  }
  board.timeBar(round.timeLeft(now) / AIM_TIME)
}

export function aimMessage(round: AimRound): string {
  if (round.phase === 'playing') return `${round.hits} hit`
  const shots = round.hits + round.wrong
  const accuracy = shots ? Math.round((round.hits / shots) * 100) : 0
  return `${round.hits} hit, ${round.escaped} got away, ${accuracy}% accuracy`
}
