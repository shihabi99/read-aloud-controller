// Speed shows that it can be pulled: a sign, in the middle of the button with its
// number at every width and with larger letters, and color while it is held.
import { is, end, limit, wait } from '../lib/say.mjs'
import { open, player, shape } from './open.mjs'
limit(60)
const whole = { status: 'paused', at: 41, total: 94, load: 'whole' }
const sliding = (s, word) => s.run(`(()=>{const e=words().find(e=>e.textContent===${JSON.stringify(word)})?.parentElement;if(!e)return 'NO BUTTON';const b=e.getBoundingClientRect(),g=[...e.querySelectorAll('img')].filter(isSeen).map(i=>+(i.getBoundingClientRect().x-b.x).toFixed(1)),r=document.createRange();r.selectNodeContents(e.querySelector('span'));const t=r.getBoundingClientRect(),f=[...root().querySelectorAll('div')].filter(e=>getComputedStyle(e).backgroundColor==='rgba(217, 119, 87, 0.45)'&&e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return r.height>20?Math.round(100*r.width/b.width):-1});return JSON.stringify({signs:g,left:+(t.left-b.left).toFixed(1),right:+(b.right-t.right).toFixed(1),filled:f})})()`).then(all => { try { return JSON.parse(all) } catch { return { signs: [], filled: [], all } } })
// The letters are not equally wide on every computer: once as the app has them here, once a tenth larger.
for (const [where, width, size, name] of [['wide', 860, 'large', 'Speed '], ['narrow', 480, 'large', ''], ['under More', 860, 'minimum', 'Speed '], ['under More, narrow', 400, 'minimum', '']]) {
  const s = await open(player({ ...whole }, { size }), { width })
  if (size === 'minimum') { const m = await s.part('more', 2); await s.click(m.x, m.y); await wait(200) }
  for (const letters of ['', ', larger letters']) {
    if (letters) await s.run(`document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'[data-client-key] span{font-size:15.4px!important}'}))&&0`)
    const signs = []
    for (const speed of [0.75, 1, 1.25, 1.5, 1.75, 2]) { await s.give({ ...whole, speed }, { size }); signs.push(await sliding(s, `${name}${speed}×`)) }
    is(`${where}${letters}: a sign, in the middle with its number, none of it cut off`, signs.every(one => one.signs.length === 1 && one.right >= 2 && Math.abs(one.signs[0] - one.right) <= 1.5), signs)
  }
  await s.close()
}
// In the smallest windows of each kind.
for (const width of [400, 403.2, 622, 630]) {
  const all = shape.shapeOf({ width, pos: 0, pull: 0, size: 0, isTelling: false, isMoreOpen: false, isWhole: true, isNewer: true, dots: 'none' }).spots.filter(one => one.key !== 'line' && one.key !== 'reload').sort((a, b) => a.x - b.x)
  is(`no button over the next one at ${width}`, all.every((one, i) => all.slice(0, i).every(b => one.x >= b.x + b.w - 0.01 || one.y >= b.y + b.h - 0.01 || b.y >= one.y + one.h - 0.01)), all.map(one => [one.key, one.x, one.w]))
}
const s = await open(player({ ...whole }))
const [fx, fy] = await s.at('Speed 1×'), fills = [(await sliding(s, 'Speed 1×')).filled]
await s.move(fx, fy); await s.press(fx, fy); await wait(300); fills.push((await sliding(s, 'Speed 1×')).filled)
await s.pull(fx + 10, fy); await s.pull(fx + 28, fy); await wait(300); fills.push((await sliding(s, 'Speed 1.5×')).filled)
await s.pull(fx + 200, fy); await wait(300); fills.push((await sliding(s, 'Speed 2×')).filled)
await s.pull(fx - 200, fy); await wait(300); fills.push((await sliding(s, 'Speed 0.75×')).filled)
await s.release(fx - 200, fy); await wait(100); fills.push((await sliding(s, 'Speed 0.75×')).filled)
const about = (got, want) => want === null ? !got.some(one => one > 0) : got.length === 1 && Math.abs(got[0] - want) <= 3
is('held it fills: a fifth at 1×, 60 % at 1.5×, whole at 2×, nothing at 0.75×; and none once let go', [null, 20, 60, 100, null, null].every((want, i) => about(fills[i], want)), fills)
is('no faults', (await s.faults()) === '', await s.faults())
end()
