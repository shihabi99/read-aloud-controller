import type { Load, Size } from '../types'

// Where every part of the player is, in pixels at the app's normal text size:
// at each of the three sizes and at any point between them.

export const SIZES: readonly Size[] = ['large', 'small', 'minimum']
/** From the slowest to the fastest. */
export const SPEEDS: readonly number[] = [0.75, 1, 1.25, 1.5, 1.75, 2]
const NAMES = ['Large', 'Small', 'Minimum'] as const
/** A cell of the app's text: its width and its height. */
export const CELL = 8.4
export const ROW = 20
/** The app counts the spacing around a box in half rows. */
export const HALF_ROW = 10
/** How far the player reaches into the edge the app leaves around it: the time
 *  above the line shows there, and no empty strip is needed for it. */
export const OVER = 14
export const UNDER = 6
/** The heights of the three sizes. */
export const HEIGHTS = [82, 66, 39] as const
const MORE_ROW = 34
/** How high the buttons are, and what stands beside the line. */
export const HIGH = 28
const MID = 22
const TIME = 20
/** From the line to the dots: the circle at its end does not touch the first one. */
const DOTS_GAP = 12
/** How far a press above or below a button lower than the others still counts. */
const REACH = 2
/** The height of the time above the line. */
export const TIP = 16
/** Narrower than these, the words leave the buttons, then only minimum fits. */
const NARROW = 622
const TIGHT = 400
/** Below this "New" at the end of the line is without its dot: there is no room for it. */
const SCANT = 236
/** From here on the row under "More" has room for whole words. */
export const ROOMY = 524

export type Key = 'save' | 'speed' | 'back' | 'play' | 'forward' | 'new' | 'more' | 'size' | 'retry' | 'reload' | 'go' | 'line'
export type Rect = { x: number; y: number; w: number; h: number }
type Spot = Rect & { key: Key }
type Dots = 'none' | 'moving' | 'waits' | 'failed'
/** 0: room for words; 1: signs only; 2: room for minimum alone. */
type Thin = 0 | 1 | 2

export const thinOf = (width: number): Thin => (width >= NARROW ? 0 : width >= TIGHT ? 1 : 2)

/** The size it glides to: 0 large, 1 small, 2 minimum; a bit further while pulled. */
export const goalOf = (size: number, pull: number, thin: Thin): number =>
  thin === 2 ? 2 : Math.max(0, Math.min(2, size + pull * 0.4))

type Look = {
  width: number
  pos: number
  pull: number
  size: number
  isTelling: boolean
  isMoreOpen: boolean
  isWhole: boolean
  isNewer: boolean
  dots: Dots
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k

export const dotsOf = (load: Load, isComing: boolean): Dots =>
  load === 'failed' ? 'failed' : load === 'waits' ? 'waits' : load !== 'whole' && (isComing || load === 'more' || load === 'again') ? 'moving' : 'none'

export const shapeOf = (s: Look) => {
  const thin = thinOf(s.width)
  const n = thin > 0
  const big = 1 - Math.min(1, s.pos)
  const min = Math.max(0, s.pos - 1)
  // On the way to minimum the line first makes room at both ends, and only
  // then comes down between the buttons.
  const room = Math.min(1, min / 0.42)
  const drop = Math.max(0, (min - 0.42) / 0.58)
  const barHigh = mix(18, 34, big)
  const disc = mix(HIGH, 32, big)
  const isOpen = s.isMoreOpen && s.pos > 1.9
  const top = isOpen ? MORE_ROW : 0
  const height = top + (min ? mix(HEIGHTS[1] - 2.5 * room, HEIGHTS[2], drop) : mix(HEIGHTS[1], HEIGHTS[0], big))
  const low = height - (disc - HIGH) / 2 - HIGH
  const hasSides = drop < 0.1
  const hasOne = drop > 0.2
  const isNewUp = s.isNewer && drop > 0.8

  const spots: Spot[] = []
  const put = (key: Key, x: number, y: number, w: number, h = HIGH) => spots.push({ key, x, y, w, h })

  const from = (n ? 38 : 42) * room
  // "Reload" stands at the end of the line. Minimum has it under "More", and on the
  // way there the line takes its place.
  const beyond = (n ? 34 : 92) * (1 - drop)
  const end = s.width - (n ? 82 : 166) * room - beyond
  // "Go to reply" has its place before it at every size, lit or grey.
  const to = end - (n ? 34 : 110)
  const mid = top + (min ? mix(25 - room, 25, drop) : mix(25, 28, big))
  const barTop = mid - barHigh / 2
  const gap = n ? 8 : 12
  const newWide = s.width < SCANT ? 34 : 56
  let rest = to - (isNewUp ? newWide : 56)
  let dotsWide = s.dots === 'none' ? 0 : thin === 2 ? 25 : 65
  let lineFrom = from + (n ? 38 : 40) + gap
  // Where the line gets too short something makes room for it: the total time
  // for the dots or the line, the dots for the new reply, and then the time on the left.
  // Where loading failed that time goes before them, if it helps: "Try again" stands there.
  const isTight = () => rest - gap - (dotsWide ? dotsWide + DOTS_GAP : 0) - lineFrom < 34
  const isTimeAway = !isNewUp && isTight()
  // 6 short of it, so that the round end of the line keeps clear of the orange edge.
  if (isTimeAway) rest = to + gap - 6
  else if (isNewUp && isTight() && !(s.dots === 'failed' && rest - gap - dotsWide - DOTS_GAP - (from + 8) >= 34)) dotsWide = 0
  const isClockAway = isTight()
  if (isClockAway) lineFrom = from + 8
  const clock: Rect = { x: from, y: mid - ROW / 2, w: isClockAway ? 0 : n ? 38 : 40, h: ROW }
  const line: Rect = { x: lineFrom, y: barTop, w: Math.max(8, rest - gap - (dotsWide ? dotsWide + DOTS_GAP : 0) - lineFrom), h: barHigh }
  const dots: Rect = { x: line.x + line.w + DOTS_GAP, y: mid - 8, w: dotsWide, h: 16 }
  if (s.dots === 'failed' && dotsWide) put('retry', dots.x, mid - MID / 2, thin === 2 ? 28 : n ? 70 : 76, MID)
  // The sign beside "Size" needs the place of the time in a narrow window.
  const isCovered = n && drop > 0 && s.isTelling
  if (isNewUp && !isCovered) put('new', rest, mid - MID / 2, newWide, MID)
  if (!isCovered) put('go', to + (n ? 6 : 8), mid - MID / 2, n ? 28 : 104, MID)
  const time: Rect | null = isNewUp || isCovered || isTimeAway ? null : { x: to - 52, y: mid - TIME / 2, w: 52, h: TIME }

  if (isOpen) {
    const wide = s.width < 240 ? [48, 48, 58, 26, 26] : s.width < 280 ? [54, 54, 64, 30, 30] : s.width < ROOMY ? [58, 58, 72, 34, 34] : [100, 120, 124, 84, 71]
    const apart = s.width < 240 ? 1 : s.width < 280 ? 2 : 6
    let x = s.width - wide.reduce((a, b) => a + b + apart, -apart)
    for (const [i, key] of (['back', 'forward', 'speed', 'reload', 'save'] as const).entries()) {
      put(key, x, 8, wide[i] ?? 0)
      x += (wide[i] ?? 0) + apart
    }
  }
  const beside = n ? 40 : 76
  if (hasSides) {
    put('reload', end + (n ? 6 : 8), mid - MID / 2, n ? 28 : 84, MID)
    put('save', 0, low, n ? 32 : 70)
    put('speed', n ? 34 : 76, low, n ? 72 : 124)
    const step = n ? 60 : 66
    const off = (n ? 56 : 62) / 2 + (n ? 6 : 12)
    put('back', s.width / 2 - off - step, height - disc / 2 - HIGH / 2, step)
    put('play', s.width / 2 - disc / 2, height - disc, disc, disc)
    put('forward', s.width / 2 + off, height - disc / 2 - HIGH / 2, step)
    if (!s.isTelling) put('new', s.width - beside - (n ? 56 : 102), low, n ? 56 : 102)
  }
  if (hasOne) {
    put('play', 0, height - HIGH, HIGH)
    if (!s.isTelling) put('more', s.width - beside - (n ? 34 : 78), height - HIGH, n ? 34 : 78)
  }
  put('size', s.width - (n ? 34 : 70), low, n ? 34 : 70)

  const pulled = Math.abs(s.pull)
  const next = s.size + Math.sign(s.pull)
  const isNext = pulled > 0.3 && next >= 0 && next <= 2
  const tellWide = n ? 72 : mix(102, 78, room)

  return {
    thin,
    drop,
    height,
    spots,
    clock,
    line,
    lineHigh: mix(5, 8, big),
    dotSize: mix(12, 14, big),
    dots,
    time,
    // Minimum has only the line: on the way there the sound picture flattens.
    isPicture: s.isWhole && drop < 0.5,
    flat: 1 - 0.8 * Math.min(1, drop * 2),
    sign: s.isTelling
      ? { x: s.width - beside - tellWide, y: low, w: tellWide, h: HIGH, name: NAMES[isNext ? next : s.size] ?? '', fill: isNext ? (pulled - 0.3) / 0.7 : 1, isNext }
      : null,
  }
}
type Shape = ReturnType<typeof shapeOf>

/** The part under a place; the line takes in a little more than it shows. */
export const partAt = (shape: Shape, x: number, y: number): Key | null => {
  for (const s of shape.spots) {
    const reach = s.h < HIGH ? REACH : 0
    if (x >= s.x && x < s.x + s.w && y >= s.y - reach && y < s.y + s.h + reach) return s.key
  }
  const { line } = shape

  return x >= line.x - 8 && x < line.x + line.w + 8 && y >= line.y - 5 && y < line.y + line.h + 5 ? 'line' : null
}

export const shareAt = (shape: Shape, x: number): number =>
  Math.max(0, Math.min(1, (x - shape.line.x) / shape.line.w))

/** The loudness of `count` stretches of equal length, 0 to 1. */
export const barsOf = (levels: string, count: number): number[] => {
  const all = Math.floor(levels.length / 2)

  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * all) / count)
    const to = Math.max(from + 1, Math.floor(((i + 1) * all) / count))
    let top = 0
    for (let k = from; k < to; k++) top = Math.max(top, Number(levels.slice(2 * k, 2 * k + 2)) || 0)

    return top / 99
  })
}

// Said by a click on the player, by the shortcuts and by /read-aloud alike.
export const NO_BACK = 'There is nothing to go back to yet.'
export const NO_FORWARD = 'There is nothing to go forward to yet.'
export const AT_NEWEST = 'You are at the newest part already.'
export const AT_END = 'You are at the end of what is loaded.'
export const NO_SOUND = 'There is nothing to load again yet.'
export const NOT_YET = 'Not all of it is loaded yet. You can reload it once it is.'
export const NOT_AWAY = 'This reply is in the conversation you have open.'
export const NO_REPLY = 'There is no reply to go to yet.'
