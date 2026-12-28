import { GLYPH_HEIGHT, textColumns } from './font'
import { BOARD, LAST_POSE, lightLevel, paintDiscs } from './light'
import { rollingDigits } from './motion'

const FLIP_MS = 110

/** A wall of small discs, black on one side and yellow on the other. Set the dots you want and the board turns them over. */
export class FlipBoard {
  cols = 0
  rows = 0
  private wanted = new Uint8Array()
  /** 0 is black, 1 is yellow, anything between is a disc that is turning. */
  private turned = new Float32Array()
  private cell = 0
  private left = 0
  private top = 0
  private repaintAll = true
  /** Every light level and every pose of a disc, painted once and then only copied. */
  private pictures: HTMLCanvasElement | undefined
  private light = new Uint8Array()
  private readonly pen: CanvasRenderingContext2D

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly noMotion: () => boolean,
  ) {
    const pen = canvas.getContext('2d', { alpha: false })
    if (!pen) throw new Error('This browser cannot draw on a canvas')
    this.pen = pen
  }

  /** Fits whole dots to the canvas on the page. Returns true when the size changed. */
  resize(): boolean {
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(this.canvas.clientWidth * scale)
    const height = Math.round(this.canvas.clientHeight * scale)
    if (!width || !height || (width === this.canvas.width && height === this.canvas.height)) return false
    this.setSize(width, height, width > height ? 72 : 40)
    return true
  }

  setSize(width: number, height: number, across: number): void {
    this.canvas.width = width
    this.canvas.height = height
    this.cell = Math.max(4, Math.floor(width / across))
    // A wide, low board still needs enough rows for the clutch field.
    if (height / this.cell < 24) this.cell = Math.max(4, Math.floor(height / 24))
    this.cols = Math.floor(width / this.cell)
    this.rows = Math.floor(height / this.cell)
    this.left = Math.floor((width - this.cols * this.cell) / 2)
    this.top = Math.floor((height - this.rows * this.cell) / 2)
    this.wanted = new Uint8Array(this.cols * this.rows)
    this.turned = new Float32Array(this.cols * this.rows)
    this.light = Uint8Array.from(this.wanted, (_, i) => lightLevel((i % this.cols) / this.cols, Math.floor(i / this.cols) / this.rows))
    this.pictures = paintDiscs(this.cell)
    this.repaintAll = true
  }

  /** Turns a position on the page into dots. */
  toDots(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect()
    const scale = this.canvas.width / box.width
    return {
      x: ((clientX - box.left) * scale - this.left) / this.cell - 0.5,
      y: ((clientY - box.top) * scale - this.top) / this.cell - 0.5,
    }
  }

  fill(on: boolean): void {
    this.wanted.fill(on ? 1 : 0)
  }

  set(col: number, row: number, on = true): void {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return
    this.wanted[row * this.cols + col] = on ? 1 : 0
  }

  rect(col: number, row: number, width: number, height: number, on = true): void {
    for (let y = row; y < row + height; y++) for (let x = col; x < col + width; x++) this.set(x, y, on)
  }

  disc(middleX: number, middleY: number, radius: number, on = true): void {
    for (let y = Math.floor(middleY - radius); y <= middleY + radius; y++) {
      for (let x = Math.floor(middleX - radius); x <= middleX + radius; x++) {
        if (Math.hypot(x - middleX, y - middleY) <= radius) this.set(x, y, on)
      }
    }
  }

  /** A line along the bottom that gets shorter. `share` goes from 1 to 0. */
  timeBar(share: number): void {
    const width = Math.ceil(this.cols * Math.min(1, Math.max(0, share)))
    this.rect(Math.floor((this.cols - width) / 2), this.rows - 1, width, 1)
  }

  /** Turns off everything right of `col`, which makes a scene arrive from the left. */
  cutAfter(col: number): void {
    this.rect(col, 0, this.cols - col, this.rows, false)
  }

  /** A ring of yellow dots with nothing outside it, for a scene that opens from a point. */
  openFrom(middleX: number, middleY: number, share: number): void {
    const reach = Math.hypot(Math.max(middleX, this.cols - middleX), Math.max(middleY, this.rows - middleY)) + 3
    const radius = share * reach
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const distance = Math.hypot(x - middleX, y - middleY)
        if (distance > radius) this.set(x, y, false)
        else if (distance > radius - 3) this.set(x, y)
      }
    }
  }

  /** A number whose digits roll like a mileage counter. `share` goes from 0 to 1, when every digit has stopped. */
  counter(value: number, middleRow: number, maxSize: number, share: number): void {
    const digits = rollingDigits(value, share)
    const width = digits.length * 6 - 1
    const size = Math.max(1, Math.min(maxSize, Math.floor((this.cols - 2) / width)))
    const left = Math.floor((this.cols - width * size) / 2)
    const top = Math.round(middleRow - (GLYPH_HEIGHT * size) / 2)
    const pitch = (GLYPH_HEIGHT + 2) * size
    const height = GLYPH_HEIGHT * size
    digits.forEach((position, index) => {
      const whole = Math.floor(position)
      const shift = Math.round((position - whole) * pitch)
      for (const [digit, offset] of [[whole % 10, -shift], [(whole + 1) % 10, pitch - shift]] as const) {
        const columns = textColumns(String(digit))
        const inset = Math.floor((5 - columns.length) / 2)
        for (let x = 0; x < columns.length * size; x++) {
          for (let y = Math.max(0, -offset); y < height && y + offset < height; y++) {
            if (columns[Math.floor(x / size)]! & (1 << Math.floor(y / size))) this.set(left + (index * 6 + inset) * size + x, top + y + offset)
          }
        }
      }
    })
  }

  /** Draws centred text. Uses the largest letters that fit, up to `maxSize` dots per letter dot. */
  text(text: string, middleRow: number, maxSize = 2, on = true): void {
    const columns = textColumns(text)
    const size = Math.max(1, Math.min(maxSize, Math.floor((this.cols - 2) / columns.length)))
    const left = Math.floor((this.cols - columns.length * size) / 2)
    const top = Math.round(middleRow - (GLYPH_HEIGHT * size) / 2)
    columns.forEach((bits, x) => {
      for (let y = 0; y < GLYPH_HEIGHT; y++) {
        if (bits & (1 << y)) this.rect(left + x * size, top + y * size, size, size, on)
      }
    })
  }

  /** Turns the discs and repaints only the ones that moved. */
  draw(elapsed: number): void {
    const { pen, cell, pictures } = this
    if (!pictures) return
    if (this.repaintAll) {
      pen.fillStyle = BOARD
      pen.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
    const step = this.noMotion() ? 1 : elapsed / FLIP_MS
    for (let i = 0; i < this.wanted.length; i++) {
      const want = this.wanted[i]!
      const before = this.turned[i]!
      if (before === want && !this.repaintAll) continue
      const now = want > before ? Math.min(want, before + step) : Math.max(want, before - step)
      this.turned[i] = now
      const pose = Math.round(now * LAST_POSE)
      if (pose === Math.round(before * LAST_POSE) && !this.repaintAll) continue
      const x = this.left + (i % this.cols) * cell
      const y = this.top + Math.floor(i / this.cols) * cell
      pen.drawImage(pictures, this.light[i]! * cell, pose * cell, cell, cell, x, y, cell, cell)
    }
    this.repaintAll = false
  }
}
