// Somebody works in another program, and clicks straight on the microphone of the app: the
// click waits until the reading is paused (86). Where a window of another program lies over
// the microphone, the click is that one's, and nothing happens here.
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { is, end, keep, limit, ROOM } from '../lib/say.mjs'; import { APP, open, pageOf, wait } from './open.mjs'
limit(60)
// At a place of its own: the windows of tests beside this one would lie over it.
const env = { ...process.env, READ_ALOUD_LEFT: String(-22000 - (process.pid >> 2) % 20 * 500) }
const d = await open(['msg_Z', 'msg_A'], { isReal: true, page: pageOf(['msg_Z', 'msg_A'], env) }), { now } = d
const at = (x, y) => d.lab(`[Mouse]::DX = ${x}; [Mouse]::DY = ${y}`), whose = () => d.lab('[Mouse]::Whose()')
const guarded = () => d.lab('[string][Mic]::IsGuarded').then(l => /true/i.test(l))
const live = async () => { await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(1.5) }
await at(0, -400); await live()
d.title('another program is in front; the pointer comes to the microphone')
is('far from it nothing asks before a click', !await guarded()); await at(0, 0); is('(another program is in front)', await whose() === "the app's, not in front", await whose())
{ const n = d.page.said.length, old = now.total; is('on it Windows asks us before a click', await d.until(guarded, 1)); await wait(1200); await d.look(); is('without a click nothing happens', !d.clicks(n).length && now.state === 'reading' && now.total > old + 0.9, [d.clicks(n), now.words])
  is('the app is paused before the click arrives', await d.mic(), d.clicks(n)); await wait(900); await d.look(); is('it waits at its place', now.state === 'paused' && now.at > 2.4, now.words); await at(0, -400)
  d.tell('mic free'); await wait(1300); await d.press(); is('Play goes on within 2 s', await d.until(() => now.state === 'replaying' || now.state === 'reading', 2), now.words); is('and nothing was read again', d.clicks(n).join() === 'Pause of msg_A,Resume of msg_A', d.clicks(n)) }
await d.anew(); d.title('a window of another program lies over the microphone'); await live()
fs.copyFileSync(`${ROOM}/${APP}.exe`, `${ROOM}/${APP}-other.exe`); const other = keep(spawn(`${ROOM}/${APP}-other.exe`, ['x'], { windowsHide: true, env, stdio: ['pipe', 'ignore', 'ignore'] }))
await at(0, 0); is('(it lies over it)', await d.until(async () => await whose() === "another's, not in front", 6), await whose())
{ const n = d.page.said.length, old = now.total; is('nothing asks before a click there', await d.until(async () => !await guarded(), 1)); await wait(300)
  await d.lab('[Mouse]::Ask()'); await d.lab('[Mouse]::IsDown = $true'); await wait(90); await d.lab('[Mouse]::IsDown = $false'); await wait(900); await d.look()
  is('a click there does nothing here', !d.clicks(n).length && now.state === 'reading' && now.total > old + 0.9 && await d.lab('[string][Mic]::Held') === 'False', [d.clicks(n), now.words]) }
other.stdin.write('quit\n'); is('the window is gone: Windows asks us again', await d.until(guarded, 3)); is('and the click waits', await d.mic())
await d.end(); end()
