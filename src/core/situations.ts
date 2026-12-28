/** The clutch situations, on a field 36 dots wide and 20 dots high. */

export const FIELD = { width: 36, height: 20 }

export type Point = readonly [x: number, y: number]
export type Verdict = 'best' | 'fair' | 'poor'

export interface Play {
  label: string
  verdict: Verdict
  why: string
  /** Where you go, starting from your own position. */
  path: readonly Point[]
  /** Which rivals you beat. */
  beats: readonly number[]
}

export interface Situation {
  id: string
  story: string
  you: Point
  rivals: readonly [Point, Point, Point]
  flag?: Point
  walls: readonly (readonly [x: number, y: number, width: number, height: number])[]
  plays: readonly [Play, Play, Play]
}

export const SITUATIONS: readonly Situation[] = [
  {
    id: 'split',
    story: 'The three rivals have split up to look for you.',
    you: [5, 15],
    rivals: [[5, 3], [18, 3], [30, 10]],
    walls: [[11, 0, 1, 7], [11, 12, 1, 8], [24, 0, 1, 7], [24, 12, 1, 8]],
    plays: [
      {
        label: 'Take the closest one now',
        verdict: 'best',
        why: 'The walls hide you from the other two, so you fight them one at a time.',
        path: [[5, 7]],
        beats: [0, 1, 2],
      },
      {
        label: 'Hide in the corner',
        verdict: 'fair',
        why: 'You win some time, but the three of them meet up and search together.',
        path: [[2, 17]],
        beats: [0],
      },
      {
        label: 'Run through the middle',
        verdict: 'poor',
        why: 'All three can see the middle at once.',
        path: [[5, 10], [18, 10]],
        beats: [],
      },
    ],
  },
  {
    id: 'clock',
    story: 'Eight seconds are left. If time runs out, you win.',
    you: [31, 4],
    rivals: [[5, 4], [5, 10], [5, 16]],
    walls: [[20, 3, 1, 14], [26, 8, 9, 1]],
    plays: [
      {
        label: 'Stay behind the wall',
        verdict: 'best',
        why: 'The clock is on your side, so they have to come and find you.',
        path: [[33, 6]],
        beats: [],
      },
      {
        label: 'Look around the corner',
        verdict: 'fair',
        why: 'You learn where they are, but now they know where you are too.',
        path: [[23, 5], [23, 1]],
        beats: [0],
      },
      {
        label: 'Charge at them',
        verdict: 'poor',
        why: 'You were already winning. A three-against-one fight only helps them.',
        path: [[23, 5], [23, 1], [12, 1], [12, 9]],
        beats: [],
      },
    ],
  },
  {
    id: 'doorway',
    story: 'All three are about to come through one door.',
    you: [28, 10],
    rivals: [[6, 7], [9, 10], [6, 13]],
    walls: [[18, 0, 1, 8], [18, 12, 1, 8]],
    plays: [
      {
        label: 'Wait beside the door',
        verdict: 'best',
        why: 'Only one of them fits through at a time, and they cannot see you until they do.',
        path: [[28, 5], [21, 5]],
        beats: [1, 0, 2],
      },
      {
        label: 'Back into the far corner',
        verdict: 'fair',
        why: 'Your back is safe, but all three get into the room before you can act.',
        path: [[33, 17]],
        beats: [1],
      },
      {
        label: 'Face the door from the open',
        verdict: 'poor',
        why: 'You have no cover, and they see you before they step through.',
        path: [[25, 10]],
        beats: [],
      },
    ],
  },
  {
    id: 'flag',
    story: 'Take the flag to win. Two rivals guard it.',
    you: [8, 16],
    rivals: [[25, 6], [25, 13], [6, 3]],
    flag: [30, 10],
    walls: [[14, 5, 1, 9]],
    plays: [
      {
        label: 'Make a noise up top, then go low',
        verdict: 'best',
        why: 'The guards turn towards the noise, and you come in behind them.',
        path: [[8, 18], [33, 18], [33, 10]],
        beats: [],
      },
      {
        label: 'Beat the one who is alone',
        verdict: 'fair',
        why: 'You win that fight, but the guards hear it and get ready.',
        path: [[6, 7]],
        beats: [2],
      },
      {
        label: 'Run straight for the flag',
        verdict: 'poor',
        why: 'Both guards are looking your way.',
        path: [[16, 16], [21, 10]],
        beats: [],
      },
    ],
  },
]
