// The app dials again, and its button says "Stop" for longer than the player waits for a
// sound; and Windows tells late that it says "Pause" again. It is the same reading all
// the while: nothing of it may be thrown away. `later` lets those 4 s run out at once.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(75)
const d = await open(['msg_Z', 'msg_A', 'msg_B'], { slow: 1500 }), { now } = d
const starts = async () => +(await d.lab('[string][Tape]::Starts')), said = async () => +/played=(\d+)/.exec(await d.says())[1] / 1000
d.title('as it loads'); d.tell('latency 250'); d.tell('redial 2800')
{ const n = await starts(); await d.lab('$script:newer = "msg_A:t65537"'); await d.act('newest')
  await wait(1700); await d.later(5); await d.look(); is('it is still being read, and not over', now.state === 'reading' && await d.from() === 'msg_A', now.words)
  await d.until(async () => await said() > 1.5, 10); await d.look(); is('begun once', await starts() === n + 1, await starts() - n); await d.whole('from its first word') }
d.title('in the middle'); d.tell('redial 0')
{ const n = await starts(), old = await d.tape(); d.tell('drop 2800'); await wait(1700); await d.later(5); await d.look()
  is('it is still being read, and not over', now.state === 'reading' && now.load === '0', now.words)
  const at = await said(); await d.until(async () => await said() > at + 1.5, 10); await d.look()
  is('what was there stays, and it goes on', await starts() === n && now.state === 'reading' && now.total > old + 1.2, [old, now.words]) }
d.title('paused while it dials'); d.tell('drop 2800'); await wait(600); await d.act('pause'); { const at = now.at; await wait(1200); await d.later(5); await d.look(); await d.until(() => now.total > at + 0.5, 8); is('it stays there, and the rest comes in', now.state === 'paused' && now.at === at && now.total > at + 0.5 && now.load === '1', now.words) }
await d.press(); d.tell('end'); is('and it gets whole', await d.until(() => now.load === '3', 9), now.words)
await d.end(); end()
