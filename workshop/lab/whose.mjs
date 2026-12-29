// Two conversations are open. /clear in one leaves alone what was started from the player
// of the other (88): also where the page only gives that reply another name meanwhile, and
// where the same reply was started before from the one that is cleared.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const one = await open(['msg_A'], { name: '1: ' }), two = await open([], { page: one.page, name: '2: ' })
const clear = async (p, other) => { p.helper.stdin.write('forget\n'); await wait(200); await other.look() }
const isKept = (what, p) => is(what, p.now.state === 'reading' && p.now.total > 1, p.now.words)
one.title('the newest reply is started while its row is out of the page; then the row comes')
one.tell('tail msg_N'); one.tell('far on'); await wait(300); await one.look(); await one.act('new'); await one.heard(1.2)
const before = await one.from(); one.tell('far off'); await one.until(async () => { await one.look(); return await one.from() !== before }, 4)
is('(the page gives it another name)', /^_r_/.test(before) && await one.from() === 'msg_N', [before, await one.from()])
await clear(two, one); isKept('/clear in the other conversation leaves it alone', one)
await clear(one, one); is('/clear in its own takes it away', one.now.total < 0.6, one.now.words)
one.title('read from one player, and then again from the other')
await one.anew(); one.tell('page msg_A'); await wait(200); await one.look(); await one.act('new'); await one.heard(1); one.tell('end'); await one.until(() => one.now.state === 'done', 8)
await two.look(); const n = one.page.said.length; await two.act('new'); is('(the app reads it again)', one.clicks(n).join() === 'Read aloud of msg_A', one.clicks(n)); await two.heard(1.2)
await clear(one, two); isKept('/clear in the first one leaves it alone', two)
await clear(two, two); is('/clear in the second takes it away', two.now.total < 0.6, two.now.words)
one.title('started with the app\'s own button: nobody knows whose it is')
await one.anew(); await one.click('msg_A'); await one.heard(1.2); await clear(two, one); is('/clear takes it away in any of them', one.now.total < 0.6, one.now.words)
await Promise.all([one, two].map(p => p.end())); end()
