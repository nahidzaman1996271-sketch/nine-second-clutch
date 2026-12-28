/** One soft lamp above the top left corner lights the whole board. Discs far from it are darker. */
export const LIGHT_LEVELS = 8
/** Poses go from 0, fully black, to this one, fully yellow. */
export const LAST_POSE = 11
export const BOARD = '#141516'

const OFF = [40, 42, 45]
const ON = [246, 211, 66]

/** 0 is the brightest. `x` and `y` are places on the board from 0 to 1. */
export function lightLevel(x: number, y: number): number {
  const distance = Math.hypot(x - 0.25, y + 0.1) / Math.hypot(0.75, 1.1)
  return Math.min(LIGHT_LEVELS - 1, Math.floor(distance * LIGHT_LEVELS))
}

/** One picture sheet with a column for each light level and a row for each pose. */
export function paintDiscs(cell: number): HTMLCanvasElement {
  const sheet = document.createElement('canvas')
  sheet.width = cell * LIGHT_LEVELS
  sheet.height = cell * (LAST_POSE + 1)
  const pen = sheet.getContext('2d', { alpha: false })!
  pen.fillStyle = BOARD
  pen.fillRect(0, 0, sheet.width, sheet.height)
  for (let pose = 0; pose <= LAST_POSE; pose++) {
    for (let level = 0; level < LIGHT_LEVELS; level++) paintDisc(pen, level * cell, pose * cell, cell, pose / LAST_POSE, level)
  }
  return sheet
}

/** A disc with a lit upper edge, a darker lower edge and a small shadow on the board. */
function paintDisc(pen: CanvasRenderingContext2D, left: number, top: number, cell: number, turned: number, level: number): void {
  const on = turned >= 0.5
  // Seen from the front, a turning disc gets flatter and catches less light.
  const open = Math.max(0.12, Math.abs(1 - 2 * turned))
  const far = level / (LIGHT_LEVELS - 1)
  // The yellow side dims less, so letters stay easy to read in every corner.
  const strength = (on ? 1.02 - 0.16 * far : 1.18 - 0.42 * far) * (0.55 + 0.45 * open)
  const colour = (more: number) => `rgb(${(on ? ON : OFF).map((part) => Math.min(255, Math.round(part * strength * more))).join(' ')})`
  const radius = cell * 0.42
  const x = left + cell / 2
  const y = top + cell / 2
  const oval = (middleX: number, middleY: number, fill: string | CanvasGradient) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.ellipse(middleX, middleY, radius, radius * open, 0, 0, Math.PI * 2)
    pen.fill()
  }
  oval(x + cell * 0.04, y + cell * 0.07, 'rgb(0 0 0 / 0.45)')
  const face = pen.createLinearGradient(x - radius, y - radius * open, x + radius, y + radius * open)
  face.addColorStop(0, colour(on ? 1.08 : 1.45))
  face.addColorStop(0.45, colour(1))
  face.addColorStop(1, colour(on ? 0.82 : 0.78))
  oval(x, y, face)
}
