// The newest reply's buttons stand in no named row until the person writes again.
// Found on 27 December: its sound was put onto the older reply's, and "New reply"
// stayed dark.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(65)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const reads = async (what, name) => { const from = await d.from(); is(what, now.state === 'reading' && (name.test ? name.test(from) : from === name), from + ' ' + now.words); await d.whole('from its first word, and it alone') }
const lightsUp = async () => is('New reply lights up', await d.turn(), now.words)
d.title('B is read from below all rows'); d.tell('tail msg_B'); await d.turn(); await d.click('msg_B'); await d.heard(1.3, 'msg_B'); await reads('under its own name', 'msg_B')
d.title('the person writes again: its buttons move into its row'); const t1 = now.total; d.tell('write')
is('it goes on', await d.heard(t1 + 0.8), now.words); await reads('still the same reading', 'msg_B'); is('no other reply lights up', now.other === '', now.other)
d.title('a newer reply comes while it is read'); d.tell('tail msg_C'); await lightsUp()
d.title("the app's own speaker button of the newer one"); await d.click('msg_C'); await d.heard(1, 'msg_C'); await reads('only the new one is on the tape', 'msg_C'); is('nothing else is new', now.other !== 'new', now.other)
const isMixed = async () => /^(\d+ )+0 /.test(await d.lab('[Tape]::Even()'))
is('and nothing of the other one', !await isMixed(), await d.lab('[Tape]::Even()'))
d.title('held, a newer one comes, New reply is pressed'); await d.press(); await wait(500); d.tell('write'); d.tell('tail msg_D'); await lightsUp()
d.tell('latency 150'); await d.act('newest'); await d.heard(1, 'msg_D'); await reads('it reads the newest one', 'msg_D')
is('at full volume', await d.volume() === 1); is('nothing of the old one before it', !await isMixed(), await d.lab('[Tape]::Even()')); d.tell('latency 500')
d.title('scrolled up: the row of the newest reply is not in the page'); d.tell('write'); d.tell('tail msg_E'); d.tell('far on'); await lightsUp()
await d.click('msg_E'); await d.until(async () => { await d.look(); return /^_r_/.test(await d.from()) }); await d.heard(0.8); await reads('read, though without a name', /^_r_/)
const t3 = now.total; d.tell('far off'); is('it goes on', await d.heard(t3 + 0.6), now.words); await reads('gets its name once the row is seen', 'msg_E')
d.title('an answer given in between has a name of its own'); d.tell('aside one'); await wait(300); await d.look(); await d.click('aside:one'); await d.heard(0.7, 'aside:one'); await reads('read alone, under its name', 'aside:one')
await d.end(); end()
