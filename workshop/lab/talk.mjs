// A call beside the conversation, as the user had on 27 December: the speaker
// buttons keep their names, and the app may read on. Claude is heard in it.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(65)
const d = await open(['msg_Z', 'msg_A']), { now } = d
d.title('a held reply is loading unheard, a call begins'); await d.press(); await d.heard(1.1); await d.press(); await wait(300)
is('it loads unheard', await d.volume() < 0.5, String(await d.volume()))
d.tell('talk on'); is('Claude is heard within two seconds', await d.until(async () => await d.volume() === 1, 2), String(await d.volume()))
await wait(300); const kept = await d.tape(); d.tell('voice on'); await wait(1500); await d.look()
is('and stays heard', await d.volume() === 1, String(await d.volume())); is('it stays held', now.state === 'paused', now.words)
d.tell('voice off'); await wait(300); is('nothing of the call is on the tape', Math.abs(await d.tape() - kept) < 0.15 && kept > 1, `${kept} ${await d.tape()}`)
await d.press(); await wait(400); is('what is loaded can be heard in the call', now.state === 'replaying', now.words); await d.press(); is('and held', now.state === 'paused', now.words); is('with Claude at full volume', await d.volume() === 1)
d.tell('talk off'); is('after the call the rest is loaded', await d.until(async () => await d.tape() > kept + 0.8, 8), `${kept} ${await d.tape()}`); await d.look()
is('unheard, still held', now.state === 'paused' && await d.volume() < 0.5, now.words)
d.tell('end'); is('and is whole at its end', await d.until(() => now.load === '3', 8), now.words)
await d.anew()
d.title('a reply is read in the call, and paused'); d.tell('talk on'); await wait(300); await d.look(); await d.press(); await d.heard(1); is('it is read', now.state === 'reading', now.words)
await d.press(); await wait(200); is('Claude is heard', await d.volume() === 1, String(await d.volume())); await d.look(); is('it is held', now.state === 'paused', now.words); d.tell('talk off')
await d.anew()
d.title('a replay stops for a call'); await d.press(); await d.heard(3); d.tell('end'); await d.until(() => now.state === 'done'); await d.press(); await wait(300); d.tell('talk on')
is('it does not talk into it', await d.until(() => now.state === 'paused', 3), now.words)
await d.anew(); d.tell('talk off'); await wait(300); await d.look()
for (const other of [false, true]) {
  d.title('a call begins while a held reply loads unheard, ' + (other ? 'and another conversation is open' : 'far away')); d.tell('scroll 0'); d.tell('deep 600 msg_Z msg_A | msg_P msg_Q'); await wait(300); await d.look()
  await d.act('start'); await d.heard(1.2); await d.act('pause'); await wait(300); d.tell('scroll 1500'); if (other) d.tell('open two'); await wait(400); await d.look(); is('it loads unheard', await d.volume() < 0.01 && now.load === '1', now.words)
  d.tell('talk on'); await d.until(async () => await d.volume() === 1, 3); await wait(700); await d.look(); const says = await d.says()
  is('it is heard, and the player says so', now.state === 'reading' && / tone$/.test(says), [now.words, says])
  await d.act('pause'); const told = now.words; await wait(200)
  if (other) is('Pause says where it is', told.endsWith(' elsewhere'), told); else is('Pause stops it', now.state === 'paused' && / still$/.test(await d.says()), now.words)
  d.tell('open one'); d.tell('scroll 0'); await wait(200); await d.anew(); d.tell('talk off'); await wait(300); await d.look()
}
await d.end(); end()
