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

## What you need

Always: **Windows** (it does not work on a Mac) and the **Claude desktop app in English**.
Made and tried with Claude Code 2.1.358.

Then choose one way to install it:

| | Good for | Needs Git | Needs the `claude` command |
|---|---|---|---|
| **Way 1: in the app** | most people | yes | no |
| **Way 2: in a terminal** | who likes to type | yes | yes |
| **Way 3: with a ZIP file** | who has no Git | no | yes |

**Do I have them?** Open PowerShell from the Start menu and type `git --version` and
`claude --version`. A number means yes. An error means no:

| Missing | Type this in PowerShell, then open a new PowerShell window |
|---|---|
| Git | `winget install --id Git.Git -e` or get it from [its page](https://git-scm.com/downloads/win) |
| `claude` | `irm https://claude.ai/install.ps1 \| iex` ([more about it](https://code.claude.com/docs/en/setup)) |

After installing Git, also close the Claude app and open it again.

Git only fetches the player from GitHub. There is nothing else to install, start or run: the
player comes by itself with every new conversation.

## How to install it

### Way 1: in the app

1. Click **Plugins** in the bar on the left.
2. Click **Add** at the top right, then **Add marketplace**, then **Add from a repository**.
3. Type `shihabi99/read-aloud-controller` and click **Sync**.
4. Next to **Read aloud control**, click the small arrow beside **Add to this computer**, and
   choose **Install for me**. The player is then there in all your projects.
5. Start a new conversation. The player stands above the message box.

### Way 2: in a terminal

1. Open PowerShell and type these two lines, one after the other:

       claude plugin marketplace add shihabi99/read-aloud-controller
       claude plugin install read-aloud-control@read-aloud-controller

2. Start a new conversation in the app.

### Way 3: with a ZIP file, without Git

1. [Download the ZIP file](https://github.com/shihabi99/read-aloud-controller/archive/refs/heads/main.zip).
2. Unpack it into a folder that can stay where it is, your Documents say: the player runs
   from there.
3. Find the folder with `mod` and `README.md` in it. Windows may have put it inside another
   one of the same name.
4. Open PowerShell and type these two lines, with the place of that folder between the quotes:

       claude plugin marketplace add "C:\Users\you\Documents\read-aloud-controller-main"
       claude plugin install read-aloud-control@read-aloud-controller

5. Start a new conversation in the app.

## How to update it

New versions do not come by themselves: the player is not from Anthropic, and for plugins
from others Claude Code leaves automatic updates off until you turn them on.

### In the app (ways 1 and 2)

1. Click **Plugins** in the bar on the left, then **Add** at the top right, then **Manage
   marketplaces**.
2. Click the **⋯** next to **read-aloud-controller**, then **Check for updates**. Do not take
   **Remove** there: it uninstalls the player too.
3. Click **Done**. The new version is now on your computer, but the app goes on with the old
   one until you add the player anew:
4. Under **On this computer**, click the **⋯** next to **Added**, then **Remove**.
5. Next to **Read aloud control**, click the small arrow beside **Add to this computer**, then
   **Install for me**. The number beside the player is now the new one.
6. Start a new conversation.

### In a terminal (ways 1 and 2)

1. In PowerShell:

       claude plugin marketplace update read-aloud-controller
       claude plugin update read-aloud-control@read-aloud-controller

2. Close the app and open it again.

### By itself (ways 1 and 2)

You turn this on once. It needs the `claude` command.

1. Open PowerShell from the Start menu and type `claude`
2. Type `/plugin` and go to **Marketplaces** with the right arrow key.
3. Choose **read-aloud-controller**, then **Enable auto-update**. The line then says **Disable
   auto-update**: it is on.
4. Close PowerShell. Close the app and open it again.

From then on a new version comes within about ten minutes of your first message after opening
the app. The next new conversation uses it.

### Installed with a ZIP file (way 3)

Close the app, download the ZIP file again, put the new folder in the place of the old one,
and open the app.

## How to uninstall it

It does not matter which way you installed it.

**In the app**

1. Click **Plugins** in the bar on the left.
2. Find **Read aloud control** under **On this computer**.
3. Click the **⋯** next to **Added**, then **Remove**.
4. Close the app and open it again. The player is gone.

**In a terminal**

1. In PowerShell:

       claude plugin uninstall read-aloud-control@read-aloud-controller
       claude plugin marketplace remove read-aloud-controller

2. Close the app and open it again. The player is gone.

The second line makes Claude Code forget where the player came from. Installed with a ZIP
file, you can now delete its folder too.

Only want it out of sight for a while? Type `/read-aloud hide`, and `/read-aloud show` to
bring it back.

## If something does not work

| What you see | What to do |
|---|---|
| "git not found" | Install Git (see [What you need](#what-you-need)), close the app or PowerShell, open it again, and repeat the step. Or take way 3 |
| "claude is not recognized" | Install the `claude` command and open a new PowerShell window. Or take way 1 |
| No player after installing | Start a new conversation. Still none: close the app completely, also at its icon near the clock, and open it again. Type `/read-aloud show`, as it may be hidden |
| "No Read aloud button is loaded right now" | Wait until Claude has finished a reply |
| A button has another name | The app changes now and then. Take way 2, or the terminal for uninstalling |
| The player worked, and stopped after an update of the app | [Update the player](#how-to-update-it) |

## How to run it from your own folder

To change it yourself: the same two lines as in way 3, with the place of your own folder. The
player then runs from that folder, so it has to stay where it is.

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

Version 0.24.9. What changed in each version is in `docs/HISTORY.md`. Made with Claude
Code. This is not a product of Anthropic, and not supported by them.

## License

MIT, see `LICENSE`: anyone may use, change and share this, also in their own work, as long
as the copyright line and the license text stay with it. It comes without any warranty.
