// The buttons of the newest reply leave the page while an answer before it, under the same
// name, is still there with its own. It was taken for the newer one.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_B']), { now } = d
d.title('B read; a second answer under its name comes; its buttons leave the page')
d.tell('click msg_B'); await d.heard(0.8); d.tell('more msg_B:t131073'); is('New reply lights up', await d.turn(), now.words)
d.tell('page msg_Z msg_B'); await wait(400); await d.look(); await d.look(); is('it stays lit', now.other === 'new', now.words); is('it is the same reading', await d.from() === 'msg_B', await d.from())
d.tell('more msg_B:t131073'); await wait(400); await d.look(); is('lit once it is back', now.other === 'new', now.words)
d.title('the second one is read, and its buttons go')
await d.act('newest'); await d.heard(1.2, 'msg_B:t131073')
d.tell('page msg_Z msg_B'); await wait(500); await d.look(); const t = now.total
is('it reads on', now.state === 'reading', now.words); is('it is the same reading', await d.from() === 'msg_B:t131073', await d.from())
await wait(1500); await d.look(); is('more was recorded', now.total > t + 1, t + ' -> ' + now.words)
d.title('the buttons of a new one move into a row of another part: one reply all the same')
d.tell('stop'); d.tell('tail msg_C'); await wait(300); d.tell('click msg_C'); await d.heard(1, 'msg_C'); const n = await d.lab('[Tape]::Starts'), u = now.total
d.tell('unseen msg_C:t131073 Pause'); d.tell('page msg_Z msg_C:t131073'); is('it reads on', await d.heard(u + 0.8) && now.state === 'reading', now.words); is('begun once', await d.lab('[Tape]::Starts') === n, now.words); is('under its new name', await d.from() === 'msg_C:t131073', await d.lab('$script:from'))
await d.end(); end()
