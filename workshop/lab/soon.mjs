// Play is pressed just after the microphone was let go, while the player still waits for
// its closing sound to be over, or reads the lost part again: the press counts, and it
// goes on by itself as soon as there is more.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const goesOn = async at => is('it goes on by itself, from there', await d.until(() => now.state === 'replaying' || now.state === 'reading', 6) && now.at >= at - 0.05 && now.at < at + 1.5, [at, now.words])
await d.press(); await d.heard(2)
d.title('held for the microphone')
await d.mouse(true, true); await wait(80); d.tell('mic busy'); await wait(100); await d.mouse(false, false); await wait(900); await d.look()
is('(it is held)', now.state === 'paused' && now.load === '2', now.words)
d.tell('mic free'); await wait(250); await d.look(); { const at = now.at; await d.press(); is('(too early)', now.state === 'paused', now.words); await goesOn(at) }
await wait(800); await d.act('pause'); await wait(1500); await d.look(); is('Pause after that holds it', now.state === 'paused', now.words)
d.title('cut off by it, early in the reply'); await d.anew()
await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(1.5); d.tell('stop'); d.tell('mic busy'); await d.until(() => now.load === '2', 5); is('(it is cut off)', now.state === 'paused' && now.load === '2', now.words)
d.tell('mic free'); await d.until(() => now.load === '5', 5); { const at = now.at; await d.press(); is('(it reads the lost part again)', now.state === 'paused' && now.load === '5', now.words); await goesOn(at) }
d.title('nobody pressed Play'); await d.anew()
await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(1.5); await d.mouse(true, true); await wait(80); d.tell('mic busy'); await wait(100); await d.mouse(false, false); await wait(900); d.tell('mic free'); await d.until(() => now.load === '1' && now.total > now.at + 1.2, 6); await d.look()
is('then it stays paused', now.state === 'paused' && now.load === '1', now.words)
await d.end(); end()
