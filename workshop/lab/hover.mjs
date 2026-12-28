// The mouse on the microphone without a click, while a held reply loads unheard and while
// it is replayed: nothing happens (83).
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(45)
const d = await open(['msg_Z', 'msg_A']), { now } = d
await d.press(); await d.heard(1.5); await d.press(); await d.heard(2.3)
d.title('a held reply loads; the mouse rests on the microphone')
{ const n = d.page.said.length, old = await d.tape(); await d.mouse(true, false); await wait(1500)
  is('nothing was pressed', !d.clicks(n).length, d.clicks(n)); is('it loads on, unheard', await d.tape() > old + 1 && await d.volume() < 0.01, [old, now.words]) }
d.title('it is replayed, with the mouse still there')
{ const n = d.page.said.length; await d.press(); const at = now.at; await wait(1200); await d.look()
  is('it plays and loads', now.state === 'replaying' && now.load === '1' && now.at > at + 0.8 && !d.clicks(n).length, [at, now.words]) }
d.title('now a click')
{ const n = d.page.said.length; is('the app is paused before the click arrives', await d.mic(), d.clicks(n))
  await d.until(() => now.load === '2', 3); await d.look(); const at = now.at, kept = await d.tape(); is('it stops at its place, at full volume for the app\'s own sounds', now.state === 'paused' && await d.volume() === 1, now.words)
  await wait(1200); is('and none of them on the recording', await d.tape() - kept < 0.05); d.tell('mic free')
  is('the microphone is free: it loads on, the mouse still there', await d.until(() => now.load === '1' && now.total > kept + 0.5, 6), now.words); await d.look(); is('and waits for Play', now.state === 'paused' && Math.abs(now.at - at) < 0.05, [at, now.words])
  is('read again: nothing', d.clicks(n).join() === 'Pause of msg_A,Resume of msg_A', d.clicks(n)); await d.whole('nothing is missing') }
await d.end(); end()
