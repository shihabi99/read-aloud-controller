// The app starts its microphone as the mouse goes down on it, and ends a reading that is
// not paused by then. So the click waits until it is paused; else all that was heard is
// read again, unheard, before it can go on. Without a click nothing may happen (83).
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(75)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const live = async () => { await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(2.5) }
const guarded = () => d.lab("if ([Mic].GetMethod('Hold')) { [string][Mic]::IsGuarded }").then(l => /true/i.test(l))
d.title('heard live; the mouse lies on the microphone for two seconds, and stirs, without a click'); await live()
{ const n = d.page.said.length, old = now.total; await d.mouse(true, false); await wait(700); await d.lab('[Mouse]::X = 3'); await wait(1300); await d.look()
  is('nothing was pressed', !d.clicks(n).length, d.clicks(n)); is('it is heard on, and loads on', now.state === 'reading' && now.total > old + 1.2 && await d.volume() === 1, [old, now.words])
  is('Windows asks us before a click there', await guarded()); await d.mouse(false, false); is('and not once the mouse has gone', await d.until(async () => !await guarded(), 1)); await d.whole('nothing is missing') }
d.title('the mouse comes, and clicks at once')
{ const n = d.page.said.length; await d.mouse(true, false); await wait(80); is('the app is paused before the click arrives', await d.mic(), d.clicks(n))
  console.log('        the click waited', await d.lab("if ([Mic].GetMethod('Hold')) { [string][Mic]::Waited + ' ms: ' + [Mic]::Found }")); await wait(900); await d.mouse(false, false); await d.look(); const old = now.at; is('it waits at its place', now.state === 'paused' && now.at > 3, now.words)
  d.tell('mic free'); await wait(900); await d.look(); const at = now.at; await d.press(); is('Play goes on within 2 s', await d.until(() => now.state === 'replaying' || now.state === 'reading', 2) && now.at < at + 1, [old, at, now.words])
  is('and nothing was read again', d.clicks(n).join() === 'Pause of msg_A,Resume of msg_A', d.clicks(n)) }
await d.anew(); d.title('the reading ends just before the click'); await live()
{ const n = d.page.said.length; await d.mouse(true, false); await wait(80); d.tell('stop'); await wait(30); await d.mic(); is('nothing is started', !d.clicks(n).some(c => /^Read/.test(c)), d.clicks(n)); d.tell('mic free'); await d.mouse(false, false) }
await d.anew(); d.title('cut off all the same; the app\'s own button is pressed while the lost part is read again'); await live(); await d.heard(5)
{ d.tell('stop'); d.tell('mic busy'); await d.until(() => now.load === '2', 5); d.tell('mic free'); is('(it is read again)', await d.until(() => now.load === '5', 5), now.words); await wait(1000); await d.later(5) // sooner the player takes no notice of the button
  d.tell('click msg_A'); await wait(900); await d.look(); d.tell('click msg_A'); await d.until(() => now.state === 'reading', 3); await wait(900); await d.look(); is('(before all was there)', now.state === 'reading' && now.load === '0', now.words); const lack = await d.missing(); is('no part is on it twice', Math.abs(lack) < 1, lack.toFixed(2) + ' s missing') } // on a busy computer the pause itself is on it for some tenths; the fault put 4 s there
await d.end(); end()
