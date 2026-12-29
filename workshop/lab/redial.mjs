// The app loses its connection while it loads, and dials again: its button says "Stop"
// for that long, then "Pause", and the sound comes only after it. Read in the app's own
// code; nothing of the beginning may be lost by it. `later`: it may take long.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A', 'msg_B', 'msg_C']), { now } = d
const reads = async name => { await wait(1500); await d.later(5); await d.until(async () => +/played=(\d+)/.exec(await d.says())[1] > 1200, 12); await d.look(); is('it is read', now.state === 'reading' && await d.from() === name, await d.from() + ' ' + now.words); await d.whole('from its first word') }
const newest = async name => { await d.lab(`$script:newer = "${name}:t65537"`); await d.act('newest') }
d.tell('latency 250'); d.tell('redial 2500')
d.title("the app's own button, at rest"); await d.click('msg_A'); await reads('msg_A')
d.title('New reply while another one is read'); await newest('msg_B'); await reads('msg_B')
d.tell('end'); await d.until(() => now.load === '3', 8); await wait(300)
d.title('New reply, at rest'); await newest('msg_C'); await reads('msg_C')
await d.end(); end()
