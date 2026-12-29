// The computer is very busy: Windows tells 0.7 s late that a reading has begun.
// The app takes 1.5 s to speak, as the real one does, so nothing may be lost.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A', 'msg_B', 'msg_C'], { late: 700 }), { now } = d
const isMixed = async () => /^(\d+ )+0 /.test(await d.lab('[Tape]::Even()'))
const reads = async (what, name) => { await d.heard(1.2, name); is(what, now.state === 'reading' && await d.from() === name, await d.from() + ' ' + now.words); await d.whole('from its first word, and it alone'); is('and nothing before it', !await isMixed(), await d.lab('[Tape]::Even()')) }
d.tell('latency 1500')
d.title("the app's own button, at rest"); d.tell('click msg_A'); await reads('A is read', 'msg_A')
d.title("the app's own button of another one, while A is read"); d.tell('click msg_B'); await reads('B is read', 'msg_B')
d.title('New reply twice, for two of them, while B is read')
await d.lab('$script:newer = "msg_A:t65537"'); await d.act('newest'); await d.lab('$script:newer = "msg_C:t65537"'); await d.act('newest'); await reads('the last one is read', 'msg_C')
d.title('B is started, and the player pressed before Windows told of it')
d.deaf(true); d.tell('click msg_B'); await wait(120); await d.act('press'); d.deaf(false); await wait(1500); await d.look()
is('it is paused, as was asked', now.state === 'paused' && await d.from() === 'msg_B', await d.from() + ' ' + now.words)
await d.press(); await reads('and goes on', 'msg_B')
d.title("paused with the app's own button; only then its start is told, and its row leaves the page and comes back")
d.tell('click msg_B'); await d.until(() => now.state === 'paused', 5); await wait(1500); await d.look(); const kept = now.total
await d.lab("$with = New-Object object[] 2; $with[0] = [Ear]::Read; $with[1] = (New-Object Windows.Automation.AutomationPropertyChangedEventArgs([Windows.Automation.AutomationElement]::NameProperty, $null, 'Pause')).PSObject.BaseObject; [void][Ear].GetMethod('On', [Reflection.BindingFlags]'NonPublic,Static').Invoke($null, $with)")
d.tell('page msg_P msg_Q'); await wait(4500); await d.look(); d.tell('page msg_Z msg_B'); await wait(500); await d.look()
is('still paused, with all that was there', now.state === 'paused' && now.load === '6' && Math.abs(now.total - kept) < 0.3, [kept, now.words])
await d.act('resume'); is('and goes on from there', now.total >= kept - 0.1, [kept, now.words])
await d.end(); end()
