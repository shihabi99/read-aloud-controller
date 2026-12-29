// A reply that comes to its end while another conversation is open: nobody can tell there
// whether its last word is on the recording. Play plays it again all the same, as it does
// with any reply just heard, and starts none of the conversation that is open.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const OVER = () => now.state === 'done' || now.state === 'idle'
for (const isCall of [true, false]) {
  const where = isCall ? 'in a call' : 'without a call'
  d.title(where); d.tell('talk ' + (isCall ? 'on' : 'off')); d.tell('page msg_Z msg_A'); await wait(300); await d.look()
  // Another one each time: the recording of the one before is still there.
  const name = isCall ? 'msg_A' : 'msg_Z'; await d.click(name); await d.heard(1.5, name); is('it is read', now.state === 'reading', now.words)
  // Another conversation is opened, and there the voice comes to its end.
  d.tell('page msg_P msg_Q'); await wait(700); await d.look(); is('it is read on there', now.state === 'reading', now.words)
  d.tell('end'); await wait(1000); await d.later(4); is('its end is noticed', await d.until(OVER, 8), now.words); const { total } = now
  is('Play is to play it again', now.state === 'done', now.words); is('it is not called whole', now.load !== '3', now.words)
  const n = page.said.length; await d.act(now.state === 'done' ? 'again' : 'start'); is('it is played again from its beginning', now.state === 'replaying' && now.at < 0.3 && now.total === total, now.words); is('nothing is pressed', !d.clicks(n).length, d.clicks(n))
  await wait(300); await d.act('pause'); is('and pauses, there too', now.state === 'paused' && now.total === total, now.words)
  await d.act('seek 99'); is('at its end it is so again', now.state === 'done', now.words)
}
d.title('one started by hand comes in its place'); await d.click('msg_Q'); await d.heard(0.8, 'msg_Q'); is('the other one is read', now.state === 'reading' && await d.from() === 'msg_Q', now.words)
d.tell('end'); is('and is whole at its end', await d.until(() => now.state === 'done' && now.load === '3', 5), now.words)
d.title('its end comes with no button in the page: each player that asks is told')
await d.click('msg_P'); await d.heard(0.8, 'msg_P'); d.tell('page -'); await wait(500); await d.look(); d.tell('voice off'); await wait(300); await d.later(20)
const said = []; for (let i = 0; i < 3; i++) { await wait(100); said.push((await d.ask('find')).split(' ')[0]) }
is('that it is over', said.every(one => one === 'done'), said)
d.title('the same, but the microphone cut it off'); d.tell('page msg_Z msg_A'); await wait(300)
await d.click('msg_Z'); await d.heard(0.8, 'msg_Z'); d.tell('page -'); await wait(500); await d.look(); d.tell('mic busy'); d.tell('voice off'); await wait(300); await d.later(20); await wait(100); await d.look()
is('it is over, and not called whole', now.load === '0' && now.state === 'done', now.words); d.tell('mic free')
d.title('the app dials again for 5 s while a held reply loads, another conversation open'); d.tell('page msg_Z msg_A'); await d.anew()
await d.act('start'); await d.heard(1.2); await d.act('pause'); await wait(500); is('it loads unheard', await d.volume() < 0.01, now.words)
d.tell('drop 5500'); d.tell('page msg_P msg_Q'); await wait(7500); await d.look(); const says = await d.says()
is('it is not heard as the voice comes back', now.state === 'paused' && now.load === '1' && await d.volume() < 0.01, [now.words, says])
await d.end(); end()
