import { FlipBoard } from '../board/flip-board'

const SIZE = 1080
const BOARD_HEIGHT = 780

/** Draws a square picture of the result for sharing. */
export function scoreCard(name: string, rounds: readonly number[], points: number): Promise<File> {
  const boardCanvas = document.createElement('canvas')
  const board = new FlipBoard(boardCanvas, () => true)
  board.setSize(SIZE, BOARD_HEIGHT, 66)
  board.text('NINE SECOND', 8, 1)
  board.text('CLUTCH', 18, 1)
  board.text(String(points), 35, 2)
  board.draw(0)

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#141516'
  pen.fillRect(0, 0, SIZE, SIZE)
  pen.drawImage(boardCanvas, 0, 0)
  pen.textAlign = 'center'
  pen.fillStyle = '#f3f1ea'
  const font = getComputedStyle(document.body).fontFamily
  pen.font = `64px ${font}`
  pen.fillText(name || 'My score', SIZE / 2, 880, SIZE - 120)
  pen.font = `38px ${font}`
  pen.fillText(`Reflex ${rounds[0]}   Aim ${rounds[1]}   Clutch ${rounds[2]}`, SIZE / 2, 960)
  pen.fillText('out of 3000', SIZE / 2, 1015)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'nine-second-clutch.png', { type: 'image/png' }))
      else reject(new Error('The picture could not be made'))
    }, 'image/png')
  })
}

/** Opens the phone's share sheet, or downloads the picture where there isn't one. */
export async function shareCard(file: File): Promise<void> {
  if (navigator.canShare?.({ files: [file] }) && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
