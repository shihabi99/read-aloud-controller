# Read aloud controller

A small player for Claude Code in the Claude desktop app. It sits above the message box and
controls the app's own "Read aloud", in Claude's own voice: pause, go back, change the speed,
or save a reply as a sound file.

![The player: a picture of the sound with the current and the total time, and buttons for Go to reply, Reload, Save, Speed, back 10 seconds, pause, forward 10 seconds, New reply and Size](docs/pictures/player.png)

- **Works on:** Windows, with the Claude desktop app in English. It does not work on a Mac.
- **Version 0.25.0**, made and tried with Claude Code 2.1.358.
- **This is an early version.** So far it has been tried on one computer. An update of the
  Claude app can stop it working until the player is updated too. If something goes wrong,
  please [report it](#report-a-problem).
- **License:** MIT.
- **Use it at your own risk.** This is not a product of Anthropic. Anthropic has not reviewed or
  approved it, and does not support it. The player presses the app's own "Read aloud" button for
  you, sometimes by itself. Whether [Anthropic's terms](https://www.anthropic.com/legal/consumer-terms)
  allow that is not certain, so please decide for yourself.

**On this page:** [Quick start](#quick-start) · [What it can do](#what-it-can-do) ·
[Other ways to install](#other-ways-to-install) · [Updating](#updating) ·
[Uninstalling](#uninstalling) · [If something does not work](#if-something-does-not-work) ·
[Report a problem](#report-a-problem) ·
[What it does on your computer](#what-it-does-on-your-computer)

## Quick start

You need Git for Windows. Not sure if you have it? See [Do I have Git and
`claude`?](#do-i-have-git-and-claude) Without Git, use [the ZIP
file](#way-3-with-a-zip-file-without-git), which needs the `claude` command instead.

In the Claude desktop app:

1. Click **Plugins** in the bar on the left.
2. Click **Add** at the top right, then **Add marketplace**, then **Add from a repository**.
3. Type `shihabi99/read-aloud-controller` and click **Sync**.
4. Next to **Read aloud control**, click the small arrow beside **Add to this computer**, and
   choose **Install for me**. The player is then there in all your projects.
5. Start a new conversation. The player is above the message box.

That is all. There is nothing else to start: the player appears in every new conversation.

New versions do not come by themselves until you [turn on automatic
updates](#automatic-updates) once.

## What it can do

- **Play and pause**, or click anywhere on the line to jump to that place.
- **Go back or forward** 10 seconds.
- **Speed:** slower or faster, from 0.75× to 2×.
- **New reply** lights up when Claude has written something new. Click it to hear it.
- **Go to reply** takes you back to the conversation where the voice is playing. It lights up
  when you are in another one.
- **Loading goes on while you pause**, and you can see when the whole reply is there.
- **Reload** loads a reply again if its sound came out wrong.
- **Save** puts a reply into your Downloads folder as a sound file.
- **It pauses for the microphone** when you click it.
- **Three sizes:** Large, Small and Minimum.

![The player in its three sizes. Large and Small have all the buttons, Minimum is a single line with the other buttons under More](docs/pictures/sizes.png)

### Keyboard shortcuts

They work from any program, not only in the Claude app.

| Keys | What they do |
|---|---|
| **Ctrl + Shift + Space** | Play and pause |
| **Ctrl + Shift + Alt + ←** | Back 10 seconds |
| **Ctrl + Shift + Alt + →** | Forward 10 seconds |

### Commands

You can also type these in the message box:

| Command | What it does |
|---|---|
| `/read-aloud` | Play or pause |
| `/read-aloud new` | Read the reply in view from its start |
| `/read-aloud back` | Back 10 seconds |
| `/read-aloud forward` | Forward 10 seconds |
| `/read-aloud reload` | Load the reply again |
| `/read-aloud go` | Open the conversation the reply is in |
| `/read-aloud hide` | Hide the player. Its shortcuts are off while it is hidden |
| `/read-aloud show` | Bring the player back |

### Good to know

**Speed.** Click **Speed** for the next speed. Or hold it and move the mouse: up or right is
faster, down or left is slower.

**Size.** Click **Size** for the next size. Or hold it and move the mouse: down is smaller, up is
larger.

**Reload.** Your place in the reply stays. Reload works once the whole reply is loaded, not
while it is still coming in, because the app has no way to start a reading over.

**Go to reply.** It opens the conversation, but does not scroll to the reply. In a voice call you
can pause only in the conversation the reply is in: press **Go to reply** first, then pause.
After an update the button can stay grey until you close the app and open it again.

**Microphone.** The player pauses when you click the microphone, even if you come straight
from another program. It waits while you use the microphone, and goes on loading afterwards.

## Other ways to install

| Way | Good for | Needs Git | Needs the `claude` command |
|---|---|---|---|
| **Way 1:** [in the app](#quick-start) | Most people | Yes | No |
| **Way 2:** [in a terminal](#way-2-in-a-terminal) | People who prefer typing commands | Yes | Yes |
| **Way 3:** [with a ZIP file](#way-3-with-a-zip-file-without-git) | People without Git | No | Yes |

### Do I have Git and `claude`?

Open PowerShell from the Start menu and type these two lines, one after the other:

```
git --version
claude --version
```

If you see a version number, you have it. If you see an error, you can install it from
PowerShell:

| Missing | Type this in PowerShell | More about it |
|---|---|---|
| Git | `winget install --id Git.Git -e` | [Git for Windows](https://git-scm.com/downloads/win) (you can also download it there) |
| `claude` | `irm https://claude.ai/install.ps1 \| iex` | [Setting up Claude Code](https://code.claude.com/docs/en/setup) |

Then open a new PowerShell window. After installing Git, also close the Claude app and open it
again.

Git is only used to fetch the player from GitHub.

### Way 2: in a terminal

1. Open PowerShell and type these two lines, one after the other:

   ```
   claude plugin marketplace add shihabi99/read-aloud-controller
   claude plugin install read-aloud-control@read-aloud-controller
   ```

2. Start a new conversation in the app.

### Way 3: with a ZIP file, without Git

1. [Download the ZIP file](https://github.com/shihabi99/read-aloud-controller/archive/refs/heads/main.zip).
2. Unpack it into a folder that can stay where it is, for example in your Documents. The
   player runs from there.
3. Find the folder that has `mod` and `README.md` in it. Windows may have put it inside another
   folder of the same name.
4. Open PowerShell and type these two lines, one after the other. Put the location of your
   folder between the quotes:

   ```
   claude plugin marketplace add "C:\Users\you\Documents\read-aloud-controller-main"
   claude plugin install read-aloud-control@read-aloud-controller
   ```

5. Start a new conversation in the app.

## Updating

Claude Code leaves automatic updates off for plugins that are not from Anthropic, until you
turn them on. The first three ways below are for a player installed in the app or in a
terminal (ways 1 and 2).

### Automatic updates

You turn this on once. It needs the [`claude` command](#do-i-have-git-and-claude).

1. Open PowerShell from the Start menu and type `claude`
2. Type `/plugin` and go to **Marketplaces** with the right arrow key.
3. Choose **read-aloud-controller**, then **Enable auto-update**. The line then says **Disable
   auto-update**: it is on.
4. Close PowerShell. Close the app and open it again.

From then on, a new version arrives within about ten minutes of your first message after
opening the app. The next new conversation uses it.

### Update in a terminal

1. Open PowerShell and type these two lines, one after the other:

   ```
   claude plugin marketplace update read-aloud-controller
   claude plugin update read-aloud-control@read-aloud-controller
   ```

2. Close the app and open it again.

### Update in the app

In the app, **Check for updates** only fetches the new version. To use it, you remove the
player and add it again.

1. Click **Plugins** in the bar on the left, then **Add** at the top right, then **Manage
   marketplaces**.
2. Click the **⋯** next to **read-aloud-controller**, then **Check for updates**. Do not choose
   **Remove** in this window: it uninstalls the player too.
3. Click **Done**. The new version is now on your computer, but the app still uses the old one.
4. Under **On this computer**, click the **⋯** next to **Added**, then **Remove**.
5. Next to **Read aloud control**, click the small arrow beside **Add to this computer**, then
   **Install for me**. The number beside the player is now the new one.
6. Start a new conversation.

### Update a ZIP file installation

For way 3: close the app, download the ZIP file again, put the new folder in the place of the
old one, and open the app.

## Uninstalling

Both ways work, however you installed the player.

### Uninstall in the app

1. Click **Plugins** in the bar on the left.
2. Find **Read aloud control** under **On this computer**.
3. Click the **⋯** next to **Added**, then **Remove**.
4. Close the app and open it again. The player is gone.

### Uninstall in a terminal

1. Open PowerShell and type these two lines, one after the other:

   ```
   claude plugin uninstall read-aloud-control@read-aloud-controller
   claude plugin marketplace remove read-aloud-controller
   ```

   The second line makes Claude Code forget where the player came from.

2. Close the app and open it again. The player is gone.

If you installed it with a ZIP file, you can now delete its folder too.

**Only want it out of sight for a while?** Type `/read-aloud hide`, and `/read-aloud show` to
bring it back.

## If something does not work

| What you see | What to do |
|---|---|
| "git not found" | [Install Git](#do-i-have-git-and-claude), close the app or PowerShell, open it again, and repeat the step. Or use [way 3](#way-3-with-a-zip-file-without-git) |
| "claude is not recognized" | [Install the `claude` command](#do-i-have-git-and-claude) and open a new PowerShell window. Or use [way 1](#quick-start) |
| No player after installing | Start a new conversation. If it is still missing, close the app completely, also at its icon near the clock, and open it again. It may also be hidden: type `/read-aloud show` |
| "A hook may approve or rewrite every tool call before you're asked" | See [About the warning when installing](#about-the-warning-when-installing) |
| "No Read aloud button is loaded right now" | Wait until Claude has finished a reply |
| "This reply is in another conversation", during a voice call | Press **Go to reply**, then press again. Outside a call you can pause from any conversation |
| "The conversation could not be opened" | It may have been archived or deleted. The app itself does not say so |
| "In a call the player needs the button under the reply" | Scroll to the reply that is being read, then press again |
| A button has a different name than on this page | The app changes now and then. Use the terminal instead: [install](#way-2-in-a-terminal), [update](#update-in-a-terminal) or [uninstall](#uninstall-in-a-terminal) |
| The player stopped working after an update of the app | [Update the player](#updating). If there is no new version yet, or it does not help, [report it](#report-a-problem) |

### Report a problem

Write it on the [Issues page](https://github.com/shihabi99/read-aloud-controller/issues) of this
project. You need a GitHub account for that. These things help:

- what you did
- what you saw
- the version of the player: the number beside **Read aloud control** under **Plugins**
- your version of Windows

You can also add the player's log, `read-aloud-control.log`. To find it, type this line in
PowerShell. It opens your temporary folder in File Explorer, with the log selected:

```
explorer.exe /select,"$env:TEMP\read-aloud-control.log"
```

The log holds the times, what was pressed and what came of it, and error messages. It has no
words of your conversation in it.

**An issue on GitHub is public.** Please look through the log, and through any screenshot,
before you post it.

## What it does on your computer

- **It sends nothing to the internet.**
- It starts a small helper in Windows PowerShell. The helper finds the app's own "Read aloud"
  buttons the way a screen reader does, and presses them for you.
- It keeps the sound of the reply, so that you can go back in it.
- It turns the app's volume down while a paused reply goes on loading.
- While a reply is being read and the mouse is near the microphone, Windows asks the helper
  before it passes a click on. A click on the microphone then waits until the reading is
  paused, a quarter of a second at most.
- It keeps a short log in your temporary folder, named `read-aloud-control.log`. The log has no
  words of your conversation in it.

### About the warning when installing

Claude Code may show this when you install the player: "A hook may approve or rewrite every tool
call before you're asked", and "Couldn't check what this hook does".

A hook is code of a plugin that runs when something happens in Claude Code. Some plugins use
one to look at what Claude is about to do, and to allow or change it. **This player does not.**
Its code asks for five things only:

- a conversation starts
- a conversation ends
- you press something on the player
- you type `/read-aloud`
- the place above the message box is drawn, which is where the player goes

You do not have to take our word for it: they are the lines that begin with `on(` in
[`mod/hooks/register.tsx`](mod/hooks/register.tsx). As with any plugin, install it only if you
trust it.

## Changing it yourself

Install it as in [way 3](#way-3-with-a-zip-file-without-git), with the location of your own
copy of this folder. The player then runs from that folder, so the folder has to stay where it
is.

Open the folder in Claude Code and say what you want to change. Claude reads `CLAUDE.md` by
itself, and finds the rest from there:

| Where | What is in it |
|---|---|
| [`mod/`](mod) | The player itself |
| [`docs/HOW-IT-WORKS.md`](docs/HOW-IT-WORKS.md) | Its parts, and what is known about the app |
| [`docs/WHY.md`](docs/WHY.md) | What was decided, and why |
| [`docs/HISTORY.md`](docs/HISTORY.md) | What changed in each version |
| [`workshop/BUGS.md`](workshop/BUGS.md) | The bugs found so far, with the cause of each and the test for it |
| [`workshop/`](workshop) | The tests, and the tools to install a version or go back to an older one |

Made with Claude Code.

## License

MIT, see [`LICENSE`](LICENSE). Anyone may use, change and share this, also in their own work, as
long as the copyright line and the license text stay with it. It comes without any warranty.
