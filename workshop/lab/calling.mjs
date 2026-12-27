// A reply read during a voice call beside the conversation, as the user did on 27
// December: its end was taken for a cut by the microphone, which is on all the
// time in a call, and then the play button did nothing.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const call = async () => { d.tell('talk on'); await wait(300); await d.look() }
d.title('read to its end in the call'); await call(); await d.press(); await d.heard(1.2); d.tell('end')
is('it is done, not cut off', await d.until(() => now.state === 'done' || now.state === 'idle', 4), now.words); is('and whole', now.load === '3', now.words)
await d.press(); await wait(300); is('play plays it again', now.state === 'replaying', now.words); await d.press()
d.tell('talk off'); await d.anew()
d.title('held in the call, then let on'); await call(); await d.press(); await d.heard(1.2); await d.press(); await wait(400); await d.look(); is('it is held', now.state === 'paused', now.words)
const kept = now.total; await wait(1500); await d.look(); is('and does not go on by itself', now.state === 'paused' && now.total - kept < 0.15, `${kept} ${now.words}`)
await d.press(); is('play lets it go on', await d.heard(kept + 0.8) && now.state === 'reading', now.words); is('heard', await d.volume() === 1, String(await d.volume()))
d.tell('end'); is('and whole at its end', await d.until(() => now.load === '3', 4), now.words)
d.tell('talk off'); await d.anew()
d.title('the call begins and cuts it off'); await d.press(); await d.heard(1.2); d.tell('talk on'); d.tell('stop'); await wait(900); await d.look()
is('it is not taken for its end', now.load !== '3', now.words); await d.press()
is('play reads it from its start', await d.heard(0.6) && now.state === 'reading', now.words)
await d.end(); end()
