// The row of the reply leaves the page (scrolled away, or another conversation is
// opened) and comes back: nothing that is loaded is lost, and the rest is loaded.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(65)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const home = async () => { d.tell('page msg_Z msg_A'); await d.anew() }
d.title("paused with the app's own button, away for a while, and back")
await d.click('msg_A'); await d.heard(1.8); await d.click('msg_A'); is('paused', await d.until(() => now.state === 'paused'), now.words)
await wait(300); await d.look(); let t = now.total
d.tell('page msg_P msg_Q'); await wait(500); await d.later(5); await d.look()
d.tell('page msg_Z msg_A'); await wait(500); await d.look(); is('back: still paused, its sound is there', now.state === 'paused' && now.total >= t - 0.3, now.words)
await d.act('press'); await d.look(); is('nothing loaded is lost as it goes on', now.total >= t - 0.3, t + ' -> ' + now.words)
is('it goes on', await d.heard(t + 0.6) && now.state === 'reading', now.words); await d.whole('and is one with what was there')
d.tell('end'); is('and is whole at its end', await d.until(() => now.state === 'done' && now.load === '3'), now.words)
d.title('and Play is pressed while it is away: it says why, and starts no reply of what is there')
await home(); await d.click('msg_A'); await d.heard(1.5); await d.click('msg_A'); await d.until(() => now.state === 'paused'); await wait(300); await d.look(); t = now.total
for (const other of [false, true]) {
  if (other) d.tell('open two')
  d.tell('page msg_P msg_Q'); await wait(700); await d.look(); is('it stays paused there', now.state === 'paused' && now.load === '6', now.words)
  // Also where the app's voice is long gone.
  for (const s of [0, 6]) { if (s) await d.later(s); const n = d.page.said.length; await d.press(); is('Play says why', now.words.endsWith(other ? ' elsewhere' : ' far'), now.words); is('and starts nothing', !d.clicks(n).length, d.clicks(n)); await d.look() }
  d.tell('open one'); d.tell('page msg_Z msg_A'); await wait(700); await d.look(); is('back: paused, all there', now.state === 'paused' && now.load === '6' && Math.abs(now.total - t) < 0.1, now.words)
}
await d.press(); is('and goes on from there', await d.heard(t + 0.6) && now.state === 'reading', now.words); await d.whole('with nothing missing')
d.title('the same while the microphone holds it')
await home(); await d.press(); await d.heard(1.6); t = now.total
await d.mouse(true, true); await wait(150); await d.mouse(true, false); d.tell('mic busy'); is('held for the microphone', await d.until(() => now.state === 'paused' && now.load === '2'), now.words)
d.tell('page msg_P msg_Q'); await wait(900); await d.look(); await d.mouse(false, false); d.tell('mic free'); await wait(1800); await d.look()
d.tell('page msg_Z msg_A'); await wait(600); await d.look(); is('back: still paused, nothing lost', now.state === 'paused' && now.total >= t, t + ' -> ' + now.words)
await d.act('press'); await d.look(); is('nor as it goes on', now.total >= t, t + ' -> ' + now.words); is('and the rest is loaded', await d.heard(t + 1.2) && /^re(ading|playing)$/.test(now.state), t + ' -> ' + now.words)
d.tell('end'); is('and is whole at its end', await d.until(() => now.load === '3'), now.words)
d.title('its row goes in the middle of a look')
// A button that is gone says so in a browser; the stand-in's does not, so it is told.
await home()
await d.lab(`$script:realWalker = $walker; $script:isDead = $false; $script:walker = New-Object psobject; foreach ($n in 'GetParent', 'GetPreviousSibling', 'GetLastChild') { $walker | Add-Member ScriptMethod $n ([scriptblock]::Create('if ($script:isDead) { throw "Element not available" }; return $script:realWalker.' + $n + '($args[0])')) }`)
await d.click('msg_A'); await d.heard(1.6); t = now.total
await d.lab('$script:isDead = $true'); await d.look(); await wait(50); await d.lab('$script:isDead = $false')
is('it keeps its name and its sound', await d.from() === 'msg_A' && now.total >= t, t + ' -> ' + now.words + ' ' + await d.from())
await wait(900); await d.look(); is('the row is back: the same reply', await d.from() === 'msg_A', await d.from()); await d.whole('nothing was lost')
await d.end(); end()
