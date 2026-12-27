// A voice call: the app ends the reading and renames its buttons. What Claude says
// in the call is heard, and does not come onto the tape.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(45)
const d = await open(['msg_Z', 'msg_A']), { now } = d
for (const [title, isHeld] of [['a held reply is loading', true], ['a reply is read live', false]]) {
  d.title(title + ', a call begins')
  await d.press(); await d.heard(1.1); if (isHeld) await d.press()
  await wait(200); d.tell('call on'); await wait(600)
  const kept = await d.tape()
  d.tell('voice on'); await wait(1500)
  is('Claude is heard in the call', await d.volume() === 1, String(await d.volume()))
  d.tell('voice off'); await wait(500); d.tell('voice on'); await wait(700); d.tell('voice off')
  is('nothing of the call is on the tape', Math.abs(await d.tape() - kept) < 0.15 && kept > 1, `${kept} ${await d.tape()}`)
  d.tell('call off'); await wait(700); await d.look()
  is('after it what was loaded is there, not shown as whole', now.total > 1 && now.load !== '3' && (!isHeld || now.state === 'paused'), now.words)
  await d.anew()
}
d.title('a replay stops for a call')
await d.press(); await d.heard(0.8); d.tell('end'); await d.until(() => now.state === 'done'); await d.press(); await wait(300); d.tell('call on')
is('it does not talk into it', await d.until(() => now.state === 'paused', 3), now.words)
await d.end(); end()
