// The microphone started by a shortcut while a reply is read live: the app drops the
// reading. The place is kept, and the rest is loaded by reading it again, unheard.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(50)
const d = await open(['msg_Z', 'msg_A'], { slowly: 200 }), { now } = d
for (const [title, go] of [['its button changes, then the reading stops', async () => { d.tell('mic busy'); await wait(100); d.tell('stop') }], ['the reading stops, then its button changes', async () => { d.tell('stop'); await wait(200); d.tell('mic busy') }]]) {
  d.title(title); await d.press(); await d.heard(1.3)
  const n = d.page.said.length; await go()
  is('held, waiting for the microphone', await d.until(() => now.state === 'paused' && now.load === '2', 4), now.words)
  const at = now.at, total = now.total; d.tell('mic free')
  is('then read again from the start, once', await d.until(() => d.clicks(n).length > 0, 5) && (await wait(1200), d.clicks(n).join()) === 'Read aloud of msg_A', d.clicks(n))
  is('unheard', await d.volume() < 0.01, String(await d.volume()))
  is('the place and what was loaded stay', now.state === 'paused' && now.load === '5' && now.at === at && now.total >= total, now.words)
  is('and it grows once it is past that', await d.heard(total + 0.4) && await d.until(() => now.load === '1'), now.words)
  const odd = await d.uneven(); is('with no hole', !odd.length, odd)
  await d.anew()
}
await d.end(); end()
