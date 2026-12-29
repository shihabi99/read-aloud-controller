// A stand-in for the app: a window far off the screen, never active, not in the
// taskbar, with rows of buttons as the app's page has them, and a "voice" that is
// a 100 Hz tone at 24 of 32768 (about -60 dBFS: not audible). Told what to do on stdin:
//   click <msg>      the app's own speaker button of that reply
//   end              the reply was read to its end
//   mic busy|free    the microphone button's name
//   page <msg> ...   the replies in the page ("-" for none); one that left it and
//                    comes back says what it said
//   latency <ms>     from the click to the first sound
//   redial <ms>      from the next click on, the app loses its connection as it loads: the
//                    button says Stop for so long, and the sound comes after that (0: no more)
//   drop <ms>        the same in the middle of a reading: silent, and Stop, for so long
//   say              prints the names of the buttons, and how much voice there was
//                    since the last start
//   tail <msg>       a newer reply is written: its buttons stand below all rows,
//                    in a part of the page that has no name, as in the app
//   write            the person writes again: they move into the reply's own row,
//                    as other buttons with the same label
//   aside <name>     a row that is an answer given in between, "aside:<name>"
//   far on|off       scrolled up: the last reply's row is not in the page
//   call on|off      a voice call: the speaker buttons bear another name
//   spoken <id> [bare]  a row of a call, between the newest reply and its buttons;
//                    bare: without a speaker button of its own, as the person's
//                    own words, which have no name either
//   silent <id>      Claude had a notice and answered with no word: a row with no name,
//                    and one of its thoughts
//   more <id:part>  the newest reply goes on after a notice, under the same name
//   talk on|off      a call beside the conversation: only the microphone's place changes
//   voice on|off     the voice sounds with no reply being read (Claude in a call)
//   scroll <y>       the replies lie in a part that scrolls, now at that place, and the person
//                    has clicked elsewhere. A press by the helper then does as in the app: the
//                    button is chosen, and the page goes to it, unless it was chosen already
//   place            prints where that part stands
//   deep <y> <msg> ... | <msg> ...  the first are in the page only where it stands above that
//                    place, the others only below it: as the app leaves out what is far away
//   open <name>      another conversation is open: the page has another address
//   low              keeps the volume Windows remembers for this program; else it
//                    starts at full volume, whatever an ended test left behind
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Threading; using System.Windows; using System.Windows.Automation; using System.Windows.Automation.Peers; using System.Windows.Controls; using System.Windows.Interop; using System.Windows.Threading;
// A part of the page with a class name, as a web page has them.
// The part that scrolls. Once taken out of the page it says nothing any more (IsDead), or
// goes on answering with nothing to be seen, as one that is only hidden.
class View : ScrollViewer {
  public bool IsDead;
  protected override AutomationPeer OnCreateAutomationPeer() { return new Peer(this); }
  class Peer : ScrollViewerAutomationPeer {
    readonly View of; public Peer(View v) : base(v) { of = v; }
    void Ask() { if (of.IsDead) throw new ElementNotAvailableException(); }
    public override object GetPattern(PatternInterface what) { Ask(); return base.GetPattern(what); }
    protected override Rect GetBoundingRectangleCore() { Ask(); return base.GetBoundingRectangleCore(); }
  }
}
public class Part : UserControl { public string Class = ""; protected override AutomationPeer OnCreateAutomationPeer() { return new Peer(this); }
  class Peer : UserControlAutomationPeer { public Peer(Part of) : base(of) { } protected override string GetClassNameCore() { return ((Part)Owner).Class; } } }
// The page as a whole: it has an address.
public class Doc : UserControl { public static string Url = "https://claude.ai/epitaxy/local_one"; protected override AutomationPeer OnCreateAutomationPeer() { return new Peer(this); }
  class Peer : UserControlAutomationPeer, System.Windows.Automation.Provider.IValueProvider { public Peer(Doc of) : base(of) { } protected override AutomationControlType GetAutomationControlTypeCore() { return AutomationControlType.Document; }
    public override object GetPattern(PatternInterface what) { return what == PatternInterface.Value ? this : base.GetPattern(what); } public string Value { get { return Url; } } public bool IsReadOnly { get { return true; } } public void SetValue(string to) { } } }
// Pressed from outside, a button of a web page is chosen first, and that brings it into view.
public class Speaker : Button { public static Speaker Chosen; public static bool IsWeb; protected override AutomationPeer OnCreateAutomationPeer() { return new Peer(this); }
  class Peer : ButtonAutomationPeer, System.Windows.Automation.Provider.IInvokeProvider { public Peer(Speaker of) : base(of) { }
    protected override List<AutomationPeer> GetChildrenCore() { return null; }
    void System.Windows.Automation.Provider.IInvokeProvider.Invoke() { var b = (Speaker)Owner; if (IsWeb && Chosen != b) { Chosen = b; b.BringIntoView(); } b.Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(b.OnClick)); } } }
public static class PageLab {
  [DllImport("winmm.dll")] static extern int waveOutOpen(out IntPtr h, int device, IntPtr format, IntPtr tick, IntPtr with, int flags);
  [DllImport("winmm.dll")] static extern int waveOutPrepareHeader(IntPtr h, IntPtr head, int size);
  [DllImport("winmm.dll")] static extern int waveOutUnprepareHeader(IntPtr h, IntPtr head, int size);
  [DllImport("winmm.dll")] static extern int waveOutSetVolume(IntPtr h, uint both);
  [DllImport("winmm.dll")] static extern int waveOutReset(IntPtr h);
  [DllImport("winmm.dll")] static extern int waveOutWrite(IntPtr h, IntPtr head, int size);
  static volatile bool isTone, isDone, isLow, isCut; static int latency = 500, redial = 0; static long soundAt, played;
  static void Sound() {
    const int Rate = 48000, N = 960, Count = 6, Room = 48 + N * 2; IntPtr h; long at = 0; int slot = 0;
    IntPtr format = Marshal.AllocHGlobal(18), room = Marshal.AllocHGlobal(Count * Room);
    Marshal.WriteInt16(format, 0, 1); Marshal.WriteInt16(format, 2, 1); Marshal.WriteInt32(format, 4, Rate); Marshal.WriteInt32(format, 8, Rate * 2); Marshal.WriteInt16(format, 12, 2); Marshal.WriteInt16(format, 14, 16); Marshal.WriteInt16(format, 16, 0);
    // Like the app: no sound session before the first sound.
    while (!isTone && !isDone) Thread.Sleep(5);
    if (waveOutOpen(out h, -1, format, IntPtr.Zero, IntPtr.Zero, 0) != 0) { Console.WriteLine("no output"); return; }
    if (!isLow) waveOutSetVolume(h, 0xFFFFFFFF);
    for (int i = 0; i < Count; i++) { for (int k = 0; k < 48; k += 8) Marshal.WriteInt64(room + i * Room, k, 0); Marshal.WriteInt32(room + i * Room, 24, 1); }
    while (!isDone) {
      // Stopped by a press: what waits in line is not played. A reply that ends plays out.
      if (isCut) { isCut = false; waveOutReset(h); }
      IntPtr head = room + slot * Room; if ((Marshal.ReadInt32(head, 24) & 1) == 0) { Thread.Sleep(2); continue; }
      waveOutUnprepareHeader(h, head, 48); var x = new short[N]; bool on = isTone && DateTime.UtcNow.Ticks >= Interlocked.Read(ref soundAt);
      if (on) Interlocked.Add(ref played, N);
      if (on) for (int i = 0; i < N; i++) x[i] = (short)Math.Round(24 * Math.Sin(2 * Math.PI * 100 * (at + i) / Rate)); at += N;
      for (int k = 0; k < 48; k += 8) Marshal.WriteInt64(head, k, 0); Marshal.WriteIntPtr(head, 0, head + 48); Marshal.WriteInt32(head, 8, N * 2); Marshal.Copy(x, 0, head + 48, N);
      waveOutPrepareHeader(h, head, 48); waveOutWrite(h, head, 48); slot = (slot + 1) % Count;
    }
  }
  static readonly Dictionary<string, string> away = new Dictionary<string, string>(); static StackPanel page = new StackPanel(); static ScrollViewer view; static ScrollChangedEventHandler deep; static int edge, lose, drawn = 15; static bool isLeaving; static Action look = delegate { }; static Button mic, endCall = new Button { Content = "End call", Height = 20, Visibility = Visibility.Collapsed }; static readonly List<KeyValuePair<string, Button>> speakers = new List<KeyValuePair<string, Button>>(); static DateTime began = DateTime.UtcNow;
  static void Tell(string what) { Console.WriteLine(((long)(DateTime.UtcNow - began).TotalMilliseconds) + " " + what); Console.Out.Flush(); }
  static UserControl Row(string id) {
    var b = new Speaker { Content = "Read aloud", Height = 20 }; AutomationProperties.SetAutomationId(b, "_r_" + (own++) + "_"); b.Click += delegate { Clicked(id, b); };
    var line = new StackPanel(); line.Children.Add(new Button { Content = "Copy", Height = 20 }); line.Children.Add(b); speakers.Add(new KeyValuePair<string, Button>(id, b));
    var inner = new UserControl { Content = line }; var middle = new UserControl { Content = inner }; var row = new UserControl { Content = middle }; AutomationProperties.SetAutomationId(row, Name(id)); return row;
  }
  static Part Of(string style, string id, params UIElement[] inside) { var s = new StackPanel(); foreach (var one in inside) s.Children.Add(one); var p = new Part { Class = style, Content = s }; if (id != null) AutomationProperties.SetAutomationId(p, id); return p; }
  static int own = 100; static string tail; static Part strip, below, tailRow;
  static Part Buttons(string id, string label) { var b = new Speaker { Content = label, Height = 20 }; AutomationProperties.SetAutomationId(b, "_r_" + (own++) + "_"); b.Click += delegate { Clicked(id, b); }; speakers.Add(new KeyValuePair<string, Button>(id, b)); return Of("cds-message-actions", null, new Button { Content = "Copy", Height = 20 }, b); }
  static Part Words() { return Of("", null, new TextBlock { Text = "words", Height = 60 }); }
  static string Forget(string id) { string label = "Read aloud"; for (int i = speakers.Count - 1; i >= 0; i--) if (speakers[i].Key == id) { label = (string)speakers[i].Value.Content; speakers.RemoveAt(i); } return label; }
  static string Name(string id) { return "_r_nmu_" + id.Split(':')[0] + "\u203A" + (id.Contains(":") ? id : id + ":t65537"); }
  static void Tail(string id) {
    if (tail != null) Write();
    tail = id; tailRow = Of("relative", null, Of("group/message-row relative flex", Name(id), Words())); page.Children.Add(tailRow);
    strip = Of("group/message-row relative flex", null, Buttons(id, "Read aloud"));
    below = Of("", null, Of("", null, Of("contents", null)), Of("contents", null, new TextBlock { Text = "a task list", Height = 150 }), strip); page.Children.Add(below);
  }
  static void Write() {
    if (tail == null) return; string label = Forget(tail); page.Children.Remove(below); int at = page.Children.IndexOf(tailRow); if (at >= 0) page.Children.RemoveAt(at); else at = page.Children.Count;
    page.Children.Insert(at, Of("relative", null, Of("group/message-row relative flex", Name(tail), Words(), Buttons(tail, label)))); page.Children.Add(Of("relative rounded-lg", null, Of("cds-message-bubble", "_r_" + (own++) + "_", Words()))); tail = null;
  }
  static void Later(int ms, Action what) { var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(ms) }; t.Tick += delegate { t.Stop(); what(); }; t.Start(); }
  static void Clicked(string id, Button b) {
    string was = (string)b.Content;
    // Presses that come to nothing; with the row out of the page by then, or not.
    if (lose > 0) { lose--; Tell("lost " + was + " of " + id); if (isLeaving) { edge = (int)view.VerticalOffset - 1; Later(5, look); } return; }
    Tell("clicked " + was + " of " + id);
    // As the page draws: a moment later.
    var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(drawn) }; t.Tick += delegate { t.Stop();
      if (was == "Read aloud") { away.Clear(); isTone = false; Interlocked.Exchange(ref played, 0); isCut = true; foreach (var one in speakers) one.Value.Content = one.Value == b ? "Pause" : "Read aloud"; Interlocked.Exchange(ref soundAt, DateTime.UtcNow.AddMilliseconds(latency + redial).Ticks); isTone = true; if (redial > 0) { Later(100, delegate { if ((string)b.Content == "Pause") b.Content = "Stop"; }); Later(100 + redial, delegate { if ((string)b.Content == "Stop") b.Content = "Pause"; }); } }
      else if (was == "Stop") { isTone = false; isCut = true; b.Content = "Read aloud"; }
      else if (was == "Pause") { isTone = false; isCut = true; b.Content = "Resume"; } else { b.Content = "Pause"; Interlocked.Exchange(ref soundAt, 0); isTone = true; } }; t.Start();
  }
  const string Known = " click end stop mic call talk voice scroll deep lose reopen unseen drawn open place low tail write far aside spoken silent more redial drop latency page say ";
  static void Do(string line) {
    var p = line.Trim().Split(' ');
    if (!Known.Contains(" " + p[0] + " ")) Tell("unknown " + line);
    if (p[0] == "click") { foreach (var one in speakers) if (one.Key == p[1]) { Clicked(one.Key, one.Value); return; } Tell("unknown " + line); }
    if (p[0] == "end") { away.Clear(); isTone = false; foreach (var one in speakers) one.Value.Content = "Read aloud"; }
    if (p[0] == "stop") { away.Clear(); isTone = false; isCut = true; foreach (var one in speakers) one.Value.Content = "Read aloud"; }
    if (p[0] == "mic") mic.Content = p[1] == "busy" ? "Stop dictation" : "Dictate";
    if (p[0] == "call") { if (p[1] == "on") { isTone = false; isCut = true; } foreach (var one in speakers) one.Value.Content = p[1] == "on" ? "Read aloud: End the voice session to continue" : "Read aloud"; }
    if (p[0] == "talk") { mic.Content = p[1] == "on" ? "Turn off microphone" : "Dictate"; endCall.Visibility = p[1] == "on" ? Visibility.Visible : Visibility.Collapsed; }
    if (p[0] == "voice") { Interlocked.Exchange(ref soundAt, 0); isTone = p[1] == "on"; }
    if (p[0] == "scroll") {
      if (view == null) { var all = (StackPanel)page.Parent; all.Children.Remove(page); view = new View { Height = 200, Content = new StackPanel { Children = { page, new Border { Height = 3000 } } } }; all.Children.Insert(0, view); view.UpdateLayout(); }
      Speaker.IsWeb = true; Speaker.Chosen = null; view.ScrollToVerticalOffset(int.Parse(p[1])); view.UpdateLayout();
    }
    if (p[0] == "deep") { edge = int.Parse(p[1]); string all = line.Substring(line.IndexOf(p[1]) + p[1].Length); string[] sides = all.Split('|'); bool? isNear = null; page.Height = 300;
      look = delegate { bool near = view.VerticalOffset < edge; if (isNear == near) return; isNear = near; Do("page " + sides[near ? 0 : 1].Trim()); }; if (deep != null) view.ScrollChanged -= deep; deep = delegate { Later(40, look); }; view.ScrollChanged += deep; look(); }
    if (p[0] == "lose") { lose = int.Parse(p[1]); isLeaving = p.Length > 2; }
    // The conversation is opened anew: another part that scrolls, at the same place. With "dead": the old one no longer answers.
    if (p[0] == "reopen") { var old = view; double was = old.VerticalOffset; if (deep != null) old.ScrollChanged -= deep; var all = (StackPanel)old.Parent; int at = all.Children.IndexOf(old); all.Children.Remove(old); var inside = (UIElement)old.Content; old.Content = null; ((View)old).IsDead = p.Length > 1; view = new View { Height = 200, Content = inside }; all.Children.Insert(at, view); view.UpdateLayout(); view.ScrollToVerticalOffset(was); view.UpdateLayout(); if (deep != null) view.ScrollChanged += deep; }
    if (p[0] == "unseen") away[p[1]] = p[2];
    if (p[0] == "drawn") drawn = int.Parse(p[1]);
    if (p[0] == "open") Doc.Url = "https://claude.ai/epitaxy/local_" + p[1];
    if (p[0] == "place") { view.UpdateLayout(); Tell("place " + Math.Round(view.VerticalOffset)); }
    if (p[0] == "low") isLow = true;
    if (p[0] == "tail") Tail(p[1]); if (p[0] == "write") Write(); if (p[0] == "far" && tail != null) { if (p[1] == "on") page.Children.Remove(tailRow); else if (page.Children.IndexOf(tailRow) < 0) page.Children.Insert(page.Children.IndexOf(below), tailRow); }
    if (p[0] == "aside") { string id = "aside:" + p[1]; page.Children.Insert(below == null || tail == null ? page.Children.Count : page.Children.IndexOf(below), Of("relative rounded-lg", null, Of("group/message-row relative flex", "_r_nmu_" + id, Words(), Buttons(id, "Read aloud")))); }
    if (p[0] == "spoken") { string id = "spoken:" + p[1]; var row = p.Length > 2 ? Of("cds-message-bubble", "_r_" + (own++) + "_", Words()) : Of("group/message-row relative flex", "_r_nmu_" + id, Words(), Buttons(id, "Read aloud")); page.Children.Insert(below == null || tail == null ? page.Children.Count : page.Children.IndexOf(below), Of("relative rounded-lg", null, row)); }
    if (p[0] == "silent") { int at = page.Children.IndexOf(below); page.Children.Insert(at, Of("relative rounded-lg", null, Of("group/message-row relative flex", null, Words()))); page.Children.Insert(at + 1, Of("relative rounded-lg", null, Of("group/message-row relative flex", Name(p[1] + ":grp:th1"), Words()))); }
    if (p[0] == "more") { Forget(tail); page.Children.Remove(below); tail = null; Tail(p[1]); }
    if (p[0] == "redial") redial = int.Parse(p[1]);
    if (p[0] == "drop") foreach (var one in speakers) if ((string)one.Value.Content == "Pause") { var b = one.Value; int ms = int.Parse(p[1]); b.Content = "Stop"; Interlocked.Exchange(ref soundAt, DateTime.UtcNow.AddMilliseconds(ms).Ticks); Later(ms, delegate { if ((string)b.Content == "Stop") b.Content = "Pause"; }); break; }
    if (p[0] == "latency") latency = int.Parse(p[1]);
    if (p[0] == "page") { var old = away; foreach (var one in speakers) old[one.Key] = (string)one.Value.Content; page.Children.Clear(); speakers.Clear(); tail = null; below = null; foreach (string id in p) if (id.StartsWith("msg_")) { page.Children.Add(Row(id)); if (old.ContainsKey(id)) speakers[speakers.Count - 1].Value.Content = old[id]; } }
    if (p[0] == "say") { string o = "names"; foreach (var one in speakers) o += " " + one.Key + "=" + one.Value.Content; Tell(o + " played=" + Interlocked.Read(ref played) * 1000 / 48000 + " mic=" + mic.Content + (isTone ? " tone" : " still")); }
  }
  [STAThread] public static int Main(string[] a) {
    foreach (string id in a) page.Children.Add(Row(id)); mic = new Speaker { Content = "Dictate", Width = 40, Height = 30, HorizontalAlignment = HorizontalAlignment.Left };
    var all = new StackPanel { Background = System.Windows.Media.Brushes.White }; all.Children.Add(page); all.Children.Add(new Button { Content = "Send", Height = 20 }); all.Children.Add(mic); all.Children.Add(endCall);
    // WS_POPUP | WS_VISIBLE; not in the taskbar, never active.
    // All stand-ins lie at one place, unless READ_ALOUD_LEFT says another.
    int left; if (!int.TryParse(Environment.GetEnvironmentVariable("READ_ALOUD_LEFT"), out left)) left = -21000;
    var how = new HwndSourceParameters("page-lab", 400, 600) { PositionX = left, PositionY = -21000, WindowStyle = unchecked((int)0x90000000), ExtendedWindowStyle = 0x08000080 };
    var source = new HwndSource(how) { RootVisual = new Doc { Content = all } };
    new Thread(Sound) { IsBackground = true }.Start(); Tell("window " + source.Handle);
    new Thread(() => { string line; while ((line = Console.ReadLine()) != null) { if (line.Trim() == "quit") break; string l = line; source.Dispatcher.BeginInvoke(new Action(() => Do(l))); } isDone = true; Thread.Sleep(60); Environment.Exit(0); }) { IsBackground = true }.Start();
    Dispatcher.Run(); return 0;
  }
}
