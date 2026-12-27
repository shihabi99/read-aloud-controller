// The microphone is pressed while a reply is read live, and the app ends the reading a
// moment before our own press of its Pause arrives: by then the button says "Read aloud",
// and the press starts the reply from zero. Nothing of what was there may be lost, and
// nobody may hear it begin again.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(75)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const slip = async gap => { await d.lab('[Mouse]::Gap = ' + gap); const n = d.page.said.length; await d.mouse(true, true); await d.until(async () => /true/i.test(await d.lab('[string][Mouse]::IsInGap')), 2); d.tell('stop'); d.tell('mic busy'); await wait(250); await d.mouse(true, false); await d.lab('[Mouse]::Gap = 0'); await d.until(() => d.clicks(n).length, 2); return d.clicks(n) }
for (const [title, cut, gap] of [['the app reads on while the microphone is on', false, 30], ['the app ends that one too', true, 110]]) {
  d.title(title)
  await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(2.5); const old = now.total
  const c = await slip(gap); is('(our press came too late)', c.join() === 'Read aloud of msg_A', c)
  await wait(700); await d.look()
  is('it waits at its place, with all that was there', now.state === 'paused' && now.total >= old - 0.05 && now.at >= old - 0.05, [old, now.words])
  is('it is not heard to begin again', await d.volume() < 0.01, await d.volume())
  if (cut) { d.tell('stop'); await wait(600); await d.look() }
  await d.mouse(false, false); d.tell('mic free'); await wait(200); await d.look(); const at = now.at
  is('the rest comes in after it, and the place stays', await d.until(() => now.total > old + 1, 14) && now.state === 'paused' && Math.abs(now.at - at) < 0.05, [old, at, now.words])
  await d.press(); await wait(400); await d.look(); is('Play goes on from there', now.state === 'replaying' && now.at > at, now.words)
  d.tell('end'); is('and it gets whole', await d.until(() => now.load === '3', 9), now.words); const odd = await d.uneven(); is('with nothing else on it', !odd.length, odd)
  await d.anew()
}
await d.end(); end()
