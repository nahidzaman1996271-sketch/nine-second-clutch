import { FlipBoard } from './board/flip-board'
import { scramble, SPARK_TIME } from './board/motion'
import { AimRound } from './core/aim'
import { ClutchRound } from './core/clutch'
import { checkNickname } from './core/nickname'
import { ReflexRound } from './core/reflex'
import { total } from './core/scores'
import { aimMessage, drawAim, targetPlace } from './rounds/aim-view'
import { clutchMessage, drawClutch } from './rounds/clutch-view'
import { drawReflex, reflexMessage } from './rounds/reflex-view'
import { Leaderboard } from './ui/leaderboard'
import { qrSvg } from './ui/qr'
import { scoreCard, shareCard } from './ui/score-card'
import { Sound } from './ui/sound'

const INTRO_TIME = 2600
const OPEN_TIME = 420
const DECODE_TIME = 750
const COUNT_TIME = 1800
/** Ignores a leftover tap from the round before. */
const INTRO_LOCK = 500
const BOOTH_IDLE = 20_000
const BOOTH_REFRESH = 10_000

const ROUNDS = [
  { word: 'REFLEX', how: 'Round 1. Tap when the whole board turns yellow.' },
  { word: 'AIM', how: 'Round 2. Tap the shrinking targets for 15 seconds.' },
  { word: 'CLUTCH', how: 'Round 3. You are alone against three rivals. Look first, then pick a play.' },
] as const

const TICK = '<svg class="tick" viewBox="0 0 24 24" role="img" aria-label="Best play"><path pathLength="1" d="M4 13l5.5 5.5L20 7"/></svg>'

const AIM_KEYS = ' You can also use the keys Q to C, laid out like the board.'

/** Keys laid out like the board, plus the number pad. */
const ZONE_KEYS: Record<string, number> = {
  KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyZ: 6, KeyX: 7, KeyC: 8,
  Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8,
}

type Screen =
  | { name: 'attract'; since: number }
  | { name: 'intro'; since: number; round: 0 | 1 | 2; from?: { x: number; y: number } }
  | { name: 'reflex'; round: ReflexRound }
  | { name: 'aim'; round: AimRound }
  | { name: 'clutch'; round: ClutchRound }
  | { name: 'result'; since: number; id: string; playedAt: number; saved: boolean }

export class Game {
  private readonly canvas = find<HTMLCanvasElement>('#game')
  private readonly message = find('#message')
  private readonly choices = find('#choices')
  private readonly form = find<HTMLFormElement>('#result')
  private readonly nickname = find<HTMLInputElement>('#nickname')
  private readonly saveButton = find<HTMLButtonElement>('#save')
  private readonly saveNote = find('#save-note')
  private readonly side = find('#side')
  private readonly mute = find<HTMLButtonElement>('#mute')

  private readonly lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  /** A mouse usually means there is a keyboard too. */
  private readonly keyboard = window.matchMedia('(hover: hover) and (pointer: fine)')
  private readonly board = new FlipBoard(this.canvas, () => this.lessMotion.matches)
  private readonly sound = new Sound()
  private readonly leaderboard = new Leaderboard(safeStorage())

  private screen: Screen = { name: 'attract', since: performance.now() }
  private scores: number[] = []
  private lastInput = performance.now()
  private lastFrame = performance.now()
  private hiddenAt = 0
  private lastMoment = ''

  constructor(private readonly booth: boolean) {}

  start(): void {
    document.body.classList.toggle('booth', this.booth)
    this.listen()
    this.showMute()
    this.enter(this.screen)
    void this.refreshLeaders()
    setInterval(() => {
      if (document.hidden) return
      if (this.booth || this.leaderboard.queue.length) void this.refreshLeaders()
    }, BOOTH_REFRESH)
    requestAnimationFrame((now) => this.frame(now))
  }

  private listen(): void {
    window.addEventListener('pointerdown', (event) => {
      this.touched(event.timeStamp)
      if (!event.isPrimary || event.button !== 0 || isControl(event.target)) return
      this.press(event.timeStamp, event)
    })
    window.addEventListener('keydown', (event) => {
      this.touched(event.timeStamp)
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.target === this.nickname) return
      this.key(event)
    })
    document.addEventListener('visibilitychange', () => this.visibility(performance.now()))
    window.addEventListener('online', () => void this.refreshLeaders())
    this.form.addEventListener('submit', (event) => {
      event.preventDefault()
      void this.save()
    })
    find('#again').addEventListener('click', () => this.begin())
    find('#picture').addEventListener('click', () => void this.picture())
    this.mute.addEventListener('click', () => {
      this.sound.toggle()
      this.showMute()
    })
  }

  private touched(at: number): void {
    this.lastInput = at
    this.sound.unlock()
  }

  private press(at: number, pointer?: PointerEvent): void {
    const { screen } = this
    switch (screen.name) {
      case 'attract':
        if (this.booth) void document.documentElement.requestFullscreen?.().catch(() => {})
        this.begin(pointer && this.board.toDots(pointer.clientX, pointer.clientY))
        break
      case 'intro':
        if (at - screen.since > INTRO_LOCK) this.startRound(screen.round, at)
        break
      case 'reflex':
        screen.round.press(at)
        break
      case 'aim':
        if (pointer) this.aimAt(screen.round, at, pointer)
        break
      case 'clutch':
        screen.round.press(at)
        break
    }
  }

  private key(event: KeyboardEvent): void {
    const { screen } = this
    const zone = ZONE_KEYS[event.code]
    if (screen.name === 'aim' && zone !== undefined) {
      this.aimed(screen.round.pressZone(event.timeStamp, zone))
    } else if (screen.name === 'clutch' && /^(Digit|Numpad)[123]$/.test(event.code)) {
      this.choose(Number(event.code.slice(-1)) - 1, event.timeStamp)
    } else if ((event.code === 'Space' || event.code === 'Enter') && !isControl(event.target)) {
      event.preventDefault()
      this.press(event.timeStamp)
    }
  }

  private aimAt(round: AimRound, at: number, pointer: PointerEvent): void {
    if (pointer.target !== this.canvas) return
    let distance = Infinity
    if (round.target) {
      const dot = this.board.toDots(pointer.clientX, pointer.clientY)
      const place = targetPlace(this.board, round.target)
      distance = Math.hypot(dot.x - place.x, dot.y - place.y) / place.radius
    }
    this.aimed(round.press(at, distance))
  }

  private aimed(hit: boolean): void {
    if (hit) this.sound.hit()
    else {
      this.sound.wrong()
      this.shake()
    }
  }

  private choose(index: number, at: number): void {
    if (this.screen.name === 'clutch') this.screen.round.choose(at, index)
  }

  private begin(from?: { x: number; y: number }): void {
    this.scores = []
    // Not the time of the press: starting the sound can take a moment, and the opening would be cut short.
    this.enter({ name: 'intro', since: performance.now(), round: 0, from })
  }

  private startRound(round: 0 | 1 | 2, at: number): void {
    if (round === 0) this.enter({ name: 'reflex', round: new ReflexRound(at) })
    else if (round === 1) this.enter({ name: 'aim', round: new AimRound(at) })
    else this.enter({ name: 'clutch', round: new ClutchRound(at) })
  }

  /** Shows only the parts of the page this screen needs. */
  private enter(screen: Screen): void {
    this.screen = screen
    this.lastMoment = ''
    const { name } = screen
    document.body.dataset.screen = name
    this.choices.hidden = name !== 'clutch'
    this.choices.replaceChildren()
    this.form.hidden = name !== 'result'
    this.side.hidden = !(name === 'result' || (name === 'attract' && this.booth))
    find('#join').hidden = !this.booth || name !== 'attract'
    if (this.booth && !find('#qr').hasChildNodes()) find('#qr').innerHTML = qrSvg(location.origin + '/')
    if (name === 'result') {
      this.saveButton.disabled = false
      this.saveNote.textContent = ''
      if (this.booth) this.nickname.value = ''
      this.showLeaders()
    }
  }

  private frame(now: number): void {
    this.update(now)
    this.board.resize()
    this.draw(now)
    this.board.draw((now - this.lastFrame) * this.flipSpeed(now))
    this.lastFrame = now
    requestAnimationFrame((next) => this.frame(next))
  }

  private update(now: number): void {
    const { screen } = this
    if (this.booth && screen.name !== 'attract' && now - this.lastInput > BOOTH_IDLE) {
      this.enter({ name: 'attract', since: now })
      return
    }
    switch (screen.name) {
      case 'intro':
        if (now - screen.since >= INTRO_TIME) this.startRound(screen.round, now)
        break
      case 'reflex':
        screen.round.update(now)
        if (screen.round.phase === 'done') this.next(screen.round.score, 1, now)
        break
      case 'aim':
        screen.round.update(now)
        if (screen.round.phase === 'done') this.next(screen.round.score, 2, now, aimMessage(screen.round))
        break
      case 'clutch':
        screen.round.update(now)
        if (screen.round.phase === 'done') {
          this.scores.push(screen.round.score)
          this.enter({ name: 'result', since: now, id: newId(), playedAt: Date.now(), saved: false })
          this.sound.finish()
        }
        break
    }
    this.playSounds()
  }

  private next(score: number, round: 1 | 2, now: number, note = ''): void {
    this.scores.push(score)
    this.enter({ name: 'intro', since: now, round })
    this.note = `${score} points${note && ': ' + note}. `
  }
  private note = ''

  private draw(now: number): void {
    const { board, screen } = this
    const middle = Math.floor(board.rows / 2)
    switch (screen.name) {
      case 'attract':
        this.drawAttract(now - screen.since)
        this.say(this.booth ? 'Tap the board to play. It takes one minute.' : 'Tap the board or press Space to play. It takes one minute.')
        break
      case 'intro': {
        const { word, how } = ROUNDS[screen.round]
        board.fill(false)
        const spent = now - screen.since
        const still = this.lessMotion.matches
        board.text(still ? word : scramble(word, spent / DECODE_TIME, Math.floor(spent / 110)), middle, 2)
        if (!still && spent < OPEN_TIME) {
          const from = screen.from ?? { x: board.cols / 2, y: middle }
          board.openFrom(from.x, from.y, spent / OPEN_TIME)
        }
        board.timeBar(1 - (now - screen.since) / INTRO_TIME)
        this.say((screen.round ? this.note : '') + how + (screen.round === 1 && this.keyboard.matches ? AIM_KEYS : ''))
        break
      }
      case 'reflex':
        drawReflex(board, screen.round)
        this.say(reflexMessage(screen.round))
        break
      case 'aim':
        drawAim(board, screen.round, now, this.lessMotion.matches)
        this.say(aimMessage(screen.round))
        break
      case 'clutch':
        drawClutch(board, screen.round, now)
        this.showChoices(screen.round)
        this.say(clutchMessage(screen.round))
        break
      case 'result': {
        const [reflex, aim, clutch] = this.scores
        board.fill(false)
        board.counter(total(this.scores), middle, 3, this.lessMotion.matches ? 1 : (now - screen.since) / COUNT_TIME)
        this.say(`Reflex ${reflex}, aim ${aim}, clutch ${clutch}. The most you can get is 3000.`)
        break
      }
    }
  }

  /** The discs turn faster while letters or digits are running, or they would never finish a turn. */
  private flipSpeed(now: number): number {
    const { screen } = this
    if (screen.name === 'intro' && now - screen.since < DECODE_TIME) return 3
    if (screen.name === 'result' && now - screen.since < COUNT_TIME) return 6
    const hitAt = screen.name === 'aim' ? screen.round.lastHit?.at : undefined
    if (hitAt !== undefined && now - hitAt < SPARK_TIME) return 4
    return 1
  }

  /** A ten-second loop: the title, a few targets, then the length of the game. */
  private drawAttract(time: number): void {
    const { board } = this
    const middle = Math.floor(board.rows / 2)
    const loop = time % 10_000
    const part = loop < 4500 ? 0 : loop < 7500 ? 1 : 2
    const spent = loop - [0, 4500, 7500][part]!
    board.fill(false)
    if (part === 0) {
      board.text('NINE', middle - 9, 1)
      board.text('SECOND', middle, 1)
      board.text('CLUTCH', middle + 9, 1)
    } else if (part === 1) {
      const step = Math.floor(spent / 600)
      const shrink = 1 - (spent % 600) / 900
      board.disc(board.cols * [0.2, 0.7, 0.45, 0.82, 0.3][step]!, board.rows * [0.3, 0.6, 0.45, 0.25, 0.7][step]!, 6 * shrink)
    } else {
      board.text('60', middle - 5, 2)
      board.text('SECONDS', middle + 9, 1)
    }
    if (part !== 1 && !this.lessMotion.matches) board.cutAfter(Math.floor((spent / 500) * board.cols))
  }

  /** Plays a sound when something new happens in a round. */
  private playSounds(): void {
    const { screen } = this
    const moment = screen.name === 'reflex' || screen.name === 'clutch' ? `${screen.name} ${screen.round.phase}` : screen.name
    if (moment === this.lastMoment) return
    this.lastMoment = moment
    if (screen.name === 'intro' || moment === 'reflex signal') this.sound.flip()
    else if (moment === 'clutch choose') this.sound.tick()
    else if (screen.name === 'reflex' && screen.round.phase === 'result') {
      if (screen.round.last?.kind === 'hit') this.sound.good()
      else {
        this.sound.wrong()
        this.shake()
      }
    } else if (screen.name === 'clutch' && screen.round.phase === 'outcome') {
      if (screen.round.score > 0) this.sound.good()
      else this.sound.wrong()
    }
  }

  private showChoices(round: ClutchRound): void {
    if (!this.choices.hasChildNodes()) {
      this.choices.replaceChildren(
        ...round.plays.map((play, index) => {
          const button = document.createElement('button')
          button.type = 'button'
          const number = document.createElement('span')
          number.textContent = String(index + 1)
          button.append(number, play.label)
          button.addEventListener('pointerdown', (event) => this.choose(index, event.timeStamp))
          // Keyboard and screen reader presses arrive as a click without a pointer.
          button.addEventListener('click', (event) => this.choose(index, event.timeStamp))
          return button
        }),
      )
    }
    this.choices.classList.toggle('waiting', round.phase === 'look')
    ;[...this.choices.children].forEach((element, index) => {
      const button = element as HTMLButtonElement
      const play = round.plays[index]!
      const over = round.phase === 'outcome'
      button.disabled = round.phase !== 'choose'
      button.classList.toggle('chosen', over && play === round.chosen)
      const best = over && play.verdict === 'best'
      if (best && !button.classList.contains('best')) button.insertAdjacentHTML('beforeend', TICK)
      button.classList.toggle('best', best)
    })
  }

  private async save(): Promise<void> {
    const { screen } = this
    if (screen.name !== 'result' || screen.saved || this.saveButton.disabled) return
    const check = checkNickname(this.nickname.value)
    if (!check.ok) {
      this.saveNote.textContent = check.reason
      this.nickname.focus()
      return
    }
    this.saveButton.disabled = true
    this.saveNote.textContent = 'Saving your score.'
    const [reflex = 0, aim = 0, clutch = 0] = this.scores
    const result = await this.leaderboard.save({ id: screen.id, name: check.name, rounds: [reflex, aim, clutch], playedAt: screen.playedAt })
    if (this.screen !== screen) return
    if (result.state === 'refused') {
      this.saveButton.disabled = false
      this.saveNote.textContent = result.reason
      // The server never kept this one, so the next try needs a new id.
      screen.id = newId()
      return
    }
    screen.saved = true
    const place = this.leaderboard.leaders.findIndex(({ id }) => id === screen.id) + 1
    this.saveNote.textContent =
      result.state === 'waiting'
        ? "You're offline. Your score is kept here and goes up when the connection is back."
        : place
          ? `You are number ${place} on the leaderboard.`
          : 'Your score is saved. The top ten is still ahead of you.'
    this.showLeaders()
    find('#leaders').querySelector('.mine')?.classList.add('new')
  }

  private async picture(): Promise<void> {
    try {
      await shareCard(await scoreCard(this.nickname.value.trim(), this.scores, total(this.scores)))
    } catch {
      this.saveNote.textContent = 'The picture could not be made. You can take a screenshot instead.'
    }
  }

  private async refreshLeaders(): Promise<void> {
    await this.leaderboard.sync()
    this.showLeaders()
  }

  private showLeaders(): void {
    const mine = this.screen.name === 'result' ? this.screen.id : ''
    const { leaders } = this.leaderboard
    find('#no-leaders').hidden = leaders.length > 0
    find('#leaders').replaceChildren(
      ...leaders.map((leader) => {
        const row = document.createElement('li')
        const name = document.createElement('bdi')
        name.textContent = leader.name
        const points = document.createElement('span')
        points.textContent = String(leader.total)
        row.append(name, points)
        row.classList.toggle('mine', leader.id === mine)
        return row
      }),
    )
  }

  private visibility(now: number): void {
    if (document.hidden) {
      this.hiddenAt = now
      return
    }
    const away = now - this.hiddenAt
    const { screen } = this
    if (screen.name === 'reflex') screen.round.interrupt(now)
    else if (screen.name === 'aim' || screen.name === 'clutch') screen.round.skip(away)
    else if (screen.name === 'intro') screen.since += away
    this.lastInput += away
  }

  private shake(): void {
    this.canvas.classList.remove('shake')
    void this.canvas.offsetWidth
    this.canvas.classList.add('shake')
  }

  private showMute(): void {
    this.mute.textContent = this.sound.muted ? 'Sound off' : 'Sound on'
    this.mute.setAttribute('aria-pressed', String(!this.sound.muted))
  }

  private say(text: string): void {
    if (this.message.textContent !== text) this.message.textContent = text
  }
}

function find<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`The page is missing ${selector}`)
  return element
}

const isControl = (target: EventTarget | null): boolean => target instanceof Element && target.closest('button, input, label, a') !== null

function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Private windows can block storage. Then scores are only kept until the page closes. */
function safeStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    localStorage.getItem('nsc-queue')
    return localStorage
  } catch {
    const memory = new Map<string, string>()
    return { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => void memory.set(key, value) }
  }
}
