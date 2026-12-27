# Every bug there ever was, and the test that would catch it today

A new bug goes in here first, with a test that shows it (BAD on the old version), then it is fixed.

Tests are files of this folder (lab/tail is lab/tail.mjs); mod tests are in control.test.tsx.

| # | What the person saw | Why | Test |
|---|---|---|---|
| 1 | The buttons wrapped and stood out of line | text layout of the app, no fixed places | stage/looks (nothing cut off or over another), stage/press (places) |
| 2 | It read the same reply over and over; another reply was not loaded | the reply on the tape was not told from the one asked for | lab/day (the app's own button on another reply), helper/flow |
| 3 | A reading started with the conversation's own speaker button was not noticed | only the player's own presses were followed | lab/day, mod test "a reply started in the conversation is followed at once" |
| 4 | It had to be touched once before it worked | no look at the page by itself | lab/day (sees the reply by itself) |
| 5 | Loading stopped while paused | the app was really paused, not turned down | lab/day (the rest goes on loading), helper/flow |
| 6 | Resume moved to the left as "Read new" appeared | buttons took each other's place | stage/press (the buttons stay in their places in every state) |
| 7 | Read aloud loaded the whole sound again | a whole tape was not played again | lab/day (Play again: from the tape) |
| 8 | A click on the microphone while paused stopped the loading for good | the app drops its reading as the microphone starts | lab/mic, lab/cut, lab/race |
| 9 | Buttons blinked while the mouse was on them | the drawing was made anew under the pointer | stage/press (the shine stays through them) |
| 10 | One could not see that all was loaded / when loading was done | no sign for it | stage/looks (loaded is seen at a glance), stage/press (dots at once) |
| 11 | No sound at all | the app was left turned down in Windows after a helper was ended | lab/kill, lab/silent, lab/call |
| 12 | The microphone's tone was in the recording, also at the start of a saved file | the app's own sounds went onto the tape | lab/mic, lab/hover, helper/sound (beeps, saved file) |
| 13 | Quick pausing and resuming glitched | old sound was still in the output | helper/sound (8 quick pauses) |
| 14 | Speed did not work on loaded sound | only the app's reading was at hand | helper/sound (six speeds) |
| 15 | Lines had square ends | shape given to the wrong box | stage/looks (round ends) |
| 16 | Not centred in narrow windows | places worked out for wide ones | stage/looks (the round button in the middle) |
| 17 | The loading dots stood still, or moved only now and then | the animation began anew at each redraw | stage/looks (the loading dots move) |
| 18 | The microphone sign showed as the mouse was only near the microphone | "held for a moment" was shown like "waits" | stage/press (none while it is only near), lab/mic, lab/hover |
| 19 | The name of the size could not be read (half hidden) | the box cut it off | stage/size (the name can be read all along) |
| 20 | Too high: empty space around the player | outer spacing of the app | stage/looks (low, no empty space) |
| 21 | Size stayed "pressed" after another window took the mouse; the next press did nothing | no end of the pull was heard | stage/size (while Size is held: it lets go) |
| 22 | Two replies on one recording: the speaker of the newest reply was pressed while another was read | the newest reply's buttons stand in no named row until the person writes again | lab/tail, helper/names |
| 23 | "New reply" never lit up, and did not work | the same | lab/tail |
| 24 | Space and the arrows did not pause, or wrote into the message | keys reach the player only after a click on it | mod test "Ctrl+Shift+Space does what the round button does", stage/press (keys go to the message); the real keyboard only by hand: keys |
| 25 | (found before it was shipped) the shortcut turned the text of the message box around, with an Arabic keyboard installed | Windows programs see Control and Shift alone | only by hand: keys (it takes the keyboard) |
| 26 | (found before it was shipped) an answer given while Claude works has its own speaker and no reply name | rows named "aside:" | lab/tail, helper/names |
| 27 | (found before it was shipped) a helper that was given up still answered, and was believed | what listened to it went on listening | mod test "a helper given up on is not listened to any more, however late it answers" |
| 28 | (found before it was shipped) a recording was shown that was gone | the sound goes with its helper, the picture stayed | mod test "with the helper its recording is gone, and the player says so" |
| 29 | (found before it was shipped) the time jumped back after the player was hidden and shown | a report counted from the moment it was drawn, not from when it came | mod test "a player drawn anew goes on where the sound is" |
| 30 | (found before it was shipped) a new speed took the time back | the last report was shown again as it was, not moved on to this moment | mod test "a new speed does not take the time back to the last look" |
| 31 | (found before it was shipped) the time trembled at the start | it was counted on while no sound had come yet | mod test "while the app gets its sound ready the time stands at nothing" |
| 32 | (found before it was shipped) a press without result stayed shown for 25 seconds | only a press with a result counted as dealt with | mod test "a press that leads to nothing is taken back, also as the picture of the sound comes in" |
| 33 | (found before it was shipped) two players of one session took each other's answers | only the last press of all was kept, not that of each player | mod test "two players of one session: each hears what became of its press" |
| 34 | (found before it was shipped) the Pause sign stayed after /clear | the emptied player was not numbered as a new report | mod test "/clear takes back what a press was to lead to" |
| 35 | (found before it was shipped) Back right after Pause played on | "paused" was read from the last report, not from the press just made | mod test "Back right after Pause stays paused" |
| 36 | (found before it was shipped) Forward to the newest sound stopped | the end of what is loaded was taken for the end of the reply | mod test "forward to the newest sound goes on playing" |
| 37 | (found before it was shipped) Play after a jump to the end did nothing | it was taken for paused there, and resumed instead of played again | mod test "play right after a jump to the end plays a whole reply again" |
| 38 | (found before it was shipped) Pause before a new reply had begun showed the old one again | the pause forgot that the new one was only starting | mod test "Pause before a new reply has begun does not show the old one again" |
| 39 | (found before it was shipped) a new recording began with the last tenth of a second of the reply before | sound comes in 80 to 95 ms after it was played; the tape was emptied sooner | lab/quick (begins with its first word), lab/tail |
| 40 | (found before it was shipped) loaded sound was lost while scrolling | the row went in the middle of a look, and the button seemed to be another reply's | lab/away (its row goes in the middle of a look) |
| 41 | (found before it was shipped) paused with the app's own button, then scrolled away and back: the pause and the sound were lost | a page without its row was taken for the end of the reading | lab/away (away for a while, and back) |
| 42 | (found before it was shipped) the same while the microphone held it | the same | lab/away (while the microphone holds it) |
| 43 | (found before it was shipped) "New reply" lit up for a reply of another conversation | replies seen there counted as new here | lab/newer (a talk goes on in another conversation) |
| 44 | (found before it was shipped) "New reply" read an old reply | the last one in the page was taken where the new one was not in it | lab/newer (its row is far out of the page), mod test "a new reply out of the page is not taken for no reply at all" |
| 45 | (found before it was shipped) "New reply" read an older in-between answer; and "waits for the microphone" for ever | of the rows that came into the page the first unknown one was taken, not the last; and one cut off was looked for only among those being read | lab/newer (an older answer comes in too; cut off by the microphone) |
| 46 | (found before it was shipped) a pause was ignored, and Back played the old reply, right after another speaker was clicked | the press was answered from what the last look had seen | lab/quick (Pause pressed at once; back 2 seconds at once) |
| 47 | (found before it was shipped) a double click on the app's speaker lost the first second | the next look took the start for one it had not dealt with, and emptied the tape again | lab/quick (a double click) |
| 48 | (found before it was shipped) the old reply was heard after /clear | its end was waited for only while the page was empty | lab/clear (while it loads unheard) |
| 49 | (found before it was shipped) a reply without its beginning was shown as whole after /clear | nothing noted that the new tape began in the middle | lab/clear (while it is heard) |
| 50 | (found before it was shipped) half a reply was shown as whole | the app was really paused, which was not noted, so its end counted as the end of the reply | lab/clear (drops the reading halfway) |
| 51 | (found before it was shipped) with the computer very busy the start of a reply could be lost, or a scrap of the one before stayed on its recording; a press right then was ignored | Windows tells of a changed button later than a look finds it; it then counted as one more start, and the tape was emptied again. A look that finds it counts as the start now, and what is told of it later does not | lab/late |
| 52 | (thought of, never seen; no test, as it needs the computer to sleep or the sound device to go) a replay stood still for ever | nothing noticed that no sound went out any more. After 5 s without any it is paused now, and Play starts anew | none |
| 53 | (thought of, never seen; no test, for the same reason) after sleep an unfinished reply was shown as whole | the time asleep counted as silence | none |
| 54 | The player was gone after a new version was installed | the conversation had got a new number, and the app loads mods only from the folder of that number; the version went into the old one | install.mjs (finds the folder by itself); by hand, one turn later: install.mjs --running |
| 55 | (found on the real page, during the user's call) in a voice call beside the conversation Claude could not be heard while a reading was held, and what was said came onto the recording | the app has other buttons there ("End call", "Turn off microphone") than in the voice mode known before; the player did not see that a call was on, and left the app turned down | lab/talk |
| 56 | (found in the log of the user's call) after a voice call "New reply" stayed lit and did nothing | each thing said in a call has a row of its own between the newest reply and its buttons; the buttons were named after the row above them, so the reply got a new name with every sentence, and the name waited for was never found again | lab/spoken, helper/names |
| 57 | (found on the real page) a second answer without a new message from the person (after a notice from the background) did not light "New reply" | it goes on under the same msg_ name; only the part behind the name tells them apart | lab/spoken, helper/names |
| 58 | (found in the log of the user's call) read during a call, a reply was never done, and the play button did nothing any more | the microphone is on all the time in a call, so the end of the reading was taken for a cut by it; and what waits for the end of the call could not be let on by a press | lab/calling |
| 59 | (found by looking at the real page right after 0.17.2 went in, before the person met it) the newest reply was not known by its name, though every test was good | a reply to what was said in a call has a plain number for a name, without "msg_"; and the sign between a name and its part is "›" (U+203A), which PowerShell prints as ">", so the recordings, and the pretend page made after them, had the wrong one | lab/spoken, helper/names; on the real page: install.mjs --running and the last line but one of look.mjs |
| 60 | (seen on the real page, never reported) a notice Claude answered with no word would have lit "New reply" | the newest reply's buttons were named after the row above them, also where that is only thoughts or work | lab/spoken, helper/names |
| 61 | With several conversations open, Ctrl+Shift+Space stopped the reading and also the loading | each conversation had a helper with its own idea of how things stood, and the shortcut went to the first one, not to the one in view. Only one of them can turn the app down: told to pause while another had it, the player in view really paused the app | lab/share |
| 62 | The player went on showing Pause though it was paused | the same: what was pressed in one player the others did not know | lab/share (all show it) |
| 63 | Long silent stretches in the saved sound | the same: while one helper had the app turned down, the others recorded it as it was, a thousand times too quiet | lab/share (no hole in the recording) |
| 64 | (found before it was shipped) with one helper for all: it is closed, killed or hangs; /clear or the end of a turn in one conversation reaches into another; the speed shown in the others is the old one | one helper now serves several conversations | lab/heir, mod test "a speed chosen in another conversation's player shows in this one, and is not told again" |
| 65 | (OPEN; seen only on the stand-in, in 0.17.3 and 0.18.0 alike) after the page has changed, Windows sometimes tells late or never that a button changed. Started with the app's own speaker button, a reply can then lack its first second or so; paused with it, up to a second of silence is recorded | only the look once a second finds it then. In the log of the real app all helpers noticed a start at the same moment, so it may be only the stand-in's | none; lab/tail and lab/away are shaky by it when other tests run beside them |
| 66 | The shortcut for back and forward did nothing, and sometimes jumped to another place in Claude | there was none: only play and pause had one. With Alt the arrows are the app's own Back and Forward, with Ctrl+Alt they go to the next pane, with Ctrl+Shift they mark words | helper/keys, lab/heir (back and forward go to that one alone), mod test "the shortcuts for back and forward jump 10 seconds"; the real keyboard only by hand |
