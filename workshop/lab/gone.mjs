// In a call each stop and start needs the app's own button, and that leaves the page
// with a reply that is far away. The player goes there and comes back; where another
// conversation is open it cannot, moves nothing, and says why.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const FAR = 1500
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const place = async () => { const n = page.said.length; d.tell('place'); await d.until(() => page.said.slice(n).some(l => / place /.test(l)), 3); return +/ place (-?\d+)/.exec(page.said.slice(n).find(l => / place /.test(l)))[1] }
const away = async () => { d.tell('scroll ' + FAR); await wait(200) }
const back = async what => { await wait(250); const at = await place(); is('the page is where it was: ' + what, Math.abs(at - FAR) <= 2, at) }
/** Pressed with the reply far away: what is to be pressed in the app, and how it stands then. */
const press = async (name, what, clicked, state) => {
  await away(); await d.look(); const n = page.said.length
  await d.act(what); is(name, now.state === state, now.words); is(name + ': the app is pressed once', d.clicks(n).join() === clicked + ' of msg_A', d.clicks(n)); await back(name)
}
d.tell('talk on'); d.tell('scroll 0'); d.tell('deep 600 msg_Z msg_A | msg_P msg_Q'); await wait(300); await d.look()
await d.act('start'); await d.heard(1); is('it is read', now.state === 'reading', now.words)
await press('stop, on the player', 'pause', 'Pause', 'paused')
await wait(1200); await d.look(); is('it stays paused', now.state === 'paused', now.words)
await press('start, on the player', 'resume', 'Resume', 'reading')
const t = now.total; await wait(700); await d.look(); is('and is heard on', now.state === 'reading' && now.total > t + 0.3, now.words)
await press('stop, by the shortcut', 'press', 'Pause', 'paused')
await press('start, by the shortcut', 'press', 'Resume', 'reading')
await wait(500); await press('back to its beginning', 'seek 0', 'Pause', 'replaying')
await d.act('pause'); d.tell('scroll 0'); await wait(300); await d.look()
d.title('another conversation is open')
await d.act('seek ' + now.total); await d.act('resume'); await wait(500); d.tell('open two'); await away(); await d.look()
let n = page.said.length; await d.act('pause'); is('it says where the reply is', now.words.endsWith(' elsewhere'), now.words); is('nothing is pressed', !d.clicks(n).length, d.clicks(n)); await back('elsewhere')
await d.look(); is('and it is read on', now.state === 'reading', now.words)
d.tell('open one'); await wait(100)
d.title('the button is not to be found'); d.tell('deep -1 msg_P | msg_P msg_Q'); await away(); await d.look()
n = page.said.length; const began = performance.now(); await d.act('pause'); is('it says that it is too far away', now.words.endsWith(' far'), now.words); is('soon', performance.now() - began < 3000, performance.now() - began); is('nothing is pressed', !d.clicks(n).length, d.clicks(n)); await back('not found')
await d.end(); end()
