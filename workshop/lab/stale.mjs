// The computer is so busy that Windows tells of every change 1.5 s late, in its order:
// what it tells of the reply before must not count for the one that is read now (bug 73).
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A', 'msg_B', 'msg_C'], { slow: 1500 }), { now } = d
const newest = async name => { await d.lab(`$script:newer = "${name}"`); await d.act('newest') }
const reads = async name => { await d.heard(1.6, name); await wait(1800); await d.look(); is('it is read', now.state === 'reading' && await d.from() === name, await d.from() + ' ' + now.words); await d.whole('from its first word'); const odd = await d.uneven(); is('without a hole', !odd.length, odd) }
d.tell('latency 1000')
d.title('New reply'); await newest('msg_A'); await reads('msg_A')
d.title('New reply while another one is read'); await newest('msg_B'); await reads('msg_B')
d.title('twice, for two of them'); await newest('msg_A'); await newest('msg_C'); await reads('msg_C')
d.title('twice, a moment apart'); await newest('msg_A'); await wait(250); await newest('msg_B'); await reads('msg_B')
d.title('it ends'); d.tell('end'); is('and is whole', await d.until(() => now.load === '3', 9), now.words)
await d.end(); end()
