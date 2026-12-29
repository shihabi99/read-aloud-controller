import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const SITE = {
  plugin: 'read-aloud-control',
  surface: 'desktop',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const

/** `answers`: the helper's, in turn, or made from what it is asked; null for none.
 *  `hangs`: so many helpers never take their script, nor the word to end. */
const setUp = (on: On, answers: string[] | ((what: string) => string | null), stored: Record<string, unknown> = {}, hangs = 0) => {
  let starts = 0
  const kept: Record<string, unknown> = { ...stored }
  on('store.get', (_, e) => ({ value: kept[e.key] }))
  on('store.set', (_, e) => { kept[e.key] = e.value; return { value: undefined } })
  const clock = mock.clock(on)
  const sent: string[] = []
  // The same, with the word each new helper gets to listen for the shortcut.
  const told: string[] = []
  const toasts: string[] = []
  const opened: string[] = []
  const ended: string[] = []
  const written: string[] = []
  on('command.register', () => ({ value: { command: 'read-aloud' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))
  on('process.open', () => { opened.push('open'); return { value: { token: `child${opened.length}` } as never } })
  on('process.end', async (_, e) => { ended.push(String(e.token)); if (hangs) await new Promise(() => {}); return { value: undefined } })
  on('process.close', () => ({ value: undefined }))
  on('state.set', (_, e, next) => { written.push('set'); return next(e) })
  // What each helper has said and nobody has read yet; `null` as it ends.
  const said = new Map<string, { lines: (string | null)[]; wake: () => void }>()
  const outOf = (token: string) => {
    const out = said.get(token) ?? { lines: [], wake: () => {} }
    said.set(token, out)
    return out
  }
  /** `from`: which helper says it, 1 for the first; else the newest. With ERR it is an error. */
  const say = (line: string | null, from = said.size) => {
    const out = outOf([...said.keys()][from - 1] ?? '')
    out.lines.push(line)
    out.wake()
  }
  on('process.send', async (_, e) => {
    // The script itself has no answer, nor have these three.
    if (e.text.length > 500) {
      outOf(String(e.token))
      if (starts++ < hangs) await new Promise(() => {})
      return { value: undefined }
    }
    const what = e.text.trim()
    told.push(what)
    if (what === 'keys on') return { value: undefined }
    sent.push(what)
    if (/^(speed|turn|forget|keys)/.test(what)) return { value: undefined }
    const answer = typeof answers === 'function' ? answers(what) : (answers.shift() ?? 'none')
    if (answer !== null) say(`= ${answer}`)
    return { value: undefined } })
  on('process.read', async (_, e) => {
    const out = outOf(String(e.token))
    while (out.lines.length === 0) await new Promise<void>(resolve => { out.wake = resolve })
    const line = out.lines.shift()
    if (line?.startsWith('ERR ')) return { value: { stream: 'stderr' as const, text: line.slice(4) } as never }
    return line === null ? { value: { exit: { code: 1 } } as never } : { value: { stream: 'stdout' as const, text: `${line}\r\n` } }
  })
  on('ui.toast', (_, e) => { toasts.push(e.text); return { value: undefined } as never })
  return { clock, sent, told, toasts, say, opened, ended, written, kept }
}

const COLUMNS = 100
const CELL = 8.4
const LOUD = '50'.repeat(120)
const HELD_UP = 'The microphone is holding up the rest of this reply. It goes on loading once the microphone is off.'

type Key = 'play' | 'back' | 'forward' | 'save' | 'speed' | 'new' | 'size' | 'reload' | 'go'
// Where the buttons of the large player are, in pixels from its left end.
const AT: Record<Key, number> = {
  save: 30, speed: 140, back: 345, play: 420, forward: 495, new: 691, size: 787, reload: 797, go: 691,
}
const ROW_Y = 66

/** Real time: the player reads it off the clock. */
const pass = async (ui: any, ms: number) => {
  await new Promise<void>(resolve => (globalThis as any).setTimeout(resolve, ms))
  await ui.advance(300)
}

/** Whether the round button shows the sign for pause. */
const isPlaying = async (ui: any): Promise<boolean> => {
  const has = (one: any): boolean =>
    one?.props?.display !== 'none' &&
    ((one?.type === 'Svg' && one.props.source.includes('M5.2 3.2v9.6')) || (one?.children ?? []).some(has))

  return has(await ui.drawn({ in: 'bar' }))
}

/** To the second: a moment goes by between a press and its place. */
const near = (what: string) => what.replace(/[\d.]+$/, to => String(Math.round(Number(to))))

const begin = async ($: any) => {
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  const ui = await $.ui.mount(SITE)
  await ui.resize({ columns: COLUMNS, rows: 8, in: 'bar' })
  const point = (type: string, x: number, y: number) =>
    ui.pointer({ type, x: Math.floor(x / CELL), y: Math.floor(y / 20), fine: { x: x / CELL, y: y / 20 }, button: 'left', in: 'bar' })
  const click = async (x: number, y: number) => {
    await point('down', x, y)
    await point('up', x, y)
  }

  return {
    ui, point,
    press: (key: Key) => click(AT[key], key === 'reload' || key === 'go' ? 28 : ROW_Y),
    /** A click on the line, at a share of its length. */
    jump: (share: number) => click(56 + share * (840 - 56 - 16 - 58 - 124 - 92), 28),
    shows: async (text: RegExp) => expect(await ui.find({ type: 'Text', text, in: 'bar' })).toBeDefined(),
    drawn: async () => JSON.stringify(await ui.drawn()),
  }
}

test('play follows the app: start, pause, resume, again', async ($, on) => {
  const { clock, sent, toasts } = setUp(on, what =>
    ({ find: 'reading 1.00 1.00 0', start: 'reading 0.00 0.00 0', pause: 'paused 1.40 1.40 1', resume: 'done 2.00 2.00 3', again: 'none' })[what] ?? 'picture ' + LOUD)
  const { ui, press } = await begin($)
  await press('play')
  await clock.settle()
  await press('play')
  await clock.settle()
  await press('play')
  await clock.settle()
  expect(sent).toEqual(['start', 'pause', 'resume', 'picture 120'])
  await press('play')
  await clock.settle()
  expect(sent[4]).toBe('again')
  expect(toasts.length).toBe(1)
  await ui.unmount()
})

test('back and forward step ten seconds from where the sound is', async ($, on) => {
  const { clock, sent, toasts } = setUp(on, what => (what.startsWith('seek') ? 'paused ' + what.slice(5) + ' 40.00 0' : 'paused 30.00 40.00 0'))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('back')
  await clock.settle()
  await press('back')
  await clock.settle()
  await press('forward')
  await clock.settle()
  expect(sent.map(near)).toEqual(['find', 'seek 20', 'seek 10', 'seek 20'])
  expect(toasts).toEqual([])
  await ui.unmount()
})

test('Ctrl+Shift+Space does what the round button does, once for each press', async ($, on) => {
  let isPaused = false
  const { clock, sent, told, toasts, say } = setUp(on, what => {
    if (what === 'press') isPaused = !isPaused
    return isPaused ? 'paused 30.00 40.00 1' : 'reading 40.00 40.00 0'
  })
  const { ui, shows } = await begin($)
  await clock.advance(100)
  expect(told[0]).toBe('keys on')
  say('!key')
  await clock.settle()
  await shows(/^0:30$/)
  say('!key')
  say('!key')
  await clock.settle()
  expect(sent).toEqual(['find', 'press', 'press', 'press'])
  await shows(/^0:30$/)
  expect(toasts).toEqual([])
  await ui.unmount()
})

test('the shortcuts for back and forward jump 10 seconds, once for each press', async ($, on) => {
  let at = 30
  const { clock, sent, toasts, say } = setUp(on, what => {
    if (what.startsWith('move ')) at += Number(what.slice(5))
    return `paused ${at}.00 60.00 3`
  })
  const { ui, shows } = await begin($)
  await clock.advance(100)
  say('!back')
  await clock.settle()
  await shows(/^0:20$/)
  say('!forward')
  say('!forward')
  await clock.settle()
  await shows(/^0:40$/)
  expect(sent.filter(one => !one.startsWith('picture'))).toEqual(['find', 'move -10', 'move 10', 'move 10'])
  expect(toasts).toEqual([])
  await ui.unmount()
})

test('the shortcut for back says so when there is nothing to go back to', async ($, on) => {
  const { clock, toasts, say } = setUp(on, () => 'idle 0.00 0.00 0')
  const { ui } = await begin($)
  await clock.advance(100)
  say('!back')
  await clock.settle()
  expect(toasts).toEqual(['There is nothing to go back to yet.'])
  await ui.unmount()
})

test('the shortcut says why nothing goes on while the microphone holds it up', async ($, on) => {
  const { clock, toasts, say } = setUp(on, () => 'paused 12.00 12.00 2')
  const { ui } = await begin($)
  await clock.advance(100)
  say('!key')
  await clock.settle()
  expect(toasts).toEqual([HELD_UP])
  await ui.unmount()
})

test('with the player hidden the shortcut is let go, and comes back with it', async ($, on) => {
  const { clock, told } = setUp(on, () => 'idle 0.00 0.00 0', { isHidden: true })
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  const ui = await $.ui.mount(SITE)
  await clock.advance(100)
  expect(told).toEqual(['find'])
  await $.command.run({ command: 'read-aloud', args: 'show' } as never)
  await clock.settle()
  expect(told).toContain('keys on')
  await $.command.run({ command: 'read-aloud', args: 'hide' } as never)
  await clock.settle()
  expect(told[told.length - 1]).toBe('keys off')
  await ui.unmount()
})

test('while paused the rest goes on loading, and the end of a replay is taken in at once', async ($, on) => {
  const { clock, sent, say } = setUp(on, ['paused 9.00 9.00 1', 'paused 9.00 70.00 1', 'replaying 9.00 70.20 1', 'reading 71.00 71.00 0'])
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await clock.advance(1000)
  expect(sent).toEqual(['find', 'find'])
  await shows(/1:10/)
  await shows(/0:09/)
  await press('play')
  await clock.settle()
  say('!')
  await clock.settle()
  expect(sent.slice(2)).toEqual(['resume', 'find'])
  await ui.unmount()
})

test('a click on the line jumps there, and the player moves on by itself', async ($, on) => {
  const { clock, sent } = setUp(on, what => (what === 'find' ? 'done 60.00 60.00 3' : what.startsWith('picture') ? 'picture ' + LOUD : 'replaying 30.40 60.00 3'))
  const { ui, jump, shows } = await begin($)
  await clock.advance(100)
  await jump(0.5)
  await clock.settle()
  expect(sent.slice(0, 2)).toEqual(['find', 'picture 120'])
  expect(Math.abs(Number(sent[2]?.slice(5)) - 30) < 0.5).toBe(true)
  await shows(/^0:30$/)
  await pass(ui, 700)
  await shows(/^0:31$/)
  await ui.unmount()
})

test('a reply the microphone cut off is kept, and says why it waits', async ($, on) => {
  const { clock, sent, toasts } = setUp(on, ['paused 9.00 9.00 2', 'paused 9.00 9.00 2', 'paused 9.00 9.00 5', 'paused 9.00 9.00 5', 'paused 9.00 9.50 5', 'replaying 9.00 10.00 5'])
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  expect(toasts).toEqual([HELD_UP])
  await clock.advance(1000)
  await press('play')
  await clock.settle()
  expect(toasts.length).toBe(2)
  expect(toasts[1]).toMatch(/^The rest is on its way/)
  await clock.advance(1000)
  await press('play')
  await clock.settle()
  expect(toasts.length).toBe(2)
  expect(sent).toEqual(['find', 'resume', 'find', 'resume', 'find', 'resume'])
  await ui.unmount()
})

test('what failed to load is tried again, by its button or by play at the end', async ($, on) => {
  const { clock, sent } = setUp(on, what => (what === 'retry' && sent.length < 4 ? 'paused 9.00 9.00 4' : what === 'retry' ? 'paused 9.00 9.00 5' : 'paused 9.00 9.00 4'))
  const { ui, press, point, shows } = await begin($)
  await clock.advance(100)
  await shows(/^Try again$/)
  await press('play')
  await clock.settle()
  expect(sent).toEqual(['find', 'retry'])
  await point('down', 533, 28)
  await point('up', 533, 28)
  await clock.settle()
  expect(sent).toEqual(['find', 'retry', 'retry'])
  await ui.unmount()
})

test('a reply started in the conversation is followed at once, the player never touched', async ($, on) => {
  const { clock, sent, say } = setUp(on, ['idle 0.00 0.00', 'reading 5.10 5.10', 'reading 6.10 6.10'])
  const { ui, shows } = await begin($)
  await clock.advance(5000)
  expect(sent).toEqual(['find'])
  await shows(/^0:00$/)
  say('!')
  await clock.settle()
  expect(sent).toEqual(['find', 'find'])
  await shows(/^0:05$/)
  await ui.unmount()
})

test('it moves on by itself, with no redraw from here', async ($, on) => {
  const { clock, written } = setUp(on, ['reading 1.00 1.00 0', 'reading 2.00 2.00 0', 'reading 3.10 3.10 0', 'reading 4.00 4.00 0', 'done 4.50 4.50 3', 'picture ' + LOUD])
  const { ui } = await begin($)
  await clock.advance(100)
  const before = written.length
  await clock.advance(3000)
  expect(written.length).toBe(before)
  await clock.advance(1000)
  await clock.settle()
  expect(written.length).toBe(before + 2)
  await ui.unmount()
})

test('the speed button goes through the speeds and tells the helper', async ($, on) => {
  const { clock, sent, toasts } = setUp(on, what => (what === 'find' ? 'done 60.00 60.00 3' : what === 'again' ? 'replaying 2.40 60.00 3' : 'picture ' + LOUD))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await press('speed')
  await press('speed')
  await clock.settle()
  expect(sent).toEqual(['find', 'picture 120', 'speed 1.25', 'speed 1.5'])
  await shows(/1\.5×/)
  expect(toasts).toEqual([])
  await press('play')
  await clock.settle()
  await pass(ui, 500)
  await shows(/^0:03$/)
  await ui.unmount()
})

test('the sound can be saved once all of it is loaded', async ($, on) => {
  let isWhole = false
  const { clock, sent, toasts } = setUp(on, what =>
    (what === 'find' ? (isWhole ? 'done 20.00 20.00 3' : 'paused 5.00 9.00 1') : what === 'save' ? 'saved Read aloud 1.wav' : 'picture ' + LOUD))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('save')
  await clock.settle()
  expect(toasts).toEqual(['You can save it once all of it is loaded.'])
  isWhole = true
  await clock.advance(1000)
  await press('save')
  await clock.settle()
  expect(sent.includes('save')).toBe(true)
  expect(toasts[1]).toBe('Saved in your Downloads folder: Read aloud 1.wav')
  await ui.unmount()
})

test('a whole reply is loaded again, once, and its place stays', async ($, on) => {
  let isAgain = false
  const { clock, sent, toasts, say } = setUp(on, what => {
    if (what === 'reload') isAgain = true
    return what.startsWith('picture') ? 'picture ' + LOUD : `paused 5.00 20.00 ${isAgain ? 5 : 3}`
  })
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await press('reload')
  await clock.settle()
  await press('reload')
  await clock.settle()
  expect(sent.filter(one => one === 'reload').length).toBe(1)
  expect(toasts).toEqual(['It is being loaded again already.'])
  await shows(/^0:05$/)
  // The helper tells that nothing came of it.
  isAgain = false
  say('!kept')
  await clock.settle()
  expect(toasts[1]).toBe('It could not be loaded again. The sound from before is still here.')
  await clock.advance(1000)
  await press('reload')
  await clock.settle()
  expect(sent.filter(one => one === 'reload').length).toBe(2)
  await ui.unmount()
})

test('Reload says why it does nothing', async ($, on) => {
  let answer = 'idle 0.00 0.00 0'
  const { clock, sent, toasts } = setUp(on, what => (what === 'reload' ? 'none 9.00 9.00 3' : what.startsWith('picture') ? 'picture ' + LOUD : answer))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('reload')
  await clock.settle()
  expect(toasts).toEqual(['There is nothing to load again yet.'])
  answer = 'reading 9.00 9.00 0'
  await clock.advance(15000)
  await press('reload')
  await clock.settle()
  expect(toasts[1]).toBe('Not all of it is loaded yet. You can reload it once it is.')
  expect(sent.includes('reload')).toBe(false)
  answer = 'done 9.00 9.00 3'
  await clock.advance(1000)
  await press('reload')
  await clock.settle()
  expect(sent.includes('reload')).toBe(true)
  expect(toasts[2]).toBe('This reply is not in the page right now. Scroll to it, then press Reload again.')
  await ui.unmount()
})

test('Reload is grey while the app itself is paused, and typing it says why', async ($, on) => {
  const NOT_YET = 'Not all of it is loaded yet. You can reload it once it is.'
  let answer = 'paused 9.00 9.00 6'
  const { clock, sent, toasts } = setUp(on, () => answer)
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('reload')
  await clock.settle()
  expect(toasts).toEqual([NOT_YET])
  expect(sent.includes('reload')).toBe(false)
  const typed: any = await $.command.run({ command: 'read-aloud', args: 'reload' } as never)
  expect(typed.text).toBe(NOT_YET)
  // Over, but not whole, and paused in its replay: that one can be loaded again.
  answer = 'paused 5.00 9.00 0'
  await clock.advance(15000)
  await press('reload')
  await clock.settle()
  expect(sent.filter(one => one === 'reload').length).toBe(2)
  expect(toasts.length).toBe(1)
  await ui.unmount()
})

test('/read-aloud reload loads it again too', async ($, on) => {
  const { clock, sent } = setUp(on, what => (what.startsWith('picture') ? 'picture ' + LOUD : `done 9.00 9.00 ${what === 'reload' ? 5 : 3}`))
  const { ui } = await begin($)
  await clock.advance(100)
  await $.command.run({ command: 'read-aloud', args: 'reload' } as never)
  await clock.settle()
  expect(sent.includes('reload')).toBe(true)
  await ui.unmount()
})

test('a newer reply waits for its button, the old one is kept', async ($, on) => {
  let other = ''
  const { clock, sent, toasts } = setUp(on, what => (what === 'newest' ? 'reading 0.00 0.00 0' : 'paused 5.00 9.00 0' + other))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('new')
  await clock.settle()
  expect(toasts).toEqual(['There is no new reply yet.'])
  other = ' new'
  await clock.advance(15000)
  await press('play')
  await clock.settle()
  await press('new')
  await clock.settle()
  expect(sent).toEqual(['find', 'find', 'resume', 'newest'])
  other = ' other'
  await clock.advance(1000)
  await press('new')
  await clock.settle()
  expect(sent.slice(4)).toEqual(['find', 'newest'])
  await ui.unmount()
})

test('the chosen size is kept', async ($, on) => {
  const { clock, kept } = setUp(on, () => 'idle 0.00 0.00 0', { size: 'small' })
  const { ui, point, drawn } = await begin($)
  await clock.advance(100)
  expect(await drawn()).toContain('"size":"small"')
  await point('down', 787, 63)
  await point('up', 787, 63)
  await clock.settle()
  expect(await drawn()).toContain('"size":"minimum"')
  expect(kept.size).toBe('minimum')
  await ui.unmount()
})

test('Speed held and pulled: down is slower, up is faster, and it stops at both ends', async ($, on) => {
  const { clock, sent, toasts, kept } = setUp(on, () => 'paused 30.00 40.00 0', { speed: 1.5 })
  const { ui, point, shows } = await begin($)
  await clock.advance(100)
  const speeds = () => sent.splice(0).filter(what => what.startsWith('speed'))
  speeds()
  const pull = async (...ways: number[]) => {
    await point('down', AT.speed, ROW_Y)
    for (const way of ways) await point('move', AT.speed, ROW_Y + way)
    await point('up', AT.speed, ROW_Y + (ways.at(-1) ?? 0))
    await clock.settle()
  }
  await pull(5, 10)
  expect(speeds()).toEqual(['speed 1.25'])
  await shows(/1\.25×/)
  await pull(-10, -28)
  expect(speeds()).toEqual(['speed 1.5', 'speed 1.75'])
  // Far over the end, and one step back counts at once.
  await pull(300, 280)
  expect(speeds()).toEqual(['speed 0.75', 'speed 1'])
  await pull(-300)
  expect(speeds()).toEqual(['speed 2'])
  // At the end already: let go on the button it is no click, which would lead to the slowest.
  await pull(-10)
  expect(speeds()).toEqual([])
  expect(kept.speed).toBe(2)
  // A hand that trembles still clicks.
  await pull(3)
  expect(speeds()).toEqual(['speed 0.75'])
  expect(toasts).toEqual([])
  await ui.unmount()
})

test('Speed held and pulled sideways: left is slower, right is faster, also mixed with up and down', async ($, on) => {
  const { clock, sent } = setUp(on, () => 'paused 30.00 40.00 0', { speed: 1.5 })
  const { ui, point } = await begin($)
  await clock.advance(100)
  const pull = async (...ways: [number, number][]) => {
    sent.length = 0
    await point('down', AT.speed, ROW_Y)
    for (const [x, y] of ways) await point('move', AT.speed + x, ROW_Y + y)
    const [x, y] = ways.at(-1) ?? [0, 0]
    await point('up', AT.speed + x, ROW_Y + y)
    await clock.settle()
    return sent.filter(what => what.startsWith('speed'))
  }
  expect(await pull([-5, 0], [-10, 0], [-28, 0])).toEqual(['speed 1.25', 'speed 1'])
  expect(await pull([10, 0], [28, 0])).toEqual(['speed 1.25', 'speed 1.5'])
  // A hand does not go quite straight: the way it goes further counts.
  expect(await pull([-10, -6], [-28, -12])).toEqual(['speed 1.25', 'speed 1'])
  expect(await pull([-6, -10], [-12, -28])).toEqual(['speed 1.25', 'speed 1.5'])
  // Round a corner: right, then on upwards.
  expect(await pull([10, 0], [10, -18])).toEqual(['speed 1.75', 'speed 2'])
  expect(await pull([300, 0], [280, 0])).toEqual(['speed 1.75'])
  await ui.unmount()
})

test('a pull to a higher speed while the app reads says once why it waits', async ($, on) => {
  const { clock, toasts } = setUp(on, () => 'reading 30.00 30.00 0')
  const { ui, point } = await begin($)
  await clock.advance(100)
  await point('down', AT.speed, ROW_Y)
  for (const way of [-10, -28, -46]) await point('move', AT.speed, ROW_Y + way)
  await point('up', AT.speed, ROW_Y - 46)
  await clock.settle()
  expect(toasts.length).toBe(1)
  await ui.unmount()
})

test('a player that was drawn anew does no old press again', async ($, on) => {
  const { clock, sent } = setUp(on, () => 'paused 30.00 40.00 0')
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('speed')
  await press('speed')
  await ui.unmount()
  const again = await $.ui.mount(SITE)
  await again.resize({ columns: COLUMNS, rows: 8, in: 'bar' })
  await clock.settle()
  expect(sent.filter(what => what.startsWith('speed')).length).toBe(2)
  for (const type of ['down', 'up'] as const) await again.pointer({ type, x: 50, y: 4, fine: { x: 50, y: ROW_Y / 20 }, button: 'left', in: 'bar' })
  await clock.settle()
  expect(sent.filter(what => what === 'resume').length).toBe(1)
  await again.unmount()
})

test('quick steps add up, and only the last place is gone to', async ($, on) => {
  const { clock, sent, say } = setUp(on, what => (what === 'find' ? 'replaying 60.00 90.00 0' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('back')
  await clock.settle()
  await press('back')
  await press('back')
  await clock.settle()
  expect(sent.map(near)).toEqual(['find', 'seek 50'])
  say('= replaying 50.00 90.00 0')
  await clock.settle()
  expect(sent.map(near)).toEqual(['find', 'seek 50', 'seek 30'])
  say('= replaying 30.00 90.00 0')
  await clock.settle()
  await ui.unmount()
})

test('of quick presses of play the last one counts, and none is lost', async ($, on) => {
  const { clock, sent, say } = setUp(on, what => (what === 'find' ? 'replaying 5.00 50.00 0' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  expect(sent).toEqual(['find', 'pause'])
  for (let i = 0; i < 3; i++) await press('play')
  say('= paused 5.00 50.00 0')
  await clock.settle()
  expect(sent).toEqual(['find', 'pause', 'resume'])
  say('= replaying 5.00 50.00 0')
  await clock.settle()
  expect(sent.length).toBe(3)
  await ui.unmount()
})

test('a change during a press is looked at afterwards', async ($, on) => {
  const { clock, sent, say } = setUp(on, what => (what === 'find' ? 'paused 10.00 60.00 0' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  say('!')
  await clock.settle()
  expect(sent).toEqual(['find', 'resume'])
  say('= replaying 10.00 60.00 0')
  await clock.settle()
  expect(sent).toEqual(['find', 'resume', 'find'])
  await ui.unmount()
})

test('nothing is drawn again at rest', async ($, on) => {
  const { clock, written } = setUp(on, what => (what === 'find' ? 'done 60.00 60.00 3' : 'picture ' + LOUD))
  const { ui } = await begin($)
  await clock.advance(100)
  const before = written.length
  for (let i = 0; i < 20; i++) await clock.advance(15000)
  expect(written.length).toBe(before)
  await ui.unmount()
})

test('after failures it still looks, now and then', async ($, on) => {
  let looks = 0
  const { clock, sent } = setUp(on, () => (++looks < 2 ? 'paused 9.00 20.00 1' : 'error the device went away'))
  const { ui } = await begin($)
  await clock.advance(100)
  for (let i = 0; i < 10; i++) await clock.advance(1000)
  const early = sent.length
  expect(early < 6).toBe(true)
  for (let i = 0; i < 4; i++) await clock.advance(60_000)
  expect(sent.length > early + 2).toBe(true)
  await ui.unmount()
})

test('a helper that does not answer is replaced', async ($, on) => {
  let isDeaf = false
  const { clock, toasts, opened, ended } = setUp(on, () => (isDeaf && opened.length === 1 ? null : 'paused 6.00 60.00 0'))
  const { ui, press } = await begin($)
  await clock.advance(100)
  isDeaf = true
  await press('play')
  await clock.settle()
  await clock.advance(20_000)
  await clock.settle()
  expect(toasts.length).toBe(1)
  expect(ended.length).toBe(1)
  await press('play')
  await clock.settle()
  expect(toasts.length).toBe(1)
  expect(opened.length).toBe(2)
  await ui.unmount()
})

test('a hidden player looks once, to turn up an app left turned down', async ($, on) => {
  const { clock, opened, sent } = setUp(on, () => 'none 0.00 0.00 0', { isHidden: true })
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  const ui = await $.ui.mount(SITE)
  for (let i = 0; i < 4; i++) await clock.advance(30_000)
  expect(opened.length).toBe(1)
  expect(sent).toEqual(['find'])
  await ui.unmount()
})

test('/clear lets the old reply go; an exit lets the helper turn the app up', async ($, on) => {
  let isCleared = false
  const { clock, sent, ended } = setUp(on, what => (isCleared ? 'none 0.00 0.00 0' : what === 'find' ? 'done 45.00 45.00 3' : 'picture ' + LOUD))
  const { ui, shows } = await begin($)
  await clock.advance(100)
  await shows(/^0:45$/)
  isCleared = true
  await $.session.end({ reason: 'clear', sessionId: 'a', resume: { id: 'a' } } as never)
  await clock.settle()
  expect(sent).toEqual(['find', 'picture 120', 'forget', 'find'])
  expect(await ui.find({ type: 'Text', text: /^0:45$/, in: 'bar' })).toBeUndefined()
  const end = $.session.end({ reason: 'prompt_input_exit', sessionId: 'b', resume: { id: 'b' } } as never)
  await clock.settle()
  await clock.advance(1000)
  await end
  expect(ended.length).toBe(1)
  await ui.unmount()
})

test('a helper given up on is not listened to any more, however late it answers', async ($, on) => {
  const { clock, say, opened, sent } = setUp(on, what => (what === 'find' ? 'paused 6.00 60.00 0' : null))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  await clock.advance(20_000)
  await clock.settle()
  await press('play')
  await clock.settle()
  expect(opened.length).toBe(2)
  say('= paused 33.00 60.00 0', 1)
  say('!key', 1)
  await clock.settle()
  say('= replaying 44.00 60.00 0')
  await clock.settle()
  await shows(/^0:44$/)
  expect(sent.includes('press')).toBe(false)
  await ui.unmount()
})

test('with the helper its recording is gone, and the player says so', async ($, on) => {
  const { clock, say, opened, toasts } = setUp(on, what =>
    (opened.length > 1 ? 'none 0.00 0.00 0' : what === 'find' ? 'done 45.00 45.00 3' : 'picture ' + LOUD))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await shows(/^0:45$/)
  say(null)
  await clock.settle()
  await clock.advance(15_000)
  await clock.settle()
  expect(opened.length).toBe(2)
  expect(await ui.find({ type: 'Text', text: /^0:45$/, in: 'bar' })).toBeUndefined()
  await press('save')
  await clock.settle()
  expect(toasts).toEqual(['You can save it once all of it is loaded.'])
  await ui.unmount()
})

test('a player drawn anew goes on where the sound is', async ($, on) => {
  const { clock } = setUp(on, () => 'replaying 10.70 60.00 0')
  const { ui } = await begin($)
  await clock.advance(100)
  await pass(ui, 500)
  await ui.unmount()
  const again = await $.ui.mount(SITE)
  await again.resize({ columns: COLUMNS, rows: 8, in: 'bar' })
  expect(await again.find({ type: 'Text', text: /^0:11$/, in: 'bar' })).toBeDefined()
  await again.unmount()
})

test('a new speed does not take the time back to the last look', async ($, on) => {
  const { clock } = setUp(on, () => 'replaying 10.00 60.00 0', { speed: 2 })
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await clock.advance(900)
  await shows(/^0:10$/)
  await press('speed')
  await clock.settle()
  await shows(/^0:11$/)
  await ui.unmount()
})

test('a press that leads to nothing is taken back, also as the picture of the sound comes in', async ($, on) => {
  const { clock, sent, say } = setUp(on, what => (what === 'find' ? 'done 60.00 60.00 3' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  say('= picture ' + LOUD)
  await clock.settle()
  expect(sent).toEqual(['find', 'picture 120', 'again'])
  say('= none 60.00 60.00 3')
  await clock.settle()
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('two players of one session: each hears what became of its press', async ($, on) => {
  const { clock, say } = setUp(on, what => (what === 'find' ? 'paused 5.70 60.00 0' : null))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  const other = await $.ui.mount({ ...SITE, requestId: 'other' } as typeof SITE)
  await other.resize({ columns: COLUMNS, rows: 8, in: 'bar' })
  await press('play')
  await clock.settle()
  for (const type of ['down', 'up'] as const) await other.pointer({ type, x: 50, y: 3, fine: { x: 50, y: ROW_Y / 20 }, button: 'left', in: 'bar' })
  await clock.settle()
  say('= paused 5.70 60.00 0')
  await clock.settle()
  say('= paused 5.70 60.00 0')
  await clock.settle()
  await pass(ui, 500)
  await shows(/^0:05$/)
  await other.unmount()
  await ui.unmount()
})

test('/clear takes back what a press was to lead to', async ($, on) => {
  let isCleared = false
  const { clock, say } = setUp(on, what => (what === 'find' ? (isCleared ? 'none 0.00 0.00 0' : 'paused 5.00 60.00 0') : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  expect(await isPlaying(ui)).toBe(true)
  isCleared = true
  await $.session.end({ reason: 'clear', sessionId: 'a', resume: { id: 'a' } } as never)
  say('= replaying 5.00 60.00 0')
  await clock.settle()
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('while the app gets its sound ready the time stands at nothing', async ($, on) => {
  const { clock, written } = setUp(on, what => (what === 'find' && ready ? 'reading 1.00 1.00 0' : 'reading 0.00 0.00 0'))
  let ready = false
  const { ui, shows } = await begin($)
  await clock.advance(100)
  await pass(ui, 1300)
  expect(await ui.find({ type: 'Text', text: /^0:01$/, in: 'bar' })).toBeUndefined()
  const before = written.length
  await clock.advance(3000)
  expect(written.length).toBe(before)
  ready = true
  await clock.advance(1000)
  await shows(/^0:01$/)
  await ui.unmount()
})

test('Back right after Pause stays paused', async ($, on) => {
  const { clock } = setUp(on, what => (what === 'find' ? 'replaying 30.00 60.00 0' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  expect(await isPlaying(ui)).toBe(true)
  await press('play')
  await press('back')
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('forward to the newest sound goes on playing', async ($, on) => {
  const { clock, sent } = setUp(on, what => (what === 'find' ? 'replaying 55.00 60.00 1' : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('forward')
  await clock.settle()
  expect(sent.length).toBe(2)
  expect(await isPlaying(ui)).toBe(true)
  await ui.unmount()
})

test('play right after a jump to the end plays a whole reply again', async ($, on) => {
  const { clock, sent, say } = setUp(on, what => (what === 'find' ? 'replaying 55.00 60.00 3' : what.startsWith('picture') ? 'picture ' + LOUD : null))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await clock.settle()
  await press('forward')
  await press('play')
  await clock.settle()
  say('= done 60.00 60.00 3')
  await clock.settle()
  expect(sent[sent.length - 1]).toBe('again')
  say('= replaying 0.00 60.00 3')
  await clock.settle()
  await ui.unmount()
})

test('Pause before a new reply has begun does not show the old one again', async ($, on) => {
  const { clock } = setUp(on, what => (what === 'find' ? 'done 45.00 45.00 3 new' : what.startsWith('picture') ? 'picture ' + LOUD : null))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await shows(/^0:45$/)
  await press('new')
  await press('play')
  await ui.advance(300)
  expect(await ui.find({ type: 'Text', text: /^0:45$/, in: 'bar' })).toBeUndefined()
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('a new reply out of the page is not taken for no reply at all', async ($, on) => {
  const { clock } = setUp(on, what => (what === 'find' ? 'done 45.00 45.00 3 new' : what === 'new' ? 'none 45.00 45.00 3' : 'picture ' + LOUD))
  await begin($)
  await clock.advance(1100)
  const answer = await $.command.run({ command: 'read-aloud', args: 'new' } as never)
  expect(JSON.stringify(answer)).toContain('too far away')
})

test("a speed chosen in another conversation's player shows in this one, and is not told again", async ($, on) => {
  const { clock, sent, say } = setUp(on, () => 'paused 10.00 60.00 0')
  const { ui, shows } = await begin($)
  await clock.advance(100)
  say('!speed 1.5')
  await clock.settle()
  await shows(/1\.5×/)
  say('!speed 7')
  await clock.settle()
  await shows(/1\.5×/)
  expect(sent.filter(what => what.startsWith('speed'))).toEqual([])
  await ui.unmount()
})

test('a press that cannot reach the reply says why', async ($, on) => {
  let why = 'far'
  const { clock, toasts } = setUp(on, what => (what === 'pause' ? `none 9.00 9.00 0 ${why}` : 'reading 9.00 9.00 0'))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  expect(toasts[0]).toBe('The player could not get to the button under this reply. Scroll to the reply, then press again.')
  why = 'elsewhere'
  await clock.advance(1000)
  await press('play')
  await clock.settle()
  expect(toasts[1]).toBe('This reply is in another conversation. Right now it can only be stopped or started there: press Go to reply, then press again.')
  await ui.unmount()
})

/** Whether "Go to reply" has the orange edge. */
const isLit = async (ui: any): Promise<boolean> => {
  const has = (one: any): any => (one?.props?.borderStyle && JSON.stringify(one.children ?? '').includes('Go to reply') ? one : (one?.children ?? []).map(has).find(Boolean))

  return has(await ui.drawn({ in: 'bar' }))?.props.borderColor === '#d97757'
}

test('Go to reply opens the conversation of the reply, and is lit only while another one is open', async ($, on) => {
  let isAway = false
  const { clock, sent, toasts } = setUp(on, what => (what === 'goto' ? 'went' : `reading 9.00 9.00 0${isAway ? ' away' : ''}`))
  const { ui, press } = await begin($)
  await clock.advance(100)
  expect(await isLit(ui)).toBe(false)
  await press('go')
  await clock.settle()
  expect(sent).not.toContain('goto')
  expect(toasts).toEqual(['This reply is in the conversation you have open.'])
  isAway = true
  await clock.advance(1100)
  expect(await isLit(ui)).toBe(true)
  await press('go')
  await press('go')
  await clock.settle()
  expect(sent.filter(what => what === 'goto').length).toBe(1)
  isAway = false
  await clock.advance(1100)
  expect(await isLit(ui)).toBe(false)
  await clock.advance(8000)
  expect(toasts.length).toBe(1)
  await ui.unmount()
})

test('Go to reply says so where the conversation did not open', async ($, on) => {
  let answer = 'went'
  const { clock, toasts } = setUp(on, what => (what === 'goto' ? answer : 'reading 9.00 9.00 0 new away'))
  const { ui, press } = await begin($)
  await clock.advance(100)
  expect(await isLit(ui)).toBe(true)
  await press('go')
  for (let i = 0; i < 12; i++) await clock.advance(500)
  const words = 'The conversation could not be opened. It may have been archived or deleted, or the app does not allow such links.'
  expect(toasts).toEqual([words])
  answer = 'nowhere'
  await press('go')
  await clock.settle()
  expect(toasts).toEqual([words, words])
  await ui.unmount()
})

test('Go to reply is lit also where the open conversation has no speaker button', async ($, on) => {
  let isAway = false
  const { clock, say } = setUp(on, what => (what.startsWith('picture') ? 'picture ' + LOUD : isAway ? 'none 9.00 9.00 3 away' : 'done 9.00 9.00 3'))
  const { ui, shows } = await begin($)
  await clock.advance(100)
  expect(await isLit(ui)).toBe(false)
  isAway = true
  say('!')
  await clock.settle()
  expect(await isLit(ui)).toBe(true)
  await shows(/^0:09$/)
  isAway = false
  say('!')
  await clock.settle()
  expect(await isLit(ui)).toBe(false)
  await ui.unmount()
})

test('/read-aloud go, with no reply there', async ($, on) => {
  const { clock, sent } = setUp(on, () => 'idle 0.00 0.00 0')
  await begin($)
  await clock.advance(100)
  expect(JSON.stringify(await $.command.run({ command: 'read-aloud', args: 'go' } as never))).toContain('There is no reply to go to yet.')
  expect(sent).not.toContain('goto')
})

test('as Claude finishes a turn the helper is told, and is asked twice whether a new reply is there', async ($, on) => {
  let isNew = false
  const { clock, sent } = setUp(on, what => (what.startsWith('picture') ? 'picture ' + LOUD : 'done 9.00 9.00 3' + (isNew ? ' new' : '')))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await ui.redraw({ ...SITE.props, isWorking: true })
  sent.length = 0
  await clock.advance(5000)
  expect(sent).toEqual([])
  await ui.redraw({ ...SITE.props, isWorking: false })
  await clock.settle()
  expect(sent).toEqual(['turn'])
  await clock.advance(1000)
  expect(sent).toEqual(['turn', 'find'])
  isNew = true
  await clock.advance(3000)
  expect(sent).toEqual(['turn', 'find', 'find'])
  await press('new')
  await clock.settle()
  expect(sent.at(-1)).toBe('newest')
  await ui.unmount()
})

test('a new helper is told the chosen speed before it is asked anything', async ($, on) => {
  const { clock, say, told, opened } = setUp(on, () => 'paused 5.00 60.00 0', { speed: 1.5 })
  const { ui } = await begin($)
  await clock.advance(100)
  expect(told.slice(0, 3)).toEqual(['speed 1.5', 'keys on', 'find'])
  told.length = 0
  say(null)
  await clock.settle()
  await clock.advance(15_000)
  expect(opened.length).toBe(2)
  expect(told.slice(0, 3)).toEqual(['speed 1.5', 'keys on', 'find'])
  await ui.unmount()
})

test('a reply whose button stays out of the page for a minute is not shown as playing for ever', async ($, on) => {
  let isGone = false
  const { clock } = setUp(on, () => (isGone ? 'none 5.00 9.00 0' : 'reading 9.00 9.00 0'))
  const { ui } = await begin($)
  await clock.advance(100)
  isGone = true
  for (let i = 0; i < 58; i++) await clock.advance(1000)
  expect(await isPlaying(ui)).toBe(true)
  for (let i = 0; i < 3; i++) await clock.advance(1000)
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('a conversation taken up again begins without the reply of the one before', async ($, on) => {
  let isGone = false
  const { clock, sent } = setUp(on, what => (isGone ? 'none 0.00 0.00 0' : 'paused 45.00 45.00 0'))
  const { ui, shows } = await begin($)
  await clock.advance(100)
  await shows(/^0:45$/)
  isGone = true
  await $.session.end({ reason: 'resume', sessionId: 'a', resume: { id: 'a' } } as never)
  await clock.settle()
  expect(sent).toContain('forget')
  expect(await ui.find({ type: 'Text', text: /^0:45$/, in: 'bar' })).toBeUndefined()
  await ui.unmount()
})

test('a report from before a press takes nothing back', async ($, on) => {
  const { clock, say } = setUp(on, what => (what === 'find' ? 'paused 5.00 60.00 0' : null))
  const { ui, press, shows } = await begin($)
  await clock.advance(100)
  await press('play')
  await clock.settle()
  expect(await isPlaying(ui)).toBe(true)
  // Another player's speed: it is drawn anew before the press is answered.
  say('!speed 1.5')
  await clock.settle()
  await shows(/1\.5×/)
  expect(await isPlaying(ui)).toBe(true)
  say('= none 5.00 60.00 0')
  await clock.settle()
  expect(await isPlaying(ui)).toBe(false)
  await ui.unmount()
})

test('a helper whose start hangs is given up too, and a new one started', async ($, on) => {
  const { clock, toasts, opened, ended, sent } = setUp(on, () => 'paused 6.00 60.00 0', {}, 1)
  const { ui, press } = await begin($)
  await clock.advance(100)
  await clock.advance(20_000)
  await clock.settle()
  expect(ended.length).toBe(1)
  await clock.advance(15_000)
  expect(opened.length).toBe(2)
  expect(sent.includes('find')).toBe(true)
  await press('play')
  await clock.settle()
  expect(toasts).toEqual([])
  await ui.unmount()
})

test('a helper shown again after its end listens for the shortcuts at once', async ($, on) => {
  const { clock, say, opened, told } = setUp(on, () => 'idle 0.00 0.00 0')
  const { ui } = await begin($)
  await clock.advance(100)
  await $.command.run({ command: 'read-aloud', args: 'hide' } as never)
  say(null)
  await clock.settle()
  told.length = 0
  await $.command.run({ command: 'read-aloud', args: 'show' } as never)
  await clock.settle()
  expect(opened.length).toBe(2)
  expect(told[0]).toBe('keys on')
  await ui.unmount()
})

test('a helper that cannot start: the player says the reason, not the end of the error', async ($, on) => {
  const { clock, toasts, say } = setUp(on, () => null)
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('play')
  const reason = 'Cannot invoke method. Method invocation is supported only on core types in this language mode.'
  for (let i = 0; i < 2; i++) {
    say(`ERR ${reason}\r\nAt line:1 char:68\r\n+ ${'... the line itself '.repeat(20)}\r\n+ ~~~~~`)
    say(null)
    await clock.settle()
  }
  expect(toasts[0]).toBe('Read aloud could not be controlled: ' + reason)
  await ui.unmount()
})

test('what a helper complained of before is not given as the reason of its end', async ($, on) => {
  let isDeaf = false
  const { clock, toasts, say } = setUp(on, () => (isDeaf ? null : 'paused 6.00 60.00 0'))
  const { ui, press } = await begin($)
  await clock.advance(100)
  say('ERR An old complaint of no harm.')
  await clock.settle()
  await clock.advance(15_000)
  isDeaf = true
  await press('play')
  await clock.settle()
  say('ERR The real reason.\r\nAt line:1 char:1')
  say(null)
  await clock.settle()
  expect(toasts).toEqual(['Read aloud could not be controlled: The real reason.'])
  await ui.unmount()
})

test('a reload typed while the microphone holds up the first loading says so', async ($, on) => {
  let answer = 'paused 5.00 9.00 2'
  const { clock } = setUp(on, what => (what.startsWith('picture') ? 'picture ' + LOUD : what === 'reload' ? 'paused 5.00 9.00 2' : answer))
  const { ui } = await begin($)
  await clock.advance(100)
  const typed: any = await $.command.run({ command: 'read-aloud', args: 'reload' } as never)
  expect(typed.text).toBe(HELD_UP)
  // A whole one is loaded again, once the microphone is off.
  answer = 'done 9.00 9.00 3'
  await clock.advance(1000)
  const again: any = await $.command.run({ command: 'read-aloud', args: 'reload' } as never)
  expect(again.text).toBe('Loading it again.')
  await ui.unmount()
})

test('Save says it plainly where the sound went with its conversation, and where a part may be missing', async ($, on) => {
  let find = 'done 20.00 20.00 3'
  const { clock, toasts } = setUp(on, what => (what === 'find' ? find : what === 'save' ? 'none 0.00 0.00 0' : 'picture ' + LOUD))
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('save')
  await clock.settle()
  expect(toasts).toEqual(['The sound is gone: the conversation that kept it was closed.'])
  find = 'idle 5.00 9.00 0'
  await clock.advance(15_000)
  await press('save')
  await clock.settle()
  expect(toasts[1]).toBe('A part of it may be missing. Press Reload: once all of it is loaded you can save it.')
  await ui.unmount()
})

for (const [what, answer] of [['read on', 'reading 1800.00 1800.00 0'], ['loaded on', 'paused 900.00 1800.00 1']] as const) {
  test(`a reply longer than the recording can hold, ${what}: the time stands, and nothing is drawn again`, async ($, on) => {
    const { clock, written } = setUp(on, () => answer)
    const { ui, shows } = await begin($)
    await clock.advance(100)
    const before = written.length
    await pass(ui, 1300)
    await shows(/^30:00$/)
    await clock.advance(5000)
    expect(written.length).toBe(before)
    await ui.unmount()
  })
}

test('forward at the end says why it does nothing, pressed, typed and by the shortcut', async ($, on) => {
  const { clock, sent, toasts, say } = setUp(on, () => 'done 60.00 60.00 0')
  const { ui, press } = await begin($)
  await clock.advance(100)
  await press('forward')
  await clock.settle()
  const words = 'You are at the end of what is loaded.'
  expect(toasts).toEqual([words])
  expect(sent).toEqual(['find'])
  say('!forward')
  await clock.settle()
  expect(toasts).toEqual([words, words])
  const typed: any = await $.command.run({ command: 'read-aloud', args: 'forward' } as never)
  expect(typed.text).toBe(words)
  await ui.unmount()
})

for (const from of ['replaying', 'paused']) {
  test(`play right after a jump to the end plays a reply again that is over but not whole, ${from}`, async ($, on) => {
    const { clock, sent, say } = setUp(on, what => (what === 'find' ? `${from} 55.00 60.00 0` : null))
    const { ui, press } = await begin($)
    await clock.advance(100)
    await press('forward')
    await press('play')
    await clock.settle()
    say('= done 60.00 60.00 0')
    await clock.settle()
    expect(sent.map(near)).toEqual(['find', 'seek 60', 'again'])
    say('= replaying 0.00 60.00 0')
    await clock.settle()
    await ui.unmount()
  })
}

test('/read-aloud says in plain words how things stand', async ($, on) => {
  let answer = 'reading 5.00 5.00 0'
  const { clock } = setUp(on, () => answer)
  const { ui } = await begin($)
  await clock.advance(100)
  const typed = async () => ((await $.command.run({ command: 'read-aloud', args: '' } as never)) as any).text
  expect(await typed()).toBe('The reply is being read.')
  answer = 'paused 5.00 9.00 1'
  expect(await typed()).toBe('The reply is paused.')
  answer = 'idle 0.00 0.00 0'
  expect(await typed()).toBe('Nothing is being read.')
  await ui.unmount()
})
