// The reply is read to its end while a look at the page is halfway: it has seen the button
// say Pause, and goes on from that. The recording was emptied then.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(60)
const d = await open(['msg_Z', 'msg_A', 'msg_B']), { now } = d
await d.lab(`$script:gap = $false; $script:waited = -1; $t = (Get-Command Get-Scene).Definition; $w = 'if ($hasEar -and $scene.Pause) { [Ear]::Found($scene.Pause) }'; if (-not $t.Contains($w)) { throw 'gone' }; $t = $t.Replace($w, 'if ($script:gap -and $scene.Pause) { $script:gap = $false; $was = [Ear]::EndedAt; [Console]::Out.WriteLine("!gap"); [Console]::Out.Flush(); for ($n = 0; $n -lt 250 -and [Ear]::EndedAt -eq $was; $n++) { Start-Sleep -Milliseconds 10 }; $script:waited = $n }; ' + $w); Invoke-Expression ('function Get-Scene {' + $t + '}')`)
d.helper.stdout.on('data', x => { if (String(x).includes('!gap')) d.tell('end'); if (String(x).includes('!asked')) d.tell('click msg_A') })
// Where Windows tells of the end only after that look, the round shows nothing: once more.
for (let i = 0, good = 0; i < 5 && good < 2; i++) {
  d.title('read to its end while a look is halfway'); await d.press(); await d.until(() => now.state === 'reading', 5); await d.heard(2)
  await d.lab('$script:gap = $true'); await d.look(); await d.until(() => now.load === '3', 4); await wait(1200); await d.look()
  if (+(await d.lab('$script:waited')) < 250) { good++; is('the recording is kept, whole', now.total > 1.7 && now.load === '3', now.words); const n = d.page.said.length; await d.act('reload'); is('and it can be loaded again', await d.until(() => d.clicks(n).join() === 'Read aloud of msg_B', 2), d.clicks(n)) }
  if (i === 4) is('(the end was heard within a look)', good > 0)
  await d.anew()
}
d.title('it has ended, and while the player looks whether that was a failure another one is started')
await d.press(); await d.heard(1.5); await d.lab('$script:asked = $false; function Test-Failed { if (-not $script:asked) { $script:asked = $true; [Console]::Out.WriteLine("!asked"); [Console]::Out.Flush(); $was = [Ear]::StartedAt; for ($n = 0; $n -lt 300 -and [Ear]::StartedAt -eq $was; $n++) { Start-Sleep -Milliseconds 10 }; Start-Sleep -Milliseconds 50; for ($n = 0; $n -lt 300 -and [Tape]::LoudAgo -gt 0.1; $n++) { Start-Sleep -Milliseconds 10 }; Start-Sleep -Milliseconds 400 }; return $false }')
d.tell('latency 1200'); d.tell('end'); await d.until(async () => await d.from() === 'msg_A', 5); await d.heard(1.5); await d.whole('from its first word'); d.tell('end'); is('and it gets whole', await d.until(() => now.load === '3', 5), now.words)
await d.end(); end()
