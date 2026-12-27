// Windows never tells that a reading has begun, or was paused (bug 65). At rest the player looks at the
// page by itself only every 15 s: the click on the app's own speaker button has to do.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A', 'msg_B'], { lost: 'Pause|Resume' }), { now } = d
const reads = async name => { await d.heard(1.2, name); is('it is read', now.state === 'reading' && await d.from() === name, await d.from() + ' ' + now.words); await d.whole('from its first word') }
for (const name of ['msg_A', 'msg_B', 'msg_A']) {
  d.title("the app's own button, at rest"); await d.click(name); await reads(name)
  d.tell('end'); await d.until(() => now.load === '3', 8); await wait(300)
}
d.title('and of another one, while one is read'); await d.click('msg_A'); await reads('msg_A'); await d.click('msg_B'); await reads('msg_B')
d.title("paused with the app's own button"); await d.click('msg_B')
is('the player knows soon', await d.until(() => now.state === 'paused', 0.8), now.words)
await d.end(); end()
