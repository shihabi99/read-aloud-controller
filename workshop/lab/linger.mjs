// Something is over before the player has looked at it: a reply the person starts by hand,
// or the paused one it is about to let go on.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A'], { slowly: 250 }), { now } = d
d.title('a reply waits for the microphone, and another one is started by hand and over at once'); await d.press(); await d.heard(1.3)
d.tell('stop'); await wait(200); d.tell('mic busy')
is('held, waiting for the microphone', await d.until(() => now.state === 'paused' && now.load === '2', 4), now.words)
const total = now.total, n = d.page.said.length
d.tell('click msg_Z'); await wait(90); d.tell('stop'); await wait(1200); await d.look(); is('still held', now.state === 'paused' && now.load === '2', now.words)
d.tell('mic free'); is('it is read again', await d.until(() => d.clicks(n).length > 1, 6), d.clicks(n))
is('and what is read is recorded', await d.until(() => now.total > total + 1, 8), now.words)
d.tell('end'); is('to its end', await d.until(() => now.load === '3', 5), now.words); await d.anew()

d.title('paused in the app, which gives it up just as Play is pressed'); await d.press(); await d.heard(2); d.tell('click msg_A')
is('it is paused', await d.until(() => now.state === 'paused' && now.load === '6', 4), now.words)
d.helper.stdout.on('data', x => { if (String(x).includes('!on')) d.tell('stop') })
await d.lab('$script:on = (Get-Command Start-Tape).ScriptBlock; $script:gave = $false; function Start-Tape { & $script:on; if (-not $script:gave -and $script:scene.Resume) { $script:gave = $true; [Console]::Out.WriteLine("!on"); [Console]::Out.Flush(); for ($n = 0; $n -lt 200 -and $script:scene.Resume.Current.Name -ceq "Resume"; $n++) { Start-Sleep -Milliseconds 10 }; $script:waited = $n } }')
const m = d.page.said.length; await d.act('start'); await wait(1200); await d.look()
is('(it was given up before the press)', +(await d.lab('$script:waited')) < 200)
is('half a reply is not called whole', now.load !== '3', now.words); is('nothing is started by itself', !d.clicks(m).some(c => /^Read/.test(c)), d.clicks(m))
await d.end(); end()
