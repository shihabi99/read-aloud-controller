// What the helper costs with nothing to do: before the first reading and after it.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(40)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const cost = async () => { const used = async () => +(await d.lab('[Diagnostics.Process]::GetCurrentProcess().TotalProcessorTime.TotalMilliseconds')); const a = await used(); await wait(5000); return Math.round((await used() - a) / 5) }
const before = await cost()
await d.press(); await d.heard(0.5); d.tell('end'); await d.until(() => now.state === 'done'); await wait(300)
const after = await cost()
is('under 40 ms of processor time a second', before < 40 && after < 40, `before ${before}, after ${after}`)
const t = performance.now(); await d.look(); is('one look under half a second', performance.now() - t < 500, Math.round(performance.now() - t) + ' ms')
await d.end(); end()
