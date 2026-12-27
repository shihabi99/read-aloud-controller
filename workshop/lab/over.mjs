// Reload while the reply still comes in: it starts over from its first word, loaded
// afresh. The app can only pause and go on, so another reply is started for a moment,
// unheard; nothing of that one may be heard or be on the recording.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(95)
const d = await open(['msg_Y', 'msg_Z', 'msg_A']), { now } = d
const over = async (what, wasLoud = true) => {
  const old = await d.tape(), n = d.page.said.length, reading = d.act('reload')
  let isHeard = false
  const watch = (async () => { for (let i = 0; i < 40; i++) { const l = await d.says(); if (/msg_[YZ]=Pause/.test(l) && !/played=0 /.test(l)) isHeard = true; await wait(20) } })()
  await reading; await watch
  const c = d.clicks(n)
  is(what + ': another one, and then this one from its start', c.length === 2 && /^Read aloud of msg_[YZ]$/.test(c[0]) && c[1] === 'Read aloud of msg_A', c)
  is('it is read aloud, from zero', now.state === 'reading' && now.total < old && await d.volume() === 1 && await d.from() === 'msg_A', now.words)
  is('the other one never sounded', !isHeard)
  await d.until(async () => +/played=(\d+)/.exec(await d.says())[1] > 1500, 10); await d.look()
  await d.whole('from its first word'); const odd = await d.uneven(); is('with nothing else on it', !odd.length, odd)
}
/** Started anew with the app's own button, and heard for a moment. */
const fresh = async () => { d.tell('stop'); await d.until(async () => { await d.look(); return now.state === 'idle' || now.state === 'done' || now.state === 'paused' }, 6); await d.click('msg_A'); await d.until(() => now.state === 'reading', 5); await d.heard(1.3) }
// Long enough that the other one is gone before its first word, also on a slow computer.
d.tell('latency 1500')
await d.click('msg_A'); await d.heard(2.5); is('(it comes in live)', now.state === 'reading' && now.load === '0', now.words)
await over('while one listens')
await d.act('seek 0.3'); await wait(300); await d.look(); is('(heard from further back, the rest comes in)', now.state === 'replaying' && now.load === '1', now.words)
await over('further back')
await d.act('pause'); await wait(500); await d.look(); is('(paused, the rest comes in)', now.state === 'paused' && now.load === '1', now.words)
await over('paused')
d.tell('end'); is('and it gets whole', await d.until(() => now.load === '3', 8) && now.state === 'done', now.words)
d.title('the other one sounds at once: unheard, and not on the recording')
d.tell('latency 0'); await fresh()
{ const n = d.page.said.length; await d.act('reload'); await d.until(async () => +/played=(\d+)/.exec(await d.says())[1] > 1500, 10); await d.look()
  is('started over', d.clicks(n).length === 2 && now.state === 'reading' && await d.volume() === 1, [d.clicks(n), now.words]); await d.whole('from its first word'); const odd = await d.uneven(); is('with nothing else on it', !odd.length, odd) }
d.tell('latency 500')
d.title('one reply alone in the page')
d.tell('page msg_A'); await wait(400); await d.look(); await fresh()
{ const old = now.total, n = d.page.said.length; await d.act('reload'); await wait(300); await d.look()
  is('nothing is pressed, and it reads on', !d.clicks(n).length && now.state === 'reading' && now.total > old && await d.volume() === 1, [d.clicks(n), now.words]) }
d.title('in a call')
d.tell('page msg_Z msg_A'); await wait(400); d.tell('talk on'); await wait(300); await d.look()
{ const n = d.page.said.length; await d.act('reload'); await wait(300); await d.look(); is('nothing is pressed', !d.clicks(n).length && await d.volume() === 1, [d.clicks(n), now.words]) }
d.tell('talk off'); await wait(300); await d.look(); d.tell('page msg_Y msg_Z msg_A'); await wait(300)
d.title('its row leaves the page just then')
// Each look takes a moment, so that the page is another one by then.
const slowed = is => d.lab(is ? '$script:quick = (Get-Command Get-Scene).ScriptBlock; function script:Get-Scene { Start-Sleep -Milliseconds 400; return (& $script:quick) }' : 'Set-Item function:script:Get-Scene $script:quick')
await fresh(); await slowed(true)
{ const old = now.total, n = d.page.said.length, going = d.act('reload'); await d.until(() => d.clicks(n).length, 3); await wait(40); d.tell('page msg_Z msg_Y'); await going; await slowed(false)
  await wait(400); await d.look(); const l = await d.says()
  is('no other reply is left reading', !/=Pause/.test(l), l); is('the old sound is kept, and the app is loud again', now.total >= old - 0.1 && await d.volume() === 1 && await d.from() === 'msg_A', now.words) }
d.title('another conversation is opened just then')
d.tell('page msg_Y msg_Z msg_A'); await wait(300); await fresh(); await slowed(true)
{ const n = d.page.said.length, going = d.act('reload'), wasPressed = await d.until(() => d.clicks(n).length, 3); await wait(40); d.tell('page msg_K msg_L'); await going; await slowed(false)
  await wait(700); await d.look(); is('the other one is not heard, nor taken for this one', await d.volume() < 0.01 && now.state === 'none', [now.words, await d.volume(), await d.from(), d.page.said.slice(n).filter(l => !l.includes(' names ')), await d.says(), wasPressed])
  d.tell('end'); is('and the app is loud again once it is over', await d.until(async () => { await d.look(); return await d.volume() === 1 }, 9), now.words) }
await d.end(); end()
