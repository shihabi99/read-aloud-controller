// In a call each stop and start is a press on the app's own button, and some of these come
// to nothing. The player looks whether the button has changed, and presses once more, also
// where the row has left the page by then. It never says "paused" while the app reads on.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const since = async (n, word) => { await wait(60); return page.said.slice(n).filter(l => l.includes(` ${word} `)).map(l => l.split(` ${word} `)[1]) }
const label = async () => { const n = page.said.length; d.tell('say'); await d.until(() => page.said.slice(n).some(l => / names /.test(l)), 3); return /msg_A=(\w+)/.exec(page.said.slice(n).find(l => / names /.test(l)))?.[1] }
const place = async () => { const n = page.said.length; d.tell('place'); await d.until(() => page.said.slice(n).some(l => / place /.test(l)), 3); return +/ place (-?\d+)/.exec(page.said.slice(n).find(l => / place /.test(l)))[1] }
/** One press of the player: how it stands then, what the app shows, and how often it was pressed. */
const press = async (name, what, state, shows, lost = 1) => {
  await d.look(); const n = page.said.length; await d.act(what)
  is(`${name}: the player says so`, now.state === state, now.words); is(`${name}: the app does it`, await label() === shows, await label())
  const [clicked, gone] = [await since(n, 'clicked'), await since(n, 'lost')]; is(`${name}: pressed as often as needed`, clicked.length === 1 && gone.length === lost, [clicked, gone])
}
d.tell('talk on'); d.tell('scroll 0'); d.tell('deep 900 msg_Z msg_A | msg_P msg_Q'); await wait(300); await d.look()
await d.act('start'); await d.heard(1); is('it is read', now.state === 'reading', now.words)

d.title('a press comes to nothing')
d.tell('lose 1'); await press('stop', 'pause', 'paused', 'Resume')
const held = now.total; d.tell('lose 1'); await press('start', 'resume', 'reading', 'Pause'); await wait(500); await d.look(); const gap = await d.missing(); is('nothing is missing, and no silence is added', Math.abs(gap) < 0.35, gap)
d.tell('lose 1'); await press('stop, by the shortcut', 'press', 'paused', 'Resume'); d.tell('lose 1'); await press('start, by the shortcut', 'press', 'reading', 'Pause')
await wait(400); d.tell('lose 1'); await press('back to the beginning', 'seek 0', 'replaying', 'Resume'); await d.act('pause'); await d.act('seek ' + now.total); await press('and on from the end', 'resume', 'reading', 'Pause', 0)
await d.look(); if (now.state !== 'reading') await d.act('resume'); await wait(300); d.tell('lose 1'); await press('the reply from its start', 'new', 'replaying', 'Resume'); await d.act('pause'); await d.act('seek ' + now.total); await d.act('resume'); await wait(300); await d.act('pause')

d.title('and the row has left the page by then')
await d.act('resume'); await wait(300)
d.tell('scroll 300'); await wait(200); d.tell('lose 1 away'); await d.look(); let n = page.said.length; await d.act('pause'); is('paused', now.state === 'paused', now.words)
is('pressed there', (await since(n, 'clicked')).join() === 'Pause of msg_A', await since(n, 'clicked')); await wait(250); const at = await place(); is('the page is where it was', Math.abs(at - 300) <= 2, at)
d.tell('scroll 0'); await wait(200); await d.look(); is('the app is paused', await label() === 'Resume', await label())

d.title('the button changes only after a while')
d.tell('drawn 300'); await press('start', 'resume', 'reading', 'Pause', 0); await press('stop', 'pause', 'paused', 'Resume', 0); d.tell('drawn 15')

d.title('no press does anything')
await d.act('resume'); await wait(300); d.tell('lose 99'); await d.act('pause'); is('it does not say paused', now.state === 'reading', now.words); await wait(600); await d.look(); is('nor later', now.state === 'reading', now.words)
d.tell('lose 0'); await press('the next one does', 'pause', 'paused', 'Resume', 0)
d.title('nor where the reply is far away')
await d.act('resume'); await wait(300); d.tell('scroll 1500'); await wait(200); d.tell('lose 99'); await d.look(); await d.act('pause'); is('it says that it could not', now.state === 'none', now.words)
await wait(600); await d.look(); is('it does not say paused then', now.state === 'reading', now.words); const { total } = now; await wait(1200); await d.look(); is('and is recorded further', now.total > total + 0.5, [total, now.words])
await d.end(); end()
