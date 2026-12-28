/** Every sound is made here in code, so there are no audio files to license. */

const STORAGE_KEY = 'nsc-muted'

export class Sound {
  muted = readMuted()
  private audio: AudioContext | undefined
  private noise: AudioBuffer | undefined

  /** Browsers only allow sound after a press, so call this from one. */
  unlock(): void {
    try {
      this.audio ??= new AudioContext()
      if (this.audio.state === 'suspended') void this.audio.resume()
    } catch {
      // No audio on this device. The game works without it.
    }
  }

  toggle(): void {
    this.muted = !this.muted
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0')
    } catch {
      // Private windows may refuse storage. The choice then lasts until the page closes.
    }
  }

  /** The clatter of a lot of discs turning at once. */
  flip(): void {
    for (let i = 0; i < 7; i++) this.click(i * 0.014, 0.16)
  }
  tick(): void {
    this.click(0, 0.12)
  }
  hit(): void {
    this.click(0, 0.2)
    this.tone(660, 0, 0.07, 0.12)
  }
  wrong(): void {
    this.tone(130, 0, 0.16, 0.18)
  }
  good(): void {
    this.tone(440, 0, 0.1, 0.12)
    this.tone(660, 0.1, 0.18, 0.12)
  }
  finish(): void {
    this.flip()
    this.tone(330, 0.05, 0.12, 0.12)
    this.tone(440, 0.17, 0.12, 0.12)
    this.tone(660, 0.29, 0.3, 0.12)
  }

  private tone(pitch: number, delay: number, length: number, volume: number): void {
    const audio = this.ready()
    if (!audio) return
    const from = audio.currentTime + delay
    const source = audio.createOscillator()
    source.type = 'triangle'
    source.frequency.value = pitch
    this.play(audio, source, from, length, volume)
  }

  private click(delay: number, volume: number): void {
    const audio = this.ready()
    if (!audio) return
    this.noise ??= whiteNoise(audio)
    const source = audio.createBufferSource()
    source.buffer = this.noise
    source.playbackRate.value = 0.7 + Math.random() * 0.6
    this.play(audio, source, audio.currentTime + delay, 0.025, volume)
  }

  private play(audio: AudioContext, source: AudioScheduledSourceNode, from: number, length: number, volume: number): void {
    const gain = audio.createGain()
    gain.gain.setValueAtTime(volume, from)
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length)
    source.connect(gain).connect(audio.destination)
    source.start(from)
    source.stop(from + length)
  }

  private ready(): AudioContext | undefined {
    return !this.muted && this.audio?.state === 'running' ? this.audio : undefined
  }
}

function whiteNoise(audio: AudioContext): AudioBuffer {
  const buffer = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return buffer
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}
