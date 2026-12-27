// The shortcuts, without the keyboard: Windows is played by a stand-in that notes
// which combinations are asked for, and tells of presses. Whether Windows itself
// gives them, and what the program in front sees of them, only ../keys.mjs can say.
import { is, end, limit } from '../lib/say.mjs'; import { run, scriptOf } from '../lib/helper.mjs'
limit(40)
const all = scriptOf(''), from = all.indexOf('public static class Keys {'), to = all.indexOf('public static class Ear {')
if (from < 0 || to < from) throw Error('the shortcuts are made in another way now')
const own = all.slice(from, to)
  // scriptOf has cut the asking out: put in again, to the stand-in.
  .replace(/([Ii]sOurs(?:\[\w+\])? = |if \()false/, (_, before) => before + 'ASKED').replace(/\[DllImport[^\]]*\] static extern [^;]*;/g, '')
const asking = /for \(int i/.test(own) ? 'Fake.Ask(i + 1, (uint)With[i], (uint)Key[i])' : 'Fake.Ask(1, 0x4006, 0x20)'
const said = await run(`Add-Type -TypeDefinition (@'
using System; using System.Threading; using System.Collections.Generic; using System.Runtime.InteropServices;
${own.replace('ASKED', asking).replace('public struct Note', `
  static bool UnregisterHotKey(IntPtr of, int id) { Fake.Drop(id); return true; }
  static bool PeekMessage(out Note note, IntPtr of, uint from, uint to, uint how) { note = new Note(); int id = Fake.Next(); if (id == 0) return false; note.What = 0x312; note.A = new IntPtr(id); return true; }
  static uint MsgWaitForMultipleObjects(uint count, IntPtr on, bool all, uint ms, uint what) { Thread.Sleep(20); return 0; }
  static void keybd_event(byte key, byte scan, uint how, UIntPtr with) { if (how == 0) Fake.Guards++; }
  public struct Note`)}
public static class Fake {
  static readonly object gate = new object(); static readonly Dictionary<int, string> held = new Dictionary<int, string>(); static readonly Queue<int> pressed = new Queue<int>();
  public static int Guards; public static string Taken = ~~;
  public static bool Ask(int id, uint with, uint key) { string name = with.ToString(~x~) + ~+~ + key.ToString(~x~); lock (gate) { if (name == Taken) return false; held[id] = name; return true; } }
  public static void Drop(int id) { lock (gate) held.Remove(id); }
  public static int Next() { lock (gate) return pressed.Count > 0 ? pressed.Dequeue() : 0; }
  public static void Press(string name) { lock (gate) foreach (var one in held) if (one.Value == name) pressed.Enqueue(one.Key); }
  public static string Held() { lock (gate) { var all = new List<string>(held.Values); all.Sort(); return string.Join(~ ~, all.ToArray()); } }
}
'@).Replace('~', [string][char]34)
[Fake]::Taken = '4007+25'
[Keys]::Set($true); Start-Sleep -Milliseconds 300; 'one taken: ' + [Fake]::Held()
[Fake]::Taken = ''; Start-Sleep -Milliseconds 200; 'held: ' + [Fake]::Held()
foreach ($one in '4006+20', '4007+25', '4007+27') { 'press ' + $one; [Fake]::Press($one); Start-Sleep -Milliseconds 150 }
'guards: ' + [Fake]::Guards
[Keys]::Set($false); Start-Sleep -Milliseconds 200; 'hidden: ' + [Fake]::Held() + '.'`.split('\n').join('\n'))
const line = start => said.split(/\r?\n/).map(l => l.trim()).find(l => l.startsWith(start)) ?? said.slice(0, 600)
const after = what => /^!/.test(said.split('press ' + what)[1]?.trim() ?? '') ? said.split('press ' + what)[1].trim().split(/\s/)[0] : 'nothing'
is('play, back and forward are asked for: Ctrl+Shift+Space, and Ctrl+Shift+Alt with the arrows', line('held:') === 'held: 4006+20 4007+25 4007+27', line('held:'))
is('one that another program has does not hold up the others', line('one taken:') === 'one taken: 4006+20 4007+27', line('one taken:'))
is('Ctrl+Shift+Space says play or pause', after('4006+20') === '!key', after('4006+20'))
is('the left arrow says back', after('4007+25') === '!back', after('4007+25'))
is('the right arrow says forward', after('4007+27') === '!forward', after('4007+27'))
is('the program in front gets the key without a meaning each time', line('guards:') === 'guards: 3', line('guards:'))
is('hidden: all are free again', line('hidden:') === 'hidden: .', line('hidden:'))
end()
