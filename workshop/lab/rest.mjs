// What the helper costs with nothing to do: before the first reading and after it.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const cost = async () => { const used = async () => +(await d.lab('[Diagnostics.Process]::GetCurrentProcess().TotalProcessorTime.TotalMilliseconds')); const a = await used(); await wait(5000); return Math.round((await used() - a) / 5) }
const before = await cost()
await d.press(); await d.heard(0.5); d.tell('end'); await d.until(() => now.state === 'done'); await wait(300)
const after = await cost()
is('under 40 ms of processor time a second', before < 40 && after < 40, `before ${before}, after ${after}`)
const t = performance.now(); await d.look(); is('one look under half a second', performance.now() - t < 500, Math.round(performance.now() - t) + ' ms')
// A low volume is looked for every 40 ms until the voice is heard (87), and not a moment longer.
const isLooking = async () => (await d.lab("$null -ne [Hush].GetField('watcher', [Reflection.BindingFlags]'NonPublic,Static').GetValue($null)")) === 'True'
await d.anew(); await wait(500)
d.title('a reply of a moment'); d.tell('latency 100'); await d.press(); await d.until(async () => await d.tape() > 0.05); d.tell('end'); await d.until(() => now.state !== 'reading'); await wait(1300)
is('after it nothing is looked for any more', !await isLooking())
d.title('the app takes 3 s to speak'); d.tell('latency 3000'); d.tell('click msg_A'); await wait(200); const all = []; for (let i = 0; i < 8; i++) { all.push(await isLooking()); await wait(300) }
is('it is looked for until the voice comes', all.every(Boolean), all); await d.heard(0.3); await wait(1200); is('and not after it', !await isLooking())
await d.end(); end()
