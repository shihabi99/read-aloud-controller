// The line: the time above it (it may reach into the edge the app leaves above the player), a jump by click and by pulling, at each size.
import { is, end, limit, near, wait } from '../lib/say.mjs'
import { open, player, shape } from './open.mjs'
limit(40)
const now = { status: 'paused', at: 24, total: 94, load: 'whole' }
const seconds = t => { const [m, s] = t.split(':').map(Number); return m * 60 + s }
const TIP = `(()=>{const e=words().find(e=>getComputedStyle(e).fontSize==='12px');if(!e)return 'null';const p=e.parentElement,r=p.getBoundingClientRect(),B=root().getBoundingClientRect(),c=getComputedStyle(e);const hit=words().filter(o=>o!==e).some(o=>{const q=o.getBoundingClientRect();return q.left<r.right&&r.left<q.right&&q.top+4<r.bottom&&r.top<q.bottom-4});return JSON.stringify({text:e.textContent,x:r.x+r.width/2,isIn:r.left>=B.left-.6&&r.right<=B.right+.6&&r.top>=B.top-1.1,hit,color:c.color,back:getComputedStyle(p).backgroundColor})})()`
for (const [no, size] of shape.SIZES.entries()) {
  const s = await open(player(now, { size })), line = await s.part('line', no), tip = async () => JSON.parse(await s.run(TIP))
  for (const share of [0.01, 0.5, 0.99]) {
    const x = line.left + share * line.w
    await s.move(x, line.y); await wait(120)
    const t = await tip()
    is(`${size}: the time above the line at ${share}`, t && t.isIn && !t.hit && Math.abs(seconds(t.text) - share * 94) < 1.6, t)
    if (share === 0.5) is(`${size}: right over the mouse, white on deep orange`, Math.abs(t.x - x) < 2 && t.color === 'rgb(255, 255, 255)' && t.back === 'rgb(184, 86, 54)', t)
  }
  if (no === 0) {
    const mid = line.left + line.w / 2
    await s.move(mid, line.y); await s.press(mid, line.y)
    for (let i = 1; i <= 10; i++) await s.pull(mid + i * 20, line.y - i * 8)
    await wait(120)
    const [left, above] = (await s.text()).split('|')
    is('pulled: no jump yet, the left time shows where it would go', !(await s.acts()).length && left === (await tip()).text, [left, above])
    await s.release(mid + 200, line.y - 80); await wait(80)
    const acts = await s.acts()
    near('it jumps on letting go', acts.length === 1 ? acts[0].to : -1, (0.5 + 200 / line.w) * 94, 0.5)
    near('and stays there', seconds((await s.text()).split('|')[0]), acts[0]?.to ?? 0, 1.2)
    is('no words get marked', (await s.run('String(getSelection())')) === '')
    await s.clear(); await s.click(line.left + 1, line.y)
    is('a click at the very start', (await s.acts())[0]?.to < 0.6, await s.acts())
    await s.move(mid, line.y + 200); await wait(120)
    is('the time above goes with the mouse', (await tip()) === null)
  }
  is(`${size}: no faults`, (await s.faults()) === '', await s.faults())
  await s.close()
}
end()
