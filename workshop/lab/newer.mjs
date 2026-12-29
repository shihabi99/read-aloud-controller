// "New reply" lights up for a reply that is new here, and reads that one: not an
// old one, nor one of another conversation.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(72)
const d = await open(['msg_Y', 'msg_Z', 'msg_A']), { now } = d
const isNew = () => now.other === 'new'
const reads = async (what, name) => is(what, await d.until(async () => { await d.look(); return await d.from() === name && now.state === 'reading' }, 4), await d.from() + ' ' + now.words)
d.title('its row is far out of the page')
await d.click('msg_A'); await d.heard(0.5); d.tell('tail msg_B'); is('New reply lights up', await d.turn(), now.words)
d.tell('write'); await wait(300); await d.look(); d.tell('page msg_Y msg_Z'); await wait(400); await d.look()
await d.act('newest'); await wait(700); const from = await d.from(); is('no old reply is read instead', from === 'msg_A' || from === 'msg_B', from + ' ' + now.words)
d.tell('page msg_Z msg_A msg_B'); await wait(400); is('it still lights up', await d.until(isNew), now.words)
await d.act('newest'); await reads('and is read once it is there', 'msg_B'); await wait(900); await d.look(); is('nothing more is new', !isNew(), now.words)
d.title('its row is not in the page; the person writes, and an older answer comes in too')
d.tell('page msg_K msg_L'); await d.anew()
await d.click('msg_L'); await d.heard(0.5); d.tell('tail msg_E'); d.tell('far on'); is('New reply lights up', await d.turn(), now.words)
d.tell('aside old'); d.tell('write'); await wait(500); await d.look(); await d.act('newest')
await reads('the newest is read, not the older answer', 'msg_E'); await wait(900); await d.look(); is('nothing more is new', !isNew(), now.words)
d.title('the same while it is the one read, and cut off by the microphone')
d.tell('tail msg_F'); d.tell('far on'); await wait(300); await d.look(); await d.click('msg_F'); await d.until(async () => { await d.look(); return /^_r_/.test(await d.from()) }); await d.heard(1.2); const t = now.total
d.tell('mic busy'); d.tell('stop'); is('waits for the microphone', await d.until(() => now.load === '2'), now.words)
d.tell('write'); await wait(400); await d.look(); d.tell('mic free')
is('the rest is loaded once it is free', await d.until(() => (now.load === '1' || now.load === '5') && now.total > t) && await d.from() === 'msg_F', await d.from() + ' ' + t + ' -> ' + now.words)
d.title('held here; a talk goes on in another conversation')
d.tell('page msg_M msg_N'); await d.anew()
await d.act('press'); await d.heard(0.9); await d.act('press'); await wait(300); d.tell('end'); is('held, all loaded', await d.until(() => now.state === 'paused' && now.load === '3'), now.words)
d.tell('page msg_P msg_Q'); await wait(500); await d.look(); await wait(300); await d.later(10.5); await d.look(); d.tell('page msg_P msg_Q msg_R'); await wait(500); await d.look()
d.tell('page msg_M msg_N'); await wait(500); await d.look(); is('back here nothing is new', !isNew(), now.words)
d.tell('page msg_M msg_N msg_O'); is('a new one here lights up', await d.until(isNew), now.words)
await d.act('newest'); await reads('and is read', 'msg_O'); await wait(900); await d.look(); is('nothing more is new', !isNew(), now.words)
await d.end(); end()
