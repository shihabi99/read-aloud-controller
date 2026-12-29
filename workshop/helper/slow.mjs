// What comes late must cost no word: looking for a beep is quick, the recorder goes first on
// a busy computer, and a sound output that opens slowly leaves one replay, not two.
import { is, end, limit } from '../lib/say.mjs'
import { made, run, tapeOf, swap } from '../lib/helper.mjs'
limit(60)
let t = swap(tapeOf(), 'int no = waveOutOpen(', 'Interlocked.Increment(ref Open); if (Late > 0) { int s = Late; Late = 0; Thread.Sleep(s); } int no = waveOutOpen(')
t = swap(t, 'waveOutClose(h);\n', 'waveOutClose(h); Interlocked.Decrement(ref Open);\n')
t = swap(t, 'public static bool IsOn {', 'public static volatile int Late; public static int Open; public static bool IsOn {')
const said = await run(made(`${t}
public static class Try {
  const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static;
  static void Keep(byte[] b) { typeof(Tape).GetMethod(~Keep~, F).Invoke(null, new object[] { b }); }
  static byte[] Voice(int ms, double amp) { int n = ms * 24; var b = new byte[n * 2]; for (int i = 0; i < n; i++) { double x = 0; for (int h = 1; h < 20; h++) x += Math.Sin(2 * Math.PI * 130 * h * i / 24000) / h; short v = (short)(amp * x / 2); if (Math.Abs((int)v) <= 6) v = 7; b[2 * i] = (byte)v; b[2 * i + 1] = (byte)(v >> 8); } return b; }
  // The longest look at a word of 390 ms with silence on both sides; the best of three.
  public static double Word() { double best = 1e9; for (int j = 0; j < 3; j++) { Tape.Clear(); Keep(Voice(1000, 5000)); Keep(new byte[200 * 48]); Keep(Voice(390, 5000)); Keep(new byte[45 * 48]); double top = 0; for (int k = 0; k < 3; k++) { var w = System.Diagnostics.Stopwatch.StartNew(); Keep(new byte[480]); top = Math.Max(top, w.Elapsed.TotalMilliseconds); } best = Math.Min(best, top); } return best; }
  public static void Feed(int s) { Tape.Clear(); var b = new byte[48000 * s]; for (int i = 0; i < b.Length / 2; i++) { short v = (short)(24 * Math.Sin(2 * Math.PI * 200 * i / 24000)); b[2 * i] = (byte)v; b[2 * i + 1] = (byte)(v >> 8); } Keep(b); }
  static volatile bool on; public static void Busy(int n) { on = true; for (int k = 0; k < n; k++) { var w = new Thread(() => { double x = 1; while (on) x = Math.Sqrt(x + 1); }); w.IsBackground = true; w.Start(); } } public static void Rest() { on = false; }
}`) + `
$plain = [Globalization.CultureInfo]::InvariantCulture
'word ' + [Try]::Word().ToString('0.0', $plain)
[Try]::Feed(6); [Tape]::Late = 1500; [Tape]::Play(0); Start-Sleep -Milliseconds 100; [void][Tape]::Still(); [Tape]::Play(4); $most = 0
for ($i = 0; $i -lt 10; $i++) { Start-Sleep -Milliseconds 150; if ($i -gt 4) { $most = [Math]::Max($most, [Tape]::Open) } }
'open ' + $most; [void][Tape]::Still()
# Its own process, on one core with eight threads that never rest.
$me = Get-Process -Id $PID; $me.ProcessorAffinity = [IntPtr]1; [Try]::Feed(1)
for ($k = 0; $k -lt 4; $k++) { [Tape]::Record($PID); [Tape]::Await(2000); Start-Sleep -Milliseconds 300; $a = [Tape]::Total; $w = [Diagnostics.Stopwatch]::StartNew(); [Try]::Busy(8); Start-Sleep -Milliseconds 2000; [Try]::Rest(); Start-Sleep -Milliseconds 400; $b = [Tape]::Total; $s = $w.Elapsed.TotalSeconds; [Tape]::Halt(); 'lost ' + [Math]::Round(1000 * ($s - ($b - $a))) }
'problem ' + [Tape]::Problem`)
const of = word => said.split('\n').map(l => l.trim().split(' ')).filter(w => w[0] === word).map(w => +w[1])
is('nothing went wrong', !said.includes('ERR'), said.slice(0, 600))
is('a short word is looked at in under 20 ms', of('word')[0] < 20, of('word').join(' ') + ' ms')
is('one replay at a time, also where the output opens slowly', of('open')[0] === 1, of('open').join(' '))
const lost = of('lost'); is('a busy computer costs no sound, in three rounds of four', lost.length === 4 && [...lost].sort((a, b) => a - b)[2] < 30, lost.join(' ') + ' ms')
end()
