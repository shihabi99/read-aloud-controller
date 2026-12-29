// The shortcut pressed several times fast, also before the first sound comes; with
// nothing in the page; and after that.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(50)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const presses = async n => { await Promise.all(Array.from({ length: n }, () => d.ask('press'))); await wait(700); await d.look() }
d.tell('latency 2000')
await presses(2); is('twice: paused', now.state === 'paused' && /msg_A=Resume/.test(await d.says()), now.words + ' ' + d.page.said.at(-1))
await d.ask('press'); is('a third one lets it go on', await d.heard(0.8) && now.state === 'reading', now.words)
await presses(3); is('three while it reads: paused', now.state === 'paused', now.words)
await presses(1); is('and on again', /^re(ading|playing)$/.test(now.state), now.words)
d.tell('page -'); await wait(300); d.tell('stop'); await wait(400); await d.later(4.5); await d.look(); await presses(1); await presses(1)
d.tell('page msg_Z msg_A'); await wait(1200); await d.look(); await d.ask('pause'); await d.ask('seek 999'); await wait(300); await d.look()
await d.ask('new'); await wait(2200); is('after an empty page it reads again', await d.heard(0.8) && now.state === 'reading', now.words)
await d.end(); end()
