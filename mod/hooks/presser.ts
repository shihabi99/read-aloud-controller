import { ROOM_SOURCE } from './room'
import { TAPE_SOURCE } from './tape'

// Finds the app's own read-aloud button through Windows accessibility, which
// sees it when it is scrolled out of view, and presses it; replays come from
// the tape. One request a line:
//   find           say how things stand
//   pause resume   what the player's button said as it was pressed, so that a
//   start again    press never does something else because things moved on
//   press          start, pause or resume, whichever fits now
//   new            read the reply in view from its start, whatever was held
//   newest         read the reply that came since, else another one in view
//   retry          load on after a failure; what is loaded goes on playing
//   reload         load the whole reply again; the old sound stays, to be heard, until
//                  the new one is all there
//   seek <second>  go to that second of what was heard
//   move <seconds> back or forward from where the sound is
//   goto           have the app open the conversation of the reply on the tape; answers
//                  "= went" once the app was asked, "= nowhere" where it is not known.
//                  Whether it opened the next looks say: "away" is gone then
//   save           the tape as a file in Downloads; answers "= saved <name>"
//   picture <n>    how loud it is along the tape: "= picture <2 digits each>"
//   speed <times>  how fast the tape plays; no answer, like the next two
//   turn           Claude has finished a turn: the page may end in a new reply
//   forget         another conversation is open: nothing is held any more
//   keys on|off    whether this player wants the shortcuts, in every program
// A pause or a jump back leaves the app reading, too quiet to hear, so the rest
// of the reply goes on loading; the sound then comes from the tape.
// The app drops its reading when the microphone is started, unless the reading
// is paused at that moment. So a click on the microphone button waits, a quarter
// of a second at the most, until the reading is paused (class Mic), and it is let
// go on, unheard, when the microphone is free. Where
// that came too late (a shortcut), the place is kept then, and once the
// microphone is free the reply is read again unheard, to load what is missing.
// Answers "= <state> <position> <total> <loading>", loading 1 while more comes
// in, 2 while the microphone is on and the rest waits for it, 3 once the reply is on the tape
// whole, 4 where the app could not load the rest, 5 while it is loaded again or held for a
// moment after a click on the microphone, 6 while the app itself is paused in the middle
// of the reply (0 is one that is over and lacks something, or being heard live); the
// state one of reading, replaying, paused, done (a reply was heard to its end), idle,
// none (no button in the page) or error. A last word "new" says that a newer
// reply waits, "other" that another one is in view; after "none" it says why a press was
// not possible, in a call or where the reply is paused in the app itself: "far", the reply's
// button was not found in the page, "elsewhere", another conversation is open. After all that "away" says that the reply on the tape is in a
// conversation that is not open. The app's sound is kept in memory
// only while it reads. A line "!" comes unasked, the moment the label
// of a read-aloud button changes or a replay runs out, and "!key" as Ctrl+Shift+Space
// is pressed, "!back" and "!forward" as Ctrl+Shift+Alt with the left or right arrow
// is; "!speed <times>" says that another player changed the speed, "!kept" that a reply
// could not be loaded again and the old sound was kept. It exits
// when its input closes. With several conversations open one helper does the work
// for all of their players: see room.ts.
// The script comes in as the first line, its line ends as '@@': it is longer
// than a Windows command line may be.
export const PRESSER_START =
  "Invoke-Expression ([Console]::In.ReadLine().Replace('@@', [string][char]10))"
export const PRESSER_SCRIPT = `
$q = [string][char]34
Add-Type -ReferencedAssemblies System.Core -TypeDefinition (@'
${ROOM_SOURCE}
// Which window is in front, and whose a window is.
public static class Front {
  [System.Runtime.InteropServices.DllImport(~user32.dll~)] public static extern IntPtr GetForegroundWindow();
  [System.Runtime.InteropServices.DllImport(~user32.dll~)] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint of);
}
'@).Replace('~', $q)
# Goes on from here only in the helper that does the work.
[Room]::Join()
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,WindowsBase
$hasTape = $true
try { Add-Type -TypeDefinition (@'
${TAPE_SOURCE}
'@).Replace('~', $q) } catch { $hasTape = $false; Add-Type -TypeDefinition 'public static class Tape { public static double Total; public static bool IsAgain, IsFull; }' }
$hasEar = $true
try { Add-Type -ReferencedAssemblies UIAutomationClient,UIAutomationTypes,WindowsBase -TypeDefinition (@'
using System; using System.Threading; using System.Windows; using System.Windows.Automation; using System.Runtime.InteropServices;
// Where the page stands. A button of the app that is pressed from outside is chosen
// first, and the page goes to what is chosen, unless it was so already: a click on the
// player takes that away. So the place is noted before each press, and put back right
// after it. Both reach the page one after the other, mostly before it is drawn again.
public class Place {
  static readonly object gate = new object(); static string known; static ScrollPattern part; static AutomationElement area;
  ScrollPattern of; double at, size;
  [DllImport(~user32.dll~)] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr how);
  [DllImport(~user32.dll~)] static extern bool GetCursorPos(out Mic.Spot at);
  [DllImport(~user32.dll~)] static extern IntPtr WindowFromPoint(Mic.Spot at);
  [DllImport(~user32.dll~)] static extern uint GetWindowThreadProcessId(IntPtr h, out uint of);
  // Windows is told up to 0.4 s late where a page stands that was just scrolled. The app
  // tells it at once (20 ms) where it is asked what lies under the pointer.
  static void Freshen(int app) {
    IntPtr was = IntPtr.Zero; try { was = SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
    try {
      Mic.Spot p; uint of; if (!GetCursorPos(out p)) return;
      GetWindowThreadProcessId(WindowFromPoint(p), out of); if (of != app) return;
      AutomationElement.FromPoint(new Point(p.X, p.Y)); Thread.Sleep(30);
    } catch { } finally { if (was != IntPtr.Zero) SetThreadDpiAwarenessContext(was); }
  }
  // The part of the page that scrolls, above a button; looked for once for each button.
  public static ScrollPattern Above(AutomationElement button) { AutomationElement on; return Above(button, out on); }
  public static ScrollPattern Above(AutomationElement button, out AutomationElement on) {
    lock (gate) {
      on = area;
      string id = string.Join(~.~, Array.ConvertAll(button.GetRuntimeId(), n => n.ToString())); if (id == known) return part;
      var up = button;
      for (int i = 0; i < 40 && (up = TreeWalker.RawViewWalker.GetParent(up)) != null; i++) {
        object one; if (!up.TryGetCurrentPattern(ScrollPattern.Pattern, out one) || !((ScrollPattern)one).Current.VerticallyScrollable) continue;
        part = (ScrollPattern)one; area = on = up; known = id; return part;
      }
      return null;
    }
  }
  // Null where nothing scrolls, or it cannot be told: the press goes on all the same.
  // Where each moment counts the page is not asked first (isQuick).
  public static Place Note(AutomationElement button, bool isQuick) {
    try {
      var of = Above(button); if (of == null) return null;
      if (!isQuick) Freshen(button.Current.ProcessId);
      return Now(of);
    } catch { lock (gate) known = null; return null; }
  }
  // The same without a button, where the part is known.
  public static Place Note(ScrollPattern of, AutomationElement on) { try { Freshen(on.Current.ProcessId); return Now(of); } catch { return null; } }
  static Place Now(ScrollPattern of) {
      // Both of one moment: the page may grow between the two.
      var note = new Place { of = of };
      for (int i = 0; i < 4; i++) { note.size = of.Current.VerticalViewSize; note.at = of.Current.VerticalScrollPercent; if (of.Current.VerticalViewSize == note.size) break; }
      return note.at >= 0 && note.size > 0 && note.size < 100 ? note : null;
  }
  // How far it is from the top of the page, in heights of what is seen of it.
  public double Down { get { return at / 100 * (100 / size - 1); } }
  public static Place At(ScrollPattern of, double down) { return new Place { of = of, at = Math.Max(0, down) * 100, size = 50 }; }
  // Windows counts in percent of the whole page. That grows while Claude writes: the
  // same distance from its top is less of it then.
  public void Back() { Back(0); }
  // With more: so many heights further down.
  public void Back(double more) {
    try {
      for (int i = 0; i < 4; i++) {
        double now = of.Current.VerticalViewSize, to = now > 0 && now < 100 ? (Down + more) * 100 / (100 / now - 1) : at;
        of.SetScrollPercent(ScrollPattern.NoScroll, Math.Max(0, Math.Min(100, to)));
        if (of.Current.VerticalViewSize == now) return;
      }
    } catch { }
  }
}
// Where the button of the reply being read stands, and in which conversation, for when it is
// needed and has left the page: the app leaves out what is far away.
public class Reply {
  static ScrollPattern part; static AutomationElement area; static string page = ~~, known, kind = ~~; static double down = double.NaN;
  static string Address(AutomationElement one) { object value; if (!one.TryGetCurrentPattern(ValuePattern.Pattern, out value)) return ~~; return ((ValuePattern)value).Current.Value.Split('?', '#')[0]; }
  // How far down in the page a button stands, in heights of what is seen of it; not a
  // number where it cannot be told. The same wherever the page is scrolled to.
  public static double Down(AutomationElement button) {
    try {
      AutomationElement on; var of = Place.Above(button, out on); if (of == null) return double.NaN;
      Rect all = on.Current.BoundingRectangle, one = button.Current.BoundingRectangle; if (all.IsEmpty || one.IsEmpty || all.Height <= 0) return double.NaN;
      double size = of.Current.VerticalViewSize; if (!(size > 0 && size < 100)) return double.NaN;
      return of.Current.VerticalScrollPercent / 100 * (100 / size - 1) + (one.Top - all.Top) / all.Height;
    } catch { return double.NaN; }
  }
  public static void Mark(AutomationElement button) {
    try {
      AutomationElement on; var of = Place.Above(button, out on); if (of == null) return;
      string id = string.Join(~.~, Array.ConvertAll(button.GetRuntimeId(), n => n.ToString()));
      if (id != known) {
        // Another button, maybe of the same reply, in a page that is still being built: where
        // the last one stood holds until this one's place can be told.
        page = ~~; known = id; kind = on.Current.ClassName; var up = button;
        for (int i = 0; i < 60 && (up = TreeWalker.RawViewWalker.GetParent(up)) != null; i++) if (up.Current.ControlType == ControlType.Document) { page = Address(up); break; }
      }
      double now = Down(button); if (!double.IsNaN(now)) down = now; part = of; area = on;
    } catch { }
  }
  // 1: its conversation is open, 0: another is, -1: the page does not say.
  public static int IsOpen(IntPtr window) {
    try {
      if (page == ~~) return -1;
      foreach (AutomationElement one in AutomationElement.FromHandle(window).FindAll(TreeScope.Subtree, new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Document))) if (Address(one) == page) return 1;
      return 0;
    } catch { return -1; }
  }
  // The conversation of the reply on the tape, for the way back to it: found once for each
  // reply, from a button of its own.
  static readonly object gate = new object(); static string home = ~~, homeOf = ~~;
  public static void Keep(string reply, AutomationElement button) {
    lock (gate) if (homeOf == reply && home != ~~) return;
    string at = ~~; try { if (string.Join(~.~, Array.ConvertAll(button.GetRuntimeId(), n => n.ToString())) == known) at = page; } catch { }
    if (at == ~~) try { var up = button; for (int i = 0; i < 60 && (up = TreeWalker.RawViewWalker.GetParent(up)) != null; i++) if (up.Current.ControlType == ControlType.Document) { at = Address(up); break; } } catch { }
    lock (gate) { home = at; homeOf = reply; wasAway = false; if (eye == null) { eye = new Thread(Watch); eye.IsBackground = true; eye.Start(); } }
  }
  public static void Forget() { lock (gate) { home = homeOf = ~~; wasAway = false; } }
  // Its name, as the app's own links have it; nothing where it is of another kind.
  public static string Home(string reply) { lock (gate) { var name = System.Text.RegularExpressions.Regex.Match(homeOf == reply ? home : ~~, ~/(local_[A-Za-z0-9-]{1,64})$~); return name.Success ? name.Groups[1].Value : ~~; } }
  // Whether another conversation is open than that of the reply. Windows does not tell of it,
  // and the page may be slow to say: it is asked beside all else, so no look waits for it.
  public static IntPtr Window; static volatile bool wasAway; static Thread eye;
  public static bool IsAway(string reply) { lock (gate) return homeOf == reply && wasAway; }
  // 1: that one is open, 0: another is, -1: no page says.
  static int Ask(AutomationElement[] pages, string home) { int said = -1; foreach (var one in pages) try { string at = Address(one); if (at == home) return 1; if (at != ~~) said = 0; } catch { } return said; }
  // To look for the pages in the window takes 0.14 s, to ask a known one for its address
  // 0.2 ms: so they are kept, and looked for again where none answers, and now and then.
  // Where it cannot be told, as the page is being built, it is as before.
  static void Watch() {
    var pages = new AutomationElement[0]; IntPtr of = IntPtr.Zero; var since = DateTime.MinValue;
    for (;;) {
      Thread.Sleep(400);
      string name; IntPtr window; lock (gate) { name = home; window = Window; }
      if (name == ~~ || window == IntPtr.Zero) continue;
      int open = of == window ? Ask(pages, name) : -1; double age = (DateTime.UtcNow - since).TotalSeconds;
      if (of != window || open < 0 && age > 1 || open == 0 && age > 10) try {
        since = DateTime.UtcNow;
        var found = AutomationElement.FromHandle(window).FindAll(TreeScope.Subtree, new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Document));
        pages = new AutomationElement[found.Count]; found.CopyTo(pages, 0); of = window; open = Ask(pages, name);
      } catch { }
      bool isNews = false;
      lock (gate) if (open >= 0 && name == home && wasAway != (open == 0)) { wasAway = open == 0; isNews = true; }
      if (isNews) { Console.Out.WriteLine(~!~); Console.Out.Flush(); }
    }
  }
  // Whether the part that scrolls is still in the page, and to be seen. One that was taken
  // out may go on answering.
  static bool IsThere() {
    try { var r = area.Current.BoundingRectangle; if (r.IsEmpty || r.Width * r.Height <= 0) return false; var up = area; for (int i = 0; i < 60 && (up = TreeWalker.RawViewWalker.GetParent(up)) != null; i++) if (up.Current.ControlType == ControlType.Document) return page == ~~ || Address(up) == page; } catch { }
    return false;
  }
  // The conversation among all that scrolls in the window, where no button leads to it: the
  // largest of its kind, or the largest of all, if it is a good part of the window. Looked for
  // among all parts: a plain one that scrolls does not count as a control.
  static AutomationElement Search(IntPtr window) {
    var root = AutomationElement.FromHandle(window); var all = root.Current.BoundingRectangle; AutomationElement best = null; double most = 0; bool isKind = false;
    var every = new CacheRequest { TreeFilter = Automation.RawViewCondition }; AutomationElementCollection found;
    using (every.Activate()) found = root.FindAll(TreeScope.Descendants, new PropertyCondition(ScrollPattern.VerticallyScrollableProperty, true));
    foreach (AutomationElement one in found) {
      try {
        var r = one.Current.BoundingRectangle; if (r.IsEmpty) continue; double size = r.Width * r.Height; bool isSame = kind != ~~ && one.Current.ClassName == kind;
        if (size < all.Width * all.Height / 10 || (isKind && !isSame) || (isKind == isSame && size <= most)) continue;
        best = one; most = size; isKind = isSame;
      } catch { }
    }
    return best;
  }
  // Notes where the person has the page. The conversation may have been opened anew since:
  // then another part scrolls, above any button of it, or to be searched for.
  public static Place Leave(AutomationElement other, IntPtr window) {
    if (double.IsNaN(down) || part == null) return null;
    if (IsThere()) { var note = Place.Note(part, area); if (note != null) return note; }
    AutomationElement on = null; ScrollPattern of = null;
    if (other != null) try { of = Place.Above(other, out on); } catch { }
    try { if (of == null) { on = Search(window); if (on == null) return null; of = (ScrollPattern)on.GetCurrentPattern(ScrollPattern.Pattern); } } catch { return null; }
    part = of; area = on; return Place.Note(of, on);
  }
  // What stands before the eyes, for when no button is there to tell whether the page came
  // back to the same words: parts with a name, and how far down each one is. First those
  // named after a reply: other names are given anew each time a part is drawn. A frame
  // around all that is seen tells nothing.
  static readonly System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<string, double>> seen = new System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<string, double>>();
  static double Depth(Rect one, Rect all) { double size = part.Current.VerticalViewSize; return size > 0 && size < 100 && all.Height > 0 ? part.Current.VerticalScrollPercent / 100 * (100 / size - 1) + (one.Top - all.Top) / all.Height : double.NaN; }
  public static void See() {
    seen.Clear(); var rest = new System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<string, double>>();
    try {
      var all = area.Current.BoundingRectangle; var every = new CacheRequest { TreeFilter = Automation.RawViewCondition }; every.Add(AutomationElement.AutomationIdProperty); every.Add(AutomationElement.BoundingRectangleProperty); AutomationElementCollection found;
      using (every.Activate()) found = area.FindAll(TreeScope.Descendants, new NotCondition(new PropertyCondition(AutomationElement.AutomationIdProperty, ~~)));
      foreach (AutomationElement one in found) {
        var r = one.Cached.BoundingRectangle; if (r.IsEmpty || r.Height <= 0 || r.Bottom <= all.Top || r.Top >= all.Bottom) continue;
        string id = one.Cached.AutomationId; bool isReply = id.Contains(~msg_~) || id.Contains(~:~); if (!isReply && r.Top <= all.Top && r.Bottom >= all.Bottom) continue;
        double at = Depth(r, all); if (!double.IsNaN(at)) (isReply ? seen : rest).Add(new System.Collections.Generic.KeyValuePair<string, double>(id, at));
      }
    } catch { }
    seen.AddRange(rest); if (seen.Count > 8) seen.RemoveRange(8, seen.Count - 8);
  }
  // How much further down the same words stand now; not a number where none is found.
  public static double Moved() {
    try {
      var every = new CacheRequest { TreeFilter = Automation.RawViewCondition };
      foreach (var one in seen) {
        AutomationElement now; using (every.Activate()) now = area.FindFirst(TreeScope.Descendants, new PropertyCondition(AutomationElement.AutomationIdProperty, one.Key));
        if (now == null) continue; var r = now.Current.BoundingRectangle; if (r.IsEmpty || r.Height <= 0) continue;
        return Depth(r, area.Current.BoundingRectangle) - one.Value;
      }
    } catch { }
    return double.NaN;
  }
  // Brings the place of the button into view, or so many steps above or below it.
  public static void Go(int by) { Place.At(part, down - 0.4 + 0.8 * by).Back(); }
}
public static class Mic {
  public struct Spot { public int X, Y; }
  public struct Box { public int L, T, R, B; }
  [DllImport(~user32.dll~)] static extern bool GetWindowRect(IntPtr h, out Box at);
  [DllImport(~user32.dll~)] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr how);
  [DllImport(~user32.dll~)] static extern bool GetCursorPos(out Spot at);
  [DllImport(~user32.dll~)] static extern short GetAsyncKeyState(int key);
  [DllImport(~user32.dll~)] static extern int GetSystemMetrics(int which);
  [DllImport(~user32.dll~)] static extern IntPtr GetForegroundWindow();
  [DllImport(~user32.dll~)] static extern IntPtr WindowFromPoint(Spot at);
  [DllImport(~user32.dll~)] static extern IntPtr GetAncestor(IntPtr h, uint which);
  delegate IntPtr Hook(int code, IntPtr what, IntPtr with);
  [DllImport(~user32.dll~)] static extern IntPtr SetWindowsHookEx(int kind, Hook how, IntPtr of, uint thread);
  [DllImport(~user32.dll~)] static extern bool UnhookWindowsHookEx(IntPtr hook);
  [DllImport(~user32.dll~)] static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr what, IntPtr with);
  [DllImport(~user32.dll~)] static extern int GetMessage(out Keys.Note note, IntPtr of, uint from, uint to);
  [DllImport(~user32.dll~)] static extern bool PostThreadMessage(uint thread, uint what, IntPtr a, IntPtr b);
  [DllImport(~kernel32.dll~)] static extern uint GetCurrentThreadId();
  static readonly object gate = new object(); static AutomationElement pause; static Rect place = Rect.Empty, whole = Rect.Empty; static IntPtr window; static bool wasDown; static Thread eye;
  public static Action<int> Silence = delegate { }; public static Action Wake = delegate { }, Slip = delegate { }, Fresh = delegate { };
  public static volatile bool Held, IsOver; public static DateTime HeldAt;
  // The button we pressed last, and when. The app may end the reading in between: then
  // the button says Read aloud by the time our press arrives, and that starts it anew.
  public static AutomationElement Pressed; public static DateTime PressedAt; public static volatile bool HasSlipped;
  // The app starts its microphone as the mouse goes down, and ends a reading that is
  // not paused by then: our press at that moment is mostly too late. So Windows asks us
  // before it hands a click on: one on the microphone waits until the app is paused, a
  // quarter of a second at the most. Nothing is taken away, changed or made up; and we
  // are asked only while the pointer is near the microphone and a reply is being read.
  // A mouse that is there and does not click means nothing.
  const int Longest = 250, Near = 200;
  static readonly Hook onMouse = OnMouse; static Thread guard; static uint guardId; static volatile bool isRefused;
  static readonly AutoResetEvent asked = new AutoResetEvent(false); static readonly ManualResetEvent done = new ManualResetEvent(false); static volatile bool isAsked;
  public static volatile bool IsGuarded;
  // For the log: how many ms the last click waited, and what the button said then.
  public static volatile int Waited; public static volatile string Found = ~-~;
  static void Guard() {
    try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
    IntPtr hook = IntPtr.Zero;
    try {
      guardId = GetCurrentThreadId(); hook = SetWindowsHookEx(14, onMouse, IntPtr.Zero, 0);
      if (hook == IntPtr.Zero) { isRefused = true; return; }
      IsGuarded = true; Keys.Note note; while (GetMessage(out note, IntPtr.Zero, 0, 0) > 0) { }
    } catch { isRefused = true; } finally { IsGuarded = false; if (hook != IntPtr.Zero) UnhookWindowsHookEx(hook); }
  }
  static IntPtr OnMouse(int code, IntPtr what, IntPtr with) {
    try { if (code >= 0 && what.ToInt32() == 0x201 && IsHere()) Hold(); } catch { }
    return CallNextHookEx(IntPtr.Zero, code, what, with);
  }
  static bool IsHere() {
    Rect at, all; IntPtr of; lock (gate) { if (pause == null) return false; at = place; all = whole; of = window; }
    return !Held && IsThere(at, all, of);
  }
  // Goes by the pointer itself: the place that Windows tells with a click is in the
  // scale of the main screen, also where the app stands on one with another.
  static bool IsThere(Rect at, Rect all, IntPtr of) {
    Spot p; return !at.IsEmpty && GetCursorPos(out p) && Real(at, all, of).Contains(p.X, p.Y) && IsUnder(p, of);
  }
  // Whose click it would be: the app's also while another program is in front, and not
  // the app's where a window of another one lies over the microphone.
  static bool IsUnder(Spot p, IntPtr of) { return GetAncestor(WindowFromPoint(p), 2) == of; }
  // Until the app is paused.
  public static void Hold() {
    var watch = System.Diagnostics.Stopwatch.StartNew();
    Found = ~late~; done.Reset(); isAsked = true; asked.Set(); done.WaitOne(Longest); Waited = (int)watch.ElapsedMilliseconds;
  }
  static bool IsNear(Rect at, Rect all, IntPtr of) {
    Spot p; if (at.IsEmpty || !GetCursorPos(out p)) return false;
    Rect real = Real(at, all, of); if (real.IsEmpty) return false; real.Inflate(Near, Near);
    return real.Contains(p.X, p.Y) && (GetForegroundWindow() == of || IsUnder(p, of));
  }
  public static void Arm(AutomationElement button, Rect at, Rect all, IntPtr of) {
    lock (gate) { pause = button; place = at; whole = all; window = of; }
    if (eye != null) return;
    eye = new Thread(Look); eye.IsBackground = true; eye.Start();
  }
  public static void Rest() { lock (gate) pause = null; }
  // The app's window, watched for a click on one of its own speaker buttons: Windows
  // may tell late, or never, what became of it. So the page is looked at after it.
  static IntPtr app; static bool isOnSpeaker; static long firstLook = long.MaxValue, nextLook = long.MaxValue;
  public static void Watch(IntPtr of) {
    app = of; if (eye != null) return;
    eye = new Thread(Look); eye.IsBackground = true; eye.Start();
  }
  static bool IsOnSpeaker() {
    try {
      Spot p; if (GetForegroundWindow() != app || !GetCursorPos(out p)) return false;
      var one = AutomationElement.FromPoint(new Point(p.X, p.Y));
      // The sign in the button may be a part of its own.
      for (int i = 0; i < 3 && one != null; i++) { string name = one.Current.Name; if (name == ~Read aloud~ || name == ~Pause~ || name == ~Resume~) return true; one = TreeWalker.RawViewWalker.GetParent(one); }
    } catch { }
    return false;
  }
  static void Tell() { Console.Out.WriteLine(~!~); Console.Out.Flush(); }
  // Accessibility may measure in another scale than the pointer, where screens
  // differ: goes by the button's place within the window.
  public static Rect Real(Rect at, Rect all, IntPtr of) {
    Box w; if (at.IsEmpty || all.IsEmpty || all.Width < 1 || !GetWindowRect(of, out w)) return Rect.Empty;
    double x = (w.R - w.L) / all.Width, y = (w.B - w.T) / all.Height;
    return new Rect(w.L + (at.X - all.X) * x, w.T + (at.Y - all.Y) * y, at.Width * x, at.Height * y);
  }
  static void Look() {
    try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
    int main = GetSystemMetrics(23) != 0 ? 2 : 1;
    for (;;) {
      AutomationElement button; Rect at, all; IntPtr of; lock (gate) { button = pause; at = place; all = whole; of = window; }
      asked.WaitOne(button == null && !Held && GetForegroundWindow() != app ? 150 : 20);
      bool isHeldBack = isAsked; isAsked = false;
      if (isHeldBack) lock (gate) button = pause;
      IsOver = IsThere(at, all, of);
      // Going down, not being down: one click is one press.
      bool isDown = GetAsyncKeyState(main) < 0, isPressed = isDown && !wasDown, isLetGo = wasDown && !isDown; wasDown = isDown;
      // Asked twice: at first the app may only say roughly what lies there.
      if (isPressed) isOnSpeaker = !IsOver && IsOnSpeaker();
      else if (isLetGo && !isOnSpeaker) isOnSpeaker = IsOnSpeaker();
      long tick = DateTime.UtcNow.Ticks;
      if (isLetGo && isOnSpeaker) { isOnSpeaker = false; firstLook = tick + 1000000; nextLook = tick + 4000000; }
      if (tick >= firstLook) { firstLook = long.MaxValue; Tell(); }
      if (tick >= nextLook) { nextLook = long.MaxValue; Tell(); }
      if (guard != null && !guard.IsAlive) guard = null;
      bool isWanted = button != null && !Held && !isRefused && (IsOver || IsNear(at, all, of));
      if (isWanted && guard == null) { guard = new Thread(Guard); guard.IsBackground = true; guard.Priority = ThreadPriority.Highest; guard.Start(); }
      else if (!isWanted && IsGuarded) PostThreadMessage(guardId, 0x12, IntPtr.Zero, IntPtr.Zero);
      // The second is for where Windows did not ask us.
      if (button == null || Held || !(isHeldBack || isPressed && IsOver)) { if (isHeldBack) done.Set(); continue; }
      try {
        // The reading may be over since the last look: the button would start it.
        string name = button.Current.Name; if (name != ~Pause~) { Found = name; continue; }
        HasSlipped = false; Pressed = button; PressedAt = HeldAt = DateTime.UtcNow; Held = true;
        var stand = Place.Note(button, true);
        ((InvokePattern)button.GetCachedPattern(InvokePattern.Pattern)).Invoke(); if (stand != null) stand.Back(); Silence(60);
        // Paused once the button says so: then the click may go on.
        var watch = System.Diagnostics.Stopwatch.StartNew();
        if (isHeldBack) { while ((name = button.Current.Name) == ~Pause~ && watch.ElapsedMilliseconds < Longest) Thread.Sleep(4); Found = name; done.Set(); }
        Thread.Sleep(Math.Max(0, 60 - (int)watch.ElapsedMilliseconds));
      } catch { Held = false; } finally { if (isHeldBack) done.Set(); }
      Console.Out.WriteLine(~!~); Console.Out.Flush();
    }
  }
}
// Ctrl+Shift+Space, and Ctrl+Shift+Alt with the left and right arrow, in every
// program: Windows hands them to us alone, so nothing is typed. The arrows with fewer
// keys are not free: Alt goes back and forward in the app itself, Ctrl+Alt to the
// next pane, Ctrl+Shift marks words. One that another program has is asked for again
// and again; the others work all the same.
public static class Keys {
  public struct Note { public IntPtr Of; public uint What; public IntPtr A, B; public uint At; public int X, Y; }
  [DllImport(~user32.dll~)] static extern bool RegisterHotKey(IntPtr of, int id, uint with, uint key);
  [DllImport(~user32.dll~)] static extern bool UnregisterHotKey(IntPtr of, int id);
  [DllImport(~user32.dll~)] static extern bool PeekMessage(out Note note, IntPtr of, uint from, uint to, uint how);
  [DllImport(~user32.dll~)] static extern uint MsgWaitForMultipleObjects(uint count, IntPtr on, bool all, uint ms, uint what);
  [DllImport(~user32.dll~)] static extern void keybd_event(byte key, byte scan, uint how, UIntPtr with);
  static volatile bool isWanted; static Thread ear;
  // Alt 1, Control 2, Shift 4; 0x4000: held down it counts once.
  static readonly uint[] With = { 0x4006, 0x4007, 0x4007 }, Key = { 0x20, 0x25, 0x27 };
  static readonly string[] Words = { ~!key~, ~!back~, ~!forward~ };
  static readonly bool[] isOurs = new bool[3];
  // For the log: whether play and pause has its keys.
  public static bool IsOurs { get { return isOurs[0]; } }
  public static void Set(bool on) {
    isWanted = on; if (ear != null || !on) return;
    ear = new Thread(Listen); ear.IsBackground = true; ear.Start();
  }
  static void Listen() {
    for (;;) {
      for (int i = 0; i < Key.Length; i++) {
        if (isWanted && !isOurs[i]) isOurs[i] = RegisterHotKey(IntPtr.Zero, i + 1, With[i], Key[i]);
        else if (!isWanted && isOurs[i]) { UnregisterHotKey(IntPtr.Zero, i + 1); isOurs[i] = false; }
      }
      Note note;
      while (PeekMessage(out note, IntPtr.Zero, 0, 0, 1)) if (note.What == 0x312 && isWanted) {
        // To the program in front only Control and Shift were pressed, and with an
        // Arabic keyboard that turns its text around; Alt and Shift change the
        // language. A key without a meaning stands in for the one it does not get.
        keybd_event(0xE8, 0, 0, UIntPtr.Zero); keybd_event(0xE8, 0, 2, UIntPtr.Zero);
        int no = note.A.ToInt32() - 1; if (no < 0 || no >= Words.Length) continue;
        Console.Out.WriteLine(Words[no]); Console.Out.Flush();
      }
      MsgWaitForMultipleObjects(0, IntPtr.Zero, false, 500, 0x4FF);
    }
  }
}
public static class Ear {
  static IntPtr heard = IntPtr.Zero;
  // The button of the reply being read, and when its reading began or ended;
  // when the microphone was last started.
  public static AutomationElement Read; public static DateTime StartedAt, EndedAt, BusyAt;
  // When it was last told that a reading began, paused or ended: a look from before that
  // shows what is past.
  public static DateTime ToldAt;
  // When a button that had said Read aloud, and was not pressed by us, began to
  // read: another reading, whatever its reply is called.
  public static DateTime NewAt;
  // Our own presses, and when. Windows may tell of a start later than a look
  // finds it: the look counts then, and what is told of it afterwards does not.
  static readonly System.Collections.Generic.Dictionary<string, DateTime> pushed = new System.Collections.Generic.Dictionary<string, DateTime>();
  static string last = ~~, found = ~~;
  // From then on it is that one whose end counts: what is told late of the reply
  // before would else keep the first words of this one off the tape.
  public static void Push(string id, object one) { lock (idle) { Mic.PressedAt = DateTime.MinValue; pushed[id] = awaitedAt = DateTime.UtcNow; awaited = id; Read = one as AutomationElement; EndedAt = DateTime.MinValue; } }
  // That button, until it was told or seen that it reads: for two seconds.
  static string awaited = ~~; static DateTime awaitedAt;
  public static bool IsAwaited() { lock (idle) return awaited != ~~ && (DateTime.UtcNow - awaitedAt).TotalSeconds < 2; }
  // Whether the button says so still, or something newer: then what is told is past.
  static bool IsPast(object one, bool isStart) { try { string now = (one as AutomationElement).Current.Name; return isStart ? now == ~Resume~ || now.StartsWith(~Read aloud~) : now == ~Pause~ || now == ~Stop~; } catch { return false; } }
  static readonly System.Collections.Generic.HashSet<string> idle = new System.Collections.Generic.HashSet<string>();
  // Every speaker button seen so far. While the app dials again after a lost connection
  // the one of the reply being read says Stop; so does the button that stops Claude.
  static readonly System.Collections.Generic.HashSet<string> known = new System.Collections.Generic.HashSet<string>();
  public static bool IsKnown(string id) { lock (idle) return id != ~~ && known.Contains(id); }
  // Those that began to read, and of which nothing else was told since.
  static readonly System.Collections.Generic.HashSet<string> begun = new System.Collections.Generic.HashSet<string>();
  static void Begun(string id, AutomationElement one) {
    lock (idle) {
      DateTime at; bool isOurs = pushed.TryGetValue(id, out at) && (DateTime.UtcNow - at).TotalSeconds < 10; pushed.Remove(id); if (id == awaited) awaited = ~~;
      bool isIdle = idle.Remove(id);
      // A start just after our press for the microphone is that press, come too late: one
      // in time would have made the button say Resume. That it said Read aloud in between
      // Windows may not tell, where it was short; and one start may be told twice.
      bool isSlip = !isOurs && (DateTime.UtcNow - Mic.PressedAt).TotalSeconds < 2 && (isIdle || begun.Contains(id) && Id(Mic.Pressed) == id);
      begun.Add(id);
      // Gone on in the usual way: what is told of that once more is no late press.
      if (!isSlip && Id(Mic.Pressed) == id) Mic.PressedAt = DateTime.MinValue;
      // The tape at once: its first word comes half a second later.
      if (isSlip && !Mic.HasSlipped) Mic.Slip();
      if (isIdle && !isOurs && !isSlip) Mic.Fresh();
      if (isIdle && !isOurs || isSlip) { Mic.HasSlipped = isSlip; NewAt = DateTime.UtcNow; }
      known.Add(id); last = id; Read = one; EndedAt = DateTime.MinValue;
    }
  }
  static bool IsReading(AutomationElement one) { try { string now = one.Current.Name; return now == ~Pause~ || now == ~Stop~; } catch { return false; } }
  // A look found this one being read. Asked anew: it may have ended since the look began.
  public static void Found(AutomationElement one) { string id = Id(one); if (id == last) { Read = one; lock (idle) if (id == awaited) awaited = ~~; return; } if (!IsReading(one)) return; Begun(id, one); found = id; Mic.Wake(); }
  public static void SetIdle(string[] ids) { lock (idle) { idle.Clear(); foreach (string id in ids) { idle.Add(id); known.Add(id); } } }
  static string Id(object one) { try { return string.Join(~.~, Array.ConvertAll((one as AutomationElement).GetRuntimeId(), Convert.ToString)); } catch { return ~~; } }
  // Windows calls On whenever something in the window is renamed.
  public static void Listen(IntPtr window) {
    if (window == IntPtr.Zero) return; Mic.Watch(window); if (window == heard) return;
    // It may close at this moment: the one before is let go only for one that is there.
    var root = AutomationElement.FromHandle(window);
    if (heard != IntPtr.Zero) { heard = IntPtr.Zero; Automation.RemoveAllEventHandlers(); }
    Automation.AddAutomationPropertyChangedEventHandler(root, TreeScope.Subtree, On, AutomationElement.NameProperty);
    heard = window;
  }
  static bool IsRead(object one) { try { return Read == null || Automation.Compare(Read, one as AutomationElement); } catch { return true; } }
  public static bool IsMic(string name) { return System.Text.RegularExpressions.Regex.IsMatch(name, ~^((Start|Stop|Finish|Cancel|Still uploading)(ing)? dictati(on|ng).?|Connecting.|Turn (on|off) microphone)$~); }
  // The words in a button may be a part of their own, told of apart from it: no other speaker.
  static bool IsPart(object one) { try { return (one as AutomationElement).Current.ControlType != ControlType.Button; } catch { return false; } }
  static void On(object sender, AutomationPropertyChangedEventArgs e) {
    string name = e.NewValue as string; if (name == null) return;
    if (name == ~Stop~ && IsKnown(Id(sender))) name = ~Pause~;
    bool isIdle = name.StartsWith(~Read aloud~);
    if ((isIdle || name == ~Pause~ || name == ~Resume~) && IsPart(sender)) { }
    // A look has found it being read since: this is from before, and its start is still to be told.
    else if (isIdle && Id(sender) == found && IsPast(sender, false)) { }
    else if (name == ~Pause~) { string id = Id(sender); if (id == found) { found = ~~; return; } if (IsPast(sender, true)) { lock (idle) pushed.Remove(id); return; } StartedAt = ToldAt = DateTime.UtcNow; Begun(id, sender as AutomationElement); Mic.Wake(); }
    else if (name == ~Resume~ || name == ~Read aloud~ || name.StartsWith(~Read aloud: ~)) { string id = Id(sender); if (id == found) found = ~~; if (id == last) last = ~~; lock (idle) { begun.Remove(id); if (name == ~Resume~) idle.Remove(id); else idle.Add(id); } if (IsRead(sender) && !IsPast(sender, false)) { if (name != ~Resume~) EndedAt = DateTime.UtcNow; ToldAt = DateTime.UtcNow; Mic.Silence(120); } }
    else if (IsMic(name)) BusyAt = DateTime.UtcNow;
    else if (name != ~Dictate~) return;
    Console.Out.WriteLine(~!~); Console.Out.Flush();
  }
}
'@).Replace('~', $q) } catch { $hasEar = $false }
if ($hasEar -and $hasTape) { [Mic]::Silence = [Delegate]::CreateDelegate([Action[int]], [Tape].GetMethod('MuteIn')); [Mic]::Wake = [Delegate]::CreateDelegate([Action], [Tape].GetMethod('Wake')); [Mic]::Slip = [Delegate]::CreateDelegate([Action], [Tape].GetMethod('Slip')); [Mic]::Fresh = [Delegate]::CreateDelegate([Action], [Tape].GetMethod('Fresh')) }
$A = [System.Windows.Automation.AutomationElement]
$isButton = New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
$cache = New-Object System.Windows.Automation.CacheRequest
$cache.Add($A::NameProperty)
$cache.Add($A::AutomationIdProperty)
$cache.Add($A::IsOffscreenProperty)
$cache.Add($A::BoundingRectangleProperty)
$cache.Add([System.Windows.Automation.InvokePattern]::Pattern)
# Claude Code in a console window of its own bears the same name, and is not the app.
function Get-AppWindow {
  $front = [Front]::GetForegroundWindow()
  $owner = [uint32]0
  [void][Front]::GetWindowThreadProcessId($front, [ref]$owner)
  $apps = @(Get-Process claude -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $(try { $A::FromHandle($_.MainWindowHandle).Current.ClassName -cne 'ConsoleWindowClass' } catch { $true }) })
  if ($apps.Id -contains $owner) { return $front }
  if ($apps.Count) { return $apps[0].MainWindowHandle }
}
# One button as long as the page keeps it.
function Get-Id($button) { try { return $button.GetRuntimeId() -join '.' } catch { return '' } }
# Our own press on a button that says Read aloud.
function Push-Start($button) {
  if ($hasEar) { [Ear]::Push((Get-Id $button), $button) }
  $script:startAt = [DateTime]::UtcNow
  Push-Button $button
}
# Starts by the person up to then are taken in, and when the page was last read.
$script:startAt = [DateTime]::MinValue
$script:sceneAt = [DateTime]::MinValue
# The same, whether the page was read since or not.
function Test-Begun { return $hasEar -and [Ear]::NewAt -gt $script:startAt }
function Test-Started { return $hasEar -and [Ear]::NewAt -gt $script:startAt -and [Ear]::NewAt -le $script:sceneAt }
# The app's buttons: the reply it reads, the one it holds paused, and the one a
# person would mean by "read this": in view, else the next to end below the top
# of the window, else the last. Want is that one with the reply being read among
# them. IsBusy: the microphone is on. IsBlocked: a voice call is, and the app
# reads nothing.
function Get-Scene {
  $scene = @{ Pause = $null; Resume = $null; Target = $null; Want = $null; CanLoad = $false; IsBusy = $false; IsBlocked = $false; IsCall = $false; IsDialing = $false; Rows = @(); Others = @(); Last = $null }
  $window = Get-AppWindow
  if (-not $window) { return $scene }
  if ($hasTape) { $owner = [uint32]0; [void][Front]::GetWindowThreadProcessId($window, [ref]$owner); [Tape]::Source = [int]$owner }
  if ($hasEar) { [Reply]::Window = $window; try { [Ear]::Listen($window) } catch { } }
  $use = $cache.Activate()
  try {
    $root = $A::FromHandle($window)
    $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $isButton)
  } finally { $use.Dispose() }
  $top = $root.Cached.BoundingRectangle.Top
  $names = @(foreach ($one in $all) { $one.Cached.Name })
  # The app's microphone button bears this name while it is not in use.
  $mic = [Array]::IndexOf([string[]]$names, 'Dictate')
  # Two conversations side by side have one each: that one is in use counts then.
  if ($hasEar) { foreach ($name in @($names -cmatch $(if ($mic -ge 0) { 'dictati' } else { 'dictati|^Connecting' }))) { if ([Ear]::IsMic($name)) { $scene.IsBusy = $true } } }
  $scene.CanLoad = $mic -ge 0 -and -not $scene.IsBusy
  # A call beside the conversation: the app may read on, and keeps its buttons.
  $scene.IsCall = $names -ccontains 'End call' -and @($names -cmatch '^Turn (on|off) microphone$').Count -gt 0
  if ($scene.IsCall) { $scene.IsBusy = $true }
  $scene.IsBlocked = $names -ccontains 'End voice mode' -or @($names -clike 'Read aloud: *').Count -gt 0
  $seen = $null; $next = $null; $last = $null; $wantSeen = $null; $wantNext = $null
  # Under a reply the button sits just after Copy; other Pause buttons do not.
  for ($i = 0; $i -lt $names.Count; $i++) {
    if ('Read aloud', 'Pause', 'Resume', 'Stop' -cnotcontains $names[$i]) { continue }
    $before = $names[([Math]::Max(0, $i - 3))..([Math]::Max(0, $i - 1))]
    if (-not ($before -ccontains 'Copy' -or $before -ccontains 'Copied')) { continue }
    $one = $all[$i]
    # It is being read, and the app dials again.
    $isDialing = $names[$i] -ceq 'Stop'
    if ($isDialing -and -not ($hasEar -and [Ear]::IsKnown((Get-Id $one)))) { continue }
    $scene.Rows += $one
    $scene.Last = $one
    $isNext = $one.Cached.BoundingRectangle.Top -ge $top
    if (-not $one.Cached.IsOffscreen) { $wantSeen = $one } elseif (-not $wantNext -and $isNext) { $wantNext = $one }
    if ($isDialing -or $names[$i] -ceq 'Pause') { $scene.Pause = $one; $scene.IsDialing = $isDialing; continue }
    if ($names[$i] -ceq 'Resume') { $scene.Resume = $one; continue }
    $scene.Others += $one
    if (-not $one.Cached.IsOffscreen) { $seen = $one } elseif (-not $next -and $isNext) { $next = $one }
    $last = $one
  }
  if ($hasEar -and $scene.Pause) { [Ear]::Found($scene.Pause) }
  # Where it stands: at a press that has to be known already.
  if ($hasEar) { if ($scene.Pause) { [Reply]::Mark($scene.Pause) } elseif ($scene.Resume) { [Reply]::Mark($scene.Resume) } }
  if ($hasEar) { [Ear]::SetIdle([string[]]@(foreach ($one in $scene.Others) { Get-Id $one })) }
  if ($hasEar -and $hasTape) {
    if ($scene.Pause -and -not $scene.IsDialing -and $mic -ge 0) { [Mic]::Arm($scene.Pause, $all[$mic].Cached.BoundingRectangle, $root.Cached.BoundingRectangle, $window) } else { [Mic]::Rest() }
  }
  $scene.Target = if ($seen) { $seen } elseif ($next) { $next } else { $last }
  $scene.Want = if ($wantSeen) { $wantSeen } elseif ($wantNext) { $wantNext } else { $scene.Last }
  return $scene
}
$walker = [System.Windows.Automation.TreeWalker]::RawViewWalker
# The name the page gives a row: a reply's, or that of an answer given while
# Claude worked on. A plain "_r_1a_" is a part's own name, not a row's.
function Get-RowName([string]$id) {
  if ($id -cmatch '^_r_[a-z0-9]+_([A-Za-z]+:[A-Za-z0-9-]+)') { return $Matches[1] }
  # A reply's row is named by the reply and its part, with a sign between them
  # that is no plain ">" though it is shown as one. The part counts: replies after a notice
  # from the background go on under the same name, and only it tells them apart.
  # Some replies have a plain number for a name; a person's own words have one too,
  # but no part.
  if ($id -cmatch '^_r_[a-z0-9]+_.*[^A-Za-z0-9_:-](msg_)?([A-Za-z0-9][A-Za-z0-9_:-]*)$') { return 'msg_' + $Matches[2] }
  if ($id -cmatch '.*(msg_[A-Za-z0-9]+)') { return $Matches[1] }
  return ''
}
# The name in a row of the page, from its last part on.
function Find-Name($part, [int]$deep) {
  $name = Get-RowName $part.Current.AutomationId
  if ($name -or $deep -le 0) { return $name }
  for ($one = $walker.GetLastChild($part); $one -and -not $name; $one = $walker.GetPreviousSibling($one)) { $name = Find-Name $one ($deep - 1) }
  return $name
}
# The name of the row a button stands right below, where it stands in none. A
# task list may come between, in one part of the page with the button. Rows far
# out of view are not in the page: then the one before is further up, and is
# another reply's. What was said in a call stands between a reply and its buttons,
# right below one another: that is passed over, and so is where Claude worked or
# thought without a word; and what has no name, as what the person said or a
# notice, only along with those.
function Get-Above($button) {
  $isSaid = $false
  $isOdd = $false
  $one = $button
  for ($i = 0; $i -lt 9; $i++) {
    $edge = $one.Current.BoundingRectangle.Top
    for ($side = $walker.GetPreviousSibling($one); $side; $side = $walker.GetPreviousSibling($side)) {
      if ($side.Current.ClassName -cnotmatch '(^| )relative( |$)') { continue }
      $at = $side.Current.BoundingRectangle
      if ($at.IsEmpty) { continue }
      $gap = $edge - $at.Bottom
      if ($gap -le -60 -or $gap -ge 120) { return '' }
      $name = Find-Name $side 2
      if ($name -clike 'msg_*:grp:*') { $isSaid = $true }
      elseif ($name -clike 'msg_*') { if ($isOdd -and -not $isSaid) { return '' }; return $name }
      elseif ($name -clike 'spoken:*') { $isSaid = $true }
      elseif ($name -cnotlike 'aside:*') { $isOdd = $true }
      $edge = $at.Top
    }
    $one = $walker.GetParent($one)
    if (-not $one -or $one.Current.ClassName -cmatch 'overflow-y-auto') { break }
  }
  return ''
}
# Names the reply a button belongs to; the page keeps that name in its row. The
# buttons of the newest reply stand below all rows until the person writes again:
# it is the row above them. Where that is not in the page, it is the button's own
# name, until the row is seen. A row may go during a look, scrolled away: then
# its button is known by the name it had.
$script:tails = @{}
$script:tailNow = @{}
$script:isInRow = $false
function Set-Known([string]$own, [string]$key) {
  if ($script:tails.Count -gt 200) { $script:tails.Clear() }
  $script:tails[$own] = $key
}
function Get-Key($button) {
  $own = [string]$button.Cached.AutomationId
  $one = $button
  $script:isInRow = $true
  for ($i = 0; $i -lt 4; $i++) {
    try { $one = $walker.GetParent($one); $key = if ($one) { Get-RowName $one.Current.AutomationId } } catch { break }
    if (-not $one) { break }
    if ($key) { if ($own) { Set-Known $own $key }; return $key }
  }
  $script:isInRow = $false
  if ($own -and $script:tailNow.ContainsKey($own)) { return $script:tailNow[$own] }
  $key = ''
  try { $key = Get-Above $button } catch { }
  if ($key -and $own -and $script:tails[$own] -cne $key) {
    Set-Known $own $key
    Join-Names $own $key
  }
  if (-not $key) { $key = if ($own -and $script:tails.ContainsKey($own)) { $script:tails[$own] } else { $own } }
  if ($own) { $script:tailNow[$own] = $key }
  return $key
}
# One reply under two names: from here on under the second.
function Join-Names([string]$old, [string]$new) {
  if ($script:from -ceq $old) { $script:from = $new }
  if ($script:chosen -ceq $old) { $script:chosen = $new }
  if ($script:newer -ceq $old) { $script:newer = $new }
  if ($script:fresh -ceq $old) { $script:fresh = $new }
  if ($script:lastKey -ceq $old) { $script:lastKey = $new }
  if ($script:seen[$old]) { $script:seen[$new] = $true }
}
# The last button at the last look, where its row was not in the page. As the
# person writes again it goes, and another one comes in the reply's row: the
# reply being read, else the last one not known yet: above it others may have come
# into the page, never seen before.
$script:nameless = ''
function Join-Moved($scene) {
  $old = $script:nameless
  if (-not $old) { return }
  $script:nameless = ''
  foreach ($one in $scene.Rows) { if ($one.Cached.AutomationId -ceq $old) { return } }
  $isRead = $script:from -ceq $old -and -not $script:isOver
  $rows = $scene.Rows
  # The app reads one at a time: with no start by the person it is the same one.
  # Cut off by the microphone it says Read aloud, like the others.
  if ($isRead -and -not $script:isCut) {
    if (Test-Started) { return }
    $rows = @(foreach ($one in $scene.Pause, $scene.Resume) { if ($one) { $one } })
  }
  $new = ''; $below = ''
  foreach ($one in $rows) {
    $key = Get-Name $one
    if ($key -clike '_r_*' -or $script:seen[$key] -or $key -ceq $script:from -or $key -ceq $script:newer) { continue }
    if ($script:tailNow.ContainsKey([string]$one.Cached.AutomationId)) { $below = $key } else { $new = $key }
  }
  # Below all rows again: the same reply drawn anew, or already the next one.
  if (-not $new -and ($isRead -or $script:from -cne $old)) { $new = $below }
  if ($new) { Join-Names $old $new }
  # Its row is not there yet.
  elseif ($isRead) { $script:nameless = $old }
  elseif ($script:newer -ceq $old) { $script:newer = '' }
}
# The newest reply's buttons, last seen below all rows, stand in a row now: where
# that is another part of the reply it is one reply all the same.
$script:strip = ''
$script:partOf = ':(t\\d+|grp:.*)$'
function Join-Strip($scene) {
  $old = $script:strip
  $script:strip = ''
  $part = $old -creplace $script:partOf, ''
  $new = ''
  foreach ($one in $scene.Rows) {
    $key = Get-Name $one
    if ($key -ceq $old) { return }
    # Known with a button of its own: another answer under the same name.
    if ($script:seen[$key] -or $key -ceq $script:from) { continue }
    if (($key -creplace $script:partOf, '') -ceq $part) { $new = $key }
  }
  if ($new) { Join-Names $old $new }
}
# The same, looked up once for each button.
$script:names = @{}
function Get-Name($button) {
  $id = Get-Id $button
  if ($id -and $script:names.ContainsKey($id)) { return $script:names[$id] }
  $key = Get-Key $button
  if ($id -and $script:isInRow) { if ($script:names.Count -gt 500) { $script:names.Clear() }; $script:names[$id] = $key }
  return $key
}
# Any other name says nothing: a page may be built in another way one day.
$script:named = '^(msg_|_r_|[A-Za-z]+:)'
# The reply a button that says Pause or Resume belongs to. With no name to be
# had it is the one known, not another: that would throw the tape away.
function Get-Read($button) {
  $key = Get-Key $button
  if ($key -cnotmatch $script:named -and -not $script:isOver) { return $script:from }
  return $key
}
# The newest reply in the page.
$script:lastKey = ''
# The replies that are not new: there when the person last chose what to hear.
$script:seen = @{}
# The one that came since, until it is read, and the reply that was chosen.
$script:newer = ''
$script:chosen = ''
# When Claude last finished a turn, and since when an unseen reply is last.
$script:turnAt = [DateTime]::MinValue
# Since when the last reply of the page is the last one.
$script:lastSince = [DateTime]::MinValue
$script:fresh = ''
$script:freshAt = [DateTime]::MinValue
function Add-Seen($scene, $but) {
  foreach ($one in $scene.Rows) { $key = Get-Name $one; if ($key -cmatch $script:named -and $key -cne $but) { $script:seen[$key] = $true } }
}
# Whether a reply known here is in the page. If not it may show another
# conversation, whose replies are neither new here nor known.
function Test-Known($scene) {
  foreach ($one in $scene.Rows) { $key = [string](Get-Name $one); if ($key -ceq $script:from -or $script:seen[$key]) { return $true } }
  return $false
}
# Looks for a reply that came since then: the last in the page, never seen, and
# Claude finished a turn about then; or, while paused, just below one that was
# seen. Without that it is an old one, scrolled into view.
function Find-Newer($scene, [bool]$isPaused) {
  $now = [DateTime]::UtcNow
  $isKnown = Test-Known $scene
  if ($script:chosen -cne $script:from) { $script:chosen = $script:from; $script:turnAt = [DateTime]::MinValue; Add-Seen $scene '' }
  if ($script:newer -ceq $script:from) { $script:newer = '' }
  if (-not $script:from) { if (-not $isKnown -and $scene.Rows.Count) { $script:seen = @{} }; Add-Seen $scene ''; return }
  $key = $script:lastKey
  if (-not $scene.Last -or $key -ceq $script:from -or $script:seen[$key]) {
    $script:fresh = ''
    # The newest of all is known: the one waited for is not to be had any more.
    if ($script:isTail -and $scene.Last -and $key -cne $script:newer) { $script:newer = '' }
    if ($isKnown) { Add-Seen $scene '' }
    return
  }
  if ($script:fresh -cne $key) { $script:fresh = $key; $script:freshAt = $now }
  # One that stood there before the turn ended is not from it: that was another
  # conversation's.
  $isNew = ($now - $script:turnAt).TotalSeconds -lt 30 -and $script:lastSince -gt $script:turnAt.AddSeconds(-5)
  # One that was taken for new in a page not known here: this is it, more likely.
  if ($isKnown -and ($isPaused -or ($script:newer -and -not $script:seen[$script:newer]))) { $isNew = $true }
  if ($isNew) { $script:newer = $key; $script:turnAt = [DateTime]::MinValue }
  elseif (-not $isKnown) { return }
  elseif (($now - $script:freshAt).TotalSeconds -lt 10) { Add-Seen $scene $key; return }
  $script:fresh = ''
  if ($isKnown) { Add-Seen $scene '' }
}
# What else could be read: "new", or "other" for one in view.
function Get-Other($scene) {
  if (-not $script:from) { return '' }
  if ($script:newer) { return 'new' }
  if ($scene.Want -and -not [object]::ReferenceEquals($scene.Want, $scene.Pause) -and -not [object]::ReferenceEquals($scene.Want, $scene.Resume)) {
    $key = Get-Name $scene.Want
    if ($key -cmatch $script:named -and $key -cne $script:from) { return 'other' }
  }
  return ''
}
# The newest reply of all is in the page, its buttons below all rows.
$script:isTail = $false
$script:scene = $null
# When the last look began, and the last one that saw a reply being read.
$script:lookedAt = [DateTime]::MinValue
$script:readAt = [DateTime]::MinValue
function Read-Scene {
  # A reading began, paused or ended while the page was being read: what was seen is past.
  for ($i = 0; $i -lt 3; $i++) {
    $began = [DateTime]::UtcNow
    $scene = Get-Scene
    # Noted before it is asked: a start told from here on is for the next look.
    $script:sceneAt = [DateTime]::UtcNow
    if (-not $hasEar -or [Ear]::ToldAt -lt $began) { break }
  }
  $script:lookedAt = $began
  $script:isCall = $scene.IsCall
  $script:tailNow = @{}
  Join-Moved $scene
  # What was said in a call was heard then: it is no new reply.
  $i = $scene.Rows.Count - 1
  while ($i -ge 0 -and (Get-Name $scene.Rows[$i]) -clike 'spoken:*') { $i-- }
  $scene.Last = if ($i -ge 0) { $scene.Rows[$i] } else { $null }
  if ($scene.Pause) { $script:readAt = $began; $script:hasMic = -not $scene.IsCall -and ($scene.CanLoad -or $scene.IsBusy) }
  if ($scene.Last) {
    $key = Get-Key $scene.Last
    if ($key -cmatch $script:named) { if ($script:lastKey -cne $key) { $script:lastSince = $began }; $script:lastKey = $key } else { $scene.Last = $null }
    if ($key -clike '_r_*') { $script:nameless = $key }
    $script:isTail = -not $script:isInRow -and $key -clike 'msg_*'
    if ($script:isTail) { $script:strip = $key } elseif ($script:strip) { Join-Strip $scene }
  }
  $script:scene = $scene
  return $scene
}
# Every press of the app's buttons, but the one for the microphone (class Mic). The
# page stays where the person has it.
function Push-Button($button) {
  # It may say something else by now: a press on Pause would start the reply anew.
  $was = $button.Cached.Name
  $now = $button.Current.Name
  if ($now -and $now -cne $was -and -not ('Pause', 'Stop' -ccontains $was -and 'Pause', 'Stop' -ccontains $now)) { return }
  $place = if ($hasEar) { [Place]::Note($button, $false) }
  $button.GetCachedPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
  if ($place) { $place.Back() }
}
function Start-Tape {
  $script:restAt = $null
  if (-not $hasTape) { return }
  $owner = [uint32]0
  [void][Front]::GetWindowThreadProcessId((Get-AppWindow), [ref]$owner)
  [Tape]::Record([int]$owner)
}
function Stop-Tape { $script:restAt = $null; if ($hasTape) { [Tape]::Halt() } }
# While the app reads: a recorder that has died is started again, but the tape
# lacks something then.
function Keep-Tape {
  if (-not $hasTape) { return }
  if ([Tape]::IsOn) { $script:restAt = $null; [Tape]::Unmute(); return }
  if ([Tape]::Total -gt 0) { $script:isPartial = $true }
  Start-Tape
}
# While the app is paused: deaf, and off after a minute.
$script:restAt = $null
function Rest-Tape {
  if (-not $hasTape -or -not [Tape]::IsOn) { return }
  [Tape]::Mute()
  if ($null -eq $script:restAt) { $script:restAt = [DateTime]::UtcNow }
  elseif (([DateTime]::UtcNow - $script:restAt).TotalSeconds -gt 60) { [Tape]::Sleep() }
}
# The app has given up the paused reading, just before the press: it was not read to its end.
function Test-Given($button) { try { return $button.Current.Name -clike 'Read aloud*' } catch { return $false } }
# Lets the app read on, with the recorder running before the first word.
function Push-On($button) {
  Start-Tape
  if ($hasTape) { [Tape]::Await(400) }
  if ($button.Cached.Name -ceq 'Resume') { Push-Button $button; if (Test-Given $button) { return } } else { Push-Start $button }
  $script:wasPaused = $false
}
# Where a paused replay stands; null at the newest sound.
$script:at = $null
# Paused only because the sound ran out: plays on once there is more.
$script:isWaiting = $false
# The reply on the tape was read to its end: nothing to resume after a replay.
$script:isOver = $true
# Which reply the sound on the tape is.
$script:from = ''
# There was a microphone button while it was read, that may cut it off: in a call
# it is on all the time, and cuts nothing off.
$script:hasMic = $false
# The microphone ended the reading before its end.
$script:isCut = $false
$script:pushedAt = [DateTime]::MinValue
$script:tries = 0
# The app itself is paused, and since when.
$script:wasPaused = $false
$script:pausedAt = [DateTime]::MinValue
# The microphone or a call was on at the last look.
$script:wasInUse = $false
# Free for a second: its closing beep is over by then.
$script:freeAt = [DateTime]::MinValue
function Test-Free($scene) {
  if (-not $scene.CanLoad) { $script:freeAt = $null; return $false }
  if ($null -eq $script:freeAt) { $script:freeAt = [DateTime]::UtcNow }
  return ([DateTime]::UtcNow - $script:freeAt).TotalSeconds -gt 1
}
# Paused by us for the microphone.
function Test-Held-Mic { return $hasEar -and [Mic]::Held }
# Not where the microphone was pressed after the look this follows from.
function Clear-Mic { if ($hasEar -and [Mic]::HeldAt -le $script:lookedAt) { [Mic]::Held = $false }; $script:wasBusy = $false }
$script:wasBusy = $false
# The tape holds the reply from its first word to its last.
$script:isWhole = $false
# The tape is known to lack something: joined midway, or the recorder stood still.
$script:isPartial = $false
# The app gave up on the rest: what is loaded stays, for a press to try again.
$script:isFailed = $false
# A whole reply is loaded again, as the person asked: goes on as one cut off at its
# first word, but the tape is the old one until the new one is all there. Meanwhile
# there is always a place (at) or a replay: the app itself is never to be heard.
$script:isAnew = $false
# What the old one was, for where nothing comes of it, and that this has to be told.
$script:wasWhole = $false
$script:wasPartial = $false
$script:isKept = $false
function Test-OldEnd { return $script:isAnew -and $null -ne $script:at -and $script:at -ge [Tape]::Total - 0.1 }
function Reset-Cut { Clear-Mic; $script:isAnew = $false; $script:isCut = $false; $script:isFailed = $false; $script:tries = 0; $script:pushedAt = [DateTime]::MinValue; if ($hasTape) { [Tape]::Drop() } }
function Test-Missing { return $hasTape -and -not $script:isOver -and ($script:isCut -or [Tape]::IsAgain -or (Test-Held-Mic)) }
function Find-Scene {
  $scene = Read-Scene
  if (Test-Empty $scene) { Start-Sleep -Milliseconds 400; $scene = Read-Scene }
  return $scene
}
# Lets the app read on unheard. False where Windows does not let us, and in a
# call: Claude is to be heard in it.
$script:isCall = $false
function Set-Quiet { if (-not $hasTape -or $script:isCall) { return $false }; try { return [Hush]::Down() } catch { return $false } }
function Set-Loud { if ($hasTape) { [Hush]::Up() } }
function Get-Quiet { return $hasTape -and [Hush]::IsDown }
function Test-Empty($scene) { return -not ($scene.Pause -or $scene.Resume -or $scene.Target) }
function Test-Sounding { return $hasTape -and [Tape]::IsOn -and [Tape]::LoudAgo -lt 4 }
# The button of the reply on the tape, where the app is not reading it.
function Find-Own($scene) {
  foreach ($one in $scene.Others) { if ((Get-Name $one) -ceq $script:from) { return $one } }
}
# The reply on the tape is in a conversation that is not open.
# Only the address of the page counts: the rows of the one before may stand there a moment
# longer, and one that was made from another shows the same replies.
function Test-Elsewhere($scene) {
  if (-not $hasEar -or -not $script:from) { return $false }
  if ($scene) { foreach ($one in $scene.Rows) { if ((Get-Name $one) -ceq $script:from) { [Reply]::Keep($script:from, $one); break } } }
  return [Reply]::IsAway($script:from)
}
# Hands a link to Windows, as a click on one does. The app's own link for a conversation
# opens it in the window that is there; one that was archived or deleted it does not
# open: it shows its start page then, and says nothing.
function Open-Link([string]$to) { [void][Diagnostics.Process]::Start($to) }
function Open-Home {
  $name = if ($hasEar -and $script:from) { [Reply]::Home($script:from) }
  if (-not $name) { return 'nowhere' }
  Open-Link ('claude://code/continue?session=' + $name)
  return 'went'
}
# The reply being read is not in the page (another conversation is open, say),
# but its sound still comes in.
function Test-Gone($scene) {
  if ($script:isOver -or $script:isCut -or -not $hasTape -or $scene.Pause -or $scene.Resume -or -not $scene.Target) { return $false }
  return -not (Find-Own $scene)
}
# From when on the app stands paused: an end after that is not one it was read to.
function Set-AppPaused { if (-not $script:wasPaused) { $script:pausedAt = [DateTime]::UtcNow }; $script:wasPaused = $true }
# The app holds it paused, its row out of the page: it is paused still as the row
# comes back.
function Test-Away($scene) {
  return $script:wasPaused -and (Test-Gone $scene) -and -not (Test-Ended) -and -not ($hasEar -and [Ear]::StartedAt -gt $script:pausedAt)
}
# The end of the reading was heard: the button said so, before it may have left.
function Test-Ended { return $hasEar -and [Ear]::EndedAt -gt $script:readAt }
# The app's voice is what is heard now.
function Test-Reading($scene) {
  if ((Get-Quiet) -or $null -ne $script:at) { return $false }
  if ($scene.Pause) { return $true }
  return -not $script:isOver -and -not $script:wasPaused -and -not (Test-Held-Mic) -and -not (Test-Ended) -and ((Test-Empty $scene) -or (Test-Gone $scene)) -and (Test-Sounding)
}
function Set-Cut {
  Stop-Tape
  [Tape]::Drop()
  Set-Loud
  $script:isCut = $true
  $script:freeAt = $null
}
# What the app says as a reading fails. It takes that away as one starts.
$script:failures = @('Read Aloud couldn%t start.', 'Read Aloud stopped before the end.', 'Read Aloud couldn%t play audio.', 'You%re offline. Check your connection and try again.', 'Read Aloud is temporarily unavailable. Try again in a few minutes.', 'Sign in again to use Read Aloud.', 'Read Aloud isn%t available in this browser.', 'Read Aloud isn%t available right now.', 'Read Aloud couldn%t load. Check your connection and try again.', 'Read Aloud is taking longer than usual to load. You can try again or reload the page.', 'Read Aloud couldn%t load. Reload the page to try again.', 'You%ve reached a Read Aloud limit. Try again later.')
$script:isFailure = New-Object System.Windows.Automation.OrCondition([System.Windows.Automation.Condition[]]@(foreach ($text in $script:failures) { foreach ($mark in [string][char]0x2019, [string][char]39) { New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, $text.Replace('%', $mark)) } }))
function Test-Failed {
  $window = Get-AppWindow
  if (-not $window) { return $false }
  for ($i = 0; $i -lt 2; $i++) {
    if ($i) { Start-Sleep -Milliseconds 250 }
    try { if ($A::FromHandle($window).FindFirst([System.Windows.Automation.TreeScope]::Descendants, $script:isFailure)) { return $true } } catch { }
  }
  return $false
}
# Stands still at the end of what there is.
function Set-Failed([bool]$isReplaying) {
  # The old sound is all there still.
  if ($script:isAnew) { Set-Over $false; if ($isReplaying) { return 'replaying' }; return Get-Held 'paused' }
  Reset-Cut
  Stop-Tape
  Set-Loud
  $script:wasPaused = $false
  $script:isFailed = $true
  if ($isReplaying) { return 'replaying' }
  if ($null -eq $script:at) { $script:at = if ($hasTape) { [Tape]::Total } else { 0 }; $script:isWaiting = $true }
  return 'paused'
}
# Our press for the microphone came too late and has started the reply from its first
# word: that is what is done anyway for one that the microphone cut off, only unheard.
# What was there stays, and the place.
function Set-Slipped([bool]$isReplaying) {
  if (-not $isReplaying -and $null -eq $script:at) { $script:at = [Tape]::Total }
  if (-not [Tape]::IsAgain) { [Tape]::Again($script:isAnew) }
  Start-Tape
  [Tape]::Unmute()
  Clear-Mic
  $script:startAt = $script:sceneAt
  $script:pushedAt = [DateTime]::UtcNow
  $script:isCut = $false
  $script:tries = 1
  $script:wasPaused = $false
  if ($isReplaying) { return 'replaying' }
  return 'paused'
}
# Reads the cut reply on, unheard. Gives up after a few tries.
function Start-Rest($scene) {
  $button = $scene.Resume
  if (-not $button) { $button = Find-Own $scene }
  if (-not $button) { return }
  $script:tries++
  if ($script:tries -gt 3 -or -not (Set-Quiet)) { [void](Set-Failed ([Tape]::IsPlaying)); return }
  if (-not $scene.Resume) { [Tape]::Again($script:isAnew) }
  $script:isCut = $false
  $script:pushedAt = [DateTime]::UtcNow
  Push-On $button
  Start-Sleep -Milliseconds 200
  [void](Set-Quiet)
}
# It fell silent with its button out of the page: most likely read to its end, but nobody
# can tell. Not called whole, but played again like one.
$script:isUnseen = $false
function Test-Unseen { return $hasTape -and $script:isOver -and $script:isUnseen -and -not $script:isPartial -and [Tape]::Total -gt 0.5 }
# The reading is over; whole only where nothing speaks against it.
function Set-Over([bool]$isEnded, [bool]$isUnseen = $false) {
  $isAnew = $script:isAnew
  if ($isAnew) {
    $isAtEnd = Test-OldEnd
    # Much shorter than what was there: it broke off, without a word from the app.
    $isWhole = $isEnded -and -not $script:isPartial -and [Tape]::Take([Tape]::Total * 0.7)
    if (-not $isWhole) { $isWhole = $script:wasWhole; $script:isPartial = $script:wasPartial; $script:isKept = $true }
  } else { $isWhole = $isEnded -and $hasTape -and -not $script:isPartial -and -not [Tape]::IsAgain -and -not [Tape]::IsFull }
  Reset-Cut
  Stop-Tape
  Set-Loud
  $script:wasPaused = $false
  if ($script:isOver) { return }
  $script:isOver = $true
  $script:isWhole = $isWhole
  if (-not $isAnew) { $script:isUnseen = $isUnseen }
  if ($hasTape) { [Tape]::Trim() }
  # Heard to its end is that also where the new one is a little longer.
  if ($isAnew -and $null -ne $script:at -and ($isAtEnd -or $script:at -gt [Tape]::Total)) { $script:at = [Tape]::Total }
}
# The tape has caught up: the app is heard again. The place is kept until then.
function Resume-App($scene) {
  if ($script:isOver) { $script:at = $null; return 'idle' }
  if ($script:isFailed -or (Test-Missing)) { $script:at = [Tape]::Total; return 'paused' }
  if (-not $scene) { $scene = Find-Scene }
  # Paused in the app, its button out of the page: the place is kept, and a press is told why.
  if (Test-Away $scene) { $script:why = if (Test-Elsewhere $scene) { 'elsewhere' } else { 'far' }; $script:at = [Tape]::Total; return 'paused' }
  if ($scene.Pause -or ((Test-Empty $scene) -and (Get-Quiet)) -or ((Test-Gone $scene) -and (Test-Sounding))) { Set-Loud; $script:at = $null; return 'reading' }
  if ($scene.Resume) { Set-Loud; Push-On $scene.Resume; $script:at = $null; return 'reading' }
  if (-not $scene.Target) { return 'none' }
  if (Test-Failed) { return Set-Failed $false }
  Set-Over (-not $script:wasPaused)
  $script:at = $null
  return 'idle'
}
function Start-Replay([double]$from) {
  [Tape]::Play($from)
  $script:at = $null
  return 'replaying'
}
# Reads the target aloud. What was held is let go only once the app has taken
# the press.
function Start-New($scene) {
  if (-not $scene.Target) { return 'none' }
  $key = Get-Key $scene.Target
  $wasOn = $hasTape -and [Tape]::IsOn
  Start-Tape
  if ($hasTape) { [Tape]::Mute() }
  try { Push-Start $scene.Target } catch { if ($wasOn) { [Tape]::Unmute() } else { Stop-Tape }; throw }
  if ($hasTape) { [void][Tape]::Still(); [Tape]::Begin([DateTime]::UtcNow); [Tape]::Unmute() }
  $script:at = $null
  $script:isOver = $false
  $script:isWhole = $false
  $script:isPartial = $false
  $script:wasPaused = $false
  $script:isIgnored = $false
  $script:from = $key
  $script:isBegun = $true
  Reset-Cut
  Set-Loud
  return 'reading'
}
# What is held: plays on by itself where only more sound was missing.
function Get-Held($held) {
  # Paused at the last word: nothing is left to resume.
  if ($held -eq 'paused' -and $script:isOver -and ($null -eq $script:at -or $script:at -ge [Tape]::Total - 0.1)) { $script:isWaiting = $false; $script:at = $null; return 'idle' }
  if ($held -ne 'paused' -or -not $script:isWaiting) { return $held }
  if ($script:isOver -or [Tape]::Total - $script:at -gt 0.6) { $script:isWaiting = $false; return Start-Replay $script:at }
  return $held
}
# After /clear the app may still read the old reply, unheard: that is ended, or
# waited out, before it is turned up.
$script:isIgnored = $false
$script:ignored = ''
function Test-Ignored($scene) {
  if (-not $script:isIgnored) { return $false }
  # The person started a reply of the new conversation.
  if ($scene.Pause -and (Get-Key $scene.Pause) -cne $script:ignored) { $script:isIgnored = $false; return $false }
  if ($scene.Pause -and (Get-Quiet)) { Push-Button $scene.Pause; Start-Sleep -Milliseconds 100 } elseif (-not $scene.Pause -and (Test-Sounding)) { return $true }
  $script:isIgnored = $false
  Stop-Tape
  [Tape]::Clear()
  Set-Loud
  return $true
}
function Clear-All {
  if ($hasEar) { [Reply]::Forget() }
  if (-not $hasTape) { return }
  [void][Tape]::Still()
  $script:isIgnored = Get-Quiet
  $script:ignored = $script:from
  if (-not $script:isIgnored) { Stop-Tape }
  [Tape]::Clear()
  # As of now, so that Reset-Cut lets go of the microphone too.
  $script:lookedAt = [DateTime]::UtcNow
  Reset-Cut
  $script:at = $null; $script:isWaiting = $false; $script:isOver = $true; $script:isWhole = $false; $script:isPartial = $false; $script:wasPaused = $false
  $script:from = ''; $script:lastKey = ''; $script:seen = @{}; $script:newer = ''; $script:chosen = ''; $script:turnAt = [DateTime]::MinValue
  # No look at the new page yet: what it reads was not seen to begin.
  $script:lookedAt = [DateTime]::MinValue
}
function Get-Found([bool]$isReplaying) {
  $lookedBefore = $script:lookedAt
  $wasResume = if ($script:scene -and $script:scene.Resume) { Get-Read $script:scene.Resume } else { $null }
  $scene = Read-Scene
  # The microphone was pressed during this look: it shows what is past.
  if ((Test-Held-Mic) -and [Mic]::HeldAt -gt $script:lookedAt) { Start-Sleep -Milliseconds 60; $scene = Read-Scene }
  if (Test-Ignored $scene) { return 'none' }
  # The replay stops as the microphone or a call begins.
  $inUse = $scene.IsBusy -or $scene.IsBlocked
  if ($inUse) {
    $script:isWaiting = $false
    if ($isReplaying -and -not $script:wasInUse) { $script:at = [Tape]::Still(); $isReplaying = $false }
  }
  $script:wasInUse = $inUse
  # A call began while the app was turned down.
  if ($scene.IsCall -and (Get-Quiet)) {
    if ($scene.Pause) { Stop-App $scene; Start-Sleep -Milliseconds 60; $scene = Read-Scene }
    # Its button has left the page: it is heard from here on, and shown so, for a press to pause.
    elseif (-not $script:isOver -and -not $script:wasPaused -and (Test-Sounding) -and -not (Test-Ended)) { $script:at = $null }
    Set-Loud
  }
  $held = if ($isReplaying) { 'replaying' } elseif ($null -ne $script:at) { 'paused' } else { '' }
  if ($scene.Pause) {
    $script:wasPaused = $false
    $id = Get-Read $scene.Pause
    $isStarted = Test-Started
    if ($isStarted -and [Mic]::HasSlipped -and $hasTape -and -not $script:isOver -and $id -ceq $script:from -and [Tape]::Total -gt 0 -and (Set-Quiet)) { return Set-Slipped $isReplaying }
    $isNew = $isStarted -or $script:isOver -or $script:isCut -or $script:isFailed -or $id -cne $script:from
    if (Test-Held-Mic) {
      # Its label may take a moment. Still reading after two seconds: let on.
      if (([DateTime]::UtcNow - [Mic]::HeldAt).TotalSeconds -gt 2) { Clear-Mic }
      elseif (-not $isNew) { if (-not $held) { $script:at = [Tape]::Total; $held = 'paused' }; return $held }
    }
    if ($held -and (Get-Quiet) -and -not $isNew) {
      $script:tries = 0; Keep-Tape; [void](Set-Quiet)
      # No room for more: the app itself is paused, so that nothing is passed over.
      if ([Tape]::IsFull -and -not [Tape]::IsAgain) { Stop-App $scene }
      return Get-Held $held
    }
    # Let go on by the person with the app's own button while the lost part was read
    # again: what was read of it is the recording now, or a part would be on it twice.
    if (-not $isNew -and -not $script:isAnew -and $hasTape -and [Tape]::IsAgain) { [void][Tape]::Take(0) }
    # Let go on by the person while it was loaded anew: from here on it is that one.
    if ($script:isAnew) { $isNew = $true }
    # The person started a reply, or let it go on, with the app's own button.
    if ($isReplaying) { [void][Tape]::Still() }
    $script:at = $null
    $script:isWaiting = $false
    Reset-Cut
    if ($isNew) {
      # Caught as it began, or found in the middle of it?
      $soon = [DateTime]::UtcNow.AddSeconds(-3)
      $script:isPartial = -not $isStarted -and $id -ceq $wasResume -or -not ($lookedBefore -gt $soon -or ($hasEar -and [Ear]::StartedAt -gt $soon))
      if ($id -cne $script:from) { $script:isBegun = $true }
      $script:from = $id
      $script:isWhole = $false
      $script:startAt = $script:sceneAt
      if ($hasTape) { [Tape]::Begin($(if ($hasEar -and [Ear]::StartedAt -gt $lookedBefore) { [Ear]::StartedAt } else { $script:sceneAt }), $isStarted) }
    }
    $script:isOver = $false
    Set-Loud
    Keep-Tape
    # Slower than the app reads: from the tape, while the app reads on ahead.
    if ($hasTape -and [Tape]::Speed -lt 1 -and [Tape]::Total -gt 1 -and -not [Tape]::IsFull -and (Set-Quiet)) { return Start-Replay ([Tape]::Total - 0.1) }
    return 'reading'
  }
  if (Test-Empty $scene) {
    # Out of the page while Claude works. A long silence tells it is read out.
    if (-not $script:isOver -and -not $script:isFailed) {
      if ($scene.IsBlocked) { Set-Over $false; if (-not $held) { return 'idle' } }
      elseif ((Test-Ended) -and ([DateTime]::UtcNow - [Ear]::EndedAt).TotalSeconds -gt 0.8) { if (-not $inUse -and (Test-Failed)) { return Set-Failed $isReplaying }; Set-Over (-not $script:wasPaused -and -not $inUse); if (-not $held) { return 'idle' } }
      # Not at the first look after the computer slept.
      elseif ($hasTape -and [Tape]::LoudAgo -gt 15 -and ([DateTime]::UtcNow - $lookedBefore).TotalSeconds -lt 40 -and ([Tape]::IsOn -or (Get-Quiet))) {
        if ((Test-Held-Mic) -or $script:wasPaused) { Set-Loud } else { $isMic = $inUse -and -not $scene.IsCall; Set-Over (-not $isMic) $isMic; if (-not $held) { return 'idle' } }
      }
    }
    if ($held) { return Get-Held $held }
    if (Test-Reading $scene) { return 'reading' }
    # Over, and there to be heard again: each player that asks is told so.
    if ($script:isOver -and $script:from -and $hasTape -and [Tape]::Total -gt 0.5) { return 'idle' }
    return 'none'
  }
  if (Test-Held-Mic) {
    if ($scene.Resume) {
      Rest-Tape
      # The app is paused: no need to keep it turned down, and a call may come.
      Set-Loud
      Set-AppPaused
      if (-not $held) { $script:at = [Tape]::Total; $held = 'paused' }
      $isFree = Test-Free $scene
      if (-not $scene.CanLoad) { $script:wasBusy = $true }
      elseif ($isFree -and ($script:wasBusy -or (-not [Mic]::IsOver -and ([DateTime]::UtcNow - [Mic]::HeldAt).TotalSeconds -gt 0.7))) {
        # Where it cannot be turned down it stays paused, for a press to resume.
        $isQuiet = Set-Quiet
        Clear-Mic
        if ($isQuiet) { Push-On $scene.Resume; [void](Set-Quiet) }
      }
      return Get-Held $held
    }
    # Its row is out of the page: it stays paused in the app, for a press to let on.
    if ((Test-Gone $scene) -and -not (Test-Ended)) {
      Rest-Tape
      Set-Loud
      $script:wasPaused = $true
      $script:pausedAt = [DateTime]::UtcNow
      if (-not $held) { $script:at = [Tape]::Total; $held = 'paused' }
      if (Test-Free $scene) { Clear-Mic }
      return Get-Held $held
    }
    # The app was quicker than our press, and ended the reading for the microphone.
    if (([DateTime]::UtcNow - [Mic]::HeldAt).TotalSeconds -lt 1.5 -and $hasTape -and [Tape]::Total -gt 0.5 -and (Find-Own $scene)) {
      if (-not $held) { $script:at = [Tape]::Total; $held = 'paused' }
      # Our press may still arrive, and what it starts is recorded then.
      if (([DateTime]::UtcNow - [Mic]::HeldAt).TotalSeconds -lt 0.7) { return $held }
      Clear-Mic
      Set-Cut
      return $held
    }
    # Given up by the app while it was held: not read to its end.
    Clear-Mic
    Set-Over $false
    if ($held) { return Get-Held $held }
    return 'idle'
  }
  if ($script:isFailed -and -not $scene.Resume) {
    if ($held) { return $held }
    $script:at = [Tape]::Total
    return 'paused'
  }
  if (Test-Away $scene) {
    Rest-Tape
    Set-Loud
    if ($held) { return Get-Held $held }
    $script:at = [Tape]::Total
    return 'paused'
  }
  $isGone = Test-Gone $scene
  # Turned down nobody hears it: a longer silence costs nothing, and is no end yet.
  if ($isGone -and ((Test-Sounding) -or ((Get-Quiet) -and [Tape]::IsOn -and [Tape]::LoudAgo -lt 15)) -and -not (Test-Ended)) {
    [Tape]::Unmute()
    if ($held) { return Get-Held $held }
    return 'reading'
  }
  if ($script:isCut) {
    if (Test-Free $scene) { Start-Rest $scene }
    if ($held) { return Get-Held $held }
  } elseif (([DateTime]::UtcNow - $script:pushedAt).TotalSeconds -lt 5) {
    if ($hasEar -and [Ear]::EndedAt -gt $script:pushedAt -and (Test-Failed)) { return Set-Failed $isReplaying }
    # The microphone cut this one off too, before it has got anywhere.
    if ($hasEar -and [Ear]::EndedAt -gt $script:pushedAt -and -not $scene.CanLoad -and -not $scene.Resume -and [Tape]::IsAgain) { Set-Cut }
    if ($held) { return Get-Held $held }
  } elseif ($script:tries -gt 0 -and $hasTape -and [Tape]::IsAgain -and [Tape]::Silence -eq 0) {
    # Pressed, but nothing was read: try again.
    if (Test-Failed) { return Set-Failed $isReplaying }
    Set-Cut
    if ($held) { return Get-Held $held }
  }
  if ($scene.Resume) {
    Rest-Tape
    Set-Loud
    # The person paused the app while the tape was heard: that pauses it all.
    if ($held -eq 'replaying' -and -not $script:wasPaused -and -not $script:isOver) { $script:at = [Tape]::Still(); $held = 'paused' }
    Set-AppPaused
    if ($held) { return Get-Held $held }
    return 'paused'
  }
  # Pressed by us a moment ago: the page has not drawn it yet.
  if (-not $script:isOver -and $hasEar -and [Ear]::IsAwaited()) { if ($held) { return Get-Held $held }; return 'reading' }
  if (-not $script:isOver -and -not $script:isCut -and -not $isGone -and $script:hasMic -and $hasTape -and [Tape]::Total -gt 0.5) {
    # Over, or cut off by the microphone? Its button may change a moment later.
    $isHeard = Test-Ended
    for ($i = 0; $i -lt 3 -and $scene.CanLoad; $i++) {
      if ($isHeard -and ($script:lookedAt - [Ear]::EndedAt).TotalSeconds -gt 0.5) { break }
      Start-Sleep -Milliseconds 200
      $scene = Read-Scene
      # It reads after all: this or another reply.
      if ($scene.Pause -or $scene.Resume) { return Get-Found $isReplaying }
    }
    # Started later than that, the microphone had nothing to do with it.
    $isAnswer = $isHeard -and [Ear]::BusyAt -gt [Ear]::EndedAt.AddSeconds(0.4)
    if (-not $scene.CanLoad -and -not $isAnswer -and -not (Test-Empty $scene)) {
      Set-Cut
      if ($held) { return Get-Held $held }
      $script:at = [Tape]::Total
      return 'paused'
    }
  }
  if (-not $script:isOver -and (Test-Failed)) { return Set-Failed $isReplaying }
  # A start was told since: the recorder runs for it already.
  if ($hasEar -and [Ear]::StartedAt -gt $script:lookedAt) { return Get-Found $isReplaying }
  # Ended while it was paused, or out of sight: maybe not at its last word.
  $isResumed = -not $script:wasPaused -or ($hasEar -and [Ear]::StartedAt -gt $script:pausedAt)
  $isSeen = -not $isGone -or (Test-Ended)
  Set-Over ($isResumed -and $isSeen) ($isResumed -and -not $isSeen)
  if ($held) { return Get-Held $held }
  return 'idle'
}
# What a press would read: the reply in view, but not again the one just heard
# while there is a newer one, nor one that is still being written.
function Get-Choice($scene) {
  $last = $null
  foreach ($one in $scene.Others) { if ((Get-Name $one) -cmatch $script:named) { $last = $one } }
  if (-not $scene.Target -or -not $last) { return $scene.Target }
  $key = Get-Name $scene.Target
  if ($key -cnotmatch $script:named) { return $last }
  if ($script:isOver -and $script:from -and $key -ceq $script:from) { return $last }
  return $scene.Target
}
function Test-Whole { return $hasTape -and $script:isOver -and $script:isWhole -and [Tape]::Total -gt 0.5 }
# A press of no button in particular plays it again only where it is in view.
function Test-Held($scene) {
  if (-not (Test-Whole) -and -not (Test-Unseen)) { return $false }
  return -not $scene.Target -or (Get-Name (Get-Choice $scene)) -ceq $script:from
}
# The app itself, where it cannot be turned down. In a call as for the
# microphone: the rest is loaded after it.
function Set-Held { if ($hasEar) { [Mic]::HeldAt = [DateTime]::UtcNow; [Mic]::Held = $true } }
function Stop-App($scene) {
  if ($script:isCall) { Set-Held }
  Push-Button $scene.Pause
  Rest-Tape
  Set-AppPaused
}
# Why a press in a call was not possible: "far" or "elsewhere".
$script:why = ''
# For the log: what the way to a far reply met, and after how many ms.
$script:trip = '-'
# In a call each stop and start is a press on the app's own button. Where that has left
# the page, as the reply is far away: there, press, and back again. Nothing is moved where
# another conversation is open.
function Push-Far($scene, [bool]$isPause, [double]$length = -1) {
  $script:why = 'far'
  if (-not $hasEar) { return $false }
  $open = [Reply]::IsOpen((Get-AppWindow))
  if ($open -lt 0) { $open = [int](Test-Known $scene) }
  if ($open -eq 0) { $script:why = 'elsewhere'; return $false }
  $row = $scene.Want
  $name = if ($row) { Get-Name $row }
  $home0 = [Reply]::Leave($row, (Get-AppWindow))
  if (-not $home0) { $script:trip = 'nowhere'; return $false }
  $stood = if ($row) { [Reply]::Down($row) } else { [double]::NaN }
  $hasRow = $name -and -not [double]::IsNaN($stood)
  if (-not $hasRow) { [Reply]::See() }
  # The recorder is ready before: the way there and back is to be short. What it takes in
  # until the press is silence, and does not stay.
  if ($length -lt 0) { $length = if ($hasTape) { [Tape]::Total } else { 0 } }
  if (-not $isPause) { Start-Tape; if ($hasTape) { [Tape]::Await(400) } }
  $isDone = $false
  $isOther = $false
  $ended = 0
  $script:trip = 'lost'
  $watch = [Diagnostics.Stopwatch]::StartNew()
  try {
    # Straight to where it stood. In a page that was built anew it may stand a little off.
    foreach ($by in 0, -1, 1, -2, 2, -3, 3) {
      [Reply]::Go($by)
      for ($i = 0; $i -lt 4 -and -not $isDone -and -not $isOther -and $watch.ElapsedMilliseconds -lt 2000; $i++) {
        Start-Sleep -Milliseconds 40
        $there = Read-Scene
        $own = Find-Own $there
        if ($isPause -and $there.Pause) { $script:trip = 'pause'; $was = $there.Pause.Cached.Name; [void](Stop-App $there); $isDone = (Test-Taken $there.Pause $was) -ne 'same' }
        elseif (-not $isPause -and $there.Resume) { $script:trip = 'resume'; if ($hasTape) { [Tape]::Cut($length) }; [void](Push-On $there.Resume); $isDone = (Test-Taken $there.Resume 'Resume') -ne 'same' }
        # It is paused already.
        elseif ($isPause -and $there.Resume -and (Get-Name $there.Resume) -ceq $script:from) { $script:trip = 'paused'; Set-Held; Rest-Tape; Set-AppPaused; $isDone = $true }
        # It is read on already: nothing to press. What was read since is not on the tape.
        elseif (-not $isPause -and $there.Pause -and (Get-Name $there.Pause) -ceq $script:from) { $script:trip = 'reading'; $script:isPartial = $true; $script:wasPaused = $false; $isDone = $true }
        # Another one is read or paused: done by hand meanwhile.
        elseif ($there.Pause -or $there.Resume) { $script:trip = 'other'; $isOther = $true }
        # The app has ended the reading, as it may while it is paused: Play reads it anew, as
        # it does where the reply is in view. Seen twice, as the page may only be drawing it.
        elseif ($own) {
          if (++$ended -lt 2) { continue }
          $script:trip = 'ended'
          if ($isPause) { $isOther = $true } else { [Mic]::Held = $false; $there.Target = $own; [void](Start-New $there); $isDone = $true }
        }
      }
      if ($isDone -or $isOther -or $watch.ElapsedMilliseconds -ge 2000) { break }
    }
  } catch { $script:trip = 'broke' } finally { $home0.Back() }
  $script:trip += '/' + $watch.ElapsedMilliseconds
  # What stands above may have got another height, now that it was drawn: then the same
  # words stand elsewhere. Windows is told of it up to 0.4 s late. Each change is made good
  # once, so that nobody who scrolls on meanwhile is held back.
  $one = $null
  $made = 0.0
  for ($i = 0; $i -lt 6; $i++) {
    Start-Sleep -Milliseconds 60
    if (-not $hasRow) { if ($i -eq 0) { [void](Read-Scene) } }
    elseif (-not $one) {
      if ($i -gt 2) { break }
      $now = Read-Scene
      foreach ($row in $now.Rows) { if ((Get-Name $row) -ceq $name) { $one = $row; break } }
      if (-not $one) { continue }
    }
    $more = if ($hasRow) { [Reply]::Down($one) - $stood } else { [Reply]::Moved() }
    if ([Math]::Abs($more - $made) -gt 0.002 -and [Math]::Abs($more) -lt 20) { $home0.Back($more); $made = $more }
  }
  if ($isDone -or $isOther) { $script:why = '' }
  # It reads on: it is not held, and is recorded further.
  if (-not $isDone -and $isPause) { [Mic]::Held = $false; $script:wasPaused = $false; if ($hasTape) { [Tape]::Unmute() } }
  elseif (-not $isDone -and $hasTape) { Rest-Tape; [Tape]::Cut($length) }
  return $isDone
}
# Whether the app took a press: its button bears another name then ("yes"). "same": it
# has not, in all that time; "gone": the button has left the page.
function Test-Taken($button, [string]$was) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  do {
    try { $name = $button.Current.Name } catch { return 'gone' }
    if (-not $name) { return 'gone' }
    if ($name -cne $was) { return 'yes' }
    Start-Sleep -Milliseconds 10
  } while ($watch.ElapsedMilliseconds -lt 500)
  return 'same'
}
# For the log: how often it was pressed in the page, and after how many ms that was known.
$script:sure = '-'
# A press in a call that was just made: some come to nothing. Looks whether it was taken, and
# presses once more, also where the row has left the page. True where the app does as asked.
function Push-Sure($button, [bool]$isPause, [double]$length) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  for ($i = 1; $i -le 3; $i++) {
    $took = Test-Taken $button $button.Cached.Name
    $script:sure = [string]$i + $took + '/' + $watch.ElapsedMilliseconds
    if ($took -eq 'yes') { return $true }
    # The page as it is now. The button may be another one of the same reply.
    $now = Read-Scene
    if ($isPause) { $button = $now.Pause; $done = $now.Resume } else { $button = $now.Resume; $done = $now.Pause }
    if ($done -and (Get-Name $done) -ceq $script:from) { return $true }
    if (-not $button) { return [bool](Push-Far $now $isPause $length) }
    if ($i -eq 3) { return $false }
    if ($isPause) { Push-Button $button } else { if ($hasTape) { [Tape]::Cut($length) }; Push-On $button }
  }
}
# Pauses the app in a call. What is read until it has taken the press is on the tape.
function Stop-Sure($scene) {
  Set-Held
  Push-Button $scene.Pause
  if (Push-Sure $scene.Pause $true -1) {
    Set-Held
    Rest-Tape
    Set-AppPaused
    $script:at = if ($hasTape) { [Tape]::Total } else { 0 }
    return 'paused'
  }
  if ($hasEar) { [Mic]::Held = $false }
  $script:wasPaused = $false
  if ($hasTape) { [Tape]::Unmute() }
  if ($script:why) { return 'none' }
  return Get-Found $false
}
# Lets the app read on in a call.
function Start-Sure($scene) {
  $length = if ($hasTape) { [Tape]::Total } else { 0 }
  $before = $script:at
  if ($hasEar) { [Mic]::Held = $false }
  $script:isFailed = $false
  Set-Loud
  Push-On $scene.Resume
  $script:at = $null
  if (Push-Sure $scene.Resume $false $length) { if ($hasEar) { [Mic]::Held = $false }; $script:wasPaused = $script:wasPaused -and (Test-Given $scene.Resume); $script:at = $null; return 'reading' }
  # It stays paused, at the same place.
  Set-Held
  Rest-Tape
  if ($hasTape) { [Tape]::Cut($length) }
  Set-AppPaused
  $script:at = if ($null -ne $before) { $before } else { $length }
  if ($script:why) { return 'none' }
  return 'paused'
}
function Set-Paused($scene) {
  $now = if ($hasTape) { [Tape]::Total } else { 0 }
  # With no room for more the app itself is paused, where its button is there.
  if ($now -gt 0.5 -and -not ([Tape]::IsFull -and $scene.Pause) -and (Set-Quiet)) { $script:at = $now; return 'paused' }
  if (-not $scene.Pause) {
    if (-not $script:isCall) { return 'none' }
    if (-not (Push-Far $scene $true)) { if ($script:why) { return 'none' }; return Get-Found $false }
    $script:at = if ($hasTape) { [Tape]::Total } else { 0 }
    return 'paused'
  }
  if ($script:isCall) { return Stop-Sure $scene }
  Stop-App $scene
  return 'paused'
}
# The app paused with its own button: the rest goes on loading, unheard, while there is room.
function Push-Unheard($button) {
  if (-not [Tape]::IsFull -and (Set-Quiet)) { Push-On $button; [void](Set-Quiet) } else { Set-AppPaused }
}
function Set-Resumed($scene) {
  if ($null -eq $script:at) {
    $key = Get-Read $scene.Resume
    if ($script:isOver -or $key -cne $script:from) {
      # Paused before we knew of it: its beginning is not on the tape.
      if ($hasTape) { [Tape]::Begin([DateTime]::MinValue) }
      if ($key -cne $script:from) { $script:isBegun = $true }
      $script:from = $key
      $script:isPartial = $true
      $script:isWhole = $false
      $script:isOver = $false
      $script:startAt = $script:sceneAt
    }
    if ($script:isCall) { return Start-Sure $scene }
    Set-Loud
    Push-On $scene.Resume
    return 'reading'
  }
  # In a call the rest is not loaded unheard: a press lets it be heard, or, where
  # the app has given it up, reads it anew.
  if ($script:isCall -and -not $script:isOver -and $script:at -ge [Tape]::Total - 0.12) {
    $own = if (-not $scene.Resume -and -not $scene.Pause) { Find-Own $scene }
    if ($scene.Resume) { return Start-Sure $scene }
    if ($own) { if ($hasEar) { [Mic]::Held = $false }; $scene.Target = $own; return Start-New $scene }
    # Paused in the app, and far away.
    if (-not $scene.Pause -and $script:wasPaused) {
      if (-not (Push-Far $scene $false)) { if ($script:why) { return 'none' }; return Get-Found $false }
      if ($hasEar) { [Mic]::Held = $false }
      $script:isFailed = $false
      Set-Loud
      $script:at = $null
      return 'reading'
    }
  }
  # A newer sound than that is always there while the app reads on.
  if ($script:at -ge [Tape]::Total - 0.12) {
    # The microphone is off, and the rest only on its way: the press counts then.
    $isComing = $scene.CanLoad -and -not $script:isFailed -and (Test-Missing)
    $state = Resume-App $scene
    if ($script:why) { return 'none' }
    $script:isWaiting = $isComing -and $state -eq 'paused'
    return $state
  }
  if ($scene.Resume -and -not $script:isOver -and -not (Test-Held-Mic)) { Push-Unheard $scene.Resume }
  return Start-Replay $script:at
}
function Get-Started($scene) {
  if ($null -ne $script:at -or $scene.Resume) { return Set-Resumed $scene }
  if ($scene.Pause) { Set-Loud; return 'reading' }
  $scene.Target = Get-Choice $scene
  return Start-New $scene
}
# The reply in view from its first word: the one being read from the tape.
function Get-New($scene) {
  $want = if ($scene.Want) { $scene.Want } else { $scene.Target }
  $isRead = $want -and ([object]::ReferenceEquals($want, $scene.Pause) -or [object]::ReferenceEquals($want, $scene.Resume))
  if (-not $isRead) { $scene.Target = $want; if ($want -and (Get-Name $want) -cnotmatch $script:named) { $scene.Target = Get-Choice $scene }; return Start-New $scene }
  if ($hasTape -and -not $script:isOver -and (-not $script:isPartial -or $script:isAnew) -and [Tape]::Total -gt 0.5 -and (Get-Read $want) -ceq $script:from) {
    if ($scene.Resume) { if (-not (Test-Held-Mic)) { Push-Unheard $scene.Resume } }
    elseif (-not (Set-Quiet)) {
      if ($script:isCall) { $state = Stop-Sure $scene; if ($state -ne 'paused') { return $state } } else { Stop-App $scene }
    }
    return Start-Replay 0
  }
  if ($scene.Resume) { return Set-Resumed $scene }
  $script:at = $null
  Set-Loud
  return 'reading'
}
# The reply that came since, else another one in view, from its first word. After a double
# click the second press is about the new one still, not about the one in view.
$script:newestAt = [DateTime]::MinValue
function Get-Newest($scene) {
  $want = $null
  $isNew = [bool]$script:newer
  if (-not $isNew -and ([DateTime]::UtcNow - $script:newestAt).TotalSeconds -lt 1) { return Get-Found ($hasTape -and [Tape]::IsPlaying) }
  if ($script:newer) {
    foreach ($one in $scene.Rows) { if ((Get-Name $one) -ceq $script:newer) { $want = $one } }
    # Its row is far out of the page: no old reply is read in its place.
    if (-not $want -and -not $script:seen[$script:lastKey]) { $want = $scene.Last; $script:newer = '' }
  } else { $want = $scene.Want }
  if (-not $want) { return 'none' }
  if ([object]::ReferenceEquals($want, $scene.Pause) -or [object]::ReferenceEquals($want, $scene.Resume) -or (Get-Name $want) -ceq $script:from) { return Get-Found ($hasTape -and [Tape]::IsPlaying) }
  $scene.Target = $want
  $state = Start-New $scene
  if ($isNew) { $script:newestAt = [DateTime]::UtcNow }
  return $state
}
# Loads what the app failed to load. Read from its start again, unheard; with
# next to nothing on the tape, or where Windows does not let us turn the app
# down, it is simply started again.
function Get-Retried([bool]$isReplaying) {
  $scene = Find-Scene
  if (-not $script:isFailed) { return Get-Found $isReplaying }
  $button = Find-Own $scene
  if (-not $button) { return 'none' }
  if ([Tape]::Total -lt 0.5 -or -not (Set-Quiet)) { $scene.Target = $button; return Start-New $scene }
  $script:isFailed = $false
  $script:tries = 0
  Start-Rest $scene
  if ($isReplaying) { return 'replaying' }
  $script:isWaiting = -not $script:isFailed -and $script:at -ge [Tape]::Total - 0.3
  return 'paused'
}
# Loads a reply again that was read to its end, or as far as the app went. Not one
# the app is reading still: that has no button to begin it anew. While the microphone
# or a call is on it waits for that, like one that was cut off.
function Get-Reloaded([bool]$isReplaying) {
  if ($script:isFailed) { return Get-Retried $isReplaying }
  $scene = Find-Scene
  if (Test-Begun) { return Get-Found $isReplaying }
  if (-not $hasTape -or [Tape]::Total -lt 0.5 -or -not $script:isOver -or $scene.Pause -or $scene.Resume) { return Get-Found $isReplaying }
  if (-not (Find-Own $scene)) { return 'none' }
  $script:wasWhole = $script:isWhole
  $script:wasPartial = $script:isPartial
  Reset-Cut
  $script:isAnew = $true
  $script:isOver = $false
  $script:isWhole = $false
  $script:isPartial = $false
  $script:wasPaused = $false
  $script:isWaiting = $false
  if (-not $isReplaying -and $null -eq $script:at) { $script:at = [Tape]::Total }
  $script:isCut = $true
  $script:freeAt = $null
  if ($scene.CanLoad) { Start-Rest $scene }
  if ($isReplaying) { return 'replaying' }
  return Get-Held 'paused'
}
function Get-Sought([double]$to, [bool]$isReplaying) {
  if (-not $hasTape -or [Tape]::Total -lt 0.5) { return Get-Found $false }
  $isPaused = -not $isReplaying -and $null -ne $script:at -and -not (Test-OldEnd)
  if (-not $isReplaying -and -not $isPaused -and -not $script:isOver -and -not $script:isAnew) {
    $scene = Find-Scene
    if (Test-Begun) { return Get-Found $false }
    if (Test-Reading $scene) {
      if ($to -ge [Tape]::Total - 0.5) { return 'reading' }
      if (-not (Set-Quiet)) {
        if ($scene.Pause -and $script:isCall) { $state = Stop-Sure $scene; if ($state -ne 'paused') { return $state } } elseif ($scene.Pause) { Stop-App $scene } elseif (-not $script:isCall -or (-not (Push-Far $scene $true) -and $script:why)) { return 'none' }
      }
    } elseif (Test-Empty $scene) { if (-not $script:wasPaused) { return 'none' }; $isPaused = $true } else { $isPaused = $null -ne $scene.Resume }
  }
  if ($to -ge [Tape]::Total - 0.3) {
    if (-not $isPaused) { return Resume-App }
    if ($script:isOver) { $script:at = $null; return 'idle' }
    $script:at = [Tape]::Total
    return 'paused'
  }
  $to = [Math]::Max(0.0, $to)
  if ($isPaused) { $script:at = $to; return 'paused' }
  return Start-Replay $to
}
# The app was not paused with its own button since the last look. That one button is asked,
# not the page; one that has left the page says nothing against it.
function Test-Loading { try { return -not $script:scene.Pause -or $script:scene.Pause.Current.Name -cne 'Resume' } catch { return $true } }
function Get-State($line) {
  $isReplaying = $hasTape -and [Tape]::IsPlaying
  if ($line -eq 'find') {
    $state = Get-Found $isReplaying
    if ($state -ne 'replaying' -or -not [Tape]::HasEnded) { return $state }
    $script:at = [Tape]::Still()
    # No sound output: it stands where it was.
    if ([Tape]::Problem -and $script:at -lt [Tape]::Total - 1) { return 'paused' }
    # Loaded anew, nothing comes behind the old end.
    $script:isWaiting = -not $script:isAnew
    $state = Resume-App
    if ($state -ne 'paused') { $script:isWaiting = $false }
    return $state
  }
  # The person started a reply since the last look: a press is about that one.
  if (Test-Begun) { [void](Get-Found $isReplaying); $isReplaying = $hasTape -and [Tape]::IsPlaying }
  if ($line -eq 'reload') { return Get-Reloaded $isReplaying }
  # The old sound was heard to its end while the new one comes in: once more.
  if (-not $isReplaying -and (Test-OldEnd) -and ('press', 'start', 'again', 'resume' -contains $line)) {
    $scene = Find-Scene
    if ($scene.Resume -and -not (Test-Held-Mic)) { Push-Unheard $scene.Resume }
    return Start-Replay 0
  }
  $isAtBreak = $script:isFailed -and -not $isReplaying -and $script:at -ge [Tape]::Total - 0.12
  if ($line -eq 'retry' -or ($isAtBreak -and ($line -eq 'press' -or $line -eq 'resume'))) { return Get-Retried $isReplaying }
  $script:isWaiting = $false
  if ($isReplaying) {
    if ($line -eq 'resume' -or $line -eq 'again') { return 'replaying' }
    # Kept from here on: should the rest fail, it is paused at this place.
    $script:at = [Tape]::Still()
    if ($line -eq 'press' -or $line -eq 'pause') {
      if ($script:isOver -and $script:at -ge [Tape]::Total - 0.1) { $script:at = $null; return 'idle' }
      return 'paused'
    }
  }
  # A place on the recording, and nothing to press for it in the page: heard at once.
  if (('press', 'resume' -contains $line) -and -not $isReplaying -and $null -ne $script:at -and $script:at -lt [Tape]::Total - 0.12 -and ($script:isOver -or ((Get-Quiet) -and (Test-Loading)))) { return Start-Replay $script:at }
  if ($line -like 'seek *') { return Get-Sought ([double]::Parse($line.Substring(5), $plain)) $isReplaying }
  if ($line -like 'move *') {
    $here = if ($null -ne $script:at) { $script:at } elseif ($hasTape) { [Tape]::Total } else { 0 }
    return Get-Sought ($here + [double]::Parse($line.Substring(5), $plain)) $isReplaying
  }
  $scene = Find-Scene
  # Windows had not told of it yet.
  if (Test-Begun) { [void](Get-Found $false); $scene = $script:scene }
  if ($line -eq 'new' -or $line -eq 'newest') {
    $state = if ($line -eq 'new') { Get-New $scene } else { Get-Newest $scene }
    # Not to be had: what was heard goes on.
    if ($isReplaying -and $state -eq 'none' -and $null -ne $script:at) { [void](Start-Replay $script:at) }
    return $state
  }
  $isReading = Test-Reading $scene
  if ($line -eq 'pause') { if ($isReading) { return Set-Paused $scene }; return Get-Found $false }
  if ($line -eq 'press' -and $isReading) { return Set-Paused $scene }
  # The person was quicker with the app's own button.
  if ($scene.Pause -and -not (Get-Quiet)) { return Get-Found $false }
  $isPaused = $null -ne $script:at -or $scene.Resume
  if ($line -eq 'resume') { if ($isPaused) { return Set-Resumed $scene }; return Get-Found $false }
  if (-not $isPaused -and -not $scene.Pause) {
    if ($line -eq 'again' -and $script:isOver -and $hasTape -and [Tape]::Total -gt 0.5) { return Start-Replay 0 }
    # Read whole already: played from the tape, not loaded once more.
    if ($line -eq 'press' -and (Test-Held $scene)) { return Start-Replay 0 }
  }
  return Get-Started $scene
}
function Get-Folder { return (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path }
$plain = [Globalization.CultureInfo]::InvariantCulture
function Save-Tape {
  if (-not $hasTape -or [Tape]::Total -lt 0.5) { return 'error there is no sound to save' }
  $base = 'Read aloud ' + [DateTime]::Now.ToString('yyyy-MM-dd HH.mm.ss', $plain)
  $name = $base + '.wav'
  $folder = Get-Folder
  for ($i = 2; Test-Path -LiteralPath (Join-Path $folder $name); $i++) { $name = $base + ' (' + $i + ').wav' }
  [Tape]::Save((Join-Path $folder $name))
  return 'saved ' + $name
}
# Ends what the app reads unheard before it is turned up: else it would speak
# on aloud, from the middle.
function Stop-Unheard { $scene = Get-Scene; if ($scene.Pause) { Push-Button $scene.Pause; Start-Sleep -Milliseconds 100 } }
# A helper that was killed may have left the app turned down.
if ($hasTape) { try { if ([Hush]::WasLeft()) { try { Stop-Unheard } catch { }; [Hush]::Up() } } catch { } }
$log = Join-Path ([IO.Path]::GetTempPath()) 'read-aloud-control.log'
try { if ((Get-Item $log -ErrorAction Stop).Length -gt 200000) { Move-Item -LiteralPath $log -Destination ($log + '.old') -Force } } catch { }
$noted = ''
# The player that chose what is on the tape; 0 where that was the app's own button.
$script:holder = 0
# A recording was begun by what is being done now. That the page gives the reply on it
# another name is none.
$script:isBegun = $false
$stood = ''
$other = ''
$isAway = $false
while ($null -ne ($line = [Room]::Next())) {
  if ($line -like 'speed *') { if ($hasTape) { [Tape]::Speed = [double]::Parse($line.Substring(6), $plain) }; [Room]::Pass('!' + $line); continue }
  if ($line -eq 'turn') { $script:turnAt = [DateTime]::UtcNow; continue }
  if ($line -like 'keys*') { if ($hasEar) { [Keys]::Set([Room]::WantsKeys) }; continue }
  # /clear in one conversation leaves alone what is read in another.
  if ($line -eq 'forget') { if (-not $script:holder -or $script:holder -eq [Room]::By -or -not [Room]::IsHere($script:holder)) { try { Clear-All } catch { } }; continue }
  if ($line -eq 'save' -or $line -like 'picture *') {
    try { $answer = if ($line -eq 'save') { Save-Tape } else { 'picture ' + [Tape]::Picture([int]$line.Substring(8)) } } catch { $answer = 'error ' + ($_.Exception.Message -replace '\\s+', ' ') }
    [Console]::Out.WriteLine('= ' + $answer)
    [Console]::Out.Flush()
    continue
  }
  if ($line -eq 'goto') {
    try { $answer = Open-Home } catch { $answer = 'error ' + ($_.Exception.Message -replace '\\s+', ' ') }
    [Console]::Out.WriteLine('= ' + $answer)
    [Console]::Out.Flush()
    try { [IO.File]::AppendAllText($log, [DateTime]::Now.ToString('HH:mm:ss.f') + ' goto by ' + [Room]::By + ' -> ' + $answer.Split(' ')[0] + [Environment]::NewLine) } catch { }
    continue
  }
  try {
    # Another player asked this a moment ago: only the time has moved on.
    if ([Room]::IsKnown -and $stood -and -not ($hasTape -and [Tape]::IsPlaying -and [Tape]::HasEnded)) { $state = $stood }
    else {
      $stood = ''
      $other = ''
      $script:isBegun = $false
      $script:why = ''
      $script:trip = '-'
      $script:sure = '-'
      $state = [string](Get-State $line)
      if ($script:isBegun) { $script:holder = if ($line -eq 'find') { 0 } else { [Room]::By } }
      if (($state -eq 'idle' -and ((Test-Whole) -or (Test-Unseen))) -or ($state -eq 'paused' -and (Test-OldEnd))) { $state = 'done' }
      if ($script:scene) { if ($state -ne 'none') { Find-Newer $script:scene ($state -eq 'paused') }; $other = Get-Other $script:scene }
      if ($state -eq 'none' -and $script:why) { $other = $script:why }
      # Without this the player still does all else: never an error of the whole look.
      try { $isAway = Test-Elsewhere $script:scene } catch { $isAway = $false }
      $stood = $state
    }
    $total = if ($hasTape) { [Tape]::Total } else { 0 }
    $now = if ($null -ne $script:at) { $script:at } elseif ($hasTape -and [Tape]::IsPlaying) { [Tape]::Now } else { $total }
    $load = if ($script:isFailed) { 4 } elseif (Test-Missing) { if ($script:isCut -or $script:wasInUse) { 2 } else { 5 } } elseif (Test-Whole) { 3 } elseif ($script:isOver) { 0 } elseif (Get-Quiet) { 1 } elseif ('paused', 'replaying', 'idle' -ccontains $state) { 6 } else { 0 }
    $state += ' ' + $now.ToString('0.00', $plain) + ' ' + $total.ToString('0.00', $plain) + ' ' + $load
    if ($other) { $state += ' ' + $other }
    if ($isAway -and 'far', 'elsewhere' -cnotcontains $other) { $state += ' away' }
  } catch { $load = ''; $state = 'error ' + ($_.Exception.Message -replace '\\s+', ' ') }
  # Turned up whenever it need not be low, whatever became of the last step.
  if (-not (Get-Quiet)) { try { Set-Loud } catch { } }
  [Console]::Out.WriteLine('= ' + $state)
  if ($script:isKept) { $script:isKept = $false; [Console]::Out.WriteLine('!kept') }
  [Console]::Out.Flush()
  $id = [string]$script:from
  $note = $state.Split(' ')[0] + ' load=' + $load + ' ' + $other + ' cut=' + $script:isCut + ' mic=' + (Test-Held-Mic) + ' over=' + $script:isOver + ' quiet=' + (Get-Quiet) + ' failed=' + $script:isFailed + ' tries=' + $script:tries + ' partial=' + $script:isPartial + ' anew=' + $script:isAnew + $(if ($hasTape) { ' starts=' + [Tape]::Starts + ' first=' + [Tape]::First }) + $(if ($hasEar) { ' click=' + [Mic]::Waited + '/' + [Mic]::Found }) + ' press=' + $script:sure + ' trip=' + $script:trip + ' of=' + $id.Substring([Math]::Max(0, $id.Length - 5)) + ' away=' + $isAway + ' key=' + ($hasEar -and [Keys]::IsOurs) + ' last=' + $script:lastKey.Substring([Math]::Max(0, $script:lastKey.Length - 5))
  if ($line -ne 'find' -or $note -ne $noted) { $noted = $note; try { [IO.File]::AppendAllText($log, [DateTime]::Now.ToString('HH:mm:ss.f') + ' ' + $line + $(if ($line -ne 'find') { ' by ' + [Room]::By }) + ' -> ' + $state + ' ' + $note + [Environment]::NewLine) } catch { } }
}
if ($hasTape) { [void][Tape]::Still(); if (Get-Quiet) { try { Stop-Unheard } catch { } }; [Tape]::Halt(); try { Set-Loud } catch { } }
# All is done above. Exit would take 2 s more, and hold up the next helper for that long.
[Diagnostics.Process]::GetCurrentProcess().Kill()
`
