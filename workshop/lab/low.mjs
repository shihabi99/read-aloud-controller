// The app was closed while the player had it turned down, and is opened again: Windows
// gives it the low volume of before, with its first sound. The next reply has to be heard,
// and recorded, from its first word (87).
import { is, end, limit } from '../lib/say.mjs'; import { open, pageOf, wait } from './open.mjs'
limit(70)
const page = pageOf(['msg_A']), d = await open(['msg_A'], { page }), { now } = d
/** The app is closed while it is turned down, and opened again; `level`: the person's own volume. */
const again = async (latency, level = 1) => {
  await d.lab(`[Hush]::Person(${level})`)
  await d.press(); await d.heard(1); await d.act('pause'); is('(turned down)', await d.volume() < 0.0011 && now.state === 'paused', now.words)
  page.app.kill('SIGKILL'); await wait(300); await d.look(); await wait(400)
  Object.assign(page, pageOf(['msg_A'])); page.tell('low'); page.tell('latency ' + latency); await wait(600); await d.look(); await wait(300); await d.look()
}
/** How long the voice was heard too low since the press, and how loud it is then. */
const listen = async (seconds, level) => {
  let low = 0, seen = 0, last = performance.now()
  for (const until = last + seconds * 1000; performance.now() < until; await wait(25)) {
    const v = await d.volume(), t = performance.now(); if (v < 9) { seen++; if (Math.abs(v - level) > 0.02) low += t - last } last = t
  }
  is('it is not left turned down', seen > 10 && low < 200, Math.round(low) + ' ms too low'); is('and is as loud as the person had it', Math.abs(await d.volume() - level) < 0.02, String(await d.volume()))
}
const whole = async () => { await d.look(); await d.whole('its beginning is on the recording'); const odd = await d.uneven(); is('all of it as loud as it was read', odd.length <= 1, odd) }
d.title('started with the player, some seconds after the app was opened'); await again(500); await wait(300); await d.later(3); await d.act('new'); await listen(3.5, 1); await whole()
page.tell('end'); await d.until(() => now.state === 'done', 8)
d.title("started with the app's own button; the person has the app at 40 %"); await d.lab('Clear-All'); await again(500, 0.4); await d.click('msg_A'); await listen(3.5, 0.4); await whole()
await d.lab('[Hush]::Person(1)'); await d.end(); end()
