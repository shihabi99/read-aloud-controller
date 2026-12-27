// Many replies in the page, and the end of a call gives all their buttons other
// names at once: a reply started then is on the tape from its first word.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(35)
const d = await open(Array.from({ length: 25 }, (_, i) => 'msg_' + String(i).padStart(3, '0'))), { now } = d
d.tell('latency 300'); d.tell('call on'); await wait(700); await d.look(); d.tell('call off'); await wait(300)
const t = performance.now(); await d.act('start'); const took = performance.now() - t
is('the press is answered in under 2 s', took < 2000 && now.state === 'reading', `${Math.round(took)} ms, ${now.words}`)
is('it loads', await d.heard(1.5), now.words); await d.whole('nothing is missing')
const odd = await d.uneven(); is('and no hole in it', !odd.length, odd)
await d.end(); end()
