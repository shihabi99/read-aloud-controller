# Read aloud controller

A small player for Claude Code in the Claude desktop app. It sits above the message box and
controls the app's own "Read aloud", in Claude's own voice: pause, go back, change the speed,
or save a reply as a sound file.

![The player: a picture of the sound with the current and the total time, and buttons for Go to reply, Reload, Save, Speed, back 10 seconds, pause, forward 10 seconds, New reply and Size](docs/pictures/player.png)

- **Works on:** Windows, with the Claude desktop app in English. It does not work on a Mac.
- **Version 0.27.0**, made and tried with Claude Code 2.1.358.
- **This is an early version.** So far it has been tried on one computer, with Windows 11. An
  update of the Claude app can stop it working until the player is updated too. If something
  goes wrong, please [report it](#report-a-problem).
- **License:** MIT.
- **Use it at your own risk.** This is not a product of Anthropic. Anthropic has not reviewed or
  approved it, and does not support it. The player presses the app's own "Read aloud" button for
  you, sometimes by itself. Whether [Anthropic's terms](https://www.anthropic.com/legal/consumer-terms)
  allow that is not certain, so please decide for yourself.

**On this page**

- **Install:** [Quick start](#quick-start), in the app · [Other ways](#other-ways-to-install),
  in a terminal or without Git
- **Use:** [Buttons](#what-it-can-do) · [Keyboard shortcuts](#keyboard-shortcuts) ·
  [Commands](#commands) · [Good to know](#good-to-know)
- **Later:** [Updating](#updating) · [Uninstalling](#uninstalling)
- **Help:** [If something does not work](#if-something-does-not-work) ·
  [Report a problem](#report-a-problem)
- **Behind it:** [What it does on your computer](#what-it-does-on-your-computer) ·
  [Changing it yourself](#changing-it-yourself)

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

That is all. The player appears in every new conversation.

New versions do not come by themselves until you [turn on automatic
updates](#automatic-updates) once.

## What it can do

| Button | What it does |
|---|---|
| **Play and pause** | The button in the middle. In the size Minimum it is on the left |
| **The line** | Click anywhere on it to jump to that place |
| **10 s** | Back or forward 10 seconds |
| **Speed** | Click for the next speed, from 0.75× to 2×. Or hold it and move the mouse: up or right is faster, down or left is slower |
| **New reply** | Lights up when Claude has written something new. Click it to hear it |
| **Go to reply** | Lights up when the reply you hear is in another conversation. Click it to open that conversation. It does not scroll to the reply. In the size Minimum, and in a narrow window, it is only a sign: a circle with a dot in it |
| **Reload** | Loads the reply again, if its sound came out wrong. Your place in it stays |
| **Save** | Puts the reply into your Downloads folder as a sound file |
| **Size** | Click for the next size: Large, Small or Minimum. Or hold it and move the mouse: down is smaller, up is larger |

![The player in its three sizes. Large and Small have all the buttons, Minimum is a single line with the other buttons under More](docs/pictures/sizes.png)

### Keyboard shortcuts

They work from any program, not only in the Claude app.

| Keys | What they do |
|---|---|
| **Ctrl + Shift + Space** | Play and pause |
| **Ctrl + Shift + Alt + ←** | Back 10 seconds |
| **Ctrl + Shift + Alt + →** | Forward 10 seconds |

While the player is shown, these keys belong to it in every program. Whatever they do elsewhere
does not work then. `/read-aloud hide` gives them back.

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
| `/read-aloud hide` | Hide the player here and in new conversations. In others that are open, type it there too: the shortcuts are off once no player is shown |
| `/read-aloud show` | Bring the player back |

### Good to know

**Loading.** While you pause, the reply goes on loading. Dots move until all of it is there. Then
an orange frame appears around the total time, and **Save** works. **Reload** has to wait for
that too, because the app has no way to start a reading over.

**Speed.** Faster than 1× works only for what is loaded already. Pause a little first, or go
back.

**Microphone.** The player pauses when you click the microphone, even if you come straight
from another program. It waits while you use the microphone, and goes on loading afterwards.

**Voice call.** In a call you can pause only in the conversation the reply is in. Press **Go to
reply** first, then pause. What is missing of a reply loads after the call.

**After an update** the button **Go to reply** can stay grey until you close the app and open it
again.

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
again. Git is only used to fetch the player from GitHub.

**`claude` is still not recognized?** Then Windows does not know its folder yet. Type these two
lines, and open a new PowerShell window:

```
$currentPath = [Environment]::GetEnvironmentVariable('PATH', 'User')
[Environment]::SetEnvironmentVariable('PATH', ("$currentPath;$env:USERPROFILE\.local\bin" -replace ';+', ';').TrimStart(';'), 'User')
```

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
turn them on.

| You installed it | How to update |
|---|---|
| In the app or in a terminal (way 1 or 2) | [Automatically](#automatic-updates), [in a terminal](#update-in-a-terminal) or [in the app](#update-in-the-app) |
| With a ZIP file (way 3) | [With a new ZIP file](#update-a-zip-file-installation) |

### Automatic updates

You turn this on once. It needs the [`claude` command](#do-i-have-git-and-claude).

1. Open PowerShell from the Start menu and type `claude`. The first time it may ask you a few
   things, such as to sign in with your Claude account, and whether you trust this folder. Go
   through these once.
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

Close the app, [download the ZIP file](https://github.com/shihabi99/read-aloud-controller/archive/refs/heads/main.zip)
again, put the new folder in the place of the old one, and open the app.

## Uninstalling

Both ways work, however you installed the player.

### Uninstall in the app

1. If a reply is paused or still being read, let it play to its end first. The app then has its
   normal volume back.
2. Click **Plugins** in the bar on the left.
3. Find **Read aloud control** under **On this computer**.
4. Click the **⋯** next to **Added**, then **Remove**.
5. Close the app and open it again. The player is gone.

### Uninstall in a terminal

1. If a reply is paused or still being read, let it play to its end first. The app then has its
   normal volume back.
2. Open PowerShell and type these two lines, one after the other:

   ```
   claude plugin uninstall read-aloud-control@read-aloud-controller
   claude plugin marketplace remove read-aloud-controller
   ```

   The second line makes Claude Code forget where the player came from.

3. Close the app and open it again. The player is gone.

If you installed it with a ZIP file, you can now delete its folder too.

**Only want it out of sight for a while?** Type `/read-aloud hide`, and `/read-aloud show` to
bring it back.

## If something does not work

### While you install it

| What you see | What to do |
|---|---|
| "git not found" or "Command 'git' not found" | [Install Git](#do-i-have-git-and-claude), close the app or PowerShell, open it again, and repeat the step. Or use [way 3](#way-3-with-a-zip-file-without-git) |
| "claude is not recognized" | [Install the `claude` command](#do-i-have-git-and-claude) and open a new PowerShell window. If you see it again, type the two lines that are told there. Or use [way 1](#quick-start) |
| "A hook may approve or rewrite every tool call before you're asked" | See [About the warning when installing](#about-the-warning-when-installing) |
| No player after installing | Start a new conversation. If it is still missing, close the app completely, also at its icon near the clock, and open it again. It may also be hidden: type `/read-aloud show` |
| A button has a different name than on this page | The app changes now and then. Use the terminal instead: [install](#way-2-in-a-terminal), [update](#update-in-a-terminal) or [uninstall](#uninstall-in-a-terminal) |

### While you use it

| What you see | What to do |
|---|---|
| "No Read aloud button is loaded right now" | Wait until Claude has finished a reply, and scroll to it. If it always says so: the Claude app has to be in **English**, as the player finds the buttons by their English names. Your Windows may be in another language |
| "This reply is in another conversation" | Press **Go to reply**, then press again |
| "The player could not get to the button under this reply" | Scroll to the reply that is being read, then press again |
| "Read aloud could not be controlled" | The small helper in Windows could not start, or has stopped. Press again: a new one starts. If it stays so, close the app and open it again. On a computer of a company or a school PowerShell may be restricted, or an antivirus program may have stopped the helper: the player cannot work there then. Otherwise [report it](#report-a-problem), with the whole message |
| "The conversation could not be opened" | It may have been archived or deleted. The app itself does not say so |
| A shortcut does nothing | Another program may use the same keys. Close it, or change its shortcut there. The player then takes the keys by itself. The shortcuts are also off while the player is hidden |
| Claude makes no sound any more, also after uninstalling | Let Claude read a reply. Meanwhile right-click the loudspeaker near the clock, choose **Open volume mixer**, and move **Claude** back up. The player turns the app down while a paused reply loads, and Windows can remember that |
| The player stopped working after an update of the app | [Update the player](#updating). If there is no new version yet, or it does not help, [report it](#report-a-problem) |

### Report a problem

Write it on the [Issues page](https://github.com/shihabi99/read-aloud-controller/issues) of this
project. You need a GitHub account for that. These things help:

- what you did
- what you saw
- the version of the player: the number beside **Read aloud control** under **Plugins**
- your version of Windows

You can also add the player's log. To find it, type this line in PowerShell. It opens your
temporary folder in File Explorer, with the log selected:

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
- It keeps the sound of the reply in memory, so that you can go back in it. A sound file is
  written only when you press **Save**.
- It turns the app's volume down while a paused reply goes on loading.
- While the player runs, the helper notices when the left mouse button is pressed. If the Claude
  app is in front, it looks whether you clicked one of the app's own speaker buttons. It keeps
  nothing about other clicks.
- While a reply is being read and the mouse is near the microphone, Windows asks the helper
  before it passes a click on. A click on the microphone then waits until the reading is
  paused, a quarter of a second at most. The log notes how long it waited.
- It remembers the size, the speed, and whether it is hidden.
- It keeps a [short log](#report-a-problem) in your temporary folder, named
  `read-aloud-control.log`, with no words of your conversation in it. An older part of it may be
  beside it, as `read-aloud-control.log.old`.

Because it is a script that watches for shortcuts and clicks, an antivirus program may ask about
it.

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
