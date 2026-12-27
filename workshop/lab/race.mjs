// The microphone is clicked while the helper looks at the page, which takes a third
// of each second: one press of Pause, whatever the moment.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(55)
const d = await open(['msg_Z', 'msg_A'], { slowly: 300 }), { now } = d
for (const [into, works] of [[60, true], [240, false], [280, false], [320, false], [0, false]]) {
  d.title(into ? `clicked ${into} ms into a look${works ? ', and the dictation starts' : ''}` : 'clicked between two looks')
  await d.press(); await d.heard(0.8)
  const n = d.page.said.length
  await d.lab(`[Mouse]::PressIn(${into || 1})`)
  if (into) await d.look()
  await wait(350)
  is('pressed once', d.clicks(n).join() === 'Pause of msg_A', d.clicks(n))
  is('held, its place kept', await d.until(() => now.state === 'paused', 2), now.words)
  // What was sounding as it was pressed is still on its way for a tenth of a second.
  await wait(200)
  const at = now.at, isDeaf = await d.tape()
  if (works) { d.tell('mic busy'); d.tell('voice on'); await wait(900); is('nothing of it on the tape', await d.tape() - isDeaf < 0.05); d.tell('voice off'); d.tell('mic free') }
  await d.mouse(false, false)
  is('it loads on, unheard, and stands where it was', await d.until(() => now.load === '1') && now.state === 'paused' && Math.abs(now.at - at) < 0.05 && await d.volume() < 0.01 && d.clicks(n).join() === 'Pause of msg_A,Resume of msg_A', now.words + ' ' + d.clicks(n))
  await d.anew()
}
await d.end(); end()
