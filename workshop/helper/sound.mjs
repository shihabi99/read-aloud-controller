// The tape by itself, on made-up sound: speeds keep the pitch, quick pauses lose
// nothing, the app's own beeps are taken out and the voice is left alone, the
// picture of the loudness is right and quick, the saved file can be played.
import fs from 'node:fs'
import { is, end, limit, ROOM } from '../lib/say.mjs'
import { made, run, tapeOf } from '../lib/helper.mjs'
limit(45)
const said = await run(made(`${tapeOf()}
public static class Try {
  const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static;
  const int Rate = 24000;
  static object Call(string name, params object[] with) { return typeof(Tape).GetMethod(name, F).Invoke(null, with); }
  static byte[] Bytes(double[] x) { var b = new byte[x.Length * 2]; for (int i = 0; i < x.Length; i++) { short v = (short)Math.Round(x[i]); b[2 * i] = (byte)v; b[2 * i + 1] = (byte)(v >> 8); } return b; }
  static double Two(double hz, int i) { return 0.6 * Math.Sin(2 * Math.PI * hz * i / Rate) + 0.4 * Math.Sin(4 * Math.PI * hz * i / Rate); }
  public static void Feed(double hz, int amp, int seconds) { var x = new double[Rate * seconds]; for (int i = 0; i < x.Length; i++) x[i] = amp * Two(hz, i); Call(~Keep~, Bytes(x)); }
  // How it would sound at a speed: length, pitch, and the biggest jump from one sample to the next (a click).
  public static string At(double by) {
    Tape.Speed = by; var m = typeof(Tape).GetMethod(~Next~, F); var a = new object[] { 0L, null }; var all = new List<byte>();
    for (;;) { var p = (byte[])m.Invoke(null, a); if (p.Length == 0) break; all.AddRange(p); }
    var d = all.ToArray(); int n = d.Length / 2, cross = 0, jump = 0; short last = 0;
    for (int i = 0; i < n; i++) { short v = BitConverter.ToInt16(d, 2 * i); if (last < 0 && v >= 0) cross++; jump = Math.Max(jump, Math.Abs(v - last)); last = v; }
    return string.Format(System.Globalization.CultureInfo.InvariantCulture, ~at {0} {1:0.00} {2:0} {3}~, by, n / (double)Rate, cross / (n / (double)Rate), jump);
  }
  static byte[] Pass(byte[] x) { Tape.Clear(); for (int i = 0; i < x.Length; i += 480) { var p = new byte[Math.Min(480, x.Length - i)]; Buffer.BlockCopy(x, i, p, 0, p.Length); Call(~Keep~, p); } return (byte[])Call(~Part~, 0L, int.MaxValue); }
  static double Tone(double a, double b, int n, int i) { double t = (double)i / n; return 9000 * Math.Sin(2 * Math.PI * (a + (b - a) * t / 2) * i / Rate) * Math.Min(1, Math.Min(i, n - i) / 60.0); }
  // A single note after a wait: how loud what is left of it is.
  public static string Note(double a, double b, int ms, int before) { var x = new double[Rate]; int n = ms * 24; for (int i = 0; i < n; i++) x[before * 24 + i] = Tone(a, b, n, i); var y = Pass(Bytes(x)); int top = 0; for (int i = 0; i < y.Length; i += 2) top = Math.Max(top, Math.Abs((int)BitConverter.ToInt16(y, i))); return ~note ~ + top; }
  // Phrases with rests, a beep in the middle rest: only the beep may go.
  public static string Talk() {
    var x = new double[Rate * 5]; var beep = new bool[x.Length];
    foreach (int from in new[] { 0, 48000, 84000 }) for (int i = 0; i < 24000; i++) x[from + i] = 5000 * Two(110 + 40 * Math.Sin(i / 3000.0), i) * (0.6 + 0.4 * Math.Sin(i / 900.0)) * Math.Min(1, Math.Min(i, 24000 - i) / 200.0);
    for (int i = 0; i < 1600; i++) { x[36000 + i] = Tone(980, 980, 1600, i); beep[36000 + i] = true; }
    var all = Bytes(x); var y = Pass(all); int off = (all.Length - y.Length) / 2, left = 0, hurt = 0;
    for (int i = 0; i < y.Length / 2; i++) { short got = BitConverter.ToInt16(y, 2 * i), had = BitConverter.ToInt16(all, 2 * (i + off)); if (beep[i + off]) left = Math.Max(left, Math.Abs((int)got)); else if (got != had) hurt++; }
    return ~talk ~ + left + ~ ~ + hurt;
  }
  public static string Picture() {
    Tape.Clear(); var x = new double[Rate * 6]; for (int i = 0; i < x.Length; i++) x[i] = (i < x.Length / 2 ? 1000 : 8000) * Two(150, i); Call(~Keep~, Bytes(x));
    string small = Tape.Picture(6); var reel = (Reel)typeof(Tape).GetField(~main~, F).GetValue(null); while (reel.blocks.Count < 1800) reel.blocks.Add(reel.blocks[0]); reel.written = 1800L * Rate * 2;
    var w = System.Diagnostics.Stopwatch.StartNew(); int n = Tape.Picture(120).Length; return ~picture ~ + small + ~ ~ + n + ~ ~ + w.ElapsedMilliseconds;
  }
}`) + `
$plain = [Globalization.CultureInfo]::InvariantCulture
[Try]::Feed(200, 8000, 6)
foreach ($x in 1, 0.75, 1.25, 1.5, 1.75, 2) { [Try]::At($x) }
[Tape]::Save('${ROOM}/saved.wav')
# As quiet as nobody hears it, but really played.
[Tape]::Clear(); [Tape]::Speed = 1; [Try]::Feed(200, 24, 12)
foreach ($x in 1, 2, 0.75) { [Tape]::Speed = $x; [Tape]::Play(1); Start-Sleep -Milliseconds 300; $a = [Tape]::Now; $w = [Diagnostics.Stopwatch]::StartNew(); Start-Sleep -Milliseconds 900; $b = [Tape]::Now; $t = $w.Elapsed.TotalSeconds; $c = [Tape]::Still(); 'play ' + $x.ToString($plain) + ' ' + (($b - $a) / $t).ToString('0.00', $plain) + ' ' + ($c - $b).ToString('0.00', $plain) }
[Tape]::Speed = 1; $at = 1.0; $back = 0; $w = [Diagnostics.Stopwatch]::StartNew(); $on = 0
for ($i = 0; $i -lt 8; $i++) { $s = $w.Elapsed.TotalSeconds; [Tape]::Play($at); Start-Sleep -Milliseconds 200; $n = [Tape]::Still(); $on += $w.Elapsed.TotalSeconds - $s; if ($n -lt $at) { $back++ }; $at = $n }
'quick ' + $back + ' ' + ($at - 1).ToString('0.00', $plain) + ' ' + $on.ToString('0.00', $plain) + ' ' + [Tape]::Problem
[Try]::Note(980, 980, 64, 300); [Try]::Note(700, 1100, 120, 300); [Try]::Note(1000, 1000, 64, 0); [Try]::Note(140, 150, 200, 300)
[Try]::Talk(); [Try]::Picture()`)
const all = said.split('\n').map(l => l.trim().split(' ')), of = word => all.filter(w => w[0] === word).map(w => w.slice(1))
is('nothing went wrong', !said.includes('ERR'), said.slice(0, 600))
const speeds = of('at').map(w => w.map(Number))
is('six speeds', speeds.length === 6, said.slice(0, 300))
for (const [by, long, pitch, jump] of speeds) is(`at ${by}: as long as it should be, same pitch, no click`, Math.abs(long - 6 / by) < 0.15 && Math.abs(pitch - 400) < 8 && jump < 900, `${long} s, ${pitch} waves a second, jump ${jump}`)
for (const [by, went, more] of of('play')) is(`really played at ${by}`, Math.abs(went - by) < 0.25 * by && more >= -0.01 && more < 0.3, `went ${went} s a second, ${more} s more on pausing`)
const [back, moved, on, problem] = of('quick')[0] ?? []
is('8 quick pauses: never back, and on by what was heard', back === '0' && moved > 0.4 && +moved <= +on + 0.05 && !problem, said.split('\n').find(l => l.startsWith('quick')))
const notes = of('note').map(w => +w[0])
is('beeps are taken out: a steady one, a rising one, one at the very start', notes.length === 4 && notes.slice(0, 3).every(x => x < 7), notes.join(' '))
is('a low note like a voice stays', notes[3] > 8000, notes.join(' '))
is('between phrases only the beep goes, no word is touched', of('talk')[0]?.join(' ') === '0 0', of('talk')[0]?.join(' '))
const [small, count, ms] = of('picture')[0] ?? []
is('the picture shows the quiet and the loud half', /^(1[0-4]){3}99(9\d){2}$/.test(small ?? '') || /^(1[0-4]){3}(9\d){3}$/.test(small ?? ''), small)
is('half an hour of it takes under 1.5 s', count === '240' && +ms < 1500, `${count} ${ms} ms`)
const file = fs.readFileSync(ROOM + '/saved.wav'), long = file.length - 44
is('the saved file is sound any player takes', file.toString('latin1', 0, 4) === 'RIFF' && file.readUInt32LE(4) === file.length - 8 && file.toString('latin1', 8, 16) === 'WAVEfmt ' && file.readUInt32LE(24) === 24000 && file.readUInt32LE(40) === long && long === 6 * 48000, `${file.length} bytes`)
end()
