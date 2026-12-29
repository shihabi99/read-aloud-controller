# What was decided, and why

## What the player is for

Reading along by ear. The app's own button stands under each reply: to stop it one had
to scroll there, and it cannot go back, jump, or change speed while it reads.

## Decisions about what it does

| Decision | Why |
|---|---|
| **Only the app's own voice.** No Windows voice | The first version had a Windows voice and was refused: Claude's voice is better, and the app has one already |
| It presses the app's own button | There is no other way in for a mod: the app offers none for its Read aloud |
| The page stays where the person has it, whatever is pressed | Asked for. The app's page goes to a button that is pressed from outside, and nothing else presses it. So the place is noted and put back at once. Thought of and not taken: keeping the button chosen when the player is clicked, as that does not help after a click into the message box |
| In a call the page may go to a reply that is far away for a moment, to press there | The one exception to the line above, chosen by the person after they had met it: else one could not pause at all. Only in a call, only for a press, and only where the button has left the page. Leaving it as a limit, with a clear message, was offered too |
| In a call a press is made again only after half a second with the old name on the button | A second press on one that was only slow would undo it. After three that come to nothing the player says that it is still read |
| Play reads a reply anew from its beginning where the app has ended the paused reading, also far away | In a call the rest cannot be loaded unheard. The same as where the reply is in view. Saying "scroll to it" only sent the person to a button that reads it anew as well |
| With another conversation open, no stop and start in a call | The player would have to open the other conversation by itself. Turning the app down would silence Claude in the call. So it says to press Go to reply |
| A reply that is paused in the app, and whose button is out of the page, stays paused and keeps its place. Play says where it is, and starts no other reply. New reply still starts the one in view | Before, Play read another reply and threw the recording away (104). Going there by itself is only for a call, where nothing else would help |
| Where a call begins while such a reply loads unheard, it is heard and shown as being read | It cannot be turned down in a call, and the page is not moved without a press. Shown as paused, nobody could stop it (103) |
| Play at a place on the recording does not search the page first | Nothing is to be pressed there, and one waited half a second for nothing (114) |
| **Go to reply** opens the conversation the reply is in, and presses nothing there | Asked for: to find the way back was work, and in a call one could not pause from elsewhere at all. It is lit also for a reply that is paused or over |
| After Go to reply the player looks for 5 s whether the conversation has opened, and else says so | The app says nothing of a link that leads nowhere: it shows its start page. Its own files, which might tell what is archived, are not read: they are not ours, and may change |
| A pause goes on loading | Asked for: "as YouTube does". The app cannot, so it reads on unheard |
| Paused at the microphone, and going on by itself after it | Else the microphone ends the reading for good |
| A click on the microphone waits until the reading is paused, by a hook on the mouse | The app ends the reading as the mouse goes down, and a press at that moment is mostly too late: then all has to be read again, as long as one had listened. Tried in 0.24.3 and refused: pausing as the mouse comes to rest there, as voice and loading then stopped without a click. A hook reaches into every program, so it is there only while a reply is being read and the mouse is near the microphone, looks at nothing but where the left button goes down, and holds a click for a quarter of a second at the most. It goes by the window under the mouse, not by the one in front: so it works also for who comes from another program, and leaves alone a click on a window that lies over the app (86) |
| In a voice call it never turns the app down | Claude must be heard in the call |
| What was said in a call is no "New reply" | One has just heard it |
| Also one that ended while another conversation was open, though its last word may be missing | Play is to do the same each time. A strange voice from another conversation confuses more than a word cut off. Not called whole, so it cannot be saved |
| No waiting time for Play after a reading has ended | Thought of for a press on Pause that comes too late. For some seconds Play would do nothing, which looks broken; and such a press now only plays the same reply again, which one more press pauses |
| A finished reply is played from the recording | It was loaded once, there is no reason to load it again |
| **Reload** loads the whole reply again, unheard. The place stays, and the old sound can be heard until the new one is all there | Asked for: a fresh load, not playing it from its start. If nothing comes of it, or it breaks off much shorter than the old one, the old one is kept and the player says so |
| Reload is grey also where the app itself is paused in the middle of a reply | It can do nothing there. A reply that is over but lacks something keeps its Reload: that is what it is for (89) |
| Reload is grey while a reply loads for the first time: a limitation the person chose to keep | The app has only Pause and Resume for a reading that goes on, no way to begin it anew. Tried in 0.24.0: it lets go of a reading where another reply is started, so another one was started for a moment, unheard, and then this one again. Good in every test, and it refused in the real app: replies far away are taken out of the page, and mostly only the newest has a button. Offered then, and not wanted: scrolling up to the reply before and back, or starting over from the recording. The microphone ends a reading too, but is never turned on by the player |
| New reply is a button of its own, and never starts by itself | Before, the main button changed its meaning: people pressed it and heard something else |
| **Ctrl+Shift+Space**, in every program | Asked for: one simple combination, not used in Claude. Space or the arrows alone would write into the message. While the player is hidden, the combination is free again |
| **Ctrl+Shift+Alt+Left and Right** go back and forward 10 s, in every program | With fewer keys the arrows are taken: Alt goes back and forward in the app itself, Ctrl+Alt to the next pane, Ctrl+Shift marks words in every text. In VS Code this one marks a column of text, and does not while the player is shown |
| No sound is written to disk except on Save, and no words into the log | It is somebody's conversation |

## Decisions about how it looks

| Decision | Why |
|---|---|
| Above the message box | A floating button was cut off by the glow of a voice call, and one that can be dragged got lost. The top bar has no place for mods |
| **Buttons never move and never blink** | They did, and one missed them. What is not there is hidden, but keeps its place |
| One main button that changes, not two | Two for the same thing were confusing |
| Reload has two arrows that go round, and stands at the end of the line; in Minimum it is under "More" | It is about the whole sound, which the line shows. The lower row was full, and no button there had to move. One arrow going round is "Try again" and is close to the 10 s signs |
| Go to reply stands just left of Reload; in Minimum just left of More. Always there, lit with an orange edge as New reply is, else grey | Chosen by the person on a drawing. It is about the sound, as Reload is, and no other button had to move: the line got shorter. In a narrow window, and in Minimum at every width, it is the sign alone; in a narrow one the total time makes room |
| "Go to reply" and "New reply" stand one above the other, equally wide and high, and clearly apart. In a wide window signs and words of both rows begin at the same place | From pictures of the real player: in Small the two nearly touched. Hiding Go to reply or Reload was refused, as it changes how the player behaves. Chosen on a drawing (0.27.0) |
| All that can have an edge is 26 high, and Small is 8 higher than it was | Asked for: boxes of different heights looked untidy, and the two rows need the room |
| Words are raised by 1 pixel, the signs beside them are not | In the app they sat too low in their buttons |
| The circle on the line has an edge in the color of the words, and the bars of the sound keep clear of it | Orange on orange, it was hard to see where one is |
| Low, with no empty space around it | It must not take room from the conversation |
| Three sizes; one button, pressed and dragged | Small and narrow windows; minimum has no sound picture. The size, the speed and hiding it are remembered |
| Speed held and pulled: up or right is faster, down or left is slower, one step at a time, heard at once, and it stops at both ends. A click still goes to the next one | Asked for: with clicks alone, one step slower was five clicks, through all the others. Pulled as Size is, so there is one thing to learn. Sideways was asked for right after. No hand goes quite straight, so the way it went further counts |
| Speed has a sign, ↔ as Size has ↕, and fills with orange while it is held | Asked for: one must see that it can be pulled, and how far it still goes. A list of all the speeds would cover "10 s". Sign and number stand in the middle together: held at the left edge the sign did not move with the number, but the button looked crooked |
| Quiet main button, white on dark and dark on light, like the app's microphone button | An orange one was too loud. Orange is only for where the sound is |
| Round line ends, and a circle that grows under the mouse | Square ones looked unfinished |
| The time shows above the line under the mouse; the time on the left stays | Beside it, the numbers pushed each other |
| In a very narrow player the time on the left gives way to "Try again"; under 297 pixels only one of New reply and "Try again" has room | A loading that failed needs a way on, and Play at the end of what is loaded tries again as well (129) |
| Dots while it loads, a clear sign once all is there | Asked for more than once: one must see when the whole reply is there |
| Plain words on buttons | "Read new", "Replay", "Load" were not understood |

## Tried and refused, or not possible

- A Windows voice, a draggable button, a button in the top bar, two main buttons.
- Loading faster than the app reads, or jumping to what was never read: the app sends
  the sound as it reads.
- Changing the app's own files: never. An update would undo it, and it is not ours.
- Several app windows (the player goes by the one in front, not by the one that reads), and
  other languages than English: not built. Nobody needed them yet.
- Not tested, only thought through: the computer going to sleep, the sound device
  going away. Where another sound device is plugged in while a reply loads unheard, up to a
  second of it may be heard: such a sound is looked for once a second, and looking all the time
  would be a lot of work for something rare.

## Decisions about how it is built

| Decision | Why |
|---|---|
| Every mistake gets a test before it is fixed | The same mistakes kept coming back, and each round cost the person much time |
| Tests on a stand-in app with a tone nobody hears | A test may never disturb the real app, its volume or the person |
| A look at the real page before a version counts as good | The stand-in has only what somebody met before. 0.17.2 passed all tests and failed on the real page |
| One helper works for the players of all conversations | There is one app, one voice and one shortcut. A helper for each kept out of the others' way only in part: each had its own recording and its own idea of what was paused (61 to 63) |
| The recording ends when the conversation whose helper does the work is closed | Claude Code ends a mod's helper with its conversation. Handing the sound over, or a program that lives on alone, is a lot for something rare: the next player takes over in a few seconds |
| Each version is kept whole | One can always go back |
| "Installed" is said only once it was seen running | It was said too early once: the version lay in the wrong folder |
| A test compares the README with the player | It said 0.17.3 while the player was at 0.22.1: six versions had gone out, and nobody had looked at its end (72) |
| Windows tells of a change; it is not asked for every moment | A look at the whole page takes time. At rest it looks every 15 s, only as a net |
| Which conversation is open is asked for every 0.4 s, beside all else | Windows does not tell of it, and 15 s would be too late for a button to light up. It is one question to a page that is known, 0.2 ms. No look and no press waits for it: a page may be slow to answer |
| The app's low volume is looked for often as a reading begins, and only then | Windows gives it to the app's next sound, and does not tell of that sound in a simple way. Looking all the time would be work for nothing (87) |
| A click on the app's own speaker button is watched for, and nothing is recorded ahead | Where Windows tells late of a start, the beginning was lost. To record all the time and keep the last seconds would mend it too, but the player says it keeps sound only while the app reads |
