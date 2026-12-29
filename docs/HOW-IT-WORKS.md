# How it works

What is marked "seen" was read from the real app or its log. The app may change it
with any update: Claude desktop 20.3155 with Claude Code 2.1.358, December 2026.

## The parts

    bar.tsx  (draws, and moves by itself)
       |  posts what was pressed; gets a "report" of how things stand
    register.tsx  (hooks module: state, queue of presses)
       |  one line in, one line back
    presser.ts  (one PowerShell 5.1 process with C# 5 in it)
       |-- room.ts: with several conversations open, one helper works for all
       |-- finds and presses the app's buttons (UI Automation, as a screen reader does)
       |-- hears at once when a button changes its name (class Ear)
       |-- watches the pointer near the microphone button, and for a click on one of the
       |   app's speaker buttons (class Mic)
       |-- the shortcuts Ctrl+Shift+Space, Ctrl+Shift+Alt+Left and Right (class Keys)
       '-- tape.ts: records the app's sound, plays it again, turns the app down

- **bar.tsx** is a Client module drawn in the site `AbovePrompt`. The time moves on
  by itself between two reports. Redrawing the whole player makes a button under the
  pointer blink, so `register.tsx` sends a report only where the bar would be wrong.
- **register.tsx** does presses one after the other and drops none; of several clicks
  on the line, or play and pause in a row, only the last counts. A helper that does
  not answer for 20 s is given up, and a new one started. Its start has 20 s of its own
  before that (119). Of an error only the first line is shown: PowerShell writes the reason there.
- **The helper's script** goes in as the first line of input, with `@@` for each line
  end: it is longer than a Windows command line may be (32,767 characters). In the C#
  a `~` stands for a double quote. In the TypeScript text backslashes are doubled.
- `$` of the hooks module may be handed only to functions at the top level of a file.
- `session.start` comes before the app is attached, so the watching starts from the
  first drawing.

## What they say to each other

The requests and answers are listed at the top of `mod/hooks/presser.ts`. An answer is
`= <state> <position> <total> <loading> [new|other] [away]`. Loading: 0 nothing, 1 more comes
in, 2 waits for the microphone or a call, 3 the whole reply is there, 4 failed,
5 again from the start, 6 the app itself is paused in the middle of the reply. 0 with a reply
that is over means that it lacks something: that one can be loaded again, 6
cannot. `away`: the conversation of that reply is not open. `none … far` and `none … elsewhere`
say why a press was not made: the button of the reply is out of the page, or in another
conversation. They come in a call, and where a reply is paused in the app itself (104). A line `!` comes unasked when a
button changed, or another conversation was opened.

## The recording

- Windows can record one program alone (process loopback). 24 kHz, one channel, up to
  30 minutes, in memory only. It is on only while the app reads. Once it is full, a pause
  pauses the app itself, and the rest is heard at 1x only (118); the player's time stands then
  (`isFull`).
- **Two recordings at once** (140): where a start is told while an older reply is still on the
  recording, the new one goes onto a reel of its own (`Tape.Fresh`). The look that finds the
  new reply takes it over (`Tape.Begin`), so what was said before that look is not lost.
  Where no look finds one within 20 s of silence, the recorder stops.
- **A look can be out of date** as it ends, as it takes a while. `Ear.ToldAt` is when Windows last
  told of a start, a pause or an end. Where that is later than the beginning of the look, the page
  is read again, three times at the most (139). And before a button is taken for one that reads,
  or is pressed, it is asked for its name of now.
- Windows tells of the words inside a button too, as a part of its own: only what is a
  button counts (141).
- **Loading on while paused**: the app has no way to load without reading. So a pause
  lets the app read on, turned down to a thousandth, and the recording is turned up by
  a thousand. What you hear after a pause is the recording.
- So loading goes at reading speed, and nothing can be heard that the app has not read.
- A reply whose button is out of the page counts as over after 4 s of silence, but after 15 s
  while it is turned down, as nobody hears that silence (106).
- A helper that is killed leaves the app turned down. The next one mends that: a volume
  at or below 0.0011 can only be ours.
- Windows keeps that volume also where the app was closed, or its headset went, while it was
  turned down, and gives it to the app's next sound there. There is nothing to turn up until
  that sound comes. So `Hush.Watch` looks for it every 40 ms from the start of a reading until
  the voice is heard (10 s at the most; a look takes about 7 ms).
- Sound arrives 80 to 95 ms after it was played: a new recording must wait for the end
  of the old reply, or begin with a scrap of it.
- The app itself puts a beep of 70 ms at about 1 kHz after some phrases, with no
  microphone in use (seen). It is taken out of the recording, but only where there is
  silence on both sides of it and it is no longer than 0.4 s. The same goes for the tone of
  the microphone. Next to a word or during speech both stay in: known and left so (85).
- Speed: short pieces of the recording laid over each other (WSOLA), so the voice keeps
  its pitch. Faster than the app reads works only for what is loaded ahead.
- The player's own replay is not recorded. Windows took in the sound of the recorded program
  and of its direct children, not of their children (tried on 29 December, on one computer),
  and the helper is a child of a child: app, Claude Code, helper. Were the helper ever started
  by the app itself, each replay would go onto the recording.

## What is known about the app's page (seen)

- A speaker button stands just after "Copy". It says "Read aloud", "Pause" or "Resume".
  Only English names are known here. While the app dials again after a lost connection it
  says "Stop" (read in the app's code, never seen). That counts as "Pause", but only on a
  button that was seen as a speaker button before: the one that stops Claude is called
  "Stop" too.
- Asked what lies at a place (`FromPoint`), the app may answer only roughly the first time,
  and rightly a moment later.
- Spacing up and down (`marginTop`, `paddingBottom`) counts in half rows of 10 pixels around the
  player, but in whole rows of 20 inside it (measured on the app's own drawing code, 0.27.0).
- Rows far out of view are not in the page. While Claude works, the newest reply has no
  buttons at all.
- **A press moves the page** (seen on a page of our own in Edge, which is built on the same
  browser as the app): a button that is pressed through UI Automation gets the keyboard's
  focus first, and the page scrolls to what gets it, unless it had it already. So all presses
  go through `Push-Button`, or `Mic` for the microphone, and both note the place before and put
  it back after (class `Place`). Both reach the page within 2 ms, so mostly nothing is seen;
  now and then it stands elsewhere for one picture.
  - Windows is told up to 0.4 s late where a page stands that was just scrolled. Asked what
    lies under the pointer, the browser tells it within 20 ms. So that is asked first, where the
    pointer is over the app. Not for the microphone, where each moment counts.
  - Windows counts the place in percent of a page that may grow meanwhile: it is reckoned
    back into the distance from the top.
  - **A reply that has left the page**, in a call: class `Reply` notes at each look where the button
    of the reply being read stands, counted from the top of the page, and the address of the
    page. `Push-Far` goes there, looks for the button (2 s at the most), presses, and goes
    back. The app only guesses the height of what it has not drawn yet, so the same words may
    stand elsewhere afterwards: they are found again by a reply that was in the page before.
    `trip=` in the log says what was met there, and after how many ms: `pause` or `resume`
    (pressed), `ended` (it says "Read aloud" again), `reading` (read on already), `other`
    (another reply is read), `lost` (not found), `broke` (an error); `-` where there was none.
  - **Some presses come to nothing** (96). In a call `Push-Sure` looks after each one whether the
    button has its new name (`Test-Taken`, half a second at the most), and presses again.
    `press=` in the log: how often it was pressed in the page, what came of the last one (`yes`,
    `same`: the old name still, `gone`: the button has left the page), and after how many ms.
    `press=1yes/12` is how it should be. `trip=paused`: it was paused there already.
    `trip=nowhere`: no part that scrolls was found. After another conversation was open the page
    is built anew: the part is another one then, and is searched for.
    In the app such a way took 0.4 to 1 s (logs of 0.24.14 and 0.24.15), longer than the quarter
    of a second on a page of our own.
  - **Coming back to a conversation builds its page anew** (98). What was held of the old page
    is dead, or goes on answering with nothing to be seen: so it is asked for its size first.
    - The part that scrolls is searched for among all parts (the raw view), not only the
      controls: a plain one does not count as a control. 50 ms on the real page. It is the
      largest of its kind; the list of conversations and long pieces of code scroll as well.
    - To come back to the same words with no speaker button near, up to 8 parts in view are
      remembered by name. Only the names of rows (with `msg_` or `:` in them) last; those like
      `_r_1a_` are given anew each time a part is drawn.
  - **A reply that ends while its button is out of the page** (97): nobody can tell whether its
    last word is on the recording. The state is `done` with `load=0`: Play plays it again, but it
    is not called whole and cannot be saved.
  - The app keeps "paused" apart from the row (read in its code): it is not lost as a row leaves.
  - The page's address (`…/epitaxy/local_<number>`, seen) says which conversation is open.
  - The focus stays on the button, as before: after a press it is no longer in the message
    box, unless the app itself puts it back (not looked at).
- **Whose button it is**: a row's id is `_r_nmu_<reply>›<reply>:<part>`.
  - The sign between is `›` (U+203A). PowerShell prints it as `>`: do not trust a
    recording for such signs, print their numbers.
  - `<reply>` is `msg_…`, or a plain number for a reply to what was said by voice, and
    may go on with `:after:…` after a notice from the background. So the part counts too.
  - Rows named `aside:…` are answers given while Claude worked; `spoken:…` is what was
    said in a voice call.
  - The words of the person have a number too, but no part.
- **The newest reply** is special: its buttons stand in no row, but below all rows,
  until the person writes again. Between the reply and its buttons there may be a task
  list, spoken rows, and work or thoughts without a word (`:grp:`). `Get-Above` walks up
  over these. When the person writes, the buttons move into the reply's row as new ones.
- **The microphone**: starting it ends a reading, unless that is paused at that moment,
  and it starts as the mouse goes down. So the click has to wait until the helper has
  paused it: `Mic.Guard` has Windows ask it before a click is handed on (a low-level mouse
  hook, `WH_MOUSE_LL`), and `Mic.Hold` answers once the button says "Resume", or after
  250 ms. Windows itself waits that long, so no click is taken away or made up.
  The place Windows tells with the click is of no use: it is in the scale of the main
  screen, whatever the thread says it can do. `GetCursorPos` is right there too. The hook is
  there only while a reply is being read and the pointer is within 200 pixels of the
  microphone. Whose click it is `WindowFromPoint` says, not which window is in front: the app
  is mostly not in front yet where one comes from another program, and a window of another
  program may lie over the microphone. (On the real page all 97 buttons in view gave the
  app's own window, in 0.3 ms at the most.)
  The log has it as `click=<ms waited>/<what the button said then>`. With a key
  or a finger Windows does not ask, and the app may be first: then the press meets "Read
  aloud" and starts the reply again (`Set-Slipped`). Windows may not tell of a name that
  stood for some 30 ms only, and tells of one start twice: so any start within two
  seconds of our press counts as that press, until the reading has gone on. The button is
  "Dictate" while free, else "Connecting…", "Stop dictation" and so on.
- **A voice call beside the conversation**: "End call" and "Turn off microphone" stand
  in the place of "Dictate". The speaker buttons work on. In a call the app is never
  turned down, as Claude would not be heard in it: what is missing is loaded after it.
- In the older voice mode the speaker buttons are named "Read aloud: <reason>" and do
  nothing.
- A reading goes on when another conversation is opened in the same window, and so does a voice
  call (logs of 29 December). The helper is built for both.

## The way back to a conversation

- **The app's own link** `claude://code/continue?session=local_<number>` opens a conversation of
  this computer (read in the code of 20.3155.2.0, and seen: 0.5 to 0.9 s, 12 of 12 times). The shorter
  `claude://code/local_<number>` does nothing for these.
- It changes the page of the main window. A conversation with a window of its own comes to the
  front instead (read, not seen).
- For one that was archived or deleted the app shows its start page and says nothing. An
  organization can switch such links off: then nothing happens (both read, not seen).
- The number is taken from the page's address when the reply is first found (`Reply.Keep`), and
  only if it has that form: nothing else ever gets into the link.
- `Reply.Watch` asks the known pages for their address every 0.4 s, on a thread of its own. To
  search the window for its pages takes 0.14 s: only where none answers, or every 10 s while
  another conversation is open. Only the address counts: the rows of the conversation before may
  stand in the page a moment longer.
- `goto` hands the link to Windows and does not wait. `register.tsx` looks every half a second,
  ten times at the most, whether `away` has gone.
- No test opens such a link: `workshop/lib/helper.mjs` puts a line of text in its place.

## Several conversations at once

Each has its own player and its own helper process, but only one of these, the host, does
the work: it looks at the page, presses, records, plays and has the shortcuts. The others
hand on what their player says and what the host answers (`room.ts`, over a named pipe
that only this person's programs can open). So every player shows the same, whichever
conversation is in view.

- The host is who holds a named Windows event. When it is closed or killed, another
  helper takes over in a second or two, and turns the app up. What was recorded is gone then.
  The last line of the script ends its own process with `Kill`, as `Exit` took 2 s more (113):
  nothing may stand after it, or be left to be done at the end.
- A host that is busy with one thing for 12 seconds ends itself, before the players
  give up on it (20 s).
- Presses go before looks. After a press the other players are told to look. What one
  player was told less than 0.9 s ago holds for the others too, if nothing happened since.
- The word of a shortcut (`!key`, `!back`, `!forward`) goes to the player last used, for
  its messages; the speed is one
  for all (`!speed`).
- `/clear` leaves alone what was started from another conversation's player. Whose it is
  (`$script:holder`) changes only where a recording is begun. The end of a
  turn lights "New reply" only for a reply that was not last in the page before it.
- Helpers from before 0.18 know nothing of this. Until each open conversation has loaded
  the new version, they disturb each other as before.
- A host from 0.18 has only Ctrl+Shift+Space. The arrows work once every open conversation
  has loaded 0.19: closing and opening the app does it.
- A host from before 0.23 does not know `reload`, and starts or goes on with the reply
  instead. It works once every open conversation has loaded 0.23, in the same way.
- A host from before 0.24.6 answers 0 where a newer one answers 6: Reload is lit then though it
  can do nothing. An older player takes 6 for 0. Both as it was before.
- A host from before 0.25 never says `away`: Go to reply stays grey until every open conversation
  has loaded 0.25. Closing and opening the app does it.

## Loading a reply again

`reload` is for a reply that is over, whole or not. It goes the way of one that the
microphone cut off: pressed again and read unheard into a second recording (`isAnew`). But
that takes the place of the first only at its end (`[Tape]::Take`), and only if it is not
much shorter than the old one was, whole or not (107). Meanwhile there is always a place or a replay, so the
app itself is never heard, and `load` is 5 (2 while the microphone is on). Where nothing
came of it the helper says `!kept` after its answer. If the person lets the app's own
reading go on by hand meanwhile, that one is heard and recorded from there.

## How "New reply" is decided

It lights up when the last reply of the page was never seen here, and Claude finished a
turn at about that time. Spoken rows never count. It goes out when that reply is read, or
cannot be reached any more while the newest of all is known.

## The log

`%TEMP%\read-aloud-control.log`: time, request (with `by` the number of the player that
pressed), the answer, and then: `load` as above,
`cut` the microphone ended the reading, `mic` held for the microphone or a call, `over`
nothing is being read, `quiet` the app is turned down, `failed`, `tries`, `partial` the
beginning or a piece is missing, `anew` it is being loaded again, `starts` how often a recording
was begun (twice for one reply: its beginning was thrown away), `first` after how many ms its
first sound came (-1: none yet; more than 1500 after a start: look whether something is missing), `click` how
many ms the last click on the microphone waited, and what the app's button said then
("Resume": paused; 250 ms or more: not in time; `0/-`: none yet), `of` the reply on the recording, `away` its
conversation is not open, `key` Ctrl+Shift+Space is ours, `last` the newest reply. A line
`goto by <number> -> went` is a press on Go to reply: the next lines with `away=` say whether it
opened. `find` is only the player looking, not a press. Over 200 KB it becomes
`read-aloud-control.log.old`, in the place of the one before, as a helper takes over the work.
