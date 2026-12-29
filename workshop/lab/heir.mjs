// One helper does the work for the players of all conversations. That one is closed,
// killed, or hangs: another takes over at once, and the app is heard again. And what
// is done in one conversation does not reach into another.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(70)
const one = await open(['msg_Z', 'msg_A'], { name: '1: ' })
const [two, three] = await Promise.all([open([], { page: one.page, name: '2: ' }), open([], { page: one.page, name: '3: ' })])
const works = async (what, p) => {
  await p.look(); if (p.now.state !== 'reading') await p.act('new')
  is(what + ': the next one does the work', await p.heard(0.8) && p.now.state === 'reading' && await p.volume() === 1, p.now.words)
}
one.title('the shortcut goes to the player last used, of those that want it')
const key = () => one.lab("[Console]::Out.WriteLine('!key')"), keys = () => [one, two, three].map(p => p.now.keys ?? 0).join()
for (const p of [one, two, three]) p.helper.stdin.write('keys on\n')
await wait(200); await two.press(); await one.heard(0.8); await key(); await wait(100); is('the one last used', keys() === '0,1,0', keys())
for (const word of ['!back', '!forward']) await one.lab(`[Console]::Out.WriteLine('${word}')`)
await wait(100); const jumps = [one, two, three].map(p => (p.now.jumps ?? []).join('+')).join(); is('back and forward go to that one alone', jumps === ',!back+!forward,', jumps)
two.helper.stdin.write('keys off\n'); await wait(100); await one.look(); await key(); await wait(100); is('not a hidden one', keys().split(',')[1] === '1' && /[1]/.test(keys().replace(/,1,/, ',')), keys())
one.title('/clear in another conversation, and in its own')
three.helper.stdin.write('forget\n'); await wait(150); await one.look(); is('what is read in one is left alone', one.now.state === 'reading' && one.now.total > 0.7, one.now.words)
two.helper.stdin.write('forget\n'); await wait(150); await one.look(); is('in its own it goes', one.now.total < 0.6, one.now.words)
one.title('a turn ends in a conversation that is not in view')
await one.anew(); await one.act('new'); await one.heard(0.8); one.tell('page msg_P msg_Q'); await one.look(); await wait(300); await one.later(6); await one.look()
three.helper.stdin.write('turn\n'); await wait(100); await one.look(); is('no old reply is taken for a new one', one.now.other !== 'new', one.now.words)
one.tell('page msg_Z msg_A'); await one.anew()
one.title('closed while the app is turned down')
await two.act('new'); await two.heard(0.8); await two.act('pause'); is('(turned down)', await two.volume() < 0.01)
const left = performance.now(); one.helper.stdin.end(); await one.end(); const gone = performance.now() - left; is('its helper is gone at once', gone < 1500, gone)
await works('closed', two)
one.title('killed while the app is turned down')
const [work, rest] = (await two.lab('$PID')) === String(two.helper.pid) ? [two, three] : [three, two]
await rest.act('pause'); is('(turned down)', await rest.volume() < 0.01)
work.helper.kill('SIGKILL'); await works('killed', rest)
rest.title('hangs')
const four = await open([], { page: one.page, name: '4: ' })
is('(a new conversation joins)', four.now.state === 'reading' && await four.lab('$PID') === String(rest.helper.pid), four.now.words)
rest.helper.stdin.write('lab Start-Sleep 60\n'); await wait(200); await works('hangs', four)
await four.end(); end()
