// In a call, paused, with the reply far away: the app may have ended the reading meanwhile,
// and its button says "Read aloud" again. Then Play reads the reply anew. And a way there
// that finds nothing leaves the recording as it was, with no silence at its end.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const FAR = 1500
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const place = async () => { const n = page.said.length; d.tell('place'); await d.until(() => page.said.slice(n).some(l => / place /.test(l)), 3); return +/ place (-?\d+)/.exec(page.said.slice(n).find(l => / place /.test(l)))[1] }
const away = async () => { d.tell('scroll ' + FAR); await wait(200); await d.look() }
const back = async what => { await wait(250); const at = await place(); is('the page is where it was: ' + what, Math.abs(at - FAR) <= 2, at) }
const NEAR = 'deep 600 msg_Z msg_A | msg_P msg_Q', LOST = 'deep -1 msg_P | msg_P msg_Q'
d.tell('talk on'); d.tell('scroll 0'); d.tell(NEAR); await wait(300); await d.look()
await d.act('start'); await d.heard(1); is('it is read', now.state === 'reading', now.words)

d.title('nothing is found, twice'); await d.act('pause'); await wait(100); const held = now.total; is('paused', now.state === 'paused', now.words)
d.tell(LOST); await away()
for (const time of ['first', 'second']) {
  await d.act('resume'); is(`it says so, the ${time} time`, now.words.startsWith('none') && now.words.endsWith(' far'), now.words)
  is(`no silence is added, the ${time} time`, Math.abs(now.total - held) < 0.1, [held, now.total]); await wait(300); await d.look(); is(`still paused, the ${time} time`, now.state === 'paused', now.words)
}
d.tell('scroll 0'); await wait(200); d.tell(NEAR); await wait(200); await away()
let n = page.said.length; await d.act('resume'); is('found again, it goes on', now.state === 'reading' && d.clicks(n).join() === 'Resume of msg_A', [now.words, d.clicks(n)]); const gap = await d.missing(); is('without a gap', gap > -0.35, gap); await back('found again')

d.title('the app has ended the reading meanwhile'); await d.act('pause'); await wait(200); d.tell('stop'); await wait(100); await away()
n = page.said.length; await d.act('resume'); is('it is read anew', now.state === 'reading' && now.total < 0.5, now.words); is('by one press', d.clicks(n).join() === 'Read aloud of msg_A', d.clicks(n)); await back('read anew')
await wait(900); await d.look(); is('and is heard', now.state === 'reading' && now.total > 0.5, now.words)
d.title('the far button says Pause all the while')
// The stand-in keeps that word where its page goes within 15 ms of the press.
d.tell('scroll 0'); await wait(200); await d.look(); await d.act('pause'); d.tell(LOST); d.tell('scroll 0'); await wait(200); d.tell('scroll ' + FAR); d.tell(NEAR); await away(); is('the player takes it for paused', now.state === 'paused', now.words)
n = page.said.length; await d.act('resume'); is('it is taken for read on', now.state === 'reading', now.words); is('with no press', !d.clicks(n).length, d.clicks(n)); await back('read on already')
await d.end(); end()
