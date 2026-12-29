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
  d.tell('end'); is('its end is noticed', await d.until(OVER, 12), now.words); const { total } = now
  is('Play is to play it again', now.state === 'done', now.words); is('it is not called whole', now.load !== '3', now.words)
  const n = page.said.length; await d.act(now.state === 'done' ? 'again' : 'start'); is('it is played again from its beginning', now.state === 'replaying' && now.at < 0.3 && now.total === total, now.words); is('nothing is pressed', !d.clicks(n).length, d.clicks(n))
  await wait(300); await d.act('pause'); is('and pauses, there too', now.state === 'paused' && now.total === total, now.words)
  await d.act('seek 99'); is('at its end it is so again', now.state === 'done', now.words)
}
d.title('one started by hand comes in its place'); await d.click('msg_Q'); await d.heard(0.8, 'msg_Q'); is('the other one is read', now.state === 'reading' && await d.from() === 'msg_Q', now.words)
d.tell('end'); is('and is whole at its end', await d.until(() => now.state === 'done' && now.load === '3', 5), now.words)
await d.end(); end()
