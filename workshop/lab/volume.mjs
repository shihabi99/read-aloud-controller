// The person's own volume in Windows is theirs: 0 stays 0, 40 % comes back as 40 %,
// and two sounds of the app each keep their own (loudspeakers and a headset, say).
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { is, end, keep, limit, ROOM } from '../lib/say.mjs'; import { APP, open, wait } from './open.mjs'
limit(45)
const d = await open(['msg_A']), { now } = d
await d.press(); await d.heard(0.8); d.tell('end'); await d.until(() => now.state === 'done')
await d.lab('[Hush]::Person(0)'); await wait(200); await d.later(3.2); await d.look(); await wait(200)
is('turned off by the person: stays off', await d.volume() === 0)
await d.lab('[Hush]::Person(0.4)'); await d.anew(); await d.press(); await d.heard(0.8)
is('at 40 % it is read at 40 %', Math.abs(await d.volume() - 0.4) < 0.001)
await d.press(); is('held: turned down from there', Math.abs(await d.volume() - 0.0004) < 0.0001, String(await d.volume()))
await d.lab('[Hush]::Person(0.7)'); await d.press(); await d.act('seek 99')
is('moved by the person meanwhile: that counts', await d.until(async () => Math.abs(await d.volume() - 0.7) < 0.01, 3), await d.volume() + ' ' + now.words)
fs.mkdirSync(ROOM + '/second'); fs.copyFileSync(`${ROOM}/${APP}.exe`, `${ROOM}/second/${APP}.exe`)
const second = keep(spawn(`${ROOM}/second/${APP}.exe`, ['zero'], { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] }))
// Asked for by itself: with two windows a press may go to the other one.
d.deaf(true)
const levels = async () => (await d.lab('[Hush]::Levels()')).split(' ').map(Number)
second.stdin.write('voice on\n'); is('(two sounds of the app)', await d.until(async () => (await levels()).length === 2, 8), await levels()); second.stdin.write('voice off\n'); await wait(200)
await d.lab('[Hush]::SetOne(0, 1); [Hush]::SetOne(1, 0.3)'); await d.lab('[void][Hush]::Down()'); const low = await levels()
is('each turned down by its own measure', Math.abs(low[0] - 0.001) < 0.0001 && Math.abs(low[1] - 0.0003) < 0.00005, low)
await d.lab('[Hush]::Up()'); const high = await levels()
is('and up again', Math.abs(high[0] - 1) < 0.01 && Math.abs(high[1] - 0.3) < 0.01, high)
await d.lab('[Hush]::Person(1)'); await d.end(); end()
