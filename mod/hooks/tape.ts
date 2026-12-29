// C# the helper compiles: records one app's own sound (its process and
// children, through Windows' per-process loopback) into memory while told to,
// and plays it again from any point, also while more is recorded. Hush turns
// that app down so far that nobody hears it while it reads on; the recording is
// turned up by as much. Only Save writes to disk.
// '~' stands for a double quote, which the helper puts back.
export const TAPE_SOURCE = `
using System; using System.Collections.Generic; using System.IO; using System.Threading; using System.Runtime.InteropServices;
[ComImport, Guid(~94EA2B94-E9CC-49E0-C0FF-EE64CA8F5B90~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAgileObject { }
[ComImport, Guid(~72A22D78-CDE4-431D-B8CC-843A71199B6D~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IActivateOp { void GetActivateResult(out int hr, [MarshalAs(UnmanagedType.IUnknown)] out object found); }
[ComImport, Guid(~41D949AB-9862-444A-80F6-C261334DA5EB~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IActivateDone { void ActivateCompleted(IActivateOp op); }
[ComImport, Guid(~1CB9AD4C-DBFA-4C32-B178-C2F568A703B2~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAudioClient {
  void Initialize(int mode, uint flags, long buffer, long period, IntPtr format, IntPtr session);
  void GetBufferSize(out uint n); void GetStreamLatency(out long n); void GetCurrentPadding(out uint n);
  void IsFormatSupported(int mode, IntPtr format, out IntPtr closest); void GetMixFormat(out IntPtr format);
  void GetDevicePeriod(out long a, out long b); void Start(); void Stop(); void Reset();
  void SetEventHandle(IntPtr h); void GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object found);
}
[ComImport, Guid(~C8ADBD64-E71E-48A0-A4DE-185C395CD317~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface ICaptureClient {
  void GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong at, out ulong time);
  void ReleaseBuffer(uint frames); void GetNextPacketSize(out uint frames);
}
[ComImport, Guid(~BCDE0395-E52F-467C-8E3D-C4579291692E~)] public class Devices { }
[ComImport, Guid(~A95664D2-9614-4F35-A746-DE8DB63617E6~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDevices { void EnumAudioEndpoints(int flow, int state, out IDeviceList list); }
[ComImport, Guid(~0BD7A1BE-7A1A-44DB-8397-CC5392387B5E~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDeviceList { void GetCount(out int n); void Item(int i, out IDevice device); }
[ComImport, Guid(~D666063F-1587-4E43-81F1-B948E807363F~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDevice { void Activate(ref Guid id, int how, IntPtr with, [MarshalAs(UnmanagedType.IUnknown)] out object found); }
[ComImport, Guid(~77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface ISessions { void A(); void B(); void GetSessionEnumerator(out ISessionList list); }
[ComImport, Guid(~E2F5BB11-0570-40CA-ACDD-3AA01277DEE8~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface ISessionList { void GetCount(out int n); void GetSession(int i, [MarshalAs(UnmanagedType.IUnknown)] out object session); }
[ComImport, Guid(~BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface ISession { void A(); void B(); void C(); void D(); void E(); void F(); void G(); void H(); void I(); void J(); void K(); void GetProcessId(out int pid); }
[ComImport, Guid(~87CE5498-68D6-44E5-9215-6DA47EF883D8~), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IVolume { void SetMasterVolume(float level, ref Guid why); void GetMasterVolume(out float level); void SetMute(int on, ref Guid why); void GetMute(out int on); }
public static class Hush {
  // So low nobody sets it: a session at or under Edge was turned down here, and
  // says itself how loud it was, even after the helper that did it was killed.
  const float Low = 0.001f, Edge = 0.0011f;
  public static bool IsDown; static DateTime lookedAt;
  // Open for as long as a helper keeps the app turned down, so that one of
  // another session does not turn it up. Windows closes it for a killed one.
  static readonly string note = Path.Combine(Path.GetTempPath(), ~read-aloud-control.level~); static FileStream mine;
  static bool Take() {
    if (mine != null) return true;
    try { mine = new FileStream(note, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None, 8, FileOptions.DeleteOnClose); return true; }
    catch (Exception) { return false; }
  }
  static void Leave() { if (mine != null) mine.Dispose(); mine = null; }
  static List<IVolume> Volumes() {
    var pids = new List<int>(); foreach (var p in System.Diagnostics.Process.GetProcessesByName(~claude~)) pids.Add(p.Id);
    var all = new List<IVolume>(); IDeviceList devices; ((IDevices)new Devices()).EnumAudioEndpoints(0, 1, out devices); int n; devices.GetCount(out n);
    for (int i = 0; i < n; i++) try {
      IDevice device; devices.Item(i, out device); object found; Guid id = typeof(ISessions).GUID; device.Activate(ref id, 23, IntPtr.Zero, out found);
      ISessionList list; ((ISessions)found).GetSessionEnumerator(out list); int m; list.GetCount(out m);
      for (int j = 0; j < m; j++) try { object one; list.GetSession(j, out one); int pid; ((ISession)one).GetProcessId(out pid); if (pids.Contains(pid)) all.Add((IVolume)one); } catch { }
    } catch { }
    return all;
  }
  static float Level(IVolume v) { float x; v.GetMasterVolume(out x); return x; }
  static bool IsLow(float x) { return x > 0 && x <= Edge; }
  // Each session by its own measure: they may differ, on two devices say.
  public static bool Down() { lock (gate) {
    if (!Take()) return false; Guid why = Guid.Empty; bool any = IsDown;
    foreach (var v in Volumes()) try { float x = Level(v); if (x <= 0) continue; if (!IsLow(x)) v.SetMasterVolume(x * Low, ref why); any = true; } catch { }
    if (any) { Tape.Gain = 1 / Low; IsDown = true; } else Leave();
    return any;
  } }
  // Also turns up what a killed helper left low: looked for every few seconds.
  public static void Up() { lock (gate) {
    Tape.Gain = 1; if (!IsDown && (DateTime.UtcNow - lookedAt).TotalSeconds < 3 || !Take()) return;
    lookedAt = DateTime.UtcNow; Guid why = Guid.Empty;
    foreach (var v in Volumes()) try { float x = Level(v); if (IsLow(x)) v.SetMasterVolume(Math.Min(1, x / Low), ref why); } catch { }
    IsDown = false; Leave();
  } }
  // Where the app was closed, or its headset went, while it was turned down, there is
  // nothing to turn up: Windows remembers that volume, and gives it to the app's next
  // sound there. So as a reading begins such a sound is looked for often, until the voice
  // is heard. The person's own volume is never as low as ours: it is left alone.
  static readonly object gate = new object(); static Thread watcher; static DateTime since;
  public static void Watch() {
    lock (gate) {
      since = DateTime.UtcNow; if (watcher != null) return;
      watcher = new Thread(Look); watcher.IsBackground = true; watcher.SetApartmentState(ApartmentState.MTA); watcher.Start();
    }
  }
  static void Look() {
    for (;;) {
      lock (gate) {
        double gone = (DateTime.UtcNow - since).TotalSeconds; if (gone > 10 || gone > 1 && Tape.VoiceAgo < gone) { watcher = null; return; }
        Guid why = Guid.Empty;
        if (!IsDown) try { foreach (var v in Volumes()) { float x = Level(v); if (IsLow(x) && Take()) v.SetMasterVolume(Math.Min(1, x / Low), ref why); } } catch { } finally { Leave(); }
      }
      Thread.Sleep(40);
    }
  }
  public static bool WasLeft() {
    if (IsDown || !Take()) return false; bool any = false;
    foreach (var v in Volumes()) try { any |= IsLow(Level(v)); } catch { }
    Leave(); return any;
  }
}
public class Done : IActivateDone, IAgileObject {
  public ManualResetEvent Ready = new ManualResetEvent(false); public int Hr; public object Found;
  public void ActivateCompleted(IActivateOp op) { try { op.GetActivateResult(out Hr, out Found); } catch (Exception e) { Hr = Marshal.GetHRForException(e); } Ready.Set(); }
}
public class Reel { public readonly List<byte[]> blocks = new List<byte[]>(); public long written, loudAt, looked, from = -1; public int still = 99; }
public static class Tape {
  [DllImport(~Mmdevapi.dll~, ExactSpelling = true, PreserveSig = false)]
  static extern void ActivateAudioInterfaceAsync([MarshalAs(UnmanagedType.LPWStr)] string path, ref Guid id, IntPtr how, IActivateDone done, out IActivateOp op);
  const int Rate = 24000, Size = 2, Second = Rate * Size, Most = 1800;
  static Reel main = new Reel(), next, fresh; static readonly object gate = new object();
  static volatile bool isOn, isReady; static Thread worker; static volatile int turn; static int source;
  static volatile float gain = 1; static float used = 1, before; static long changedAt;
  // By how much the recording is turned up, as the app is turned down.
  public static float Gain { get { return gain; } set { if (value == gain) return; Interlocked.Exchange(ref changedAt, DateTime.UtcNow.Ticks); gain = value; } }
  // Set the moment the app stops reading: its own beeps stay off the tape.
  static volatile bool isMuted; static long muteAt = long.MaxValue;
  public static void Mute() { isMuted = true; }
  public static void Unmute() { Interlocked.Exchange(ref muteAt, long.MaxValue); isMuted = false; }
  // In a moment, as the last sound is still on its way.
  public static void MuteIn(int ms) { Interlocked.CompareExchange(ref muteAt, DateTime.UtcNow.AddMilliseconds(ms).Ticks, long.MaxValue); }
  static bool IsMutedNow() { if (DateTime.UtcNow.Ticks >= Interlocked.Read(ref muteAt)) { isMuted = true; Interlocked.Exchange(ref muteAt, long.MaxValue); } return isMuted; }
  // Off for the length of a pause; Wake, as the app reads on, loses no word.
  static volatile bool isAsleep; public static void Sleep() { Stop(); isAsleep = true; }
  public static void Wake() { Unmute(); if (isAsleep) Record(source); Hush.Watch(); }
  // The program to record: known from each look, before anything is read.
  public static int Source { set { if (!isOn) source = value; } }
  // The person has started a reply with the app's own button: recorded from here on, beside
  // what there is, until a look has seen it and takes it over (Begin). That may be later
  // than the first word.
  public static void Fresh() {
    Interlocked.Exchange(ref oldUntil, isOn && LoudAgo < 0.5 ? DateTime.UtcNow.AddMilliseconds(300).Ticks : 0);
    lock (gate) { fresh = new Reel(); beganAt = DateTime.UtcNow.Ticks; firstAt = 0; }
    if (source != 0) Record(source);
  }
  // Seen in no look, and silent for 20 s: nothing is to be waited for any more.
  static bool IsLost { get { lock (gate) return fresh != null && LoudAgo > 20 && DateTime.UtcNow.Ticks - beganAt > 20 * 10000000L; } }
  // How long nothing but silence came in, in seconds.
  public static double Silence { get { lock (gate) { var r = next ?? main; return (double)(r.written - r.loudAt) / Second; } } }
  // When the app was last heard, whether that was kept or not.
  static long loudTick; public static double LoudAgo { get { return (DateTime.UtcNow.Ticks - Interlocked.Read(ref loudTick)) / 1e7; } }
  // The same, but that a recorder was started does not count.
  static long voiceTick; public static double VoiceAgo { get { return (DateTime.UtcNow.Ticks - Interlocked.Read(ref voiceTick)) / 1e7; } }
  public static string Problem = ~~;
  public static double Total { get { lock (gate) return (double)main.written / Second; } }
  // A reply cut off early is read from its start again: that goes on a reel of
  // its own, which takes over once it holds more. One loaded anew because the person
  // asked for it takes over only when it is all there: the old one is heard until then.
  static bool isAnew;
  public static void Again(bool anew) { lock (gate) { next = new Reel(); fresh = null; isAnew = anew; } }
  // The app has begun the same reply again, unasked. What sounds still is the end of before.
  public static void Slip() { Interlocked.Exchange(ref oldUntil, DateTime.UtcNow.AddMilliseconds(300).Ticks); lock (gate) { isAnew = next != null && isAnew; next = new Reel(); if (fresh != null) fresh = new Reel(); } }
  // False where the new one holds next to nothing, or had no room for all of it.
  public static bool Take(double least) { lock (gate) { if (next == null || next.loudAt < Second * Math.Max(0.5, least) || next.blocks.Count >= Most) return false; main = next; next = null; return true; } }
  public static void Drop() { lock (gate) next = null; }
  public static bool IsAgain { get { lock (gate) return next != null; } }
  public static bool IsFull { get { lock (gate) return main.blocks.Count >= Most; } }
  public static void Clear() { lock (gate) { main = new Reel(); next = fresh = null; } }
  // A reply was started at that moment, maybe over another one: what sounds then,
  // up to a short silence, is the end of that one. Else it would begin the tape,
  // with the whole wait for the first word behind it.
  static long oldUntil; static int calm;
  // For the log: how often a recording was begun, and after how many ms the first sound
  // of the last one came (-1: none yet).
  public static int Starts; static long beganAt, firstAt; public static long First { get { lock (gate) return firstAt == 0 ? -1 : (firstAt - beganAt) / 10000; } }
  public static void Begin(DateTime at) { Interlocked.Exchange(ref oldUntil, at == DateTime.MinValue ? 0 : at.AddMilliseconds(300).Ticks); Clear(); lock (gate) { Starts++; beganAt = DateTime.UtcNow.Ticks; firstAt = 0; } Hush.Watch(); }
  // The same for one that was caught as it began: what came in since is its beginning.
  public static void Begin(DateTime at, bool isCaught) {
    lock (gate) if (isCaught && fresh != null) { main = fresh; next = fresh = null; Starts++; return; }
    Begin(at);
  }
  static bool IsOld(bool isLoud, int length) {
    if (DateTime.UtcNow.Ticks >= Interlocked.Read(ref oldUntil)) { calm = 0; return false; }
    calm = isLoud ? 0 : calm + length; if (calm > Second * 3 / 50) Interlocked.Exchange(ref oldUntil, 0);
    return true;
  }
  static bool IsQuiet(byte[] part, int at) { return Math.Abs((int)BitConverter.ToInt16(part, at)) <= 6; }
  // One block a second, up to half an hour. The wait before speech is left out.
  static void Keep(byte[] part) {
    lock (gate) {
      var r = fresh ?? next ?? main;
      if (r.written == 0) { int i = 0; while (i < part.Length && IsQuiet(part, i)) i += Size; if (i >= part.Length) return; if (firstAt == 0) firstAt = DateTime.UtcNow.Ticks; }
      for (int i = 0; i < part.Length; i += Size) if (!IsQuiet(part, i)) r.loudAt = r.written + i;
      foreach (byte one in part) {
        if (r.written % Second == 0) { if (r.blocks.Count >= Most) return; r.blocks.Add(new byte[Second]); }
        r.blocks[(int)(r.written / Second)][r.written % Second] = one; r.written++;
      }
      DropBeeps(r);
      if (next != null && !isAnew && next.written > main.written) { main = next; next = null; }
    }
  }
  static short Sample(Reel r, long i) { long at = i * Size; return BitConverter.ToInt16(r.blocks[(int)(at / Second)], (int)(at % Second)); }
  // The app reading aloud puts a 70 ms beep after some phrases, with no
  // microphone in use. A short pure tone with silence on both sides is no
  // voice: it is blanked.
  static void DropBeeps(Reel r) {
    const int Step = Rate / 200, Calm = 10;
    while (true) {
      if (r.looked > r.written / Size) { r.looked = r.written / Size / Step * Step; r.from = -1; r.still = 0; }
      if ((r.looked + Step) * Size > r.written) return;
      bool isStill = true; for (int i = 0; i < Step && isStill; i++) isStill = Math.Abs((int)Sample(r, r.looked + i)) <= 6;
      if (!isStill) { if (r.still >= Calm) r.from = r.looked; r.still = 0; }
      else if (++r.still == Calm && r.from >= 0) {
        long to = r.looked - (Calm - 1) * Step;
        if (to - r.from <= Rate * 2 / 5 && IsTone(r, r.from, to)) {
          if (r.from < Step * 2) { r.written = r.loudAt = r.looked = 0; r.from = -1; r.still = 99; r.blocks.Clear(); return; }
          for (long i = r.from * Size; i < to * Size; i++) r.blocks[(int)(i / Second)][i % Second] = 0;
        }
        r.from = -1;
      }
      r.looked += Step;
    }
  }
  static bool IsTone(Reel r, long from, long to) {
    const int Span = Rate / 50; double tones = 0, all = 0;
    for (long at = from; at < to; at += Span) {
      int n = (int)Math.Min(Span, to - at); if (n < Span / 2) break;
      double power = 0, weight = 0, top = 0; var x = new double[n];
      for (int i = 0; i < n; i++) { double w = 0.5 - 0.5 * Math.Cos(2 * Math.PI * (i + 0.5) / n); double v = Sample(r, at + i); x[i] = v * w; power += v * v * w; weight += w; }
      for (double hz = 500; hz < 4000; hz += 20) {
        double by = 2 * Math.Cos(2 * Math.PI * hz / Rate), one = 0, two = 0; for (int i = 0; i < n; i++) { double now = x[i] + by * one - two; two = one; one = now; }
        top = Math.Max(top, (one * one + two * two - by * one * two) * 2 / (power * weight + 1));
      }
      all += power; if (top > 0.8) tones += power;
    }
    return all > 0 && tones / all > 0.7;
  }
  // Drops the silence recorded after the last word.
  public static void Trim() {
    lock (gate) {
      long end = main.written; while (end >= Size && IsQuiet(main.blocks[(int)((end - Size) / Second)], (int)((end - Size) % Second))) end -= Size;
      main.written = Math.Min(main.written, end + Second / 5 / Size * Size);
      int need = (int)((main.written + Second - 1) / Second); if (main.blocks.Count > need) main.blocks.RemoveRange(need, main.blocks.Count - need);
    }
  }
  // Back to a length it had: what was taken in since is no part of the reply.
  public static void Cut(double to) {
    lock (gate) {
      long end = (long)(to * Second + 0.5) / Size * Size; if (end >= main.written) return;
      main.written = end; main.loudAt = Math.Min(main.loudAt, end); int need = (int)((end + Second - 1) / Second); if (main.blocks.Count > need) main.blocks.RemoveRange(need, main.blocks.Count - need);
    }
  }
  public static bool IsOn { get { return isOn; } }
  public static void Record(int pid) {
    Unmute(); isAsleep = false; if (isOn) return; isReady = false; isOn = true; source = pid; int my = ++turn; Interlocked.Exchange(ref loudTick, DateTime.UtcNow.Ticks);
    worker = new Thread(() => { try { Run(pid, my); } catch (Exception e) { Problem = e.Message; } if (my == turn) isOn = false; });
    worker.IsBackground = true; worker.SetApartmentState(ApartmentState.MTA); worker.Start();
  }
  // Waits until sound is taken in, so the first word is not lost.
  public static void Await(int ms) { for (int i = 0; i < ms && isOn && !isReady && worker != null; i += 5) Thread.Sleep(5); }
  public static void Halt() { lock (gate) fresh = null; Stop(); }
  static void Stop() { isAsleep = false; isOn = false; var w = worker; if (w != null) w.Join(1000); worker = null; }
  [DllImport(~avrt.dll~, CharSet = CharSet.Unicode)] static extern IntPtr AvSetMmThreadCharacteristics(string what, ref uint task);
  [DllImport(~avrt.dll~)] static extern bool AvRevertMmThreadCharacteristics(IntPtr how);
  static void Run(int pid, int my) {
    // Windows holds the sound for a few ms only: on a busy computer the recorder goes first.
    IntPtr first = IntPtr.Zero; uint task = 0; try { first = AvSetMmThreadCharacteristics(~Audio~, ref task); } catch { }
    IntPtr ask = Marshal.AllocHGlobal(12), how = Marshal.AllocHGlobal(24), format = Marshal.AllocHGlobal(18);
    IAudioClient client = null;
    try {
      Marshal.WriteInt32(ask, 0, 1); Marshal.WriteInt32(ask, 4, pid); Marshal.WriteInt32(ask, 8, 0);
      for (int i = 0; i < 24; i += 8) Marshal.WriteInt64(how, i, 0);
      Marshal.WriteInt16(how, 0, 65); Marshal.WriteInt32(how, 8, 12); Marshal.WriteIntPtr(how, 16, ask);
      Marshal.WriteInt16(format, 0, 3); Marshal.WriteInt16(format, 2, 1); Marshal.WriteInt32(format, 4, Rate);
      Marshal.WriteInt32(format, 8, Rate * 4); Marshal.WriteInt16(format, 12, 4); Marshal.WriteInt16(format, 14, 32); Marshal.WriteInt16(format, 16, 0);
      var done = new Done(); IActivateOp op; Guid id = typeof(IAudioClient).GUID;
      ActivateAudioInterfaceAsync(~VAD\\\\Process_Loopback~, ref id, how, done, out op);
      if (!done.Ready.WaitOne(3000)) throw new Exception(~no answer from Windows audio~);
      Marshal.ThrowExceptionForHR(done.Hr); client = (IAudioClient)done.Found;
      client.Initialize(0, 0x20000u | 0x40000u | 0x80000000u | 0x08000000u, 2000000, 0, format, IntPtr.Zero);
      using (var tick = new AutoResetEvent(false)) {
        client.SetEventHandle(tick.SafeWaitHandle.DangerousGetHandle());
        object found; Guid want = typeof(ICaptureClient).GUID; client.GetService(ref want, out found);
        var capture = (ICaptureClient)found; client.Start(); isReady = true;
        while (isOn && my == turn) {
          if (IsLost) { isAsleep = true; break; }
          tick.WaitOne(100); uint frames; capture.GetNextPacketSize(out frames);
          while (frames > 0) {
            IntPtr data; uint flags; ulong at, time; capture.GetBuffer(out data, out frames, out flags, out at, out time);
            var some = new float[frames]; if ((flags & 2) == 0) Marshal.Copy(data, some, 0, some.Length);
            capture.ReleaseBuffer(frames);
            byte[] part = Turned(some); bool isLoud = false; for (int i = 0; i < part.Length; i += Size) if (!IsQuiet(part, i)) { isLoud = true; long heardAt = DateTime.UtcNow.Ticks; Interlocked.Exchange(ref loudTick, heardAt); Interlocked.Exchange(ref voiceTick, heardAt); break; }
            if (!IsOld(isLoud, part.Length) && !IsMutedNow() && my == turn) Keep(part);
            capture.GetNextPacketSize(out frames);
          }
        }
        client.Stop();
      }
    } finally { if (first != IntPtr.Zero) AvRevertMmThreadCharacteristics(first); if (client != null) Marshal.ReleaseComObject(client); Marshal.FreeHGlobal(ask); Marshal.FreeHGlobal(how); Marshal.FreeHGlobal(format); }
  }
  static byte[] Turned(float[] some) {
    float peak = 0; foreach (float x in some) peak = Math.Max(peak, Math.Abs(x));
    // A change of the app's volume comes in 40 to 50 ms late: it shows as a
    // hundredfold step from one packet to the next.
    float want = gain; if (used != want) { double ms = (DateTime.UtcNow.Ticks - Interlocked.Read(ref changedAt)) / 1e4; if (ms > 80 || ms > 20 && (want > used ? peak < before / 100 : peak > before * 100)) used = want; }
    before = peak; float by = used;
    // Sound from just before the app was turned down is loud already.
    if (peak * by > 1.2f) by = 1;
    var part = new byte[some.Length * Size];
    for (int i = 0; i < some.Length; i++) {
      short y = (short)Math.Max(-32768, Math.Min(32767, Math.Round(some[i] * by * 32768.0))); part[2 * i] = (byte)y; part[2 * i + 1] = (byte)(y >> 8);
    }
    return part;
  }
  static byte[] Part(long at, int most) {
    lock (gate) {
      var part = new byte[Math.Max(0, Math.Min(most, main.written - at))];
      for (long i = 0; i < part.Length; ) {
        int skip = (int)((at + i) % Second); int n = (int)Math.Min(Second - skip, part.Length - i);
        Array.Copy(main.blocks[(int)((at + i) / Second)], skip, part, i, n); i += n;
      }
      return part;
    }
  }
  [DllImport(~winmm.dll~)] static extern int waveOutOpen(out IntPtr h, int device, IntPtr format, IntPtr tick, IntPtr with, int flags);
  [DllImport(~winmm.dll~)] static extern int waveOutPrepareHeader(IntPtr h, IntPtr head, int size);
  [DllImport(~winmm.dll~)] static extern int waveOutUnprepareHeader(IntPtr h, IntPtr head, int size);
  [DllImport(~winmm.dll~)] static extern int waveOutWrite(IntPtr h, IntPtr head, int size);
  [DllImport(~winmm.dll~)] static extern int waveOutReset(IntPtr h);
  [DllImport(~winmm.dll~)] static extern int waveOutClose(IntPtr h);
  [DllImport(~winmm.dll~)] static extern int waveOutGetPosition(IntPtr h, IntPtr time, int size);
  const int Chunk = Second / 25, Head = 48, Count = 4, Hop = Rate / 50, Reach = Rate / 100;
  static double speed = 1; public static double Speed { get { lock (gate) return speed; } set { lock (gate) speed = value; } }
  static short[] Samples(byte[] part) { var x = new short[part.Length / Size]; Buffer.BlockCopy(part, 0, x, 0, x.Length * Size); return x; }
  static byte[] Bytes(short[] x) { var part = new byte[x.Length * Size]; Buffer.BlockCopy(x, 0, part, 0, part.Length); return part; }
  // The next chunk at the chosen speed, the voice's pitch kept: short pieces of
  // the tape laid over each other where their waves fit best.
  static byte[] Next(ref long at, ref short[] carry) {
    double by = Speed; var made = new List<short>();
    // Caught up with what the app still reads: goes on at its pace, close behind.
    if (by > 1 && isOn) lock (gate) if (main.written - at < Second / 2) by = 1;
    while (by != 1 && made.Count < Chunk / Size) {
      long start = Math.Max(0, at - Reach * Size); short[] x = Samples(Part(start, (2 * Reach + 2 * Hop) * Size));
      if (x.Length < 2 * Reach + 2 * Hop) break;
      int best = (int)((at - start) / Size);
      if (carry != null) {
        double top = double.MinValue;
        for (int k = 0; k <= 2 * Reach; k += 2) {
          double fit = 0, power = 1; for (int i = 0; i < Hop; i += 4) { fit += (double)carry[i] * x[k + i]; power += (double)x[k + i] * x[k + i]; }
          fit /= Math.Sqrt(power); if (fit > top) { top = fit; best = k; }
        }
      }
      for (int i = 0; i < Hop; i++) made.Add(carry == null ? x[best + i] : (short)(carry[i] + (x[best + i] - carry[i]) * (double)i / Hop));
      carry = new short[Hop]; Array.Copy(x, best + Hop, carry, 0, Hop); at += (long)(Hop * by) * Size;
    }
    if (made.Count > 0) return Bytes(made.ToArray());
    short[] rest = Samples(Part(at, Chunk)); at += rest.Length * Size;
    if (carry != null) for (int i = 0; i < Hop && i < rest.Length; i++) rest[i] = (short)(carry[i] + (rest[i] - carry[i]) * (double)i / Hop);
    carry = null; return Bytes(rest);
  }
  static void Fade(byte[] part, bool isIn) {
    short[] x = Samples(part); int n = Math.Min(x.Length, Rate / 60);
    for (int i = 0; i < x.Length; i++) x[i] = (short)(x[i] * (isIn ? Math.Min(1.0, (double)i / n) : Math.Max(0.0, 1 - (double)i / n)));
    Buffer.BlockCopy(x, 0, part, 0, part.Length);
  }
  static void Write(IntPtr h, IntPtr head, byte[] part) {
    for (int k = 0; k < Head; k += 8) Marshal.WriteInt64(head, k, 0);
    Marshal.WriteIntPtr(head, 0, head + Head); Marshal.WriteInt32(head, 8, part.Length); Marshal.Copy(part, 0, head + Head, part.Length);
    waveOutPrepareHeader(h, head, Head); waveOutWrite(h, head, Head);
  }
  static Thread speaker; static volatile bool isSpeaking, hasEnded; static volatile int round; static double startedFrom; static long heard;
  // Plays from a point on, taking in what is recorded meanwhile.
  public static void Play(double from) {
    Still(); Problem = ~~; startedFrom = Math.Max(0, Math.Min(Total, from)); heard = 0; hasEnded = false; isSpeaking = true; int my = ++round;
    speaker = new Thread(() => { try { Speak((long)(startedFrom * Rate) * Size, my); } catch (Exception e) { if (my == round) Problem = e.Message; } if (my != round) return; hasEnded = true; if (isSpeaking) { Console.Out.WriteLine(~!~); Console.Out.Flush(); } });
    speaker.IsBackground = true; speaker.Start();
  }
  static void Speak(long at, int my) {
    IntPtr h, format = Marshal.AllocHGlobal(18), room = Marshal.AllocHGlobal(Count * (Head + Chunk));
    using (var tick = new AutoResetEvent(false)) {
      try {
        Marshal.WriteInt16(format, 0, 1); Marshal.WriteInt16(format, 2, 1); Marshal.WriteInt32(format, 4, Rate); Marshal.WriteInt32(format, 8, Second);
        Marshal.WriteInt16(format, 12, Size); Marshal.WriteInt16(format, 14, 16); Marshal.WriteInt16(format, 16, 0);
        int no = waveOutOpen(out h, -1, format, tick.SafeWaitHandle.DangerousGetHandle(), IntPtr.Zero, 0x50000); if (no != 0) throw new Exception(~no sound output (~ + no + ~)~);
        try {
          var sizes = new int[Count]; var moves = new long[Count]; short[] carry = null; bool isFirst = true;
          long first = at, sent = 0, done = 0; int oldest = 0, slot = 0; IntPtr time = format; long before = -1; var still = System.Diagnostics.Stopwatch.StartNew();
          for (;;) {
            // Exactly how far it was heard, also inside a chunk.
            Marshal.WriteInt32(time, 0, 4); waveOutGetPosition(h, time, 12); long played = (uint)Marshal.ReadInt32(time, 4);
            while (sizes[oldest] > 0 && (Marshal.ReadInt32(room + oldest * (Head + Chunk), 24) & 1) != 0) {
              done += sizes[oldest]; sent += moves[oldest]; sizes[oldest] = 0; waveOutUnprepareHeader(h, room + oldest * (Head + Chunk), Head); oldest = (oldest + 1) % Count;
            }
            double part = sizes[oldest] > 0 ? Math.Max(0, Math.Min(1, (double)(played - done) / sizes[oldest])) : 0;
            if (my != round) return; Interlocked.Exchange(ref heard, sent + (long)(part * moves[oldest]));
            // The sound device went, or the computer slept: a press starts anew.
            if (heard != before) { before = heard; still.Restart(); } else if (still.ElapsedMilliseconds > 5000) throw new Exception(~the sound output stopped~);
            if (!isSpeaking) {
              // Fades out instead of breaking off, which would click.
              byte[] tail = Part(first + Interlocked.Read(ref heard) / Size * Size, Chunk / 2); waveOutReset(h);
              for (int i = 0; i < Count; i++) waveOutUnprepareHeader(h, room + i * (Head + Chunk), Head);
              if (tail.Length > 0) { Fade(tail, false); Write(h, room, tail); Thread.Sleep(45); }
              return;
            }
            while (sizes[slot] == 0) {
              long was = at; byte[] some = Next(ref at, ref carry); if (some.Length == 0) break;
              if (isFirst) { Fade(some, true); isFirst = false; }
              Write(h, room + slot * (Head + Chunk), some); sizes[slot] = some.Length; moves[slot] = at - was; slot = (slot + 1) % Count;
            }
            if (sizes[oldest] == 0) return;
            tick.WaitOne(15);
          }
        } finally {
          waveOutReset(h); for (int i = 0; i < Count; i++) waveOutUnprepareHeader(h, room + i * (Head + Chunk), Head); waveOutClose(h);
        }
      } finally { Marshal.FreeHGlobal(format); Marshal.FreeHGlobal(room); }
    }
  }
  // The whole tape as a WAV file, at normal speed.
  public static void Save(string path) {
    byte[] sound = Part(0, int.MaxValue);
    using (var w = new BinaryWriter(new FileStream(path, FileMode.CreateNew))) {
      w.Write(0x46464952); w.Write(36 + sound.Length); w.Write(0x45564157); w.Write(0x20746D66); w.Write(16);
      w.Write((short)1); w.Write((short)1); w.Write(Rate); w.Write(Second); w.Write((short)Size); w.Write((short)16);
      w.Write(0x61746164); w.Write(sound.Length); w.Write(sound);
    }
  }
  // How loud the voice is at n places along the tape, two digits each. A moment
  // at each: over a longer stretch all speech is about as loud.
  public static string Picture(int n) {
    lock (gate) {
      long all = main.written / Size; if (n < 1 || all < n) return ~~;
      var level = new double[n]; double top = 1;
      for (int i = 0; i < n; i++) {
        long span = Math.Min(all / n, Rate / 5), from = all * i / n + (all / n - span) / 2; double sum = 0; int count = 0;
        for (long k = from; k < from + span; k += 4) { double v = Sample(main, k); sum += v * v; count++; }
        level[i] = Math.Sqrt(sum / Math.Max(1, count));
      }
      // Two or three louder than all the rest do not make that small.
      var order = (double[])level.Clone(); Array.Sort(order); top = Math.Max(top, order[(n - 1) * 97 / 100]);
      var made = new System.Text.StringBuilder(); foreach (double x in level) made.Append(((int)Math.Round(Math.Min(99, 99 * x / top))).ToString(~00~)); return made.ToString();
    }
  }
  public static bool IsPlaying { get { return speaker != null; } }
  public static bool HasEnded { get { return hasEnded; } }
  // Where the replay is, in seconds from the start.
  public static double Now { get { return Math.Min(Total, startedFrom + (double)Interlocked.Read(ref heard) / Second); } }
  public static double Still() {
    if (speaker == null) return Total; isSpeaking = false; speaker.Join(1000); double now = Now; speaker = null; return now;
  }
}
`
