// Two conversations with the mod, each with its own helper, on one page: they do
// not turn the app up and down against each other, nor press twice.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(40)
const one = await open(['msg_Z', 'msg_A'], { name: '1: ' }), two = await open([], { page: one.page, name: '2: ' })
await one.press(); await one.heard(1.3)
is('the other one follows', await two.until(() => two.now.state === 'reading', 3), two.now.words)
await one.press()
let loud = 0, looks = 0
for (const t = performance.now(); performance.now() - t < 5000; looks++) { if (await one.volume() > 0.5) loud++; await wait(25) }
is('paused in one: never heard for a moment', !loud, `${loud} of ${looks} looks`)
const n = one.page.said.length
await Promise.all([one.mouse(true, true), two.mouse(true, true)]); await wait(250); await Promise.all([one.mouse(true, false), two.mouse(true, false)]); await wait(900)
is('both see the click on the microphone, one presses', one.clicks(n).join() === 'Pause of msg_A', one.clicks(n))
is('and it stays paused', /msg_A=Resume/.test(await one.says()), one.page.said.at(-1))
await two.end(); await one.end(); end()
