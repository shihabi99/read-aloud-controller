// A window of the app closes while the player goes over to it: it must hear the buttons of the
// one that stays. At rest it looks by itself only every 15 s.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), told = () => d.lab('[Ear]::StartedAt.Ticks')
// Without a look: only what Windows tells counts. It may take some seconds on a busy computer.
const hears = async what => { d.deaf(true); const was = await told(); d.tell('click msg_A'); is(what, await d.until(async () => await told() !== was, 8)); d.tell('stop'); await wait(700); d.deaf(false); await d.look() }
d.title('as always'); await hears('a start is heard of')
d.title('a window is gone as it is to be listened to'); is('(it could not be)', await d.lab('try { [Ear]::Listen([IntPtr]0x7ffffff1); 1 } catch { 0 }') === '0'); await d.look(); await wait(300)
await hears('a start is heard of still')
await d.end(); end()
