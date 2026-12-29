// A reply that is loaded whole is loaded again: the place and the old sound stay
// until the new one is all there, and stay for good where that does not come.
import { play } from './app.mjs'
/** The helper says it right after its answer: it is there by the next one. */
const isTold = (_, told) => told.includes('!kept') ? '' : 'the player was not told that the old one is kept'
play([
  ['reload', 'none 0.00 0.00 0|idle 0.00 0.00 0'],
  ['press', 'reading .*app=A:Pause'], ['feed 10', 'set'],
  // Not while it loads for the first time.
  ['reload', 'reading 10.00 10.00 0 app=A:Pause'], ['press', 'paused 10.00 10.00 1'], ['reload', 'paused 10.00 10.00 1 app=A:Pause'],
  ['feed 10', 'set'], ['app A:Read aloud', 'set'], ['find', 'paused 10.00 20.00 3'],
  // Paused: the place stays, and the new one takes over only at its end.
  ['reload', 'paused 10.00 20.00 5 app=A:Pause'], ['find', 'paused 10.00 20.00 5'], ['reload', 'paused 10.00 20.00 5 app=A:Pause'],
  ['feed 12', 'set'], ['find', 'paused 10.00 20.00 5'], ['seek 4', 'paused 4.00 20.00 5'], ['press', 'replaying 4.00 20.00 5 app=A:Pause'], ['pause', 'paused 4.* 20.00 5'],
  ['feed 9.5', 'set'], ['find', 'paused 4.* 20.00 5'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'paused 4.* 21.50 3 app=A:Read aloud'],
  // Heard to its end meanwhile: done, and Play plays the old sound again.
  ['seek 99', 'done'], ['reload', 'done 21.50 21.50 5 app=A:Pause'], ['find', 'done 21.50 21.50 5'], ['again', 'replaying 0.00 21.50 5 app=A:Pause'],
  ['seek 21', 'replaying 21.00 21.50 5'], [1100], ['find', 'done 21.50 21.50 5 app=A:Pause'], ['find', 'done 21.50 21.50 5'],
  ['seek 5', 'replaying 5.00 21.50 5'], ['seek 99', 'done 21.50 21.50 5'], ['move -10', 'replaying 11.50 21.50 5'], ['pause', 'paused 11'], ['seek 99', 'done 21.50 21.50 5'],
  ['press', 'replaying 0.00 21.50 5 app=A:Pause'], ['seek 99', 'done'], ['new', 'replaying 0.00 21.50 5 app=A:Pause'], ['seek 99', 'done'],
  // The new one is longer, and then shorter: done stays done.
  ['feed 25', 'set'], ['find', 'done 21.50 21.50 5'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'done 25.00 25.00 3'],
  ['reload', 'done 25.00 25.00 5'], ['feed 18', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'done 18.00 18.00 3'], ['find', 'done 18.00 18.00 3'],
  // Much shorter: it broke off, without a word from the app. The old one is kept.
  ['reload', 'done 18.00 18.00 5'], ['feed 8', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'done 18.00 18.00 3'],
  ['resume', '.', isTold], ['seek 99', 'done 18.00 18.00 3'],
  // While it is heard: it goes on.
  ['seek 2', 'replaying 2.00 18.00 3'], ['reload', 'replaying 2.* 18.00 5 app=A:Pause'], ['feed 14', 'set'], ['find', 'replaying .* 18.00 5'],
  ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'replaying .* 14.00 3 app=A:Read aloud'], ['pause', 'paused'], ['seek 3', 'paused 3.00 14.00 3'],
  // The app fails: the old one is kept, whole.
  ['reload', 'paused 3.00 14.00 5 app=A:Pause'], ['feed 4', 'set'], ['fail on', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'],
  ['find', 'paused 3.00 14.00 3 app=A:Read aloud'], ['fail off', 'set'], ['seek 99', 'done 14.00 14.00 3'],
  // It cannot be turned down: not read aloud instead.
  ['loud on', 'set'], ['reload', 'done 14.00 14.00 3 app=A:Read aloud'], ['find', 'done 14.00 14.00 3'], ['loud off', 'set'],
  // The microphone is on, and later cuts it off: it waits, and begins again.
  ['mic busy', 'set'], ['reload', 'done 14.00 14.00 2 app=A:Read aloud'], ['find', 'done 14.00 14.00 2 app=A:Read aloud'], ['press', 'replaying 0.00 14.00 2'], ['pause', 'paused'], ['seek 6', 'paused 6.00 14.00 2'],
  ['mic free', 'set'], ['find', 'paused'], ['later 2', 'set'], ['find', 'paused 6.00 14.00 5 app=A:Pause'], ['feed 5', 'set'], ['find', 'paused 6.00 14.00 5'],
  ['mic busy', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'paused 6.00 14.00 2'], ['mic free', 'set'], ['find', 'paused'], ['later 2', 'set'],
  ['find', 'paused 6.00 14.00 5 app=A:Pause'], ['feed 11', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'paused 6.00 11.00 3'],
  // Another reply is chosen meanwhile: nothing of the first one is left.
  ['page A,B', 'set'], ['reload', 'paused 6.00 11.00 5 .*app=A:Pause'], ['feed 3', 'set'], ['app B:Pause', 'set'], ['find', 'reading 0.00 0.00 0 .*app=B:Pause'],
  ['feed 7', 'set'], ['app B:Read aloud', 'set'], ['find', 'done 7.00 7.00 3'],
  ['view B', 'set'], ['reload', 'done 7.00 7.00 5 app=B:Pause'], ['view A', 'set'], ['new', 'reading 0.00 0.00 0 app=A:Pause'],
  ['feed 7', 'set'], ['app A:Read aloud', 'set'], ['find', 'done 7.00 7.00 3'],
  // Paused and let go on with the app's own button meanwhile: heard, from there on.
  ['seek 2', 'replaying'], ['pause', 'paused'], ['reload', 'paused 2.* 7.00 5 app=A:Pause'], ['feed 3', 'set'], ['later 6', 'set'], ['app A:Resume', 'set'], ['find', 'paused 2.* 7.00 5'],
  ['app A:Pause', 'set'], ['find', 'reading 0.00 0.00 0'], ['feed 2', 'set'], ['app A:Read aloud', 'set'], ['find', 'idle 2.00 2.00 0'],
  // The app was paused with its own button, and Play is pressed at the old end: it loads on.
  ['reload', 'done 2.00 2.00 5 app=A:Pause|paused 2.00 2.00 5 app=A:Pause'], ['feed 3', 'set'], ['later 6', 'set'], ['app A:Resume', 'set'], ['find', '(done|paused) 2.00 2.00 5'], ['press', 'replaying 0.00 2.00 5 app=A:Pause'], ['seek 99', 'done 2.00 2.00 5'],
  ['app A:Read aloud', 'set'], ['fail on', 'set'], ['later 6', 'set'], ['find', '(done|idle|paused) 2.00 2.00 0'], ['fail off', 'set'],
  // Only a part of it is there: loaded again it is whole.
  ['reload', 'done 2.00 2.00 5 app=A:Pause|paused 2.00 2.00 5 app=A:Pause'], ['feed 7', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'done 7.00 7.00 3'],
  // Its row is out of the page.
  ['page B', 'set'], ['reload', 'none 7.00 7.00 3 '], ['page A,B', 'set'], ['reload', 'done 7.00 7.00 5'], ['forget', null], ['find', '(idle|none) 0.00 0.00 0'],
])
