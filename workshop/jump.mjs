// Whether a real browser page stays where it is when the player presses a button of it,
// as the stand-in of the lab only plays that. By hand, after a change to the class Place:
//   node jump.mjs <mod folder>        (half a minute)
// A window of Edge opens far off the screen, with a page of its own. No sound, and
// neither the app, the keyboard nor the mouse is touched: only where the pointer is, is
// made up. It is not in the check, as Edge shows in the taskbar meanwhile.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'
import { end, is, limit, ROOM, wait } from './lib/say.mjs'; import { cut, scriptOf, start, swap } from './lib/helper.mjs'; import { edge } from './lib/find.mjs'
limit(60)
const page = `<!doctype html><title>read-aloud-jump</title><style>body{margin:0;height:100vh;display:flex;flex-direction:column}#log{flex:1;overflow:auto}#player{height:60px}</style>
<div id=log><div style="height:1500px"></div><button id=b aria-label="Read aloud">x</button><div style="height:3000px"></div></div><div id=player>player</div><textarea id=box></textarea><script>n=0;b.onclick=()=>n++</script>`
fs.writeFileSync(ROOM + '/page.html', page)
const args = `--user-data-dir="${ROOM}/edge" --remote-debugging-port=0 --no-first-run --no-default-browser-check --disable-extensions --disable-background-networking --disable-features=CalculateNativeWinOcclusion --window-position=-4000,-4000 --window-size=800,700 --app="file:///${ROOM}/page.html"`
// 4: shown, but not made the window in front.
execFileSync('powershell.exe', ['-NoProfile', '-Command', `(New-Object -ComObject WScript.Shell).Run('"${edge()}" ${args}', 4, $false)`], { windowsHide: true })
let tab
for (let i = 0; !tab && i < 60; i++) { await wait(250); try { const port = fs.readFileSync(ROOM + '/edge/DevToolsActivePort', 'utf8').split('\n')[0]; tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page' && t.url.endsWith('page.html')) } catch {} }
if (!tab) throw Error('Edge did not open the page')
const line = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(done => { line.onopen = done })
let count = 0; const waiting = new Map(); line.onmessage = m => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d) }
const send = (method, params = {}) => new Promise(done => { waiting.set(++count, done); line.send(JSON.stringify({ id: count, method, params })) })
const js = async code => (await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })).result.result.value

const quote = '[string][char]34', all = scriptOf('')
const place = swap(cut(all, 'public class Place {', 'public static class Mic {'), 'GetCursorPos(out p)', 'Pointer.At(out p)')
let answered; const next = () => new Promise(done => { answered = done })
let ready = next()
const helper = start(`Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -ReferencedAssemblies UIAutomationClient,UIAutomationTypes,WindowsBase -TypeDefinition (@'
using System; using System.Threading; using System.Windows; using System.Windows.Automation; using System.Runtime.InteropServices;
public static class Mic { public struct Spot { public int X, Y; } }
public static class Pointer { public struct Box { public int L, T, R, B; } public static IntPtr Of; [DllImport(~user32.dll~)] static extern bool GetWindowRect(IntPtr h, out Box at);
  // In the scale of the moment, as Windows tells it of the real one.
  public static bool At(out Mic.Spot p) { Box b; bool ok = GetWindowRect(Of, out b); p = new Mic.Spot { X = (b.L + b.R) / 2, Y = (b.T + b.B) / 2 }; return ok; } }
${place}
'@).Replace('~', ${quote})
$hasEar = $true; $A = [System.Windows.Automation.AutomationElement]; $any = [System.Windows.Automation.Condition]::TrueCondition
$cache = New-Object System.Windows.Automation.CacheRequest; $cache.Add([System.Windows.Automation.InvokePattern]::Pattern)
${cut(all, 'function Push-Button(', 'function Start-Tape')}
$b = $null
for ($i = 0; -not $b -and $i -lt 40; $i++) {
  $w = @($A::RootElement.FindAll('Children', $any) | Where-Object { $_.Current.Name -like 'read-aloud-jump*' })[0]
  if ($w) { $b = $w.FindFirst('Descendants', (New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, 'Read aloud'))) }
  if (-not $b) { Start-Sleep -Milliseconds 250 }
}
if (-not $b) { '= no button'; return }
$b = $b.GetUpdatedCache($cache); [Pointer]::Of = [IntPtr]$w.Current.NativeWindowHandle
try { [void][Place]::Above($b) } catch { }
'= ready'
while ($null -ne ($l = [Console]::In.ReadLine())) { $t = [Diagnostics.Stopwatch]::StartNew(); Push-Button $b; '= ' + $t.ElapsedMilliseconds }`, l => { if (l.startsWith('= ')) answered(l.slice(2)) })
helper.stderr.on('data', d => is('the helper runs without errors', false, String(d).slice(0, 400)))
const first = await ready; if (first !== 'ready') throw Error(first)
await js('home=0;off=0;(f=()=>{if(Math.abs(log.scrollTop-home)>2)off++;requestAnimationFrame(f)})();1')
const click = async sel => { const [x, y] = await js(`(r=>[r.x+9,r.y+9])(${sel}.getBoundingClientRect())`); for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }) }
const still = () => js('new Promise(d=>{let l=-1,n=0;const f=()=>{if(log.scrollTop===l){if(++n>2)return d(1)}else{n=0;l=log.scrollTop}requestAnimationFrame(f)};f()})')
const slow = [], flick = []
const stays = async (name, before) => {
  await js('log.scrollTop=3000;1'); await wait(450); await before(); await js('home=log.scrollTop;off=0;pressed=n;1')
  ready = next(); helper.stdin.write('go\n'); slow.push(+(await ready)); await wait(250)
  const [from, to, off, was] = await js('[home,log.scrollTop,off,n-pressed]'); flick.push(off)
  is(name, was === 1 && Math.abs(from - to) <= 2, `${was} times pressed, ${Math.round(from)} -> ${Math.round(to)}`)
}
const wheel = async by => { for (let k = 0; k < 4; k++) { void send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 300, y: 300, deltaX: 0, deltaY: by }); await wait(16) } await wait(60); await still() }
await stays('nothing chosen yet', async () => {})
for (let i = 0; i < 3; i++) await stays('a click on the player', () => click('player'))
await stays('no click before, as with the shortcut', async () => {})
for (let i = 0; i < 2; i++) await stays('a click into the message box before', () => click('box'))
for (let i = 0; i < 12; i++) await stays('just scrolled with the wheel', async () => { await js('document.activeElement.blur();1'); await wheel(i % 2 ? -120 : 120) })
await js('grow=setInterval(()=>{const d=document.createElement("div");d.style.height="40px";log.append(d)},100);1')
for (let i = 0; i < 5; i++) await stays('words arriving below', () => click('player'))
await js('clearInterval(grow);1')
console.log(`        a press takes ${slow.toSorted((a, b) => a - b)[slow.length >> 1]} ms, at most ${Math.max(...slow)}; seen elsewhere for a moment: ${flick.filter(Boolean).length} of ${flick.length} times`)
await send('Browser.close'); helper.stdin.end(); await wait(500); end()
