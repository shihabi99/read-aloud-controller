// A look at the page takes a while, on a busy computer nearly a second: what is told of the
// app's buttons meanwhile counts, not what that look has seen (77, 80, 99).
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(70)
const d = await open(['msg_Z', 'msg_A'], { slowly: 900 }), { now } = d
// The player looks as it always does, but not while the sound is measured: each question would wait for a look.
const quiet = async what => { d.deaf(true); await what(); d.deaf(false); await d.look() }
const settled = (what, most = 0.5) => wait(2300).then(() => quiet(async () => { const lack = await d.missing(); is(what, Math.abs(lack) < most, `${lack.toFixed(2)} s missing, ${now.words}, begun and first sound: ` + await d.lab('[string][Tape]::Starts + " " + [Tape]::First')) }))
d.tell('latency 400')
d.title("the app's own button, at rest"); await d.click('msg_A'); await settled('from its first word', 0.35)
d.title('another reply while one is read'); await d.click('msg_Z'); await settled('from its first word', 0.35)
// One look, and the button is pressed in the middle of it; no other look until it was measured.
const during = async what => { await wait(1200); d.deaf(true); await wait(1200); const looked = d.look(); await wait(200); what(); await looked; await wait(1500) }
d.title('paused in the middle of a look'); await during(() => d.tell('click msg_Z')); await settled('nothing of the pause is on the tape')
d.title('let go on in the middle of a look'); await during(() => d.tell('click msg_Z')); await settled('nothing is missing')
d.title('a call begins in the middle of a look'); const kept = await d.tape(), at = performance.now(); let soon = 0
await during(() => { d.tell('call on'); soon = (performance.now() - at) / 1000; d.tell('voice on') }); const got = await d.tape() - kept; is('nothing of the call is on the tape', Math.abs(got - soon) < 0.6, [soon, got])
await d.end(); end()
