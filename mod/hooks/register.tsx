import { atom, read, update } from 'claude-code'
import type { Child, EngineInterface, Register } from 'claude-code'

import type { Act, Load, Player, PlayerStatus, Size } from '../types'
import { PRESSER_SCRIPT, PRESSER_START } from './presser'
import { AT_END, AT_NEWEST, HALF_ROW, NO_BACK, NO_FORWARD, NO_REPLY, NO_SOUND, NOT_AWAY, NOT_YET, OVER, SIZES, SPEEDS, UNDER } from './shape'

const NOTHING: Player = { status: 'idle', at: 0, total: 0, load: 'none', isNewer: false, isOther: false, isAway: false, isFull: false, speed: 1, levels: '', report: 0, when: 0, after: '' }

const player = atom({ plugin: 'read-aloud-control', key: 'player' } as const, NOTHING)
const isHidden = atom({ plugin: 'read-aloud-control', key: 'isHidden' } as const, false)
const size = atom({ plugin: 'read-aloud-control', key: 'size' } as const, 'large' as Size)

const CHECK_MS = 1000
// At rest the helper tells when the app's button changes; this slow look is for
// a window that was closed and opened again.
const REST_MS = 15000
const MOST_FAILURES = 3
// After as many: seldom, as each starts a new helper, but the app may be turned
// down and must not stay so.
const FAILED_MS = 60_000
// The longest a helper may take to answer; its first start is the slowest.
const MOST_WAIT_MS = 20_000
/** The recording holds no more, in seconds (Most in tape.ts). */
const MOST = 1800
const STEP = 10
/** The helper's number for how the loading stands. */
const LOADS: Load[] = ['none', 'more', 'waits', 'whole', 'failed', 'again', 'held']
const PLACES = 120
const NO_BUTTON =
  'No Read aloud button is loaded right now. It appears once a reply has finished.'
const FAR =
  'The player could not get to the button under this reply. Scroll to the reply, then press again.'
const ELSEWHERE =
  'This reply is in another conversation. Right now it can only be stopped or started there: press Go to reply, then press again.'
const NOT_OPENED =
  'The conversation could not be opened. It may have been archived or deleted, or the app does not allow such links.'
const TOO_FAR = 'The new reply is too far away. Scroll down to it, then press New reply again.'
const NOT_HERE = 'This reply is not in the page right now. Scroll to it, then press Reload again.'
const KEPT = 'It could not be loaded again. The sound from before is still here.'
/** What the person reads of the program behind the player. */
const HELPER = 'the small Windows helper'
const SOUND_GONE = 'The sound is gone: the conversation that kept it was closed.'
const STILL_LOADING =
  'The microphone is holding up the rest of this reply. It goes on loading once the microphone is off.'
const IN_A_MOMENT =
  'The rest is on its way, and it goes on by itself. Where the microphone cut the reply off, this can take as long as you have listened so far.'

/** What /read-aloud says after a press that went well. */
const STANDS: Record<PlayerStatus, string> = {
  idle: 'Nothing is being read.',
  done: 'The reply was read to its end.',
  reading: 'The reply is being read.',
  replaying: 'The reply is being played.',
  paused: 'The reply is paused.',
}

let helper: Promise<Child> | null = null
let running: Child | null = null
let answered: ((line: string) => void) | null = null
let hasBegun = false
let wasWorking = false
let speed = 1
// The last report and when it came, and the one the player was drawn from: the
// bar moves on by itself, as each redraw makes a button under the pointer blink.
let latest = NOTHING
let latestAt = 0
let drawn: { now: Player; when: number } | null = null
let isStale = false
let reports = 0
let queue: Promise<unknown> = Promise.resolve()
// Presses go one after the other; none is dropped.
let acts: Promise<unknown> = Promise.resolve()
let waiting = 0
let lastSeek = 0
let lastToggle = 0
// Up to where the presses of each player drawn were heard.
const heard = new Map<string, number>()
// How loud the reply on the tape is along the way, asked for once it is whole.
let levels = ''
// The last press dealt with of each player drawn: "id number", commas between.
let after = ''
let isPicturing = false
let isSaving = false
let isGoing = false
let isChecking = false
let missed = 0
let watch: { cancel: () => void; ms: number } | null = null
let failures = 0

// Hears the helper for as long as it runs: answers, and "!" when the app's own
// button changed or a replay ran out.
const listen = async ($: EngineInterface, token: Child) => {
  let out = ''
  let problem = ''
  try {
    for (;;) {
      const piece = await $.process.read({ token })
      // Given up on: a late answer would be taken for the next helper's.
      if (running !== token) return
      if ('exit' in piece) break
      if (!('text' in piece)) continue
      if (piece.stream !== 'stdout') {
        // The reason comes first, then where it was.
        problem = (problem + piece.text).slice(0, 400)
        continue
      }
      const lines = (out + piece.text).split('\n')
      out = lines.pop() ?? ''
      for (const line of lines) {
        if (line.startsWith('!key')) void press($)
        else if (line.startsWith('!back')) void jump($, -STEP)
        else if (line.startsWith('!forward')) void jump($, STEP)
        else if (line.startsWith('!speed ')) void takeSpeed($, Number(line.slice(7)))
        else if (line.startsWith('!kept')) $.ui.toast(KEPT)
        else if (line.startsWith('!')) void check($)
        else if (line.startsWith('= ')) {
          // It goes on: what it complained of before is not what ends it later.
          problem = ''
          answered?.(line.slice(2).trim())
        }
      }
    }
  } catch (error) {
    problem = String(error)
  }
  // Not a newer helper's place or answer.
  if (running !== token) return
  helper = null
  running = null
  answered?.(`error ${problem.trim() || `${HELPER} closed`}`)
}

// Its start may hang too, where Windows is held up: that is waited for as long as an answer.
const ready = ($: EngineInterface): Promise<Child> => {
  if (helper) return helper
  const start = $.process
    .open({
      argv: ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', PRESSER_START],
    })
    .then(async child => {
      // Given up on while it was opened: not in the place of a newer one.
      if (helper !== mine) {
        await $.process.close({ token: child.token })
        throw Error('the helper came too late')
      }
      running = child.token
      await $.process.send({ token: child.token, text: `${PRESSER_SCRIPT.split('\n').join('@@')}\n` })
      if (speed !== 1) await $.process.send({ token: child.token, text: `speed ${speed}\n` })
      if (!(await read($, isHidden))) await $.process.send({ token: child.token, text: 'keys on\n' })
      void listen($, child.token)

      return child.token
    })
  const mine = new Promise<Child>((resolve, reject) => {
    let timer: { cancel: () => void } | null = null
    start.then(resolve, reject).finally(() => timer?.cancel())
    timer = $.clock.after(MOST_WAIT_MS, () => reject(Error(`${HELPER} does not start`)))
  })
  helper = mine

  return mine
}

// Lets a helper go: with its input closed it turns the app up and ends itself.
// One that hangs is ended; the next one turns the app up.
const leave = async ($: EngineInterface) => {
  const token = running
  helper = null
  running = null
  if (!token) return
  $.clock.after(3000, () => void $.process.close({ token }).catch(() => {}))
  // Not waited for: it comes behind what a helper that hangs has not taken yet.
  void $.process.end({ token }).catch(() => {})
}

const askHelper = async ($: EngineInterface, what: string): Promise<string> => {
  let isLate = false
  let timer: { cancel: () => void } | null = null
  try {
    const token = await ready($)
    const answer = new Promise<string>(resolve => {
      answered = resolve
      timer = $.clock.after(MOST_WAIT_MS, () => {
        isLate = true
        resolve(`error ${HELPER} does not answer`)
      })
    })
    await $.process.send({ token, text: `${what}\n` })
    const said = await answer
    if (isLate) await leave($)

    return said
  } catch (error) {
    await leave($)

    return `error ${String(error).replace(/^Error: /, '')}`
  } finally {
    ;(timer as { cancel: () => void } | null)?.cancel()
    answered = null
  }
}

// One question at a time: the helper's answers carry no name.
const ask = ($: EngineInterface, what: string): Promise<string> => {
  const answer = queue.then(() => askHelper($, what))
  queue = answer

  return answer
}

/** Tells a running helper something it does not answer. */
const tell = ($: EngineInterface, what: string): Promise<void> => {
  const told = queue.then(async () => {
    if (running) await $.process.send({ token: running, text: `${what}\n` }).catch(() => {})
  })
  queue = told

  return told
}

const isStatus = (word: string | undefined): word is PlayerStatus =>
  word === 'idle' || word === 'done' || word === 'reading' || word === 'replaying' || word === 'paused'

const stopTimers = () => {
  watch?.cancel()
  watch = null
}

const keepWatch = ($: EngineInterface, ms: number) => {
  if (watch?.ms === ms) return
  watch?.cancel()
  watch = { ms, cancel: $.clock.every(ms, () => void check($)).cancel }
}

const RESYNC_MS = 30_000
// How often, and how many times, it is looked whether the conversation has opened.
const OPENING_MS = 500
const MOST_OPENING = 10

/** How a report stands `late` milliseconds on; the bar moves on alike. While
 *  the app gets its sound ready there is nothing to move. */
const movedOn = (old: Player, late: number): Player => {
  const gone = late / 1000
  const isLive = old.status === 'reading' && old.total > 0
  const total = old.total + ((isLive || old.load === 'more') && !old.isFull ? gone : 0)
  const at = isLive ? total : old.at + (old.status === 'replaying' ? gone * old.speed : 0)

  return { ...old, total, at: Math.min(at, total) }
}

/** Whether the bar, left to itself, shows this already. */
const isAsDrawn = (last: { now: Player; when: number }, now: Player, when: number): boolean => {
  const old = last.now
  const isSame =
    old.status === now.status &&
    old.load === now.load &&
    old.levels === now.levels &&
    old.isOther === now.isOther &&
    old.isAway === now.isAway &&
    old.isFull === now.isFull &&
    old.isNewer === now.isNewer &&
    old.speed === now.speed &&
    old.total > 0 === now.total > 0
  const late = when - last.when
  const isMoving = old.status === 'reading' || old.status === 'replaying' || old.load === 'more'
  if (!isSame || (isMoving && late > RESYNC_MS)) return false
  const { at, total } = movedOn(old, late)

  return Math.abs(total - now.total) < 0.8 && Math.abs(at - now.at) < 0.8
}

const show = async ($: EngineInterface, now: Player) => {
  const when = await $.clock.now()
  latest = now
  latestAt = when
  if (!drawn || !isAsDrawn(drawn, now, when)) {
    drawn = { now, when }
    // Numbered, so the bar knows a new report from one that looks the same.
    const report = ++reports
    await update($, player, () => ({ ...now, report, when: Date.now(), after }))
  }
  const isMoving = now.status === 'reading' || now.status === 'replaying' || now.load === 'more' || now.load === 'waits' || now.load === 'again'
  if (!isMoving && (await read($, isHidden))) return stopTimers()
  keepWatch($, isMoving ? CHECK_MS : REST_MS)
}

/** Shows what is known already, as it stands at this moment, with a change. */
const showAgain = async ($: EngineInterface, change: Partial<Player> = {}) => {
  const when = await $.clock.now()
  await show($, { ...movedOn(latest, when - latestAt), ...change })
}

const empty = async ($: EngineInterface) => {
  levels = ''
  latest = { ...NOTHING, speed }
  drawn = null
  const report = ++reports
  await update($, player, () => ({ ...latest, report, after }))
}

/** Asks once for the picture of a whole reply. */
const picture = async ($: EngineInterface) => {
  if (isPicturing) return
  isPicturing = true
  const answer = await ask($, `picture ${PLACES}`).finally(() => {
    isPicturing = false
  })
  const found = /^picture ((?:\d\d)+)$/.exec(answer)?.[1]
  // Another reply may be on the tape by now.
  if (!found || latest.load !== 'whole') return
  levels = found
  await showAgain($, { levels })
}

/** The recording ends with the helper that held it: nothing is left to play or
 *  save then, and the player must not go on showing it. */
const dropLost = async ($: EngineInterface, answer: string) => {
  const isLost = running ? latest.total > 0 && /^none \S+ 0\.00 /.test(answer) : latest.total > 0 || latest.status !== 'idle'
  if (!isLost) return
  levels = ''
  await show($, { ...NOTHING, speed })
}

/** Whether it says that the conversation of the reply is not open; a helper from before
 *  0.25 never does. */
const isAwayIn = (answer: string): boolean => answer.split(' ').slice(4).includes('away')

/** What went wrong, in one line: behind it stands only where in the code. */
const reasonOf = (answer: string): string => (answer.replace(/^error /, '').split('\n')[0] ?? '').trim().slice(0, 160)

/** Takes in an answer; the words to show the person when it is a problem. */
const take = async ($: EngineInterface, answer: string): Promise<string> => {
  const [word, at, total, code, other] = answer.split(' ')
  const isAway = isAwayIn(answer)
  if (isStatus(word)) {
    missed = 0
    failures = 0
    const load = LOADS[Number(code)] ?? 'none'
    if (load !== 'whole') levels = ''
    const now = { status: word, at: Number(at) || 0, total: Number(total) || 0, load, isNewer: other === 'new', isOther: other === 'other', isAway, isFull: Number(total) >= MOST, speed, levels, report: 0, when: 0, after }
    // With more presses to come this is not where it will stand: not shown.
    if (waiting > 1) [latest, latestAt] = [now, await $.clock.now()]
    else await show($, now)
    if (load === 'whole' && !levels) void picture($)

    return ''
  }

  if (word === 'none' && other === 'far') return FAR
  if (word === 'none' && other === 'elsewhere') return ELSEWHERE
  if (word === 'none') return NO_BUTTON
  const reason = reasonOf(answer)

  return `Read aloud could not be controlled: ${reason}${reason.startsWith(HELPER) ? '. Press again: a new one starts.' : ''}`
}

// Reads the app's own button, so the player is right when a reply ends by itself.
const check = async ($: EngineInterface) => {
  // A change during a look or a press calls for another look.
  if (waiting > 0 || isChecking) {
    isStale = true
    return
  }
  isChecking = true
  try {
    const answer = await ask($, 'find')
    // A press came meanwhile: its answer is the newer one.
    if (waiting > 0) isStale = true
    else if (isStatus(answer.split(' ')[0])) await take($, answer)
    else if (answer.startsWith('error')) {
      await dropLost($, answer)
      if (++failures >= MOST_FAILURES) keepWatch($, FAILED_MS)
    } else {
      await dropLost($, answer)
      if (failures >= MOST_FAILURES) keepWatch($, REST_MS)
      failures = 0
      // Out of the page for a while (Claude is working): keep what was shown.
      // Also where the open conversation has no button at all.
      const isAway = isAwayIn(answer) && (latest.total > 0 || latest.status !== 'idle')
      if (answer.startsWith('none') && isAway !== latest.isAway) await showAgain($, { isAway })
      if (++missed === 60) await show($, { ...latest, ...(latest.load === 'whole' ? { status: 'done' } : { status: 'idle', load: 'none' }) })
    }
  } finally {
    isChecking = false
    lookAgain($)
  }
}

const lookAgain = ($: EngineInterface) => {
  if (!isStale || waiting > 0) return
  isStale = false
  void check($)
}

/** Keeps that a press was dealt with; the players drawn long ago are left out. */
const note = (by: string) => {
  const others = after.split(',').filter(one => one && one.split(' ')[0] !== by.split(' ')[0])
  after = [by, ...others].slice(0, 4).join(',')
}

/** Does one thing after the other; `what` may be made up when its turn comes,
 *  empty for nothing after all. */
const act = ($: EngineInterface, what: string | (() => string), by = ''): Promise<string> => {
  waiting++
  const done = acts.then(async () => {
    try {
      const word = typeof what === 'string' ? what : what()
      const answer = word && (await ask($, word))
      if (by) note(by)
      if (!answer) return ''
      // The player shows what it takes the press to do: it needs a fresh report
      // after each, also where nothing came of it.
      drawn = null
      const isFar = word.startsWith('new') && latest.isNewer && answer.startsWith('none')
      const problem = isFar ? TOO_FAR : await take($, answer)
      if (problem) await dropLost($, answer)
      if (problem && waiting === 1) await showAgain($)

      return problem
    } finally {
      waiting--
      lookAgain($)
    }
  })
  acts = done.catch(() => {})

  return done
}

/** Loads the reply again; the old sound stays until the new one is all there. */
const reload = async ($: EngineInterface, by = ''): Promise<string> => {
  if (latest.total <= 0) return act($, () => '', by).then(() => NO_SOUND)
  const isHeldUp = latest.load === 'waits'
  const problem = await act($, 'reload', by)
  if (problem === NO_BUTTON) return NOT_HERE
  // It loads for the first time, and waits.
  if (!problem && isHeldUp && latest.load === 'waits') return STILL_LOADING

  return problem || (latest.status === 'reading' || latest.load === 'more' || latest.load === 'held' ? NOT_YET : '')
}

/** Of several presses of play and pause in a row only the last one counts. */
const toggle = async ($: EngineInterface, word: string, by: string): Promise<string> => {
  const mine = ++lastToggle
  const problem = await act($, () => (mine === lastToggle ? word : ''), by)

  return problem || (word === 'resume' && mine === lastToggle ? heldUp() : '')
}

/** What to say where Play has nothing more to play yet. */
const heldUp = (): string =>
  latest.status !== 'paused' || latest.at < latest.total - 0.3 ? '' : latest.load === 'waits' ? STILL_LOADING : latest.load === 'again' ? IN_A_MOMENT : ''

/** Ctrl+Shift+Space, in whatever program: like the round button. */
const press = async ($: EngineInterface) => {
  const wasPaused = latest.status === 'paused'
  const problem = await act($, 'press').catch(() => '')
  const words = problem || (wasPaused ? heldUp() : '')
  if (words) $.ui.toast(words)
}

const step = async ($: EngineInterface, by: number): Promise<string> => {
  const { status, at } = latest
  const problem = await act($, `move ${by}`)
  if (problem) return problem
  if (by < 0) return latest.total <= 0 ? NO_BACK : ''
  if (latest.status === 'reading') return status === 'reading' ? AT_NEWEST : ''
  if (latest.total <= 0) return NO_FORWARD

  // It stood at the end, and still does.
  return latest.status !== 'replaying' && latest.at >= latest.total - 0.1 && Math.abs(latest.at - at) < 0.1 ? AT_END : ''
}

/** Ctrl+Shift+Alt with an arrow, in whatever program: like the 10 s buttons. */
const jump = async ($: EngineInterface, by: number) => {
  const words = await step($, by).catch(() => '')
  if (words) $.ui.toast(words)
}

/** Of several clicks along the bar only the last one waiting counts. */
const seek = ($: EngineInterface, to: number, by: string): Promise<string> => {
  const mine = ++lastSeek

  return act($, () => (mine === lastSeek ? `seek ${Math.max(0, to).toFixed(2)}` : ''), by)
}

/** Puts the whole sound in the Downloads folder; the words to show for it. */
const save = async ($: EngineInterface): Promise<string> => {
  if (isSaving) return ''
  isSaving = true
  const answer = await ask($, 'save').finally(() => {
    isSaving = false
  })
  // With that conversation gone another helper answers, and only how things stand.
  if (!/^(saved|error) /.test(answer)) return SOUND_GONE

  return answer.startsWith('saved ')
    ? `Saved in your Downloads folder: ${answer.slice(6)}`
    : `The sound could not be saved: ${reasonOf(answer)}`
}

/** Opens the conversation the reply is in; the words to show where that fails. The app
 *  says nothing of a link that leads nowhere, so it is looked whether it has opened. */
const goTo = async ($: EngineInterface): Promise<string> => {
  if (!latest.isAway) return latest.total > 0 || latest.status !== 'idle' ? NOT_AWAY : NO_REPLY
  if (isGoing) return ''
  isGoing = true
  try {
    if ((await ask($, 'goto')) !== 'went') return NOT_OPENED
    for (let i = 0; i < MOST_OPENING; i++) {
      await $.clock.sleep(OPENING_MS)
      await check($)
      if (!latest.isAway) return ''
    }

    return NOT_OPENED
  } finally {
    isGoing = false
  }
}

/** A new speed; the pitch of the voice stays. */
const changeSpeed = async ($: EngineInterface, to: number, isPulled: boolean): Promise<string> => {
  // A pull goes over several: what it waits for is said at the first one only.
  const isTold = isPulled && speed > 1
  speed = to
  await $.store.set('speed', speed)
  // One that is not running yet is told as it starts.
  await tell($, `speed ${speed}`)
  await showAgain($, { speed })
  if (latest.status === 'reading' && speed < 1) void check($)

  return latest.status === 'reading' && speed > 1 && !isTold
    ? `${isPulled ? 'The new speed' : `${speed}×`} starts once some of the reply is loaded ahead: pause a little, or go back.`
    : ''
}

/** Another conversation's player changed it: there is one sound for all. */
const takeSpeed = async ($: EngineInterface, by: number) => {
  if (!SPEEDS.includes(by) || by === speed) return
  speed = by
  await showAgain($, { speed })
}

/** Does what was pressed on the player; the words to show for it. */
const run = async ($: EngineInterface, { word, to, size: chosen, speed: pulled, say }: Act, by: string): Promise<string> => {
  if (typeof say === 'string') return say.slice(0, 200)
  if (typeof to === 'number' && Number.isFinite(to)) return seek($, to, by)
  if (chosen && SIZES.includes(chosen)) {
    await update($, size, () => chosen)
    await $.store.set('size', chosen)

    return ''
  }
  if (typeof pulled === 'number' && SPEEDS.includes(pulled)) return changeSpeed($, pulled, true)
  if (word === 'pause' || word === 'resume') return toggle($, word, by)
  if (word === 'start' || word === 'again' || word === 'newest' || word === 'retry') return act($, word, by)
  if (word === 'reload') return reload($, by)
  if (word === 'save') return save($)
  if (word === 'goto') return goTo($)

  return word === 'speed' ? changeSpeed($, SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1, false) : ''
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'read-aloud',
      description: "Start, pause or resume the app's Read aloud (Ctrl+Shift+Space in any program), go back or forward 10 s (Ctrl+Shift+Alt+Left or Right), load the reply again, go to the conversation it is in, or hide its player",
      argumentHint: 'new | back | forward | reload | go | hide | show',
      immediate: true,
    })
    const wasHidden = (await $.store.get('isHidden')) === true
    await update($, isHidden, () => wasHidden)
    const chosen = await $.store.get('size')
    await update($, size, () => (SIZES.includes(chosen as Size) ? (chosen as Size) : 'large'))
    const stored = await $.store.get('speed')
    speed = typeof stored === 'number' && SPEEDS.includes(stored) ? stored : 1
    await empty($)

    return next(e)
  })

  // After /clear the session goes on in another conversation: the old reply is
  // let go. Else the helper is given the time to turn the app up again.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear' || e.reason === 'resume') {
      await empty($)
      // Like a press, so that no answer from before it is shown any more.
      waiting++
      acts = acts
        .then(() => tell($, 'forget'))
        .then(() => empty($))
        .catch(() => {})
        .finally(() => {
          waiting--
          isStale = true
          lookAgain($)
        })
    } else if (running) {
      stopTimers()
      await leave($)
      await $.clock.sleep(700).catch(() => {})
    }

    return next(e)
  })

  on('command.run', { command: 'read-aloud' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'hide' || word === 'show') {
      await update($, isHidden, () => word === 'hide')
      await $.store.set('isHidden', word === 'hide')
      await tell($, word === 'hide' ? 'keys off' : 'keys on')
      await showAgain($)
      // Its helper may be gone, and with it the shortcuts.
      if (word === 'show') void check($)

      return { text: word === 'hide' ? 'Player hidden. /read-aloud show brings it back.' : 'Player shown.' }
    }
    if (word === 'go') return { text: (await goTo($)) || 'The conversation of the reply is open.' }
    if (word !== '' && word !== 'new' && word !== 'back' && word !== 'forward' && word !== 'reload') {
      return { text: 'Use /read-aloud alone to start or pause, or add new, back, forward, reload, go, hide or show.' }
    }
    const problem = await (word === '' || word === 'new' ? act($, word || 'press') : word === 'reload' ? reload($) : step($, word === 'back' ? -STEP : STEP))

    return { text: problem || (word === 'reload' ? 'Loading it again.' : STANDS[latest.status]) }
  })

  on('ui.message', async ($, e, next) => {
    if (e.element !== 'bar') return next(e)
    const { id, acts: asked } = (e.data ?? {}) as { id?: unknown; acts?: unknown }
    if (typeof id !== 'string' || !Array.isArray(asked)) return {}
    // Not waited for: until this returns the player's next press is held back.
    for (const one of asked as Act[]) {
      if (typeof one?.n !== 'number' || one.n <= (heard.get(id) ?? 0)) continue
      heard.set(id, one.n)
      void run($, one, `${id} ${one.n}`)
        .then(problem => problem && $.ui.toast(problem))
        .catch(() => {})
    }

    return {}
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const isAway = await read($, isHidden)
    // Begun here, not at session.start: that comes before the app is attached.
    // One look even if hidden: a killed helper may have left the app turned down.
    if (!hasBegun) {
      hasBegun = true
      $.clock.after(50, () => {
        if (!isAway) keepWatch($, REST_MS)
        void check($)
      })
    }
    // A new reply may be there once Claude is done: its button then lights up.
    if (wasWorking && !e.props.isWorking) {
      void tell($, 'turn')
      for (const ms of [1000, 4000]) $.clock.after(ms, () => void check($))
    }
    wasWorking = e.props.isWorking
    if (e.props.hasSurvey || isAway) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const props = { player: await read($, player), size: await read($, size), isWriting: e.props.isWorking }

    return (
      // The second one is empty: the app takes the outer spacing off a box that
      // stands alone.
      <Box flexDirection="column">
        <Box marginTop={-OVER / HALF_ROW} marginBottom={-UNDER / HALF_ROW}>
          <Client key="bar" module="./bar.tsx" props={props} width="100%" />
        </Box>
        <Box height={0} />
      </Box>
    )
  })
}
