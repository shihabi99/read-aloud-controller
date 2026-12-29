// The page stays where the person has scrolled to, whatever the player presses, and
// however: a button pressed from outside is chosen, and the page goes to it.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(50)
const FAR = 1500
const d = await open(['msg_Z', 'msg_A']), { now, page } = d
const place = async () => { const n = page.said.length; d.tell('place'); await d.until(() => page.said.slice(n).some(l => / place /.test(l)), 3); return +/ place (-?\d+)/.exec(page.said.slice(n).find(l => / place /.test(l)))[1] }
/** Scrolled away with a click elsewhere, as one on the player is; then `what`. */
const stays = async (name, what, clicked) => {
  d.tell('scroll ' + FAR); await wait(120)
  const n = page.said.length
  await what(); await wait(250)
  is('the app was pressed: ' + name, page.said.slice(n).some(l => l.includes('clicked ' + clicked)), page.said.slice(n))
  const at = await place(); is('the page stays: ' + name, Math.abs(at - FAR) <= 2, at)
}
// In a call each stop and start is a press on the app's own button.
d.tell('talk on'); await wait(300); await d.look()
await stays('a reply is begun', () => d.act('newest').then(() => now.state === 'none' ? d.act('start') : 0), 'Read aloud')
await d.heard(0.6)
await stays('stop, on the player', () => d.act('pause'), 'Pause')
await stays('start, on the player', () => d.act('resume'), 'Resume')
await wait(300)
await stays('stop, by the shortcut', () => d.act('press'), 'Pause')
await stays('start, by the shortcut', () => d.act('press'), 'Resume')
d.tell('talk off'); await d.anew()
// Without anybody pressing the player: the microphone, and the rest that is loaded after it.
d.title('the microphone'); await d.press(); await d.heard(1); await wait(300)
await stays('paused for the microphone', async () => { await d.mouse(true, false); await wait(80); await d.mic() }, 'Pause')
await stays('the rest is loaded after it', async () => { const n = page.said.length; d.tell('mic free'); await d.mouse(false, false); await d.until(() => page.said.slice(n).some(l => l.includes('clicked')), 8) }, 'Resume')
await d.end(); end()
