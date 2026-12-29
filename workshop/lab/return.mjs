// In a call: back from another conversation, whose page was put in the place of this one. The
// part that scrolls is another one than before, and where the person is there may be no
// speaker button at all. Stop and start work there all the same.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const FAR = 1500
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const place = async () => { const n = page.said.length; d.tell('place'); await d.until(() => page.said.slice(n).some(l => / place /.test(l)), 3); return +/ place (-?\d+)/.exec(page.said.slice(n).find(l => / place /.test(l)))[1] }
d.tell('talk on'); d.tell('scroll 0'); await wait(200)
for (const [name, others] of [['other replies are in the page', 'msg_P msg_Q'], ['no speaker button is in the page', '']]) {
  d.title(name); d.tell('scroll 0'); d.tell('deep 600 msg_Z msg_A | ' + others); await wait(300); await d.look()
  await d.act(now.state === 'idle' ? 'start' : 'resume'); await wait(700); await d.look(); is('it is read', now.state === 'reading', now.words)
  d.tell('scroll ' + FAR); await wait(200); d.tell('open two'); await d.look(); await d.act('pause'); is('refused while the other one is open', now.words.endsWith(' elsewhere'), now.words)
  d.tell(others ? 'reopen' : 'reopen dead'); d.tell('open one'); await wait(300); await d.look()
  for (const [what, state, clicked] of [['pause', 'paused', 'Pause'], ['resume', 'reading', 'Resume'], ['press', 'paused', 'Pause']]) {
    const n = page.said.length; await d.act(what); is(`${what}: done`, now.state === state, now.words); is(`${what}: the app is pressed once`, d.clicks(n).join() === clicked + ' of msg_A', d.clicks(n))
    await wait(250); const at = await place(); is(`${what}: the page is where it was`, Math.abs(at - FAR) <= 2, at)
  }
}
await d.end(); end()
