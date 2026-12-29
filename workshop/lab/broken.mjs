// Without the part that records (another Windows, say) the player still starts,
// pauses and resumes the app itself.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(30)
const d = await open(['msg_Z', 'msg_A'], { isBroken: true }), { now } = d
const has = await d.lab('"$hasTape"'); is('(there is no tape)', has === 'False', has)
is('it sees the reply', now.state === 'idle', now.words)
await d.press(); await wait(500); is('start', now.state === 'reading' && / tone$/.test(await d.says()), now.words)
await d.press(); is('pause: the app itself', now.state === 'paused' && await d.until(async () => /msg_A=Resume/.test(await d.says()), 2), now.words + ' ' + d.page.said.at(-1))
await d.press(); is('resume', now.state === 'reading' && await d.until(async () => /msg_A=Pause/.test(await d.says()), 2), now.words)
await d.act('seek 0'); is('a jump does no harm', now.state === 'reading', now.words)
d.title('in a call'); d.tell('talk on'); await wait(300); await d.look(); await d.act('pause'); await d.look(); is('pause', now.state === 'paused' && /msg_A=Resume/.test(await d.says()), now.words)
await d.act('resume'); is('resume', now.state === 'reading' && /msg_A=Pause/.test(await d.says()), now.words); d.tell('talk off'); await wait(300); await d.look()
d.tell('end'); is('over', await d.until(() => now.state === 'idle', 4), now.words)
await d.act('save'); is('saving says there is nothing', /^error there is no sound/.test(now.words), now.words)
await d.end(); end()
