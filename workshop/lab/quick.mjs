// The app's own speaker button, and at once the player, before it has looked.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(70)
const d = await open(['msg_Z', 'msg_A', 'msg_B']), { now } = d
for (const how of ['read live', 'held, still loading', 'read to its end']) {
  d.title(`A is ${how}; B is started, and Pause pressed at once`)
  d.tell('click msg_A'); await d.heard(1.3)
  if (how.startsWith('held')) await d.act('pause')
  if (how.includes('end')) { d.tell('end'); await d.until(() => now.state === 'done') }
  d.deaf(true); d.tell('click msg_B'); await wait(120); await d.act('press'); d.deaf(false); await wait(1200); await d.look()
  is('B is paused, as was asked', now.state === 'paused', now.words); is('and is the one held', await d.from() === 'msg_B', await d.from() + ' ' + now.words); await d.whole('with nothing of A')
  await d.anew()
}
d.title('A is read; B is started, and one goes back 2 seconds at once')
d.tell('click msg_A'); await d.heard(2.3); d.deaf(true); d.tell('click msg_B'); await wait(120); await d.act('move -2'); const said = now.words; d.deaf(false); await wait(800); await d.look()
is("A's old sound is not played", await d.from() === 'msg_B' && !said.startsWith('replaying'), said)
await d.anew()
d.title('a double click starts and pauses it; the player lets it go on')
d.deaf(true); d.tell('click msg_A'); await wait(120); d.tell('click msg_A'); await wait(400); await d.look(); is('paused', now.state === 'paused', now.words)
await d.act('press'); await d.heard(1.2); is('it goes on', now.state === 'reading', now.words); await d.whole('its first second is kept'); d.deaf(false)
await d.anew()
d.tell('latency 1500')
for (const [what, go] of [["the player's New reply", () => d.ask('newest')], ["the app's own button", async () => d.tell('click msg_B')]]) {
  d.title(`B is started by ${what} while A is heard, and takes 1.5 s to come`)
  d.tell('click msg_A'); await d.heard(1.3); await d.lab('$script:newer = "msg_B:t65537"'); await go()
  is('it comes', await d.until(async () => { await d.look(); return await d.from() === 'msg_B' }) && (await wait(1700), await d.heard(1)), await d.from() + ' ' + now.words)
  const tenths = (await d.lab('[Tape]::Even()')).split(' ').map(Number); is('and begins with its first word', tenths.length > 7 && tenths.slice(0, 12).every(x => x > 6), tenths)
  await d.anew()
}
d.tell('latency 0')
d.title('Play at a place on the recording is heard at once')
const soon = async what => { const b = performance.now(); await d.act('resume'); const ms = performance.now() - b; is(what, now.state === 'replaying' && ms < 250, [ms, now.words]) }
await d.act('start'); await d.heard(2); await d.act('seek 0.5'); await d.act('pause'); const from = now.at; d.tell('page -'); await wait(300)
await soon('while it loads on, with no button in the page'); await wait(300); d.tell('page msg_Z msg_A msg_B'); await wait(300); await d.look()
is('it goes on from its place', now.state === 'replaying' && now.at > from + 0.3 && now.at < from + 2, from + ' -> ' + now.words); await d.whole('and all of it is on the recording')
await d.act('pause'); d.deaf(true); d.tell('click msg_B'); await wait(60); await d.act('resume'); d.deaf(false); await wait(700); await d.look()
is("paused by the app's own button a moment ago: it is loaded on, and heard", now.state === 'replaying' && now.load === '1', now.words)
await d.act('pause'); d.tell('end'); await d.until(() => now.load === '3', 5); await d.act('seek 0.5'); d.tell('page -'); await wait(300); await soon('read to its end, with no button in the page')
await d.end(); end()
