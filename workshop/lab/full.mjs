// A reply longer than the recording has room for (half an hour; here 4 seconds): while it
// is held the app is paused itself, so that nothing is passed over, and then it is read live.
import { is, end, limit } from '../lib/say.mjs'; import { open, room, wait } from './open.mjs'
limit(60); room.most = 4
const d = await open(['msg_A']), { now } = d
const played = async () => +/played=(\d+)/.exec(await d.says())[1] / 1000
await d.press(); await d.heard(1.5); await d.press(); await d.until(() => now.load === '6', 8); await wait(1500); await d.look()
let p = await played(); is('held: the app does not read on where there is no room', now.state === 'paused' && p < 5.6, p + ' s read, ' + now.words); is('and is turned up again', await d.volume() === 1, now.words)
await d.act('seek 2.5'); await d.act('resume'); await wait(700); is('nor while the recording is heard', now.state === 'replaying' && await played() - p < 0.2, [p, await played(), now.words])
await d.until(() => now.state === 'reading', 6); await wait(1000); await d.look(); is('it goes on where the recording ended', now.state === 'reading' && await played() > p + 0.5, [p, await played(), now.words])
await d.press(); await wait(200); p = await played(); await wait(1200); is('a pause from then on is one of the app itself', now.state === 'paused' && await played() - p < 0.2, [p, await played(), now.words])
await d.press(); await wait(300); d.tell('end'); is('and it ends', await d.until(() => now.state === 'idle', 6), now.words)
d.title('slower than the app reads'); await d.anew(); d.helper.stdin.write('speed 0.75\n')
await d.press(); await d.until(async () => await d.tape() >= 3.9, 10); await wait(2500); const n = d.page.said.length; await wait(5000); await d.look()
is('no pressing to and fro', d.clicks(n).length < 3, d.clicks(n)); is('it is read on live', now.state === 'reading', now.words)
await d.end(); end()
