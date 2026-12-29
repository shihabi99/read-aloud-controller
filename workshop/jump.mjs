// Whether a real browser page stays where it is when the player presses a button of it, and
// whether the player finds one that has left the page and comes back, as the stand-in of the
// lab only plays that. By hand, after a change to the classes Place or Reply:
//   node jump.mjs <mod folder>        (half a minute; SIZE=500,420 before it: another window)
// A window of Edge opens far off the screen, with a page of its own. No sound, and
// neither the app, the keyboard nor the mouse is touched: only where the pointer is, is
// made up. It is not in the check, as Edge shows in the taskbar meanwhile.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'
import { end, is, limit, ROOM, wait } from './lib/say.mjs'; import { cut, scriptOf, start, swap } from './lib/helper.mjs'; import { edge } from './lib/find.mjs'
limit(75)
const page = `<!doctype html><title>read-aloud-jump</title><style>body{margin:0;height:100vh;display:flex;flex-direction:column}#log{flex:1;overflow:auto}#player{height:60px}</style>
<div id=log><div style="height:1500px"></div><button id=b aria-label="Read aloud">x</button><div style="height:3000px"></div></div><div id=player>player</div><textarea id=box></textarea><script>n=0;b.onclick=()=>n++</script>`
fs.writeFileSync(ROOM + '/page.html', page)
const args = `--user-data-dir="${ROOM}/edge" --remote-debugging-port=0 --no-first-run --no-default-browser-check --disable-extensions --disable-background-networking --force-renderer-accessibility --disable-features=CalculateNativeWinOcclusion --window-position=-4000,-4000 --window-size=${process.env.SIZE ?? "800,700"} --app="file:///${ROOM}/page.html"`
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
$cache = New-Object System.Windows.Automation.CacheRequest; $cache.Add([System.Windows.Automation.InvokePattern]::Pattern); $cache.Add($A::NameProperty)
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
while ($null -ne ($l = [Console]::In.ReadLine())) { if ($l -eq 'pid') { '= ' + $w.Current.ProcessId; continue }; $t = [Diagnostics.Stopwatch]::StartNew(); Push-Button $b; '= ' + $t.ElapsedMilliseconds }`, l => { if (l.startsWith('= ')) answered(l.slice(2)) })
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

// The second page leaves out all replies that are far away, as the app does, and guesses
// their height until they were drawn once. The helper is the whole one, but for its last part.
const far = `<!doctype html><title>read-aloud-jump</title><style>body{margin:0;height:100vh;display:flex;flex-direction:column}#log{flex:1;overflow:auto;position:relative;overflow-anchor:none}.row{position:absolute;left:0;right:0}</style>
<div id=log><div id=all style="position:relative"></div></div><button>End call</button><button>Turn off microphone</button><script>
const N=40,real=i=>300+(i*137)%500,high=Array(N).fill(450);let reads=3,mode='Pause',clicks=[],lose=0,bare=false;
const draw=()=>{let y=0;const from=log.scrollTop-600,to=log.scrollTop+log.clientHeight+600,want=new Map();for(let i=0;i<N;i++){if(y+high[i]>from&&y<to)want.set(i,y);y+=high[i]}all.style.height=y+'px';
for(const e of [...all.children])if(!want.has(+e.dataset.i))e.remove();let isNew=false;for(const [i,top] of want){let e=all.querySelector('[data-i="'+i+'"]');if(!e){e=document.createElement('div');e.className='row';e.dataset.i=i;e.id='_r_nmu_msg_'+i+'\\u203Amsg_'+i+':t1';e.setAttribute('role','group');e.setAttribute('aria-label','row');e.innerHTML='<div style="height:'+(real(i)-30)+'px"></div><button>Copy</button><button class=s></button>';const b=e.querySelector('.s');b.onclick=()=>{if(lose>0){lose--;return}clicks.push(b.textContent+' '+i);mode=mode==='Pause'?'Resume':'Pause';draw()};all.append(e)}
e.style.top=top+'px';const s=e.querySelector('.s'),name=i===reads?mode:bare?'x':'Read aloud';if(s.textContent!==name)s.textContent=name;if(high[i]!==real(i)){high[i]=real(i);isNew=true}}if(isNew)requestAnimationFrame(draw)};
log.onscroll=()=>requestAnimationFrame(draw);draw();
// Another conversation was open: all that scrolls is made anew, at the same place, its heights guessed again.
const anew=isBare=>{const old=log,at=old.scrollTop;bare=isBare;high.fill(450);const l=old.cloneNode(false),a=document.createElement('div');a.id='all';a.style.position='relative';l.append(a);old.replaceWith(l);l.onscroll=()=>requestAnimationFrame(draw);draw();l.scrollTop=at;draw()}</script>`
fs.writeFileSync(ROOM + '/far.html', far)
await send('Page.enable'); await send('Page.navigate', { url: `file:///${ROOM}/far.html` }); await wait(700)
const { processInfo } = (await send('SystemInfo.getProcessInfo')).result ?? {}
const pid = processInfo?.find(p => p.type === 'browser')?.id ?? +(await new Promise(done => { ready = next(); helper.stdin.write('pid\n'); void ready.then(done) }))
const whole = swap(swap(scriptOf(''), 'Get-Process no-such-app', 'Get-Process -Id ' + pid), '[Room]::Join()', '')
let tell; const heard = () => new Promise(done => { tell = done }); let first2 = heard()
const second = start(whole.slice(0, whole.indexOf('$log = Join-Path')) + `
$script:isCall = $true
'= ready'
while ($null -ne ($l = [Console]::In.ReadLine())) {
  $t = [Diagnostics.Stopwatch]::StartNew()
  $scene = Read-Scene; $look = $t.ElapsedMilliseconds
  if ($l -eq 'look') { $script:from = 'msg_3:t1'; $script:isOver = $false; '= seen ' + [bool]$scene.Pause; continue }
  if ($l -like 'near *') { $b = if ($scene.Pause) { $scene.Pause } else { $scene.Resume }; $w = $b.Cached.Name; $t.Restart(); Push-Button $b; $r = Push-Sure $b ($w -eq 'Pause') -1; '= ' + $r + ' ' + $t.ElapsedMilliseconds + ' ' + $script:sure; continue }
  $r = Push-Far $scene ($l -eq 'pause')
  '= ' + $r + ' ' + [bool]($scene.Pause -or $scene.Resume) + ' ' + $look + ' ' + $t.ElapsedMilliseconds + ' ' + $script:why
}`, l => { if (l.startsWith('= ')) tell(l.slice(2)) })
second.stderr.on('data', d => is('the whole helper runs without errors', false, String(d).slice(0, 400)))
is('the whole helper runs', await first2 === 'ready')
const say = async what => { const said = heard(); second.stdin.write(what + '\n'); return said }
// What the person has before the eyes: the first row in view, and how far down it is.
const eyes = () => js('(()=>{const t=log.getBoundingClientRect().top;const e=[...all.children].map(e=>[+e.dataset.i,Math.round(e.getBoundingClientRect().top-t)]).filter(e=>e[1]>-900).sort((a,b)=>a[1]-b[1]).find(e=>e[1]+300>0);return e.join()})()')
await js('log.scrollTop=1300;1'); await wait(600); is('the reply being read is seen', await say('look') === 'seen True')
const ways = []
for (const [what, to, name] of [['pause', 9000, 'far below'], ['resume', 9000, 'the same place'], ['pause', 5000, 'nearer'], ['resume', 14000, 'at the end'], ['pause', 12000, 'below again'], ['resume', 7000, 'and once more']]) {
  await js(`log.scrollTop=${to};1`); await wait(700)
  const before = await eyes(); await js('clicks=[];home=log.scrollTop;stop=false;seenAway=0;(z=()=>{if(Math.abs(log.scrollTop-home)>1500)seenAway++;if(!stop)requestAnimationFrame(z)})();1')
  const [done, there, look, all, why] = (await say(what)).split(' '); await wait(300)
  const after = await eyes(); ways.push(await js('stop=true;Math.round(seenAway*1000/60)'))
  is(`${what}, ${name}: its button had left the page`, there === 'False'); is(`${what}, ${name}: pressed there, once`, done === 'True' && (await js('clicks.join()')) === (what === 'pause' ? 'Pause 3' : 'Resume 3'), `${done} ${why} ${await js('clicks.join()')}`)
  const [a, b] = [before, after].map(e => e.split(',').map(Number)); is(`${what}, ${name}: the same before the eyes`, a[0] === b[0] && Math.abs(a[1] - b[1]) <= 3, `${before} -> ${after}`)
}
// Back from another conversation, whose page was put in the place of this one.
for (const [what, to, isBare] of [['pause', 9000, false], ['resume', 9000, true], ['pause', 14000, true], ['resume', 6000, false]]) {
  const name = `${what}, the page built anew${isBare ? ', no speaker button near' : ''}`
  await js(`log.scrollTop=${to};1`); await wait(500); await js(`anew(${isBare});1`); await wait(700)
  const before = await eyes(); await js('clicks=[];1'); const [done, there, , , why] = (await say(what)).split(' '); await wait(300); const after = await eyes()
  is(`${name}: its button is not in the page`, there === 'False'); is(`${name}: pressed there, once`, done === 'True' && (await js('clicks.join()')) === (what === 'pause' ? 'Pause 3' : 'Resume 3'), `${done} ${why} ${await js('clicks.join()')}`)
  const [a, b] = [before, after].map(e => e.split(',').map(Number)); is(`${name}: the same before the eyes`, a[0] === b[0] && Math.abs(a[1] - b[1]) <= 3, `${before} -> ${after}`)
}
await js('bare=false;draw();1')
console.log('        elsewhere for about (ms):', ways.join(' '))
// In view: whether a press was taken is seen soon, and one that comes to nothing is made again.
await js('log.scrollTop=1300;1'); await wait(700); const took = []
for (const lost of [0, 0, 0, 0, 1, 1]) {
  await js(`clicks=[];lose=${lost};1`); const [done, , sure] = (await say('near ' + lost)).split(' '); await wait(120)
  is(lost ? 'a press that comes to nothing is made again' : 'a press is made once', done === 'True' && (await js('clicks.length')) === 1 && sure.startsWith(lost ? '2yes' : '1yes'), `${done} ${sure} ${await js('clicks.join()')}`); if (!lost) took.push(sure.split('/')[1])
}
console.log('        the button had its new name after (ms):', took.join(' ')); second.stdin.end()
console.log(`        a press takes ${slow.toSorted((a, b) => a - b)[slow.length >> 1]} ms, at most ${Math.max(...slow)}; seen elsewhere for a moment: ${flick.filter(Boolean).length} of ${flick.length} times`)
await send('Browser.close'); helper.stdin.end(); await wait(500); end()
