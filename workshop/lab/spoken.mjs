// A voice call beside the conversation, as recorded on the real page on 27
// December: each thing said has a row of its own between the newest reply and its
// buttons. And a reply after a notice from the background goes on under the name
// of the one before it. "New reply" stayed lit and read nothing.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(75)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const reads = async (what, name) => { await d.heard(0.9, name); is(what, now.state === 'reading' && await d.from() === name, await d.from() + ' ' + now.words); await d.whole('from its first word, and it alone') }
d.title('Claude answers, and the call says something about it'); await d.click('msg_A'); await d.heard(0.8)
d.tell('tail msg_B'); is('New reply lights up', await d.turn(), now.words)
d.tell('spoken one'); d.tell('spoken two bare'); await wait(300); await d.look(); is('it stays lit', now.other === 'new', now.words)
await d.act('newest'); await reads('New reply reads the written one', 'msg_B'); is('and goes dark', now.other !== 'new', now.words)
d.title('more is said while it is read'); const t = now.total; d.tell('spoken three'); is('it goes on', await d.heard(t + 0.7) && now.state === 'reading', now.words)
is('it is the same reading', await d.from() === 'msg_B', await d.from()); await d.whole('nothing of it is lost'); is('what was said is no new reply', now.other !== 'new', now.words)
d.tell('end'); await d.until(() => now.state === 'done'); is('whole at its end', now.load === '3', now.words)
d.title('after a notice Claude answers again, under the same name'); d.tell('more msg_B:t131073'); is('New reply lights up', await d.turn(), now.words)
d.tell('spoken four'); await wait(300); await d.act('newest'); await reads('New reply reads that one', 'msg_B:t131073'); is('and goes dark', now.other !== 'new', now.words)
d.title('the person writes: its buttons move into its row'); const u = now.total; d.tell('write'); is('it goes on', await d.heard(u + 0.7) && now.state === 'reading', now.words)
is('it is the same reading', await d.from() === 'msg_B:t131073', await d.from()); is('nothing else is new', now.other !== 'new', now.words)
d.title('a reply to what was said has a number for a name'); const id = '4a4a4a4a-1234-4123-8123-123456789abc:after:6c6c6c6c-1234-4123-8123-123456789abc:t196609'
d.tell('tail ' + id); is('New reply lights up', await d.turn(), now.words); d.tell('spoken five'); await wait(300); await d.look(); is('it stays lit', now.other === 'new', now.words)
await d.act('newest'); await reads('New reply reads that one', 'msg_' + id); is('and goes dark', now.other !== 'new', now.words)
d.title('a notice comes, and Claude says nothing to it'); d.tell('silent 4a4a4a4a-1234-4123-8123-123456789abc:after:5b5b5b5b-1234-4123-8123-123456789abc')
await d.turn(); is('New reply stays dark', now.other !== 'new', now.words); is('it is the same reading', await d.from() === 'msg_' + id, await d.from())
d.title('a new one that is gone before it was read'); d.tell('tail msg_C'); is('New reply lights up', await d.turn(), now.words)
d.tell('more msg_B:t131073'); d.tell('end'); await wait(500); await d.look(); await d.look(); is('it does not stay lit for nothing', now.other !== 'new', now.words)
await d.end(); end()
