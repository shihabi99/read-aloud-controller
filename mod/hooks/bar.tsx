import type { ClientModule, ClientSurface, Elements } from 'claude-code'

import type { Act, BarProps, Post, Size } from '../types'
import { AT_END, AT_NEWEST, barsOf, CELL, dotsOf, goalOf, HEIGHTS, HIGH, NO_BACK, NO_FORWARD, NO_REPLY, NO_SOUND, NOT_AWAY, NOT_YET, partAt, ROOMY, ROW, shapeOf, shareAt, SIZES, SPEEDS, thinOf, TIP } from './shape'
import type { Key, Rect } from './shape'
import { signOf } from './signs'
import type { Sign } from './signs'

// The whole player. It draws and moves by itself; the hooks module hears only
// what was pressed. The app draws no shine on buttons in here and tells of no
// mouse over them, so the buttons are boxes and this knows where each one is.

const STEP = 10
const FRAME = 16
/** How far the hand moves from one size to the next. */
const POINT = 44
/** The same from one speed to the next, any way: all of them fit above the lower edge of the screen. */
const NOTCH = 18
/** A hand that moves less still clicks. */
const STILL = 8
const ORANGE = '#d97757'
/** Deep enough for white numbers. */
const DEEP = '#b85636'
const NOTHING = '#0000'
// Grey that is see-through: on the app's dark and light ground each it looks
// like the app's own shine under the mouse, and a step stronger while pressed.
const SHINE = 'rgba(141,141,141,.158)'
const PRESSED = 'rgba(141,141,141,.27)'
const LOADED = 'rgba(141,141,141,.6)'
const TRACK = 'rgba(141,141,141,.3)'
const OFF = 'rgba(141,141,141,.75)'
const DOT = 5
const WAVE_MS = 1600
// The app's own red: a deeper one on light ground, where one red for both was too pale to read.
const WARN = 'error'

/** As wide as "More": "Less" stands in the same place, and the dots beside it stay. */
const MORE_WIDE = 40
/** The app draws words a pixel too low: they are raised by one, the signs beside them stay. */
const RAISE = 1
/** The edge around the circle on the line, to each side. */
const RIM = 2

const BUTTONS = ['save', 'speed', 'back', 'play', 'forward', 'new', 'more', 'size', 'retry', 'reload', 'go'] as const

type Guess = { isPlaying: boolean; at: number; since: number; isStarting: boolean; isReloading: boolean; hasBegun: boolean; by: number }
type Live = {
  id: string
  acts: { act: Act; when: number }[]
  count: number
  size: number
  pos: number
  pull: number
  grow: number
  /** How far Speed is filled while it is held, 0 to 1. */
  full: number
  hover: Key | null
  look: number | null
  down: Key | null
  spot: number | null
  hold: { from: number; y: number; isDrag: boolean } | null
  /** Speed held: from where the next step counts. */
  notch: { x: number; y: number; isDrag: boolean } | null
  /** The speed it was pulled to, shown until it is reported. */
  pulled: { speed: number; when: number } | null
  isTold: boolean
  isMore: boolean
  /** What a press will lead to, shown until the next report. */
  guess: Guess | null
  report: number
  heardAt: number
  high: number
  wasFocused: boolean
  frameAt: number
  frame: (() => void) | null
  tick: (() => void) | null
  tickMs: number
  tell: (() => void) | null
}

const lives = new WeakMap<object, Live>()

/** How far a dot of the loading sign is lit, 0 to 1: they light up one after the
 *  other. By the clock, not as a moving drawing: each redraw starts that anew. */
const litOf = (i: number, count: number): number => {
  const place = (((Date.now() / WAVE_MS - (i * 0.7) / count) % 1) + 1) % 1
  const k = place < 0.25 ? place / 0.25 : place < 0.55 ? 1 - (place - 0.25) / 0.3 : 0

  return k * k * (3 - 2 * k)
}

const lit = (k: number): string => {
  const [r, g, b, a] = [[141, 217], [141, 119], [141, 87], [0.6, 1]].map(([from = 0, to = 0]) => from + (to - from) * k) as [number, number, number, number]

  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a.toFixed(2)})`
}

const time = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds))

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

const begin = (props: BarProps): Live => {
  const size = Math.max(0, SIZES.indexOf(props.size))

  return {
    id: `${Date.now()}-${Math.random()}`, acts: [], count: 0,
    size, pos: -1, pull: 0, grow: 0, full: 0,
    hover: null, look: null, down: null, spot: null, hold: null, notch: null, pulled: null, isTold: false, isMore: false,
    guess: null, report: -1, heardAt: Date.now(), high: 0, wasFocused: false, frameAt: 0,
    frame: null, tick: null, tickMs: 0, tell: null,
  }
}

/** How things stand now: the last report, moved on by the time since. */
const nowOf = (live: Live, { player, isWriting }: BarProps) => {
  const now = Date.now()
  const { guess } = live
  const isLive = player.status === 'reading'
  const late = (now - live.heardAt) / 1000
  const isStarting = guess?.isStarting ?? false
  // While the app gets its sound ready there is nothing to move.
  const isHeard = isLive && player.total > 0
  const total = isStarting ? 0 : player.total + ((isHeard || player.load === 'more') && !player.isFull ? late : 0)
  const isPlaying = guess ? guess.isPlaying : isLive || player.status === 'replaying'
  const told = isLive ? total : player.at + (player.status === 'replaying' ? late * player.speed : 0)
  const at = guess ? guess.at + (guess.isPlaying && !isStarting ? ((now - guess.since) / 1000) * player.speed : 0) : told
  const isReloading = guess?.isReloading ?? false
  const isWhole = !isStarting && !isReloading && player.load === 'whole'
  const has = total > 0.05

  return {
    at: Math.max(0, Math.min(total, at)), total, has, isWhole, isPlaying, isStarting, isLive,
    isOff: !has && !isPlaying && isWriting,
    isReloading: isReloading || player.load === 'again',
    // Not while the app still reads it for the first time: it cannot begin anew then.
    canReload: has && !isReloading && !isLive && (isWhole || player.load === 'failed' || player.load === 'none'),
    dots: isWhole ? ('none' as const) : isStarting || isReloading ? ('moving' as const) : dotsOf(player.load, isLive),
  }
}

const send = (live: Live, surface: ClientSurface<number>, act: Omit<Act, 'n'>) => {
  // The ones of the last seconds go along: a post may take the place of one not
  // delivered yet. No older ones, or a module loaded anew would do them again.
  const when = Date.now()
  live.acts = [...live.acts.filter(one => when - one.when < 2000), { act: { ...act, n: ++live.count }, when }].slice(-12)
  const post: Post = { id: live.id, acts: live.acts.map(one => one.act) }
  surface.post(post)
}

const Bar: ClientModule<BarProps, number> = (props, surface) => {
  const { Box, Text } = surface.elements
  // The desktop app draws it inside here too; the shared table leaves it out.
  const Svg = 'Svg' as unknown as Elements['desktop']['Svg']
  const live = lives.get(surface) ?? begin(props)
  lives.set(surface, live)
  const { player } = props
  if (player.report !== live.report) {
    // One that was on its way as the press was made says nothing about it.
    const count = player.after.split(',').find(one => one.startsWith(`${live.id} `))?.split(' ')[1]
    if (live.guess && Number(count) >= live.guess.by) live.guess = null
    // Reports of the speeds on the way there may still come in; not for long.
    if (live.pulled && !live.notch && (live.pulled.speed === player.speed || Date.now() - live.pulled.when > 2000)) live.pulled = null
    live.report = player.report
    // A player drawn anew gets a report made a while ago; one that seems older
    // than any that is still moving was made by another clock.
    const age = Date.now() - player.when
    live.heardAt = age > 0 && age < 40_000 ? player.when : Date.now()
  }

  const width = surface.columns * CELL
  const thin = thinOf(width)
  const redraw = () => surface.setState((surface.state ?? 0) + 1)
  const say = (words: string) => send(live, surface, { say: words })

  // ---- what moves by itself
  const growTo = () => (live.spot !== null ? 5 : live.hover === 'line' ? 3 : 0)
  const speedOf = () => live.pulled?.speed ?? player.speed
  const fullTo = () => (live.notch ? Math.max(0, SPEEDS.indexOf(speedOf())) / (SPEEDS.length - 1) : live.full)
  const move = () => {
    if (surface.isMotionReduced) {
      live.pos = goalOf(live.size, live.pull, thinOf(surface.columns * CELL))
      live.grow = growTo()
      live.full = fullTo()
    }
    if (surface.isMotionReduced || live.frame) return
    live.frameAt = Date.now()
    live.frame = surface.every(FRAME, () => {
      const now = Date.now()
      const gone = Math.min(60, now - live.frameAt)
      live.frameAt = now
      const goal = goalOf(live.size, live.pull, thinOf(surface.columns * CELL))
      const big = growTo()
      const full = fullTo()
      live.pos += (goal - live.pos) * (1 - Math.exp(-gone / 70))
      live.grow += (big - live.grow) * (1 - Math.exp(-gone / 40))
      live.full += (full - live.full) * (1 - Math.exp(-gone / 30))
      if (Math.abs(goal - live.pos) < 0.004 && Math.abs(big - live.grow) < 0.1 && Math.abs(full - live.full) < 0.01) {
        live.pos = goal
        live.grow = big
        live.full = full
        live.frame?.()
        live.frame = null
      }
      redraw()
    })
  }
  const glide = () => {
    move()
    redraw()
  }

  // The hand is off, but nobody told: another window came in between, such as the
  // one that takes a picture of the screen.
  const letGo = () => {
    live.down = null
    live.spot = null
    live.hold = null
    live.notch = null
    live.pull = 0
  }
  if (live.wasFocused && !surface.isWindowFocused && live.down !== null) letGo()
  live.wasFocused = surface.isWindowFocused

  const isPlace = surface.columns > 0
  if (isPlace) {
    const goal = goalOf(live.size, live.pull, thin)
    // The row under "More" is only in Minimum, and does not come back by itself.
    if (goal < 1.9) live.isMore = false
    if (live.pos < 0) live.pos = goal
    // The window became narrow or wide.
    else if (live.pos !== goal) move()
  }
  const speed = speedOf()
  const now = nowOf(live, props)
  const isTelling = live.hold !== null || live.isTold
  const shape = shapeOf({
    width, pos: Math.max(0, live.pos), pull: live.pull, size: live.size, isTelling, isMoreOpen: live.isMore,
    isWhole: now.isWhole, isNewer: player.isNewer, dots: now.dots,
  })
  live.high = shape.height

  // Often enough for the circle to go by about a pixel, and no oftener.
  const isMoving = now.isPlaying || now.dots === 'moving' || live.guess !== null
  const pace = now.total > 0 ? (1000 * now.total) / (Math.max(1, shape.line.w) * player.speed) : 250
  const isWave = now.dots === 'moving' && !surface.isMotionReduced
  const ms = !isMoving ? 0 : isWave ? (surface.isWindowFocused ? 50 : 100) : surface.isWindowFocused ? Math.round(Math.max(50, Math.min(250, pace)) / 50) * 50 : 250
  if (ms !== live.tickMs) {
    live.tick?.()
    live.tickMs = ms
    live.tick = ms ? surface.every(ms, () => {
      if (live.guess && Date.now() - live.guess.since > 25_000) live.guess = null
      redraw()
    }) : null
  }

  // ---- what a press does; each looks anew, as two may come before one drawing
  const guess = (isPlaying: boolean, at: number, isStarting = false, isOver = false) => {
    // Paused by a press the helper has not answered yet counts as paused too.
    const hasBegun = live.guess?.hasBegun ?? (player.status !== 'idle' && player.status !== 'done')
    live.guess = { isPlaying, at, since: Date.now(), isStarting, isReloading: !isStarting && (live.guess?.isReloading ?? false), hasBegun: !isOver && (isPlaying || hasBegun), by: live.count + 1 }
  }
  const retry = () => {
    if (player.load !== 'failed') return
    if (!nowOf(live, props).has) guess(true, 0, true)
    send(live, surface, { word: 'retry' })
  }
  /** Read to its end, though not whole: played or paused from the recording, and nothing more comes. */
  const isOver = () => player.load === 'none' && (player.status === 'replaying' || player.status === 'paused')
  const play = () => {
    const now = nowOf(live, props)
    const isAtEnd = now.at >= now.total - 0.3
    if (now.isOff) return say('There is nothing to read yet. Claude is still writing.')
    if (now.isPlaying) {
      // One that has not begun yet stays that: the reply before it is gone.
      guess(false, now.at, now.isStarting)
      return send(live, surface, { word: 'pause' })
    }
    if (player.load === 'failed' && isAtEnd && !now.isStarting) return retry()
    const word = (live.guess?.hasBegun ?? player.status === 'paused') ? 'resume' : player.status === 'done' || now.isWhole || isOver() ? 'again' : 'start'
    if (word === 'start') guess(true, 0, true)
    else if (word === 'again') guess(true, 0)
    else if (now.isStarting || !isAtEnd) guess(true, now.at, now.isStarting)
    send(live, surface, { word })
  }
  const seek = (to: number) => {
    const now = nowOf(live, props)
    if (!now.has) return say(to > now.at ? NO_FORWARD : NO_BACK)
    if (now.isLive && !live.guess && to >= now.total - 0.5) return say(AT_NEWEST)
    if (to > now.at && now.at >= now.total - 0.1 && !now.isPlaying) return say(AT_END)
    const at = Math.max(0, Math.min(now.total, to))
    const isEnd = at >= now.total - 0.3
    const isPaused = live.guess ? !live.guess.isPlaying && live.guess.hasBegun : player.status === 'paused'
    // At the newest sound it goes on with the app's own voice, if more comes.
    const isComing = now.isLive || player.load === 'more'
    guess(!isPaused && (!isEnd || isComing), at, false, isEnd && (now.isWhole || isOver()))
    send(live, surface, { to: Math.round(at * 100) / 100 })
  }
  const step = (by: number) => seek(nowOf(live, props).at + by)
  const setSize = (by: number, isRound: boolean) => {
    if (thin === 2) return say('There is no room for a larger size in this window.')
    const to = isRound ? (live.size + by + 3) % 3 : Math.max(0, Math.min(2, live.size + by))
    live.pull = 0
    live.isMore = false
    if (to !== live.size) {
      live.size = to
      send(live, surface, { size: SIZES[to] ?? ('large' as Size) })
    }
    glide()
  }
  /** Shows the name of the size for a moment. */
  const tell = () => {
    if (thin === 2) return
    live.isTold = true
    live.tell?.()
    live.tell = surface.every(1000, () => {
      live.tell?.()
      live.tell = null
      live.isTold = false
      redraw()
    })
    redraw()
  }
  const run: Record<Exclude<Key, 'line' | 'size'>, () => void> = {
    play, retry,
    back: () => step(-STEP),
    forward: () => step(STEP),
    speed: () => {
      live.pulled = null
      send(live, surface, { word: 'speed' })
    },
    reload: () => {
      const now = nowOf(live, props)
      if (!now.has) return say(NO_SOUND)
      if (now.isReloading) return say('It is being loaded again already.')
      if (!now.canReload) return say(NOT_YET)
      // What is heard goes on, or stays where it is.
      guess(now.isPlaying, now.at)
      if (live.guess) live.guess.isReloading = true
      send(live, surface, { word: 'reload' })
    },
    save: () => (now.isWhole ? send(live, surface, { word: 'save' }) : say(now.canReload ? 'A part of it may be missing. Press Reload: once all of it is loaded you can save it.' : 'You can save it once all of it is loaded.')),
    new: () => {
      if (!player.isNewer && !player.isOther) return say('There is no new reply yet.')
      guess(true, 0, true)
      send(live, surface, { word: 'newest' })
    },
    go: () => {
      if (player.isAway) return send(live, surface, { word: 'goto' })
      say(player.total > 0 || player.status !== 'idle' ? NOT_AWAY : NO_REPLY)
    },
    more: () => {
      live.isMore = !live.isMore
    },
  }

  // ---- the mouse
  surface.onPointer(e => {
    const x = (e.fine?.x ?? e.x + 0.5) * CELL
    const y = (e.fine?.y ?? e.y + 0.5) * ROW
    if (e.type === 'enter' || e.type === 'leave') {
      // While the hand is down all goes to the player, and neither comes.
      if (live.down !== null) letGo()
      live.hover = null
      live.look = null
      return glide()
    }
    const part = partAt(shape, x, y)
    // From the lower edge, which stays where it is as the player grows.
    const from = y - live.high
    if (e.type === 'down') {
      if (live.down !== null) letGo()
      if (e.button !== 'left' || part === null) return glide()
      live.down = part
      live.hover = part
      if (part === 'line' && now.has) live.spot = shareAt(shape, x) * now.total
      if (part === 'size' && thin !== 2) live.hold = { from, y: from, isDrag: false }
      if (part === 'speed') {
        live.notch = { x, y: from, isDrag: false }
        live.full = fullTo()
      }
      return glide()
    }
    if (e.type === 'move') {
      const was = `${live.hover} ${live.look}`
      if (live.spot !== null) live.spot = shareAt(shape, x) * now.total
      else if (live.hold) return drag(live.hold, from)
      else if (live.notch) return dragSpeed(live.notch, x, from)
      else {
        live.hover = part
        live.look = part === 'line' ? shareAt(shape, x) : null
        if (was === `${live.hover} ${live.look}`) return
      }
      return glide()
    }
    const { down, spot, hold, notch } = live
    live.down = null
    live.spot = null
    live.hold = null
    live.notch = null
    live.hover = part
    live.look = part === 'line' ? shareAt(shape, x) : null
    if (spot !== null) seek(spot)
    else if (hold?.isDrag) {
      live.pull = 0
      tell()
    } else if (notch?.isDrag) {
      // Each step was sent as it was made.
    } else if (down === part && down === 'size') {
      setSize(1, true)
      tell()
    } else if (down === part && down !== null && down !== 'line' && down !== 'size') run[down]()
    glide()
  })

  /** Up or right is faster, down or left is slower, and at both ends it stops. */
  const dragSpeed = (notch: { x: number; y: number; isDrag: boolean }, x: number, y: number) => {
    // No hand goes quite straight: the way it went further counts.
    const isAcross = Math.abs(x - notch.x) > Math.abs(y - notch.y)
    let far = isAcross ? x - notch.x : notch.y - y
    if (!notch.isDrag) {
      if (Math.abs(far) <= STILL) return
      // The first step comes as soon as it is a pull.
      notch.isDrag = true
      far += Math.sign(far) * (NOTCH - STILL)
    }
    const steps = Math.trunc(far / NOTCH)
    if (!steps) return
    const was = SPEEDS.indexOf(speedOf())
    const goal = was + steps
    const to = Math.max(0, Math.min(SPEEDS.length - 1, goal))
    // What is over counts for the next step; far over the end it does not, so
    // that the way back counts from here.
    const rest = to === goal ? far - steps * NOTCH : 0
    notch.x = isAcross ? x - rest : x
    notch.y = isAcross ? y : y + rest
    if (to === was) return
    const speed = SPEEDS[to] ?? 1
    live.pulled = { speed, when: Date.now() }
    send(live, surface, { speed })
    glide()
  }

  const drag = (hold: { from: number; y: number; isDrag: boolean }, y: number) => {
    if (!hold.isDrag && Math.abs(y - hold.from) > 8) hold.isDrag = true
    const far = y - hold.y
    const by = Math.sign(far)
    if (by && ((live.size === 0 && by < 0) || (live.size === 2 && by > 0))) {
      hold.y = y
      live.pull = 0
    } else if (Math.abs(far) >= POINT) {
      setSize(by * Math.floor(Math.abs(far) / POINT), false)
      hold.y = y
    } else if (hold.isDrag) {
      live.pull = far / POINT
      if (Math.abs(far) >= 6) live.isMore = false
    }
    glide()
  }

  // Not measured yet: as high as it will be.
  if (!isPlace) return <Box height={(HEIGHTS[live.size] ?? HEIGHTS[0]) / ROW} />

  // ---- the drawing
  const spotted = live.spot !== null ? Math.min(live.spot, now.total) : null
  const shown = spotted ?? now.at
  const share = now.has ? shown / now.total : 0
  const place = (r: Rect) => ({ position: 'absolute' as const, left: r.x / CELL, top: r.y / ROW, width: r.w / CELL, height: r.h / ROW, flexShrink: 0 })
  const isWhole = now.isWhole
  const isForward = now.has && now.at < now.total - 0.1
  const isDim: Partial<Record<Key, boolean>> = {
    play: now.isOff, save: !isWhole, back: !now.has, forward: !isForward, new: !player.isNewer && !player.isOther, size: thin === 2, reload: !now.canReload, go: !player.isAway,
  }
  const words: Record<Exclude<Key, 'line'>, string> = {
    play: '', save: thin ? '' : 'Save', back: '10 s', forward: '10 s', new: thin || shape.drop > 0.5 ? 'New' : 'New reply',
    speed: thin && !(live.isMore && width >= ROOMY) ? `${speed}×` : `Speed ${speed}×`,
    more: thin ? '' : live.isMore ? 'Less' : 'More', size: thin ? '' : 'Size', reload: thin ? '' : 'Reload', go: thin || shape.drop > 0.08 ? '' : 'Go to reply', retry: shape.thin === 2 ? '' : 'Try again',
  }
  const isWideMore = live.isMore && shape.drop > 0.9 && width >= ROOMY
  if (isWideMore) {
    words.back = 'Back 10 s'
    words.forward = 'Forward 10 s'
    words.save = 'Save'
    words.reload = 'Reload'
  }
  const signs: Partial<Record<Key, Sign>> = { save: 'save', back: 'back', forward: 'forward', speed: 'speed', more: 'more', size: 'size', reload: 'reload', go: 'go' }

  // What a sign without a word is called. Never just Pause, Resume, Stop or Read aloud:
  // the helper listens for the app's buttons of those names.
  const names: Partial<Record<Key, string>> = { save: 'Save', more: live.isMore ? 'Less' : 'More', size: 'Size', reload: 'Reload', go: 'Go to reply' }

  // Every sign in both its colors is there all along, and one of them shown: a
  // newly loaded drawing would blink.
  const draw = (sign: Sign, isGrey: boolean, wide: number, isThere = true, name = '', drop = 0) =>
    (['text', 'off'] as const).map(ink => (
      <Box display={isThere && (ink === 'off') === isGrey ? 'flex' : 'none'} flexShrink={0} marginTop={drop / ROW}>
        <Svg source={signOf(sign, ink)} alt={name} width={wide} height={wide} />
      </Box>
    ))
  // One that is not there is hidden, not left out: the app would take the next
  // part for it, and load the signs anew, which blinks.
  const button = (key: Exclude<Key, 'line'>, spot: Rect | undefined) => {
    const r = spot ?? { x: 0, y: 0, w: HIGH, h: HIGH }
    const isGrey = isDim[key] === true
    const isUnder = live.hover === key && !isGrey
    const back = !isUnder ? NOTHING : live.down === key ? PRESSED : SHINE
    const edge = (key === 'new' && player.isNewer) || (key === 'go' && player.isAway) ? ORANGE : key === 'retry' ? WARN : (key === 'size' && live.hold) || (key === 'speed' && live.notch) ? ORANGE : NOTHING
    const sign = signs[key]
    const word = words[key]
    // Room below the word raises it by half of that; the signs are put down again by as much.
    const lift = word === '' ? 0 : 2 * RAISE
    // Sign and word begin at the same place in both rows. "Size" keeps it in Minimum too: it does not jump while pulled.
    // The sign of "Go to reply" stays at the left too, as its button shrinks to it: 5.5 is its middle there.
    const isLeft = !thin && (key === 'size' || key === 'go' || (shape.drop < 0.5 && (key === 'new' || key === 'reload')))
    const inset = !isLeft ? 0 : key === 'go' ? 9.5 - 4 * shape.drop : key === 'new' ? 13 : 6
    const text = word !== '' && (
      <Text weight="medium" wrap="clip" {...(isGrey ? { color: OFF } : key === 'retry' ? { color: WARN } : {})}>{word}</Text>
    )

    return (
      <Box {...place(r)} display={spot ? 'flex' : 'none'} borderStyle="single" borderColor={edge} backgroundColor={back} padding={0} paddingBottom={lift / ROW} paddingLeft={inset / CELL} alignItems="center" justifyContent={isLeft ? 'flex-start' : 'center'} gap={6 / CELL} overflow="hidden">
        {key === 'play' && (['play', 'pause'] as const).map(one => draw(one, isGrey, Math.round(r.h * 0.64), (one === 'pause') === now.isPlaying, one === 'pause' ? 'Pause the reply' : 'Play the reply'))}
        {key === 'new' && <Box display={r.w < 50 ? 'none' : 'flex'} width={8 / CELL} height={8 / ROW} flexShrink={0} marginTop={lift / ROW} marginX={(isLeft ? 3.5 : 0) / CELL} borderStyle="round" borderColor={NOTHING} padding={0} backgroundColor={player.isNewer ? ORANGE : TRACK} />}
        {key === 'retry' && shape.thin === 2 && <Svg source={signOf('retry', 'warn')} alt="Try again" width={14} height={14} />}
        {sign && key !== 'forward' && draw(sign, isGrey, 15, true, word === '' ? names[key] : '', lift)}
        {key === 'more' && text ? <Box width={MORE_WIDE / CELL} flexShrink={0} justifyContent="center">{text}</Box> : text}
        {sign && key === 'forward' && draw(sign, isGrey, 15, true, '', lift)}
      </Box>
    )
  }
  const pill = (r: Rect, color: string, isThere = true) => <Box {...place(r)} display={isThere ? 'flex' : 'none'} borderStyle="round" borderColor={NOTHING} backgroundColor={color} padding={0} />

  const { line, lineHigh } = shape
  const mid = line.y + line.h / 2
  const count = Math.max(10, Math.min(120, Math.round(line.w / 6.2)))
  const dot = shape.dotSize + 2 * RIM + live.grow
  const drawnLine = shape.isPicture
    ? barsOf(player.levels, count).map((level, i) => {
        const high = Math.max(3, line.h * (0.08 + 0.92 * level) * shape.flat)
        const x = line.x + (i * (line.w - 3)) / (count - 1)
        // The bars keep clear of the circle.
        const isClear = !now.has || Math.abs(x + 1.5 - line.x - share * line.w) > dot / 2 + 3
        return pill({ x, y: mid - high / 2, w: 3, h: high }, (i + 0.5) / count <= share ? ORANGE : LOADED, isClear)
      })
    : [
        pill({ x: line.x, y: mid - lineHigh / 2, w: line.w, h: lineHigh }, now.has ? LOADED : TRACK),
        pill({ x: line.x, y: mid - lineHigh / 2, w: Math.max(lineHigh, line.w * share), h: lineHigh }, ORANGE, share > 0),
      ]
  const circle = (wide: number) => ({ x: line.x + share * line.w - wide / 2, y: mid - wide / 2, w: wide, h: wide })
  const tip = !now.has ? null : spotted !== null ? share : live.hover === 'line' ? live.look : null
  const tipWords = tip === null ? '' : time(tip * now.total)
  const tipWide = 14 + tipWords.length * 7.2
  const tipLeft = tip === null ? 0 : Math.max(0, Math.min(width - tipWide, line.x + tip * line.w - tipWide / 2))
  const { sign, dots } = shape
  const held = live.notch ? shape.spots.find(s => s.key === 'speed') : undefined
  const isDotted = dots.w > 0 && (now.dots === 'moving' || now.dots === 'waits')
  const isWaiting = now.dots === 'waits'
  const dotCount = dots.w < 40 ? 3 : 7

  return (
    <Box position="relative" width={surface.columns} height={shape.height / ROW} flexShrink={0}>
      <Box {...place({ ...shape.clock, y: shape.clock.y - RAISE })} display={shape.clock.w ? 'flex' : 'none'} alignItems="center">
        <Text weight="medium" tabular wrap="clip">{time(shown)}</Text>
      </Box>
      <Box position="absolute" left={0} top={0} width={0} height={0}>{drawnLine}</Box>
      {pill(circle(dot), 'text', now.has)}
      {pill(circle(dot - 2 * RIM), ORANGE, now.has)}
      <Box {...place({ x: tipLeft, y: mid - (shape.dotSize + 2 * RIM + 4) / 2 - TIP, w: tipWide, h: TIP })} display={tip !== null ? 'flex' : 'none'} borderStyle="single" borderColor={NOTHING} backgroundColor={DEEP} padding={0} alignItems="center" justifyContent="center">
        <Text color="#ffffff" weight="semibold" size="caption" tabular wrap="clip">{tipWords}</Text>
      </Box>
      <Box {...place(dots)} display={isDotted ? 'flex' : 'none'}>
        {Array.from({ length: 7 }, (_, i) => {
          const k = isWave ? litOf(i, dotCount) : 0
          const wide = isWave ? DOT * (0.8 + 0.35 * k) : DOT
          const isThere = i < (isWaiting ? (dotCount === 3 ? 1 : 4) : dotCount)

          return pill({ x: DOT / 2 + i * 10 - wide / 2, y: 8 - wide / 2, w: wide, h: wide }, lit(k), isThere)
        })}
        <Box {...place({ x: dots.w - 16, y: 0, w: 16, h: 16 })} display={isWaiting ? 'flex' : 'none'}>
          <Svg source={signOf('mic', 'dim')} alt="Loading waits for the microphone" width={16} height={16} />
        </Box>
      </Box>
      <Box {...place(shape.time ?? shape.clock)} display={shape.time ? 'flex' : 'none'} borderStyle="single" borderColor={isWhole ? ORANGE : NOTHING} backgroundColor={isWhole ? '#d977572e' : NOTHING} padding={0} paddingBottom={(2 * RAISE) / ROW} alignItems="center" justifyContent="center">
        <Text weight="medium" tabular wrap="clip" dimColor={!isWhole}>{time(now.total)}</Text>
      </Box>
      {/* Under the button, not in it: there it would lie over the words. */}
      <Box {...place(held ?? shape.clock)} display={held ? 'flex' : 'none'} borderStyle="single" borderColor={NOTHING} padding={0} overflow="hidden">
        <Box position="absolute" left={0} top={0} width={((held?.w ?? 0) * live.full) / CELL} height={HIGH / ROW} backgroundColor="#d9775773" />
      </Box>
      {BUTTONS.map(key => button(key, shape.spots.find(s => s.key === key)))}
      {sign && (
        <Box {...place(sign)} borderStyle="single" borderColor={sign.isNext ? ORANGE : DEEP} padding={0} overflow="hidden" alignItems="center" justifyContent="center">
          <Box position="absolute" left={0} top={0} width={(sign.w * sign.fill) / CELL} height={HIGH / ROW} backgroundColor={sign.isNext ? '#d9775773' : DEEP} />
          <Box position="absolute" left={0} top={-RAISE / ROW} width={(sign.w - 2) / CELL} height={(HIGH - 2) / ROW} alignItems="center" justifyContent="center">
            <Text weight="semibold" wrap="clip" {...(sign.isNext ? {} : { color: '#ffffff' })}>{sign.name}</Text>
          </Box>
        </Box>
      )}
    </Box>
  )
}

export default Bar
