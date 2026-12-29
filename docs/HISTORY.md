# How it came to be

Begun on 26 December 2026. Versions from 0.15.0 on were kept whole, on the
computer it was built on (`~/.claude/read-aloud-control-versions`). Earlier ones are
told from notes. The numbers in brackets are the lines of `workshop/BUGS.md`.

- **First tries.** A Windows voice: refused. A floating button: cut off, then lost.
- **0.5** One button above the message box that presses the app's own, and "Back 10 s"
  from a recording of the app's sound.
- **0.11** A line to jump along, loading on while paused, pausing for the microphone. The
  app was left without sound once (11): since then a low volume is mended by itself.
- **0.12 and 0.13** Speed with the voice's pitch kept, Save, no more glitches on quick
  pauses (13). The beep in the recording is the app's own (12), not the microphone's, as
  was first believed.
- **0.14** A new reply is offered instead of starting the old one again.
- **0.15** The whole code was checked by an independent reviewer, and the helper mostly
  rewritten: presses wait in line, `/clear`, killed helpers, other conversations.
- **0.16** The new look: three sizes, picture of the sound, signs instead of words, chosen
  by the person among several designs. 0.16.1 made it lower and the names readable
  (17 to 21).
- **0.17.0** Replies were mixed on one recording and New reply did not work, as the newest
  reply's buttons stand in no named row (22, 23). The shortcut Ctrl+Shift+Space. A second
  check of everything found some 30 more, most of them before anybody met them (24 to 53). The workshop was
  built, against the same mistakes coming back.
- **0.17.1** The app is heard in a voice call beside the conversation (55).
- **0.17.2** New reply and Play during and after a call (56 to 58).
- **0.17.3** Two mistakes the look at the real page found (59, 60). In use since
  27 December.
- **0.18.0** With several conversations open the players worked against each other: the
  shortcut stopped the loading, a player showed the wrong thing, and recordings had
  silent holes (61 to 64). Now one helper works for all of them.
- **0.19.0** Shortcuts for back and forward, Ctrl+Shift+Alt+Left and Right (66).
- **0.20.0** Speed can be held and pulled: up is faster, down is slower (67).
- **0.21.0** The same sideways: right is faster, left is slower (68).
- **0.22.0** Speed shows that it can be pulled: a sign, and color that fills it while it is
  held (69). Chosen by the person on a drawing first.
- **0.22.1** The words on Speed stand in the middle, and none is cut off where the letters
  are wider (70, 71). The words leave the buttons in windows a little less narrow.
- **0.23.0** Reload, at the end of the line: loads a reply again from the app, while the
  place and the old sound stay (74). Shown on a drawing first. The README is up to date
  again, and a test compares it with the player from now on (72).
- **0.23.1** The beginning of a reply is not lost any more where Windows tells late, or never,
  that a button changed: a click on the app's own speaker button is noticed by itself (65),
  and what is told late of the reply before does not count for the new one (75). The log says
  when the first sound came.
- **0.24.0** (never on GitHub by itself) Reload also while a reply still comes in. It needed
  another reply in the page, which there mostly is not. Where the app loses its connection
  for some seconds, nothing of a reply is lost any more (76).
- **0.24.1** Reload waits again until all of a reply is loaded. The rest of 0.24.0 stays.
- **0.24.2** The microphone pressed while a reply is read live does not start it from zero any
  more (78). Play pressed just after the microphone counts, and goes on by itself (79).
- **0.24.3** The reading is paused as the mouse comes to rest on the microphone, before the
  click, also while it is heard: nothing has to be read again, and Play goes on at once
  (81). The app's own button, pressed while a lost part is read again, puts nothing on the
  recording twice (82).
- **0.24.4** The mouse on the microphone does nothing any more until it clicks (83). The click
  itself waits a moment, until the reading is paused.
- **0.24.5** That works also where the app stands on a screen with another scale (125 %) than
  the main one: 0.24.4 let every click through there (84).
- **0.24.6** Four mistakes that reviewers found in the code, before anybody met them: a click on
  the microphone straight from another program does not cut off the reading (86); a reply is
  heard from its first word also after the app was closed while it was turned down (87); `/clear`
  leaves alone what was started in another conversation (88); Reload is grey where the app
  itself is paused in the middle of a reply, and says why (89).
- **0.24.7** Nothing new in the player: only the number, to see whether an update from GitHub
  reaches the app. The README has every way to install, update and uninstall it, with the
  names the buttons really have.
- **0.24.8** Again only the number, to try the update from a terminal. What 0.24.7 showed: in the
  app, "Check for updates" fetches a new version but does not take it into use, and neither does
  opening the app again. Removing the player and adding it again does.
- **0.24.9** Again only the number, to see whether it comes by itself with auto-update on. What
  0.24.8 showed: the two commands in a terminal, and opening the app again, are enough. It
  did come by itself, eight minutes after the app was opened.
- **0.24.10** The page stays where it is, whatever the player presses: stop and start on the
  player no longer take one to the message being read (91). Right after turning the wheel too,
  and while Claude writes. Seen on a page of our own in a real browser.
- **0.24.11** Stop and start in a voice call also where the reply is far away: the page goes to
  it for about a quarter of a second, and comes back (92). With another conversation open that
  cannot be done, and the player says so (93).
- **0.24.12** Play in a voice call, where the app has ended a paused reading and the reply is far
  away: it is read anew from its beginning, instead of "could not get to it" (94). No silence is
  left on the recording where Play could not go on (95).
- **0.24.13** Stop and start in a voice call: after each press the player looks whether the app has
  taken it, and presses again where it has not. It no longer says "paused" while the app reads on (96).
- **0.24.14** Play stays with the reply just heard, also where that came to its end while another
  conversation was open. Before, it started a reply of the open one (97).
- **0.24.15** Stop and start in a call also work right after coming back from another conversation (98).
- **0.25.0** Go to reply: a button that opens the conversation the voice is in, from any other,
  also in a voice call. Shown on a drawing first. Tried by the person in the app on 29 December:
  12 presses, each opened the right one in under a second; the voice and the call went on.
- **0.26.0** The whole project was read line by line by twelve reviewers, and what they found was
  tried by others before it was mended (103 to 148). Mostly: a recording that lost its first words or
  was emptied, Play and Pause that did nothing or showed the wrong thing where the reply is far
  away or in another conversation, and messages that were not true. The stand-in for the app told of
  each button twice, which had made many tests shaky. A look at the real page (`look.mjs`) said ok; it was not yet used by a person.
- **0.27.0** The new look, from a drawing the person chose. Go to reply and New reply are clearly apart
  and equally wide, all boxes equally high, words in the middle of their buttons, "More" whole, an
  edge around the circle (149 to 153). In Minimum Go to reply is the sign alone. Nothing works
  differently. All places were compared by a program with the drawing's own code. The person has seen it in the app
  and said it works.

## Where one could go on

Bugs that are not mended are marked OPEN in `workshop/BUGS.md`, and are not told again here.

The first second of a reply was clipped once, and why is not known; it was not seen again
with 0.23.1 (73).

Why the app does not take some presses in a call is not known either (96). The player notices
it and presses again, which was not needed in the app since. Still to be seen in a log of the
app: that second press, and Play after a reply that ended with another conversation open (97).

On 29 December four reviewers read the whole code. The way it is built is right, they said:
no better supported way was found to keep Claude's own voice. Four mistakes from there are
mended (86 to 89), more are listed below the table in `workshop/BUGS.md`. For the inside they
advise, in this order: answers of the helper that say what is possible ("can reload"); a test
that joins the player and the helper (`helper/lit` is a beginning, for Reload alone); and, step
by step, one place that makes all decisions, beginning with the microphone.

Go to reply (0.25.0) opens the conversation. Asked for as a second step, and not built: that the
page then also moves to the reply being read, and that the button is lit too where the reply is
far away in the same page. `Push-Far`, `Leave` and `Go` in `presser.ts` find a far reply already.
Still to be seen in the app: the message where the conversation was archived or deleted, and
whether a half-written message is there again when one comes back.

Ideas that were never asked for, so ask first: other languages than English, more than one window, a picture of what
is being read in the conversation.
