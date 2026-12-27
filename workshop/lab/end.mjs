// The moment after the last word, when the player still shows "Pause": a press
// there does not start the reply all over; and a click on the microphone to
// answer does not have it read aloud again.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(58)
const d = await open(['msg_Z', 'msg_A'], { slowly: 300 }), { now } = d
for (const after of [100, 500]) {
  await d.press(); await d.heard(1); d.tell('end'); await wait(after)
  d.title(`pressed ${after} ms after the last word`)
  const n = d.page.said.length; await d.act('pause'); await d.until(() => now.state === 'done', 4)
  is('it is over and whole, nothing starts', now.state === 'done' && now.load === '3' && !d.clicks(n).length, now.words + ' ' + d.clicks(n))
  await d.anew()
}
for (const [after, how] of [[100, 'PressIn'], [900, 'PressIn'], [200, 'BrushIn']]) {
  const isBrush = how === 'BrushIn'
  d.title(isBrush ? 'held; the mouse goes over the microphone just after the last word' : `heard live; the microphone is clicked ${after} ms after the last word`)
  await d.press(); await d.heard(1); if (isBrush) await d.press()
  await d.lab(`[Mouse]::${how}(${500 + after})`); const n = d.page.said.length; await wait(490); d.tell('end'); await wait(after + 80)
  if (!isBrush) { d.tell('mic busy'); await wait(1200); d.tell('mic free'); await d.mouse(false, false) }
  let loud = false
  for (const t = performance.now(); performance.now() - t < 2600; await wait(60)) loud ||= / tone$/.test(await d.says()) && await d.volume() > 0.01
  is('it is not read aloud again', !loud)
  if (after === 100) is('what was heard is still there', now.total > 1, now.words)
  else is('it is over and whole, and nothing was pressed', await d.until(() => now.load === '3') && !d.clicks(n).length, now.words + ' ' + d.clicks(n))
  await d.anew()
}
await d.end(); end()
