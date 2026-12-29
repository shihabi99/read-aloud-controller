// C# that comes first in every helper. Each open conversation has a player with a
// helper of its own, but there is one app to press, to turn down and to record:
// so only one of the helpers, the host, does all that. The others hand on what
// their player says and what the host answers, and one of them takes over when
// the host is gone.
// To the host each player is a guest, its own too. What comes in waits in one
// line, presses before looks. "!" goes to all guests; after a press the others
// are told to look, so that every player shows the same.
// '~' stands for a double quote, which the helper puts back.
export const ROOM_SOURCE = `
using System; using System.Collections.Generic; using System.Diagnostics; using System.IO; using System.IO.Pipes; using System.Security.AccessControl; using System.Security.Principal; using System.Text; using System.Threading;
public static class Room {
  class Guest { public int No; public TextWriter To; public Stream Line; public bool IsGone, WantsKeys; public DateTime PressedAt; public readonly Queue<string> Out = new Queue<string>(); }
  class Word { public Guest By; public string Text; }
  // The number changes when old and new helpers could not talk to each other.
  const string Name = ~read-aloud-control.room.1~;
  static readonly string path = Name + ~.~ + Process.GetCurrentProcess().SessionId;
  static readonly object gate = new object();
  static readonly List<Word> words = new List<Word>(); static readonly List<Guest> guests = new List<Guest>();
  static TextWriter real; static StreamWriter up; static Guest own; static bool isHost; static int count;
  // Open for as long as there is a host; Windows closes it for a killed one.
  static EventWaitHandle seat;
  // What a new host has to be told again, and the question not answered yet.
  static string keys, speed, asked; static bool isSent;
  // The word being dealt with, whose it is, and how many seconds it has taken.
  static Word now; static int busy;
  static int signs, lookedBy, lookedSigns; static DateTime lookedAt;
  public static bool IsKnown;
  public static int By { get { lock (gate) return now != null && now.By != null ? now.By.No : 0; } }
  public static bool IsHere(int no) { lock (gate) return guests.Exists(delegate(Guest one) { return one.No == no; }); }
  public static bool WantsKeys { get { lock (gate) return guests.Exists(delegate(Guest one) { return one.WantsKeys; }); } }
  static bool Is(string line, string start) { return line.StartsWith(start, StringComparison.Ordinal); }
  static bool IsShortcut(string line) { return line == ~!key~ || line == ~!back~ || line == ~!forward~; }
  static bool IsPress(string line) { return Is(line, ~seek ~) || Is(line, ~move ~) || Array.IndexOf(new string[] { ~pause~, ~resume~, ~start~, ~again~, ~press~, ~new~, ~newest~, ~retry~, ~reload~, ~goto~ }, line) >= 0; }
  static void Run(ThreadStart what) { var one = new Thread(what); one.IsBackground = true; one.Start(); }

  // Comes back once this helper is the host.
  public static void Join() {
    real = Console.Out; Run(Listen);
    for (;;) {
      bool isFree; var one = new EventWaitHandle(false, EventResetMode.ManualReset, Name, out isFree);
      if (isFree) { seat = one; Host(); return; }
      one.Dispose();
      try { using (var line = new NamedPipeClientStream(~.~, path, PipeDirection.InOut, PipeOptions.Asynchronous)) { line.Connect(500); Follow(line); } } catch (Exception) { }
      Thread.Sleep(20);
    }
  }
  static void Follow(Stream line) {
    var to = new StreamWriter(line, new UTF8Encoding(false)); to.AutoFlush = true; var from = new StreamReader(line);
    try {
      lock (gate) {
        if (keys != null) to.WriteLine(keys); if (speed != null) to.WriteLine(speed);
        // A press the last host took with it is not done twice.
        if (asked != null) to.WriteLine(isSent ? ~find~ : asked);
        isSent = true; up = to;
      }
      string said;
      while ((said = from.ReadLine()) != null) {
        lock (gate) { if (Is(said, ~= ~)) asked = null; else if (Is(said, ~!speed ~)) speed = said.Substring(1); }
        real.WriteLine(said); real.Flush();
      }
    } finally { lock (gate) up = null; }
  }
  // What our own player says.
  static void Listen() {
    string line;
    while ((line = Console.In.ReadLine()) != null) lock (gate) {
      if (Is(line, ~keys ~)) keys = line; else if (Is(line, ~speed ~)) speed = line; else if (line != ~turn~ && line != ~forget~) { asked = line; isSent = false; }
      if (isHost) Put(own, line); else if (up != null) try { up.WriteLine(line); isSent = true; } catch (Exception) { }
    }
    lock (gate) if (isHost) { Leave(own); return; }
    Process.GetCurrentProcess().Kill();
  }

  static void Host() {
    lock (gate) {
      own = Enter(real, null); isHost = true;
      if (keys != null) Put(own, keys); if (speed != null) Put(own, speed); if (asked != null) Put(own, isSent ? ~find~ : asked);
    }
    Console.SetOut(new Voice()); Run(Receive); Run(Guard);
  }
  static void Receive() {
    var mine = new PipeSecurity(); mine.AddAccessRule(new PipeAccessRule(WindowsIdentity.GetCurrent().User, PipeAccessRights.FullControl, AccessControlType.Allow));
    for (;;) {
      NamedPipeServerStream line = null;
      try { line = new NamedPipeServerStream(path, PipeDirection.InOut, NamedPipeServerStream.MaxAllowedServerInstances, PipeTransmissionMode.Byte, PipeOptions.Asynchronous, 4096, 4096, mine); line.WaitForConnection(); }
      catch (Exception) { if (line != null) line.Dispose(); Thread.Sleep(200); continue; }
      Stream here = line;
      Run(delegate {
        var from = new StreamReader(here); var guest = Enter(new StreamWriter(here, new UTF8Encoding(false)), here);
        try { string said; while ((said = from.ReadLine()) != null) Put(guest, said); } catch (Exception) { }
        Leave(guest);
      });
    }
  }
  // Each guest is written to by a thread of its own: one that hangs holds up nobody.
  static Guest Enter(TextWriter to, Stream line) {
    var guest = new Guest { To = to, Line = line };
    lock (gate) { guest.No = ++count; guests.Add(guest); }
    Run(delegate {
      try {
        for (;;) {
          string said; lock (guest.Out) { while (guest.Out.Count == 0) { if (guest.IsGone) return; Monitor.Wait(guest.Out); } said = guest.Out.Dequeue(); }
          guest.To.WriteLine(said); guest.To.Flush();
        }
      } catch (Exception) { Leave(guest); }
    });
    return guest;
  }
  static void Leave(Guest guest) {
    lock (gate) {
      if (guest.IsGone) return; guest.IsGone = true; guests.Remove(guest);
      // Somebody else may want the shortcuts still, or nobody any more.
      words.Add(new Word { Text = ~keys~ }); Monitor.PulseAll(gate);
    }
    lock (guest.Out) Monitor.PulseAll(guest.Out);
    if (guest.Line != null) try { guest.Line.Dispose(); } catch (Exception) { }
  }
  static void Put(Guest guest, string line) {
    lock (gate) {
      if (Is(line, ~keys ~)) guest.WantsKeys = line == ~keys on~;
      if (IsPress(line)) guest.PressedAt = DateTime.UtcNow;
      words.Add(new Word { By = guest, Text = line }); Monitor.PulseAll(gate);
    }
  }
  static void Say(Guest guest, string line) { lock (guest.Out) { if (guest.IsGone) return; guest.Out.Enqueue(line); Monitor.PulseAll(guest.Out); } }
  // To all but the one whose word it was.
  public static void Pass(string line) { lock (gate) foreach (var one in guests) if (now == null || one != now.By) Say(one, line); }

  // The next word for the host; null once its own player is gone.
  public static string Next() {
    lock (gate) {
      if (now != null && (IsPress(now.Text) || now.Text == ~forget~)) Pass(~!~);
      now = null; busy = 0;
      while (words.Count == 0) { if (own.IsGone) return null; Monitor.Wait(gate); }
      int i = Math.Max(0, words.FindIndex(delegate(Word one) { return one.Text != ~find~; }));
      now = words[i]; words.RemoveAt(i);
      // Several players look at the same page: what one was just told holds for the
      // others too, unless something has happened since that look began.
      IsKnown = false;
      if (now.Text != ~find~) lookedBy = 0;
      else if (lookedBy != 0 && lookedBy != now.By.No && lookedSigns == signs && (DateTime.UtcNow - lookedAt).TotalMilliseconds < 900) IsKnown = true;
      else { lookedBy = now.By.No; lookedSigns = signs; lookedAt = DateTime.UtcNow; }
      return now.Text;
    }
  }
  // All that the helper says goes through here: an answer to who asked, a shortcut
  // to the player last used, any other sign to all.
  class Voice : TextWriter {
    public override Encoding Encoding { get { return Encoding.UTF8; } }
    public override void Write(char one) { }
    public override void WriteLine(string line) {
      lock (gate) {
        if (Is(line, ~= ~)) { if (now != null && now.By != null) { if (now.By == own) asked = null; Say(now.By, line); } return; }
        if (!IsShortcut(line)) { signs++; foreach (var one in guests) Say(one, line); return; }
        Guest best = null; foreach (var one in guests) if (one.WantsKeys && (best == null || one.PressedAt > best.PressedAt)) best = one;
        if (best != null) Say(best, line);
      }
    }
  }
  // A host that hangs would hold up every player: it ends itself, before the
  // players give up, and another one takes over. Counted, as the computer may sleep.
  static void Guard() {
    for (;;) {
      Thread.Sleep(1000);
      lock (gate) if (now == null || ++busy < 12 || guests.TrueForAll(delegate(Guest one) { return one == own; })) continue;
      Process.GetCurrentProcess().Kill();
    }
  }
}
`
