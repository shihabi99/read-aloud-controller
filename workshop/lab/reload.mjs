// Reload, with a voice: a recording with a hole in it is loaded again from the app,
// unheard, while the old one is heard on; then the hole is gone.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A']), { now } = d
await d.press(); await d.heard(3); d.tell('end'); await d.until(() => now.load === '3', 8)
// A hole of half a second, as bug 63 made them.
await d.lab("$r = [Tape].GetField('main', [Reflection.BindingFlags]'NonPublic,Static').GetValue($null); [Array]::Clear($r.blocks[1], 0, 24000)")
is('(the recording has a hole)', (await d.uneven()).length >= 4)
await d.act('seek 1'); await d.press(); const at = now.at, old = now.total, n = d.page.said.length
is('paused in the middle', now.state === 'paused' && now.load === '3', now.words)
await d.act('reload')
is('the app reads it again', d.clicks(n).join() === 'Read aloud of msg_A' || await d.until(() => d.clicks(n).join() === 'Read aloud of msg_A', 2), d.clicks(n))
is('unheard, and the place and the old sound stay', await d.volume() < 0.01 && now.state === 'paused' && now.load === '5' && now.at === at && now.total === old, now.words)
await d.press(); await wait(700); await d.look()
is('the old one can be heard meanwhile', now.state === 'replaying' && now.load === '5' && now.total === old && now.at > at, now.words)
await d.press(); const held = now.at
// Longer than the old one: it does not take over before it is all there.
await d.until(async () => +/played=(\d+)/.exec(await d.says())[1] > (old + 0.8) * 1000, 8); await d.look()
is('it takes over only when it is all there', now.total === old && now.load === '5' && now.at === held, now.words)
d.tell('end')
is('then it is there, whole, at the same place', await d.until(() => now.load === '3', 8) && now.state === 'paused' && now.at === held && now.total > old + 0.5, now.words)
const odd = await d.uneven(); is('without the hole', !odd.length, odd); await d.whole('from its first word to its last')
is('the app is turned up again, and was pressed once', await d.volume() === 1 && d.clicks(n).length === 1, d.clicks(n))
d.title('the microphone comes in between')
await d.act('reload'); await wait(900); d.tell('mic busy'); await wait(100); d.tell('stop')
is('it waits for the microphone', await d.until(async () => now.load === '2' && await d.volume() === 1, 5) && now.at === held, now.words)
const m = d.page.said.length; d.tell('mic free')
is('and begins again after it', await d.until(() => d.clicks(m).join() === 'Read aloud of msg_A', 6) && await d.until(() => now.load === '5', 3), now.words)
const before = now.total; await d.until(async () => +/played=(\d+)/.exec(await d.says())[1] > (before + 0.8) * 1000, 9); d.tell('end')
is('and the new one is whole', await d.until(() => now.load === '3', 8) && now.state === 'paused' && now.total > before + 0.4, before + ' -> ' + now.words)
const odder = await d.uneven(); is('with nothing else on it', !odder.length, odder)
d.title('what was there is not whole, and the new reading breaks off')
await d.lab('$script:isWhole = $false; $script:isPartial = $true'); await d.look(); const long = now.total
await d.act('reload'); await wait(1400); d.tell('end'); await d.until(() => now.load !== '5', 8); is('the longer one is kept', now.total === long && now.load !== '3', long + ' -> ' + now.words)
d.title('/clear while it loads again')
await d.act('reload'); await wait(700); await d.anew()
is('nothing is left of it', now.total === 0 && await d.volume() === 1, now.words)
await d.end(); end()
