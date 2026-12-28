# Read aloud controller

A small player above the message box of Claude Code in the Claude desktop app. It
controls the app's own "Read aloud", in Claude's own voice.

- Play, pause, go back, go forward, or click anywhere on the line
- Slower and faster, from 0.75× to 2×: hold **Speed** and move the mouse up or right for faster, down or left for slower, or click it for the next speed
- "New reply" lights up when Claude has written something new, and reads it
- A paused reply goes on loading, and you can see when all of it is there
- **Reload** loads a reply again if its sound came out wrong; your place stays. It works once the whole reply is loaded, not while it is still coming in: the app has no way to start a reading over
- Save a reply as a sound file (it goes into Downloads)
- It pauses as you click the microphone, also straight from another program, waits while you use it, and goes on loading after it
- Three sizes: hold **Size** and move the mouse up or down
- **Ctrl + Shift + Space** plays and pauses from any program
- **Ctrl + Shift + Alt + ←** and **→** go back and forward 10 seconds, also from any program

The same by typing, in the message box:

| | |
|---|---|
| `/read-aloud` | play or pause |
| `/read-aloud new` | read the reply in view from its start |
| `/read-aloud back`, `/read-aloud forward` | 10 seconds back or forward |
| `/read-aloud reload` | load the reply again |
| `/read-aloud hide`, `/read-aloud show` | hide the player, or bring it back. While it is hidden, its shortcuts are off |

## What it needs

- **Windows.** It does not work on a Mac.
- **The Claude desktop app, in English.** Made and tried with Claude Code 2.1.358.
- **[Git for Windows](https://git-scm.com/downloads/win)**, only to fetch the player and its
  updates from GitHub. The player itself does not use it. There is also a way
  [without Git](#without-git).

That is all. There is nothing to start or to run: the player comes by itself with every new
conversation. An update of the app may change its page, and the player may then need an
update too.

## How to install it

Choose one of these ways.

**In the Claude desktop app**

1. Click **+** next to the message box, then **Plugins**, then **Add marketplace**.
2. Type `shihabi99/read-aloud-controller`
3. Choose **Add plugin** and take `read-aloud-control`.
4. Start a new conversation. The player stands above the message box.

**In a terminal**

This needs the `claude` command, which is installed separately from the desktop app
([how to get it](https://code.claude.com/docs/en/setup)).

    claude plugin marketplace add shihabi99/read-aloud-controller
    claude plugin install read-aloud-control@read-aloud-controller

Then start a new conversation in the app.

### Without Git

1. [Download the player as a ZIP file](https://github.com/shihabi99/read-aloud-controller/archive/refs/heads/main.zip).
2. Unpack it into a folder that can stay where it is, your Documents say: the player runs
   from there. The right folder is the one with `mod` and `README.md` in it: Windows may
   put it inside another one of the same name.
3. In a terminal (this too needs the `claude` command), with the place of that folder
   between the quotes:

       claude plugin marketplace add "C:\Users\you\Documents\read-aloud-controller-main"
       claude plugin install read-aloud-control@read-aloud-controller

4. Start a new conversation in the app.

## How to update it

New versions do not come by themselves: the player is not from Anthropic, and for plugins
from others Claude Code leaves automatic updates off until you turn them on.

In a terminal:

    claude plugin marketplace update read-aloud-controller
    claude plugin update read-aloud-control@read-aloud-controller

Then close the app and open it again, so that every open conversation has the new one.

**To have it updated by itself:** start `claude` in a terminal, type `/plugin`, go to
**Marketplaces**, choose `read-aloud-controller` and turn on auto-update.

**Installed without Git:** close the app, download the ZIP file again, put the new folder in
the place of the old one, and open the app.

## How to uninstall it

**In the Claude desktop app**

1. Click **+** next to the message box, then **Plugins**, then **Manage plugins**.
2. Choose `read-aloud-control`, then **Uninstall**.
3. Close the app and open it again.

**In a terminal**

    claude plugin uninstall read-aloud-control@read-aloud-controller
    claude plugin marketplace remove read-aloud-controller

Then close the app and open it again. The second line only makes Claude Code forget where
the player came from.

You do not want to remove it, only not see it for a while? Type `/read-aloud hide`, and
`/read-aloud show` to bring it back.

The buttons of the app may be named a little differently in another version of it.

## How to run it from your own folder

To change it yourself: the same two lines as for installing in a terminal, with the path of
the folder in place of `shihabi99/read-aloud-controller`. The player then runs from that
folder, so it has to stay where it is.

## How to go on building it

Open this folder in Claude Code and say what you want to change. Claude reads
`CLAUDE.md` by itself, and finds the rest from there:

| | |
|---|---|
| `mod/` | the player itself |
| `docs/HOW-IT-WORKS.md` | its parts, and what is known about the app |
| `docs/WHY.md` | what was decided, and why |
| `docs/HISTORY.md` | how it came to be, version by version |
| `workshop/BUGS.md` | every mistake there ever was, its cause, and the test for it |
| `workshop/` | the tests, and the tools to install a version and go back |

## What it does on your computer

It starts a small helper in Windows PowerShell. The helper finds the app's own
"Read aloud" buttons the way a screen reader does, and presses them for you. It
keeps the sound of the reply so that you can go back in it, and turns the app's
volume down while a paused reply goes on loading. While a reply is being read and the
mouse is near the microphone, it has Windows ask it before a click is handed on: a click
on the microphone waits until the reading is paused, a quarter of a second at the most.
It sends nothing to the internet.
A short log without any words of your conversation is kept in the temporary folder,
as `read-aloud-control.log`.

Version 0.24.6. What changed in each version is in `docs/HISTORY.md`. Made with Claude
Code. This is not a product of Anthropic, and not supported by them.

## License

MIT, see `LICENSE`: anyone may use, change and share this, also in their own work, as long
as the copyright line and the license text stay with it. It comes without any warranty.
