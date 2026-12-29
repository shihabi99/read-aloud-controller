// Windows never tells that a reading has ended: the player sees it only at its next look.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A'], { lost: 'Read aloud' }), { now } = d
d.title('a whole reply is loaded again, and that breaks off after a second, noticed 4 s later')
await d.press(); await d.heard(4); d.tell('end'); await wait(600); await d.look(); await d.until(() => now.load === '3', 8); const old = now.total
await d.act('reload'); await d.until(async () => { const said = await d.says(); return / tone/.test(said) && +/played=(\d+)/.exec(said)[1] > 1000 }, 6); d.deaf(true); d.tell('end'); await wait(4000); d.deaf(false); await d.look()
is('the old one is kept', now.total === old && now.load === '3', [old, now.words]); await d.anew()
d.title('in a call a reply ends just as Pause is pressed'); d.tell('talk on'); await wait(300); await d.look(); await d.press(); await d.heard(1); d.deaf(true); await wait(1500)
await d.lab('$script:quick = (Get-Command Get-Scene).ScriptBlock; function Get-Scene { $s = & $script:quick; Start-Sleep -Milliseconds 900; return $s }')
const n = d.page.said.length, pressed = d.act('pause'); await wait(300); d.tell('end'); await pressed; await wait(800)
is('it is not started anew', !d.clicks(n).some(c => /^Read/.test(c)), d.clicks(n))
await d.end(); end()
