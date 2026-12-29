// "Go to reply": the player knows whether the conversation of its reply is the open one, and
// has the app open it. No link is ever opened here: the helper only tells which it would be,
// and the test does what the app would do.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(65)
const LINK = 'claude://code/continue?session=local_one'
const d = await open(['msg_Z', 'msg_A']), { now, page, links } = d
const leave = (rows = 'msg_P msg_Q') => { d.tell('open two'); d.tell('page ' + rows) }
const home = () => { d.tell('open one'); d.tell('page msg_Z msg_A') }
const go = async () => { const n = links.length, said = await d.ask('goto'); return said + ' ' + links.slice(n).join() }
is('nothing read yet: nowhere to go', !now.isAway && await go() === 'nowhere ', now.words)
await d.act('start'); await d.heard(1); is('it is read here: not away', now.state === 'reading' && !now.isAway, now.words)

d.title('another conversation is open')
let n = page.said.length; leave(); is('the player hears of it', await d.until(() => now.isAway, 3), now.words); is('and the voice goes on', now.state === 'reading', now.words)
is('the link is that of the conversation it is in', await go() === 'went ' + LINK, links)
await d.look(); is('until the app has opened it, it is away still', now.isAway && now.state === 'reading', now.words)
home(); is('opened: not away any more', await d.until(() => !now.isAway, 3), now.words); await d.look()
is('it is read on', now.state === 'reading', now.words); is('no button of the app was pressed', !d.clicks(n).length, d.clicks(n)); await d.whole('and nothing is missing on the recording')

d.title('paused, where nothing goes on that the player would look for')
await d.act('pause'); d.tell('end'); await d.until(() => now.load === '3'); is('paused, all of it is there', now.state === 'paused' && now.load === '3', now.words); await wait(600)
let began = performance.now(); leave(); await d.until(() => now.isAway, 5); is('lit within two seconds, not at the next look', now.isAway && performance.now() - began < 2000, Math.round(performance.now() - began) + ' ms ' + now.words)
began = performance.now(); home(); await d.until(() => !now.isAway, 5); is('and grey as soon', !now.isAway && performance.now() - began < 2000, Math.round(performance.now() - began) + ' ms ' + now.words)
d.tell('open two'); is('also while the rows of the one before still stand there', await d.until(() => now.isAway, 3), now.words); home(); await d.until(() => !now.isAway, 3)
leave(''); is('also where the other one has no speaker button', await d.until(() => now.isAway, 3), now.words)
is('the way back is known there too', await go() === 'went ' + LINK, links)

d.title('the link leads nowhere: archived, deleted, or such links are switched off')
d.tell('open start'); await wait(600); await d.look(); is('the app shows something else: away still', now.isAway, now.words)
home(); await d.until(() => !now.isAway, 3)

d.title('a second player, that of the other conversation')
leave(); await d.until(() => now.isAway, 3)
const e = await open([], { page, name: 'second ' }); await e.look(); is('it knows as well', e.now.isAway, e.now.words)
const before = links.length; is('and its press opens the same', await e.ask('goto') === 'went' && await d.until(() => links.length > before, 2) && links.at(-1) === LINK, links)
await e.end(); home(); await d.until(() => !now.isAway, 3)

d.title('in a call')
d.tell('talk on'); d.tell('scroll 0'); await wait(200); await d.act('again'); d.tell('stop'); await wait(200)
await d.act('new'); await d.heard(1, 'msg_A'); await d.look(); is('it is read', now.state === 'reading', now.words)
leave(); await d.until(() => now.isAway, 3); await d.act('pause'); is('stop is refused from there', now.words.endsWith(' elsewhere'), now.words)
await d.look(); is('it is away still, and is read on', now.isAway && now.state === 'reading', now.words)
is('the way back is open', await go() === 'went ' + LINK, links); home(); await d.until(() => !now.isAway, 3)
await d.act('pause'); is('there stop works', now.state === 'paused', now.words); d.tell('talk off')

d.title('a reply of the other conversation is read')
leave(); await d.until(() => now.isAway, 3); d.tell('stop'); await wait(200); await d.click('msg_Q'); await d.heard(0.6, 'msg_Q')
is('now that one is home', !now.isAway && now.state === 'reading', now.words)
home(); await d.until(() => now.isAway, 3); is('and the first one is away from it', now.isAway && await go() === 'went claude://code/continue?session=local_two', links)
d.title('/clear'); d.helper.stdin.write('forget\n'); await wait(300); await d.look(); is('nothing is held, nowhere to go', !now.isAway && await go() === 'nowhere ', now.words)
await d.end(); end()
