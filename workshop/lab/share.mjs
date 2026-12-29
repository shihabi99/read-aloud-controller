// Several conversations are open, each with a player of its own: they are one player.
// What is pressed in one all the others show, whichever the shortcut goes to; the
// loading goes on, and the recording has no hole in it.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const one = await open(['msg_Z', 'msg_A'], { name: '1: ' })
const [two, three] = await Promise.all([open([], { page: one.page, name: '2: ' }), open([], { page: one.page, name: '3: ' })]), all = [one, two, three]
const show = async (what, ok) => is(what, await one.until(() => all.every(ok), 2.5), all.map(p => p.now.words))
const n = one.page.said.length
await one.click('msg_A'); await one.heard(1.2)
await show('all follow', p => p.now.state === 'reading')
await one.act('press'); await show('paused by the shortcut in one: all show it, and that it loads on', p => p.now.state === 'paused' && p.now.load === '1')
let loud = 0, looks = 0
for (const t = performance.now(); performance.now() - t < 1500; looks++) { if (await one.volume() > 0.5) loud++; await wait(25) }
is('and never heard for a moment', looks > 10 && !loud, `${loud} of ${looks} looks`)
await two.act('resume'); await show('let on in the second: all show it', p => p.now.state === 'replaying')
await wait(700)
await three.act('pause'); await show('paused in the third: the loading goes on', p => p.now.state === 'paused' && p.now.load === '1')
await one.act('press'); await wait(600); await two.act('pause'); await wait(1200)
await show('the shortcut, then the button of another', p => p.now.state === 'paused' && p.now.load === '1')
is('the app itself was never paused', one.clicks(n).join() === 'Read aloud of msg_A', one.clicks(n))
for (const p of all) { const holes = await p.uneven(); is('no hole in the recording', !holes.length, holes.length + ' tenths of a second too quiet') ; await p.whole('all of the voice is on it') }
one.tell('end'); await show('all know that it is whole', p => p.now.load === '3')
const total = one.now.total; await three.act('resume'); await wait(300); await two.act('seek 0'); await wait(300); await one.look()
is('one place for all', one.now.state === 'replaying' && one.now.at < 1 && Math.abs(one.now.total - total) < 0.1, one.now.words)
await Promise.all(all.map(p => p.end())); end()
