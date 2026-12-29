# Read aloud controller: read this first

A player above the message box of Claude Code in the Claude desktop app (Windows).
It is a mod (a plugin with a hooks module), named `read-aloud-control`. It has no
voice of its own: it presses the app's own "Read aloud" buttons, records what the
app says, and plays that again.

Who uses it need not be a programmer. Answer in short, plain words, and say what they
will see, not how it is built.

## Where things are

- `mod/`: the player. `hooks/register.tsx` (state, queue of presses, talks to the
  helper), `hooks/presser.ts` (the Windows helper: PowerShell and C#), `hooks/tape.ts`
  (recording, replay, volume), `hooks/bar.tsx`, `shape.ts`, `signs.ts` (the drawing).
- `docs/HOW-IT-WORKS.md`: the parts, what they say to each other, and all that was
  found out about the app's page. Read it before you touch `presser.ts`.
- `docs/WHY.md`: what was decided and why, and what was tried and refused. Read it
  before you change how the player looks or behaves.
- `docs/HISTORY.md`: version by version.
- `workshop/BUGS.md`: every mistake so far, with its cause and its test.
- `workshop/README.md`: the tests and tools.

## How to change it

1. Work on a copy of `mod/` outside this folder. Where the player was installed from
   here, `mod/` is what runs.
2. A mistake first goes into `workshop/BUGS.md`, with a test that says BAD on the
   version that has it. Then fix it.
3. Give the copy a new number in `.claude-plugin/plugin.json`. A number is used once.
4. `node workshop/check.mjs <copy> --quick` while working, and the whole check (about
   five minutes, in the background) before you call it done. It must say GOOD.
5. **See it on the real page**: with a finished reply in view and Claude at rest,
   `node workshop/look.mjs <copy>` must say "ok" for "the helper knows the newest reply
   by its name". You are at work while you run a command, so start it in the
   background with a wait of some seconds, and end your turn. Version 0.17.2 passed
   every test and still failed here.
   After a change to how the page is scrolled or searched (`Place`, `Reply`, `Push-Far`),
   `node workshop/jump.mjs <copy>` too: a real browser page, not part of the check. While
   0.24.15 was built it found two mistakes that the stand-in did not show.
6. Put the copy in the place of `mod/`, and write into `docs/HISTORY.md` what changed,
   into `docs/WHY.md` what was decided, and into `docs/HOW-IT-WORKS.md` what was found out
   about the app. Then bring what is open up to date (below): only then is it done.
7. **Bring `README.md` up to date, with every version**: it is what people see on GitHub.
   The number near its top, and whatever they can now do, press or type.
   `node workshop/check.mjs mod --only docs` must say GOOD: it compares the number, the
   shortcuts and the words of `/read-aloud`. Whether the rest is still true you have to
   read. The line "About" on GitHub is not in this folder: say so where it is old too,
   and change it only on a yes (`gh repo edit --description`).
8. It is public on GitHub. Commit when asked, and push only on a clear yes: everybody
   gets it, with the new number, at their next `plugin update`. Look through what you
   send for names, paths and words of a conversation first.

## What is still open

- It stands in two places only. A bug that is not mended begins with OPEN in
  `workshop/BUGS.md` (`grep "| OPEN" workshop/BUGS.md`; below the table there is what a
  review said and nobody has checked). All else is under "Where one could go on" in `docs/HISTORY.md`. No diary
  of a session, and no third list: it would go on naming what was mended long ago.
- Whoever mends or settles a point takes it away there in the same step: OPEN comes off the
  bug, with what was mended and its test, and the line in `docs/HISTORY.md` goes.
- Work that ends unfinished gets a line there: what is missing, and how one would see it.
- Do not believe an entry because it is there. Before you work on it or tell the person of it,
  look whether it is still so: in the code, with its test, or in the log.

## How to put it in use

- **For every conversation**: the two lines of way 3 in `README.md`, with the location of
  this folder. The app then reads the plugin from `mod/` itself: after a change,
  `/reload-plugins` or a new conversation. (Way 2 takes a copy from GitHub: a change here
  does not reach it.)
- **For one conversation, while building**: load the skill `plugin-authoring`, then
  `node workshop/install.mjs <copy>`. It checks everything, keeps the version in
  `~/.claude/read-aloud-control-versions`, and puts it into this conversation's folder.
  `--back <version>` goes back. It loads when your turn ends, and only there.
- Where both are there, the conversation's own copy is used and the installed one is
  left out (seen in the debug log): there are never two players. So a conversation that
  once had its own copy goes on with that one, also after `mod/` has changed.
- **Never say "installed" before you saw it run**: one turn later,
  `node workshop/install.mjs --running` must say RUNNING, with no BUT. That is for a
  conversation's own copy. For the installed one: `$CLAUDE_CODE_EXECPATH plugin list`
  names this folder after "Read from", and a new conversation shows the player and
  writes a new line into the log.

## Never

- Never press the real Read aloud or the microphone from a test, make a sound, or
  touch the real app's volume: a volume left at 0.001 means a silent app for the
  person. The tests use a stand-in for the app under another name.
- Never run `workshop/keys.mjs` while somebody is at the computer: it takes the keyboard.
- Never write words of a conversation into a log, a recording of the page or a test.
  Only the names and places of parts.
- Never put the app's own files into this folder: it is public. The tests take them from the
  installed app into `~/.claude/read-aloud-control-parts`.
- Never trust the `claude` on the PATH: it may be older. Use `$CLAUDE_CODE_EXECPATH`.

## When something "does nothing"

Read `%TEMP%\read-aloud-control.log` first. It has every press with its time and what
came of it, and no words. What is older is in `read-aloud-control.log.old` beside it. `of=` is the reply on the recording, `last=` the newest one
in the page (the last 5 characters of their names). A name that ends in `_` is only a
button's own: then the player does not know the reply, and New reply cannot work.
The columns are explained in `docs/HOW-IT-WORKS.md`.
