// The conversation goes: another one is opened, or a new one with an empty page.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(55)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const again = async () => { d.tell('page msg_Z msg_A'); await d.anew(); await d.press(); await d.heard(1) }
d.title('heard to its end, then an empty page')
await d.press(); await d.heard(1); d.tell('end'); await d.until(() => now.state === 'done')
const total = now.total
d.tell('page -'); await wait(700); await d.look()
is('it is still held', now.total === total && now.load === '3', now.words)
d.tell('page msg_N'); await wait(200); await d.look()
is('the new conversation\'s reply is offered', now.state === 'done' && now.other !== '' && now.total === total, now.words)
d.title('held, still loading; the app stops as its page goes')
await again(); await d.press(); const held = now.total; await d.heard(held + 0.4); d.tell('stop'); d.tell('page -'); await wait(900); await d.look()
const kept = now.total
is('what is loaded stays', now.state === 'paused' && kept > held + 0.2, now.words)
await d.press(); await wait(400)
is('and can be heard', now.state === 'replaying', now.words)
d.tell('page msg_N'); await wait(200); await d.look()
is('not mixed with the new one', await d.from() === 'msg_A' && now.state === 'replaying' && now.total >= kept, now.words)
d.title('read live; another conversation is opened, the app reads on')
await again(); const at = now.total; d.tell('page msg_X msg_Y'); 
is('it goes on being read', await d.heard(at + 1) && now.state === 'reading' && await d.volume() === 1, now.words)
d.tell('page msg_Z msg_A'); await wait(700)
d.title('read live; the reply is taken away and the app stops')
await again(); d.tell('page msg_Z'); d.tell('voice off'); await wait(1000); await d.later(4)
is('over, and not shown as whole', await d.until(() => now.state !== 'reading', 5) && now.load !== '3', now.words)
d.title('/clear while a reply loads unheard: what comes next is heard')
await again(); await d.press(); d.helper.stdin.write('forget\n'); await d.look(); await wait(600); await d.look()
is('the old reply is gone, the app at full volume and still', now.total === 0 && await d.volume() === 1 && /still$/.test(await d.says()), now.words + ' ' + d.page.said.at(-1))
await d.end(); end()
