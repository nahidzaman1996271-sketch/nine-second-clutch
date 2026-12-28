import './style.css'
import { FlipBoard } from './board/flip-board'
import { ReflexRound } from './core/reflex'
import { drawReflex, reflexMessage } from './rounds/reflex-view'

const canvas = document.querySelector<HTMLCanvasElement>('#game')
const message = document.querySelector<HTMLParagraphElement>('#message')
if (!canvas || !message) throw new Error('The page is missing #game or #message')

const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const board = new FlipBoard(canvas, () => lessMotion.matches)

/** After a round ends, ignore presses for a moment so a late tap doesn't skip the score. */
const SCORE_LOCK = 700

let round: ReflexRound | undefined
let doneAt = 0

function press(at: number): void {
  if (!round || (round.phase === 'done' && at - doneAt > SCORE_LOCK)) {
    round = new ReflexRound(at)
  } else {
    round.press(at)
  }
}

window.addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.button === 0) press(event.timeStamp)
})
window.addEventListener('keydown', (event) => {
  if (event.repeat || (event.code !== 'Space' && event.code !== 'Enter')) return
  event.preventDefault()
  press(event.timeStamp)
})
document.addEventListener('visibilitychange', () => round?.interrupt(performance.now()))

function show(): string {
  const middle = Math.floor(board.rows / 2)
  if (!round) {
    board.fill(false)
    board.text('NINE', middle - 11, 1)
    board.text('SECOND', middle, 1)
    board.text('CLUTCH', middle + 11, 1)
    return 'Round 1: reflex. Tap the screen or press Space to start.'
  }
  drawReflex(board, round)
  if (round.phase === 'done') {
    board.fill(false)
    board.text(String(round.score), middle, 4)
    return `${reflexMessage(round)} Score: ${round.score} of 1000. Tap to play again.`
  }
  return reflexMessage(round)
}

let previous = performance.now()
function frame(now: number): void {
  const wasDone = round?.phase === 'done'
  round?.update(now)
  if (!wasDone && round?.phase === 'done') doneAt = now
  board.resize()
  const text = show()
  if (message!.textContent !== text) message!.textContent = text
  board.draw(now - previous)
  previous = now
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
