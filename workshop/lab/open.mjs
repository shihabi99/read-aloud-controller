// The mod's own helper, whole, on a stand-in for the app: a window far off the
// screen (page-lab.cs) with a voice nobody can hear. Only the names of the app
// and the mouse are replaced.
import fs from 'node:fs'; import { spawn } from 'node:child_process'
import { is, keep, ROOM, wait } from '../lib/say.mjs'; import { EXE, isOld, make as makePage } from './make.mjs'; import { scriptOf, start, swap, tapeOf } from '../lib/helper.mjs'
export { wait }
const APP = 'read-aloud-lab-' + (process.env.READ_ALOUD_NAME ?? 'one')
if (isOld()) makePage()
fs.copyFileSync(EXE, `${ROOM}/${APP}.exe`)
const LOOKS = `
  // For the tests: the person's own slider, every volume, and whether the tape holds the voice evenly.
  public static void Person(float x) { Guid g = Guid.Empty; foreach (var v in Volumes()) v.SetMasterVolume(x, ref g); }
  public static void SetOne(int i, float x) { Guid g = Guid.Empty; Volumes()[i].SetMasterVolume(x, ref g); }
  public static string Levels() { var all = new List<string>(); foreach (var v in Volumes()) all.Add(Level(v).ToString("0.#####", System.Globalization.CultureInfo.InvariantCulture)); return string.Join(" ", all.ToArray()); }
  public static float Lowest() { float x = 9; foreach (var v in Volumes()) x = Math.Min(x, Level(v)); return x; }`.replaceAll('"', '~')
const EVEN = `
  // How loud each tenth of a second is: the stand-in's voice never changes.
  public static string Even() { var all = new List<string>(); byte[] x = Part(0, int.MaxValue); for (int at = 0; at + 4800 <= x.Length; at += 4800) { int top = 0; for (int i = 0; i < 4800; i += 2) top = Math.Max(top, Math.Abs((int)BitConverter.ToInt16(x, at + i))); all.Add(top.ToString()); } return string.Join(~ ~, all.ToArray()); }`
const MOUSE = `public static class Mouse {
  // For isReal: a pointer that lies so far from the middle of the microphone, and whose window is there.
  public static volatile int DX, DY;
  [DllImport(~user32.dll~)] static extern IntPtr WindowFromPoint(Mic.Spot p); [DllImport(~user32.dll~)] static extern IntPtr GetAncestor(IntPtr h, uint how); [DllImport(~user32.dll~)] static extern IntPtr GetForegroundWindow();
  static object Of(string name) { return typeof(Mic).GetField(name, System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static).GetValue(null); }
  public static bool At(out Mic.Spot p) { var real = Mic.Real((Rect)Of(~place~), (Rect)Of(~whole~), (IntPtr)Of(~window~)); p = new Mic.Spot(); if (real.IsEmpty) return false; p.X = (int)(real.X + real.Width / 2) + DX; p.Y = (int)(real.Y + real.Height / 2) + DY; return true; }
  public static string Whose() { Mic.Spot p; if (!At(out p)) return ~nobody's~; return (GetAncestor(WindowFromPoint(p), 2) == (IntPtr)Of(~window~) ? ~the app's~ : ~another's~) + (GetForegroundWindow() == (IntPtr)Of(~window~) ? ~, in front~ : ~, not in front~); }
  public static volatile bool IsAsked, IsOverIt, IsDown, IsOnSpeaker; public static volatile int Gap; public static volatile bool IsInGap; public static volatile int X;
  // As Windows asks before it hands on a click there. On a screen with another scale than
  // the main one it tells the place in the main one's: here 125 to 100 percent.
  public static void Ask() {
    var all = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static; var on = typeof(Mic).GetMethod(~OnMouse~, all); if (on == null || !(bool)typeof(Mic).GetField(~IsGuarded~).GetValue(null)) return;
    var real = Mic.Real((Rect)typeof(Mic).GetField(~place~, all).GetValue(null), (Rect)typeof(Mic).GetField(~whole~, all).GetValue(null), (IntPtr)typeof(Mic).GetField(~window~, all).GetValue(null));
    IntPtr at = Marshal.AllocHGlobal(32); for (int i = 0; i < 32; i += 4) Marshal.WriteInt32(at, i, 0); Marshal.WriteInt32(at, 0, (int)((real.X + real.Width / 2) * 0.8)); Marshal.WriteInt32(at, 4, (int)((real.Y + real.Height / 2) * 0.8));
    IsAsked = true; try { on.Invoke(null, new object[] { 0, new IntPtr(0x201), at }); } finally { IsAsked = false; Marshal.FreeHGlobal(at); }
  }
  static void Later(int ms, int hold, bool isPress) { var t = new Thread(() => { Thread.Sleep(ms); IsOverIt = true; if (isPress) IsDown = true; Thread.Sleep(hold); IsDown = false; if (!isPress) IsOverIt = false; }); t.IsBackground = true; t.Start(); }
  public static void PressIn(int ms) { Later(ms, 120, true); }
  public static void BrushIn(int ms) { Later(ms, 150, false); }
}
`
/** Set `most` before `open`: the tape has room for so many seconds, not for half an hour. */
export const room = { most: 0 }
/** `isBroken`: the part with the tape does not compile, as on another Windows.
 *  `late`: Windows tells so many milliseconds later that a reading has begun.
 *  `slow`: it tells of every change so much later, in the same order; `lost`: never
 *  of a button that now bears such a name.
 *  `isReal`: which window is in front and which lies under the pointer counts as in
 *  Windows itself; only where the pointer is, is made up. */
const make = (isBroken, late, slow, lost, isReal) => {
  let tape = tapeOf(APP)
  tape = swap(tape, 'public static bool Down() {', LOOKS + '\n  public static bool Down() {')
  tape = swap(tape, 'static byte[] Part(long at', EVEN + '\n  static byte[] Part(long at')
  if (room.most) tape = swap(tape, 'Most = 1800', 'Most = ' + room.most)
  if (isBroken) tape = swap(tape, 'public static class Tape {', 'public static class Tape { broken')
  let all = scriptOf(tape, APP)
  all = swap(all, 'public static class Mic {', MOUSE + 'public static class Mic {')
  if (isReal) all = swap(all, 'GetCursorPos(out p)', 'Mouse.At(out p)')
  // Up to 0.24.5 it went by the window in front.
  else all = swap(all, all.includes('IsUnder(p, of)') ? 'GetCursorPos(out p) && Real(at, all, of).Contains(p.X, p.Y) && IsUnder(p, of)' : 'GetForegroundWindow() == of && GetCursorPos(out p) && Real(at, all, of).Contains(p.X, p.Y)', '(GetCursorPos(out p) || true) && (p = new Spot { X = Mouse.X }).X == p.X && Mouse.IsOverIt && !Real(at, all, of).IsEmpty')
  // 0.24.4 went by the place Windows tells with a click.
  if (all.includes('GetForegroundWindow() == of && Real(at, all, of).Contains(p.X, p.Y)')) all = swap(all, 'GetForegroundWindow() == of && Real(at, all, of).Contains(p.X, p.Y)', 'Mouse.IsOverIt && Real(at, all, of).Contains(p.X, p.Y)')
  all = swap(all, 'GetAsyncKeyState(main) < 0', 'Mouse.IsDown')
  // Windows asks for every real click on this computer too: only the test's own counts.
  if (all.includes('what.ToInt32() == 0x201 && IsHere()')) all = swap(all, 'what.ToInt32() == 0x201 && IsHere()', 'what.ToInt32() == 0x201 && Mouse.IsAsked && IsHere()')
  // What the app does between our look at its button and our press of it: the press
  // waits until the app has ended the reading, and `Gap` ms more.
  all = swap(all, '((InvokePattern)button.GetCachedPattern', 'if (Mouse.Gap > 0) { Mouse.IsInGap = true; for (int n = 0; n < 200 && button.Current.Name == ~Pause~; n++) Thread.Sleep(5); Thread.Sleep(Mouse.Gap); Mouse.IsInGap = false; } ((InvokePattern)button.GetCachedPattern')
  // Versions before 0.23.1 did not watch for a click on the app's own speaker buttons.
  if (all.includes('static bool IsOnSpeaker() {')) {
    all = swap(all, 'static bool IsOnSpeaker() {', 'static bool IsOnSpeaker() { if (Mouse.IsDown) return Mouse.IsOnSpeaker;')
    // The stand-in is never the window in front, as the app is when one clicks in it.
    all = swap(all, 'GetForegroundWindow() != app ? 150', 'app == IntPtr.Zero ? 150')
  }
  if (late) all = swap(all, 'if (name == ~Pause~) {', `if (name == ~Pause~) { System.Threading.Thread.Sleep(${late});`)
  if (slow || lost) all = swap(all, `static void On(object sender, AutomationPropertyChangedEventArgs e) {
    string name = e.NewValue as string; if (name == null) return;`, `static readonly System.Collections.Generic.Queue<Action> line = new System.Collections.Generic.Queue<Action>(); static Thread teller;
  static void Tell() { for (;;) { Action one = null; lock (line) if (line.Count > 0) one = line.Dequeue(); if (one == null) Thread.Sleep(2); else one(); } }
  static void On(object sender, AutomationPropertyChangedEventArgs e) {
    string name = e.NewValue as string; if (name == null || System.Text.RegularExpressions.Regex.IsMatch(name, ~^(${lost || 'none'})$~)) return;
    DateTime due = DateTime.UtcNow.AddMilliseconds(${slow});
    lock (line) { line.Enqueue(delegate { double ms = (due - DateTime.UtcNow).TotalMilliseconds; if (ms > 0) Thread.Sleep((int)ms); Heard(sender, name); }); if (teller == null) { teller = new Thread(Tell); teller.IsBackground = true; teller.Start(); } }
  }
  static void Heard(object sender, string name) {`)
  all = swap(all, 'function Get-Folder { ', `function Get-Folder { return '${ROOM}'; `)
  return swap(all, "  if ($line -like 'speed *')", `  if ($line -like 'lab *') { try { $r = (Invoke-Expression $line.Substring(4) | Out-String).Trim() } catch { $r = 'ERR ' + $_.Exception.Message }; [Console]::Out.WriteLine('= lab ' + ($r -replace '\\s+', ' ')); [Console]::Out.Flush(); continue }
  if ($line -like 'speed *')`)
}

const t0 = performance.now(), at = () => ((performance.now() - t0) / 1000).toFixed(1).padStart(5) + ' s'
/** The stand-in: rows by name; `said` holds what it told, each with its time. */
const pageOf = (ids, env = process.env) => {
  const app = keep(spawn(`${ROOM}/${APP}.exe`, ids, { windowsHide: true, env })), said = []
  let rest = ''
  app.stdin.on('error', () => {})
  app.stdout.on('data', d => { rest += d; const lines = rest.split('\n'); rest = lines.pop(); for (const one of lines) { said.push(one.trim()); if (/^\d+ unknown /.test(one)) is('the stand-in knows what it is told', false, one.trim()) } })
  app.stderr.on('data', d => is('the stand-in runs', false, String(d).slice(0, 300)))
  return { app, said, tell: what => app.stdin.write(what + '\n') }
}
/**
 * The player's side, by the rules of register.tsx: a look at each sign from the
 * helper, one a second while something moves, and the word for each press.
 *   page     an open stand-in to share; else one of its own, with `ids`
 *   slowly   each look takes as long as on the real page
 *   isReal   see `make`
 */
export const open = async (ids, { page = pageOf(ids), slowly = 0, isBroken = false, late = 0, slow = 0, lost = '', name = '', isReal = false } = {}) => {
  let answered, isActing = false, isLooking = false, isStale = false, isDeaf = false, timer = null, pace = 0, last = ''
  const now = { state: '', at: 0, total: 0, load: '', other: '', isAway: false, words: '' }, links = []
  const helper = start(make(isBroken, late, slow, lost, isReal), line => { if (line.startsWith('!link ')) links.push(line.slice(6)); else if (line === '!') check(); else if (line === '!key') now.keys = (now.keys ?? 0) + 1; else if (line === '!back' || line === '!forward') (now.jumps ??= []).push(line); else if (line.startsWith('= ')) answered?.(line.slice(2)) })
  if (!isBroken) helper.stderr.on('data', d => is('the helper runs without errors', false, String(d).slice(0, 500)))
  let queue = Promise.resolve()
  const ask = what => queue = queue.then(() => new Promise(done => { answered = done; helper.stdin.write(what + '\n') }))
  const take = (by, words) => {
    const [state, from, total, load, ...rest] = words.split(' '), isAway = rest.includes('away'), other = rest.find(one => one !== 'away') ?? ''
    Object.assign(now, { state, at: +from, total: +total, load, other, isAway, words })
    const short = [state, load, ...rest].join(' ')
    if (by !== 'look' || short !== last) console.log('       ', at(), name + by.padEnd(9), words)
    last = short
    if (state === 'none' || state === 'error') return
    const ms = state === 'reading' || state === 'replaying' || ['1', '2', '5'].includes(load) ? 1000 : 15000
    if (ms !== pace) { clearInterval(timer); pace = ms; timer = setInterval(check, ms) }
  }
  // As in register.tsx: one at a time, and once more if something changed meanwhile.
  const check = async () => {
    if (isDeaf) return
    if (isActing || isLooking) { isStale = true; return }
    isLooking = true
    const words = await ask('find')
    isLooking = false
    if (!isActing) take('look', words)
    again()
  }
  const again = () => { if (isStale && !isActing) { isStale = false; void check() } }
  /** A look of the test's own: afterwards `now` is how things stand. */
  const look = async () => take('look', await ask('find'))
  /** Something sent to the helper as the player does. */
  const act = async what => { isActing = true; try { take(what, await ask(what)) } finally { isActing = false } again() }
  const WORD = { idle: 'start', none: 'start', done: 'again', reading: 'pause', replaying: 'pause', paused: 'resume' }
  const lab = async code => { const l = (await ask('lab ' + code)).slice(4).trim(); if (l.startsWith('ERR')) throw Error(l); return l }
  const me = {
    /** The links it would have opened in the app. */
    links,
    now, page, helper, ask, act, look, lab, tell: page.tell,
    /** The player is slow: it does not look by itself, nor at a sign from the helper. */
    deaf: is => { isDeaf = is },
    /** The person has written a message. The player looks 1 and 4 s after that; what is new shows by then. */
    turn: async () => { helper.stdin.write('turn\n'); return me.until(async () => { await look(); return now.other === 'new' }, 4.5) },
    /** Waits until that many seconds are on the tape (of the reply `name`), and looks. A slow computer is no fault. */
    heard: async (seconds, name) => { const is = await me.until(async () => (!name || await me.from() === name) && await me.tape() >= seconds, 10); await look(); return is },
    /** Seconds of voice since the reply was started that are not on the tape, by the stand-in's own count. A quarter of one is on its way. */
    missing: async () => { let best; for (let i = 0; i < 8 && !(best?.wide < 0.1); i++) { const from = await me.tape(), said = +/played=(\d+)/.exec(await me.says())[1] / 1000, to = await me.tape(); if (!best || to - from < best.wide) best = { wide: to - from, lack: said - (from + to) / 2 } } return best.lack },
    /** The round button. */
    press: () => act(WORD[now.state] ?? 'start'),
    /** Waits until it is so, looking on as the player does; false where it does not come. */
    until: async (is, seconds = 10) => { for (const end = performance.now() + seconds * 1000; performance.now() < end; await wait(40)) if (await is()) return true; return false },
    /** The reply on the tape; the part's name is left out where the stand-in was given none. */
    from: async () => (await lab('$script:from')).replace(/:t65537$/, ''),
    volume: async () => +(await lab('[Hush]::Lowest().ToString([Globalization.CultureInfo]::InvariantCulture)')),
    tape: async () => +(await lab('[Tape]::Total.ToString([Globalization.CultureInfo]::InvariantCulture)')),
    /** Tenths of a second on the tape that are not as loud as most, without its first and last. */
    uneven: async () => { if (await me.tape() < 0.5) return ['nothing is on the tape']; const all = (await lab('[Tape]::Even()')).split(' ').filter(Boolean).map(Number).slice(1, -1), most = all.toSorted((a, b) => a - b)[all.length >> 1]; return all.filter(x => Math.abs(x - most) > most / 6) },
    /** All of its voice is on the tape, and nothing else. */
    whole: async what => { const lack = await me.missing(); is(what, Math.abs(lack) < 0.35, `${lack.toFixed(2)} s missing, ${now.words}` + (Math.abs(lack) < 0.35 ? '' : ', begun and first sound: ' + await lab('[string][Tape]::Starts + " " + [Tape]::First') + ', a second later ' + (await wait(1000), await me.missing()).toFixed(2))) },
    /** A click with the mouse on the app's own speaker button of that reply. */
    click: async id => { await lab('[Mouse]::IsOnSpeaker = $true; [Mouse]::IsDown = $true'); await wait(70); page.tell('click ' + id); await lab('[Mouse]::IsDown = $false') },
    mouse: (over, down) => lab(`[Mouse]::IsOverIt = $${over}; [Mouse]::IsDown = $${down}`),
    /** A click on the microphone, as Windows and the app take it: it waits where the player
     *  holds it back, and what is not paused by then is ended. Whether it was paused. */
    mic: async () => {
      const n = page.said.length
      await lab('[Mouse]::IsOverIt = $true; [Mouse]::Ask()')
      const isPaused = /^Pause/.test(me.clicks(n).at(-1) ?? '')
      if (!isPaused) page.tell('stop')
      page.tell('mic busy'); await me.mouse(true, true); await wait(90); await me.mouse(true, false)
      return isPaused
    },
    /** What the app's own buttons were pressed to do since `n` lines ago. */
    clicks: n => page.said.slice(n).filter(l => l.includes(' clicked ')).map(l => l.replace(/^\d+ clicked /, '')),
    says: async () => { const n = page.said.length, is = l => l.includes(' names '); page.tell('say'); if (!await me.until(() => page.said.slice(n).some(is), 5)) throw Error('the stand-in does not answer'); return page.said.slice(n).find(is).replace(/^\d+ names /, '') },
    /** As if nothing had been read yet. */
    anew: async () => { page.tell('stop'); page.tell('mic free'); await me.mouse(false, false); await wait(100); await lab('Clear-All; Set-Loud'); await wait(150); await look() },
    /** As if so much time had passed: every time the helper has noted, in its script and in its C#, lies that much further back. */
    later: async seconds => {
      const moved = await lab(`& { $ago = [TimeSpan]::FromSeconds(${seconds}); $old = [DateTime]::UtcNow.AddDays(-1); ` +
        'foreach ($v in @(Get-Variable -Scope Script)) { if ($v.Value -is [DateTime] -and $v.Value -gt $old) { $v.Value = $v.Value - $ago; $v.Name } }; ' +
        "foreach ($f in [Tape], [Hush], [Ear], [Mic] | ForEach-Object { $_.GetFields('Public,NonPublic,Static') }) { $x = $f.GetValue($null); " +
        'if ($x -is [DateTime] -and $x -gt $old) { $f.SetValue($null, $x - $ago); $f.Name } elseif ($x -is [long] -and $x -gt $old.Ticks -and $x -ne [long]::MaxValue) { $f.SetValue($null, $x - $ago.Ticks); $f.Name } } }')
      if (!moved.includes('lookedAt') || !moved.includes('loudTick')) throw Error('the times of the helper were not moved: ' + moved)
    },
    title: words => console.log('       ', at(), '---', words),
    end: async () => { clearInterval(timer); helper.stdin.end(); await Promise.race([new Promise(done => helper.on('exit', done)), wait(3000)]) },
  }
  // The first look is slow: Windows gets the page ready for it.
  await wait(300); await look()
  for (let i = 0; !now.state.match(/idle|reading|paused/) && ids.length && i < 20; i++) { await wait(200); await look() }
  if (slowly) await lab(`$script:quick = (Get-Command Get-Scene).ScriptBlock; function Get-Scene { $s = & $script:quick; Start-Sleep -Milliseconds ${slowly}; return $s }`)
  return me
}
export { pageOf, APP }
