// The player's own press, and a look before the page has drawn it: the button still says
// "Read aloud". That is no end, and the recording is begun once.
import { is, end, limit } from '../lib/say.mjs'; import { open } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now } = d, starts = async () => +(await d.lab('[Tape]::Starts'))
d.tell('latency 400')
for (const ms of [60, 150, 700]) {
  d.title(`the button is drawn ${ms} ms after the press`); d.tell('drawn ' + ms)
  const n = await starts(); await d.act('start'); await d.look(); is('it is being read', now.state === 'reading', now.words)
  await d.heard(1.5); is('begun once', await starts() === n + 1, [n, await starts()]); await d.whole('from its first word'); await d.anew()
}
d.title('a press that comes to nothing'); d.tell('lose 1'); await d.act('start'); is('the player knows soon', await d.until(async () => { await d.look(); return now.state !== 'reading' }, 4), now.words)
await d.end(); end()
