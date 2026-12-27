// A held reply, the microphone, then Claude works and the page has no button: the
// app must not stay turned down, and what is loaded stays.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(40)
const d = await open(['msg_Z', 'msg_A']), { now } = d
await d.press(); await d.heard(1.3); await d.press()
// Within a tenth of a second of all there is, nothing would be left to resume.
await d.heard(now.at + 0.5)
await d.mouse(true, true); await wait(250); await d.mouse(true, false); d.tell('mic busy'); await wait(1300)
const kept = await d.tape()
d.tell('mic free'); d.tell('page -'); await d.mouse(false, false); d.tell('stop'); await wait(1500)
is('while Claude works the app is at full volume', await d.volume() === 1)
// As after a long silence.
await d.lab("[Tape].GetField('loudTick', [Reflection.BindingFlags]'NonPublic,Static').SetValue($null, [DateTime]::UtcNow.AddSeconds(-30).Ticks)"); await d.look(); await wait(300)
is('also after a long silence, and nothing is lost', await d.volume() === 1 && Math.abs(await d.tape() - kept) < 0.3 && kept > 1, `${kept} ${await d.tape()}`)
d.tell('page msg_Z msg_A msg_B')
is('the new reply is offered', await d.until(() => now.other === 'new', 4), now.words)
is('the old one is still held', now.state === 'paused' && now.total >= kept - 0.3, now.words)
await d.end(); end()
