// The helper is killed while the app is turned down, which Windows remembers: the
// next helper turns the app up, and does not let the old reading speak on aloud.
import fs from 'node:fs'
import { is, end, limit } from '../lib/say.mjs'; import { APP, open, wait } from './open.mjs'
limit(45)
// A log grown too long: the last one is kept beside the new one.
const log = `${process.env.TEMP}/${APP}.log`; fs.writeFileSync(log, 'the mistake' + ' '.repeat(200100))
const a = await open(['msg_A']); await a.press(); await a.heard(0.9); await a.press()
is('(turned down)', await a.volume() < 0.01)
is('the long log is kept, and a new one begun', fs.existsSync(log + '.old') && fs.readFileSync(log + '.old', 'utf8').startsWith('the mistake') && fs.statSync(log).size < 20000)
fs.rmSync(log + '.old', { force: true })
a.helper.kill('SIGKILL'); await wait(150)
const b = await open([], { page: a.page, name: '2: ' })
is('the next helper turns it up', await b.volume() === 1, String(await b.volume()))
is('and the old reading does not speak on', / still$/.test(await b.says()), b.page.said.at(-1))
await b.anew(); await b.press(); await b.heard(0.8); await b.press()
is('(turned down again)', await b.volume() < 0.01)
b.helper.kill('SIGKILL'); await wait(100); a.page.app.kill('SIGKILL'); await wait(500)
// Opened again: at first the page is empty, and Claude speaks in a call.
const c = await open([], { name: '3: ' }); c.tell('low'); await wait(100); c.tell('voice on'); await wait(300)
const first = await c.volume()
is('(Windows kept the low volume, or the helper was there first)', first < 0.01 || first === 1, String(first))
is('the app was closed too: heard again within 6 s', await c.until(async () => { await c.look(); return await c.volume() === 1 }, 6), String(await c.volume()))
c.tell('voice off'); await c.end()
end()
