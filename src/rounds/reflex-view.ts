import type { FlipBoard } from '../board/flip-board'
import { type ReflexRound, TRIES } from '../core/reflex'

/** Sets the board for the current moment of round 1. */
export function drawReflex(board: FlipBoard, round: ReflexRound): void {
  const middle = Math.floor(board.rows / 2)
  board.fill(round.phase === 'signal')
  if (round.phase === 'waiting') {
    board.text('WAIT', middle, 2)
  } else if (round.phase === 'signal') {
    board.text('TAP', middle, 4, false)
  } else if (round.phase === 'result') {
    const last = round.last
    if (last?.kind === 'hit') board.text(String(last.ms), middle, 3)
    else board.text(last?.kind === 'early' ? 'EARLY' : 'LATE', middle, 2)
  }
  if (round.phase !== 'signal') drawTries(board, round)
}

/** One mark per try along the bottom: solid for a hit, hollow for a miss, a short line for one still to come. */
function drawTries(board: FlipBoard, round: ReflexRound): void {
  const size = 4
  const gap = 3
  const left = Math.floor((board.cols - (TRIES * size + (TRIES - 1) * gap)) / 2)
  const top = board.rows - size - 2
  for (let i = 0; i < TRIES; i++) {
    const x = left + i * (size + gap)
    const result = round.results[i]
    if (!result) {
      board.rect(x, top + size - 1, size, 1)
      continue
    }
    board.rect(x, top, size, size)
    if (result.kind !== 'hit') board.rect(x + 1, top + 1, size - 2, size - 2, false)
  }
}

export function reflexMessage(round: ReflexRound): string {
  const last = round.last
  switch (round.phase) {
    case 'waiting':
      return `Try ${round.results.length + 1} of ${TRIES}. Wait until the whole board turns yellow.`
    case 'signal':
      return 'Tap now'
    case 'result':
      if (last?.kind === 'hit') return `${last.ms} milliseconds, ${last.points} points`
      return last?.kind === 'early' ? 'You tapped before the flip. No points for this try.' : 'No tap in time. No points for this try.'
    case 'done':
      return round.bestMs === undefined ? 'No clean taps this time.' : `Your fastest tap took ${round.bestMs} milliseconds.`
  }
}
