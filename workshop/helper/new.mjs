// The newer reply: when "New reply" lights up, what it reads, and that the old
// one is not lost before.
import { play } from './app.mjs'
play([
  ['press', 'reading .* 0 app=A:Pause'], ['feed 20', 'set'], ['find', 'reading 20.00 20.00 0 app'], ['page A,radix-1', 'set'],
  ['find', 'reading 20.00 20.00 0 app'], ['page A,B', 'set'], ['view A', 'set'], ['find', 'reading 20.00 20.00 0 app'],
  ['turn', null], ['find', 'reading 20.00 20.00 0 new app'], ['find', 'reading 20.00 20.00 0 new app'], ['seek 5', 'replaying 5.00 20.00 1 new'],
  // It cannot be reached: what is heard goes on.
  ['page A', 'set'], ['newest', 'none'], ['find', 'replaying 5'], ['page A,B', 'set'],
  ['press', 'paused 5'], ['find', 'paused 5.[0-9]. 20.00 1 new'], ['seek 3', 'paused 3.00 20.00 1 new'], ['press', 'replaying 3'],
  ['seek 99', 'reading 20.00 20.00 0 new'], ['press', 'paused 20.00 20.00 1 new'], ['resume', 'reading 20.00 20.00 0 new'], ['app A:Read aloud', 'set'],
  ['find', 'done 20.00 20.00 3 new app=A:Read'], ['again', 'replaying 0.00 20.00 3 new'], ['pause', 'paused 0.*new'], ['newest', 'reading 0.00 0.00 0 (other )?app=B:Pause'],
  // A double click: not the older one in view.
  ['newest', 'reading 0.00 0.00 0 (other )?app=B:Pause'],
  ['find', 'reading 0.00 0.00 0 (other )?app=B:Pause'], ['view B', 'set'], ['feed 8', 'set'], ['find', 'reading 8.00 8.00 0 app=B'],
  ['app B:Resume', 'set'], [600], ['find', 'paused 8.00 8.00 6 app'], ['page A,B,C', 'set'],
  ['find', 'paused 8.00 8.00 6 new'], ['newest', 'reading 0.00 0.00 0 (other )?app=C:Pause'], ['view C', 'set'], ['feed 4', 'set'],
  ['find', 'reading 4.00 4.00 0 app=C'], ['view A', 'set'], ['find', 'reading 4.00 4.00 0 other'], [1000], ['newest', 'reading 0.00 0.00 0 app=A:Pause'],
  ['feed 6', 'set'], ['find', 'reading 6.00 6.00 0 app=A'], ['newest', 'reading 6.00 6.00 0 app=A:Pause'], ['page X,Y,A', 'set'],
  ['find', 'reading 6.00 6.00 0 app'], ['sound on', 'set'], ['page X,Y', 'set'], ['view Y', 'set'],
  ['find', 'reading 6.00 6.00 0 other app'], ['page A,B,C', 'set'], ['view A', 'set'], ['find', 'reading 6.00 6.00 0 app'],
  ['turn', null], ['find', 'reading 6.00 6.00 0 app'], ['page A,B,C,D', 'set'], ['find', 'reading 6.00 6.00 0 new'],
  ['app D:Pause', 'set'], ['find', 'reading 0.00 0.00 0 (other )?app=D'], ['view D', 'set'], ['find', 'reading 0.00 0.00 0 app=D'],
  ['forget', null], ['app A:Read aloud', 'set'], ['find', '(idle|none) 0.00 0.00 0 app'], ['press', 'reading'],
  ['sound off', 'set'], ['feed 3', 'set'], ['picture 5', 'picture (99|98){5}'], ['page Q', 'set'],
  ['view Q', 'set'], ['newest', '.*'],
])
