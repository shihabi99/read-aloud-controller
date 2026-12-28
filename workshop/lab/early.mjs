// The app starts its microphone as the mouse goes down on it, and ends a reading that is
// not paused by then. So the reading has to be paused before: as the mouse comes to rest
// there. Else all that was heard is read again, unheard, before it can go on.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(75)
const d = await open(['msg_Z', 'msg_A']), { now } = d
/** The mouse goes down, and the app does what it does then. */
const down = async n => {
  const isPaused = /^Pause/.test(d.clicks(n).at(-1) ?? '')
  if (!isPaused) d.tell('stop')
  d.tell('mic busy'); await d.mouse(true, true); await wait(90); await d.mouse(true, false)
  return isPaused
}
const live = async () => { await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(2.5) }
d.title('heard live; the mouse comes to the microphone, and clicks 0.2 s later'); await live()
{ const n = d.page.said.length, old = now.total; await d.mouse(true, false); await wait(200); is('the app is paused before the click', await down(n), d.clicks(n))
  await wait(900); await d.mouse(false, false); await d.look(); is('it waits at its place', now.state === 'paused' && now.at >= old, [old, now.words])
  d.tell('mic free'); await wait(900); await d.look(); const at = now.at; await d.press(); is('Play goes on within 2 s', await d.until(() => now.state === 'replaying' || now.state === 'reading', 2) && now.at < at + 1, [at, now.words])
  is('and nothing was read again', d.clicks(n).join() === 'Pause of msg_A,Resume of msg_A', d.clicks(n)) }
await d.anew(); d.title('it only rests there for a second, without a click'); await live()
{ const n = d.page.said.length; await d.mouse(true, false); is('paused', await d.until(() => d.clicks(n).length === 1, 1), d.clicks(n)); await wait(1000)
  await d.mouse(false, false); const t = performance.now(); is('the mouse goes: it is heard on by itself', await d.until(async () => now.state === 'reading' && await d.volume() === 1, 3), now.words); console.log('        after', Math.round(performance.now() - t), 'ms'); await d.whole('and nothing is missing') }
d.title('it passes over quickly')
{ const n = d.page.said.length; await d.lab('[Mouse]::IsOverIt = $true; Start-Sleep -Milliseconds 25; [Mouse]::IsOverIt = $false'); await wait(500); is('nothing happens', !d.clicks(n).length, d.clicks(n)) }
d.title('it lies on the microphone as a reading begins, and stirs before a click'); await d.anew(); await d.mouse(true, false); await wait(700)
await live(); { const n = d.page.said.length; is('the reading is not held by a mouse that lies still', now.state === 'reading', now.words); await d.lab('[Mouse]::X = 3'); await wait(200); is('paused before the click', await down(n), d.clicks(n)); d.tell('mic free'); await d.mouse(false, false) }
await d.anew(); d.title('cut off all the same; the app\'s own button is pressed while the lost part is read again'); await live(); await d.heard(9)
{ d.tell('stop'); d.tell('mic busy'); await d.until(() => now.load === '2', 5); d.tell('mic free'); is('(it is read again)', await d.until(() => now.load === '5', 5), now.words); await wait(5300) // sooner the player takes no notice of the button
  d.tell('click msg_A'); await wait(900); await d.look(); d.tell('click msg_A'); await d.until(() => now.state === 'reading', 3); await wait(900); await d.look(); is('(before all was there)', now.state === 'reading' && now.load === '0', now.words); const lack = await d.missing(); is('no part is on it twice', Math.abs(lack) < 1, lack.toFixed(2) + ' s missing') } // on a busy computer the pause itself is on it for some tenths; the fault put 4 s there
await d.end(); end()
