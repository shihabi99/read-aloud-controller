# The workshop of the Read aloud player

One command says whether a version of the player is good. It makes no sound and does
not touch the real app. The commands here are for this folder; from the folder above
it is `node workshop/check.mjs mod`.

It needs Node 22 or newer, Microsoft Edge, and TypeScript (it comes with VS Code or
Cursor), all on Windows, and the skill `plugin-authoring` loaded once in Claude Code: that
puts down the list of what a mod may call. At its first run it makes the stand-in for the
app, and takes the app's drawing code from the installed app, into
`~/.claude/read-aloud-control-parts`. That code belongs to the app: it is not to be
passed on with this folder. Once taken, that copy is used on, also after an update of the
app: `look.mjs` says when the app draws with something newer, and `node stage/keep.mjs` takes
it anew. Where nothing is kept yet and the app draws in a new way, the tests of the looks
(`stage/`) cannot run, and the last line says so (NOT RUN): then bring `DRAWING` and
`runtime()` in `stage/keep.mjs` up to date.

**Check** (about five minutes; `--quick`: the most telling tests, under half a minute):

    node check.mjs <mod folder>

The last line says GOOD or BAD; above it is what is bad and why. "shaky" means:
failed while others ran, good alone. If the same test is shaky often, look at it.
`--only tail,day` runs these alone and shows all they say.

**Install** (checks everything first, and keeps a copy of each version):

    node install.mjs <mod folder>

The app loads the mod only from the folder of the conversation it is in, and that
folder changes when the conversation is taken up again from an earlier message:
the player is gone then. Load the skill `plugin-authoring` in the conversation
first, or the app does not look into its folder. One turn later, see that it runs:

    node install.mjs --running

A version number is used once: a changed mod needs a new one in
`.claude-plugin/plugin.json`.

**Go back** to an older version:

    node install.mjs --back 0.16.1

**Before it goes to GitHub**, see whether `README.md` and `docs/HISTORY.md` tell of this
version. This compares only the `mod` of this folder, not a copy:

    node check.mjs ../mod --only docs

**After an update of the app**, see whether its page is still built as the player
expects. This only reads, and is best done while a finished reply is in view:

    node look.mjs [<mod folder>]

**Before a version is called good, see it on the real page too**: this look, with
Claude at rest, must say "ok" for "the helper knows the newest reply by its name".
All tests were good on 0.17.2, and still it did not: the pretend page has only the
kinds of names somebody has met before. `install.mjs --running` says it as well.

**A new bug**: write it into BUGS.md first, with a test that shows it. Run that
test on the broken version: it must say BAD. Then fix the mod. Take the cheapest
place that can show it:

- `control.test.tsx`: the player's own logic. Put the same file into the mod's `tests`.
- `stage/`: how it looks and takes the mouse, drawn with the app's own code.
- `helper/`: the part that talks to Windows, without a page.
- `lab/`: the same part on a stand-in for the app, with a voice nobody hears. A person's click
  on the app's own button is `d.click`, not `d.tell('click …')`: that one Windows alone tells of,
  now and then seconds late. Ask with `d.until` instead of waiting a fixed time and looking
  once. Where only the player's own clocks have to run out, `d.later(10)` puts them on.

A new test file also needs its line in the list at the top of `check.mjs`.

`jump.mjs` sees on a page in a real browser whether the page stays where it is at a press. It
opens a window of Edge far off the screen, half a minute long, so the check does not run it.
Run it after a change to the class `Place`: `node jump.mjs <mod folder>`.

`helper/keys.mjs` tries the shortcuts on a stand-in for Windows; `keys.mjs` tries
Ctrl+Shift+Space with the real keyboard. It takes the keyboard for a
moment, so the check never runs it: only by hand, when nobody types.
