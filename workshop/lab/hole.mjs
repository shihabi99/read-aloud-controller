// Paused with the app's own button and let go on: how much of the voice is missing.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(45)
const d = await open(['msg_Z', 'msg_A'], { slowly: 250 }), { now } = d
for (const [title, resume] of [["the app's own button pauses and resumes", async () => d.tell('click msg_A')], ["the app's own button pauses, the player resumes", () => d.press()]]) {
  d.title(title)
  await d.press(); await d.heard(1.2); d.tell('click msg_A'); await d.until(() => now.state === 'paused'); await wait(600)
  const kept = now.total; await resume()
  is('read on, the same reply', await d.heard(kept + 1) && now.state === 'reading' && await d.from() === 'msg_A', now.words)
  const lack = await d.missing(); is('under half a second is missing', Math.abs(lack) < 0.6, lack.toFixed(2))
  await d.anew()
}
await d.end(); end()
