// Every button does its one thing, wherever it is hit; the buttons stay where
// they are and never blink.
import { is, end, limit, wait } from '../lib/say.mjs'
import { open, player, shape } from './open.mjs'
limit(60)
const same = (what, got, want) => is(what, JSON.stringify(got) === JSON.stringify(want), got)
const CLEAR = 'rgba(0, 0, 0, 0)', shine = c => /^rgba\(141, 141, 141, 0\.1/.test(c)
const whole = { status: 'replaying', at: 41, total: 94, load: 'whole' }
const s = await open(player({ ...whole, isNewer: true }))
for (const [word, act] of Object.entries({ Save: 'save', 'Speed 1×': 'speed', 'New reply': 'newest' })) {
  const [x, y, w, h] = await s.at(word)
  await s.clear()
  const before = await s.back(word)
  await s.move(x, y); await wait(80)
  is(`${word}: quiet, and shines under the mouse`, before === CLEAR && shine(await s.back(word)), before + ' ' + (await s.back(word)))
  await s.click(x - w / 2 + 2, y - h / 2 + 2)
  same(`${word}: pressed at its corner`, await s.acts(), [{ word: act }])
}
// The same parts of the page through every redraw: a new one under the mouse blinks.
await s.give({ ...whole }); await wait(400)
const [sx, sy] = await s.at('Speed 1×')
await s.move(sx, sy)
await s.run(`window.kept=[...root().querySelectorAll('img')];window.lost=0;new MutationObserver(m=>m.forEach(x=>[...x.removedNodes].forEach(n=>{if(n.nodeName==='IMG'||n.querySelector?.('img'))lost++}))).observe(root(),{childList:true,subtree:true})`)
for (let i = 0; i < 20; i++) await s.give({ ...whole, at: 42 + i / 10, isNewer: i % 7 === 3, status: i % 5 === 4 ? 'paused' : 'replaying' })
same('no sign is loaded anew through 20 redraws', await s.run('kept.every(e=>e.isConnected)+" "+lost'), 'true 0')
is('the shine stays through them', shine(await s.back('Speed 1×')), await s.back('Speed 1×'))
// Nothing takes another button's place, whatever the state.
const places = () => s.run(`JSON.stringify(words().filter(e=>/^(Save|Speed|10 s|New reply|Size)/.test(e.textContent)).map(e=>{const r=e.parentElement.getBoundingClientRect();return e.textContent+' '+[r.x,r.y,r.width].map(Math.round)}))`)
const spots = new Set()
for (const now of [whole, { ...whole, isNewer: true }, { ...whole, isOther: true, status: 'done' }, { status: 'paused', load: 'waits' }, { status: 'paused', load: 'failed' }, { status: 'reading', load: 'none' }, { status: 'idle', at: 0, total: 0, load: 'none' }]) { await s.give(now); await wait(250); spots.add(await places()) }
is('the buttons stay in their places in every state', spots.size === 1, [...spots].join(' / '))

await s.give(whole); await wait(200); await s.clear()
const back = await s.part('back'), forward = await s.part('forward'), play = await s.part('play')
await s.click(back.x, back.y); await s.click(back.x, back.y); await s.click(forward.x, forward.y)
const to = (await s.acts()).map(a => a.to)
is('back, back, forward: ten seconds each', to.length === 3 && Math.abs(to[0] - to[1] - 10) < 0.6 && Math.abs(to[2] - to[1] - 10) < 0.6, to)
await s.clear()
for (let i = 0; i < 11; i++) await s.click(play.x, play.y)
same('eleven fast presses: none lost, taking turns', (await s.acts()).map(a => a.word), Array.from({ length: 11 }, (_, i) => (i % 2 ? 'resume' : 'pause')))

const pressed = async (what, now, want, more) => { await s.give(now, more); await wait(120); await s.clear(); await s.click(play.x, play.y); same(what, await s.acts(), [want]) }
const dots = () => s.run(`[...root().querySelectorAll('div')].filter(e=>{const r=e.getBoundingClientRect();return !e.children.length&&r.width>3.5&&r.width<6.2&&Math.abs(r.width-r.height)<.3&&getComputedStyle(e).backgroundColor!=='${CLEAR}'}).length`)
await pressed('at rest: start', { status: 'idle', at: 0, total: 0, load: 'none' }, { word: 'start' })
is('the loading dots are there at once', (await dots()) === 7, await dots())
await s.give({ status: 'reading', at: 3, total: 3, load: 'none' }); await wait(1100)
is('the time goes on by itself', /^0:0[45]/.test(await s.text()), await s.text())
await pressed('reading: pause', { status: 'reading', at: 3, total: 3, load: 'none' }, { word: 'pause' })
await pressed('paused: resume', { status: 'paused' }, { word: 'resume' })
await pressed('failed, at the end of what is there: once more', { status: 'paused', at: 61, load: 'failed' }, { word: 'retry' })
await s.clear(); await s.click(...await s.at('Try again')); same('"Try again"', await s.acts(), [{ word: 'retry' }])
await pressed('heard to its end: again', { ...whole, status: 'done', at: 94 }, { word: 'again' })
is('and from its start', /^0:0[01]/.test(await s.text()), await s.text())
await s.give({ status: 'paused', load: 'waits' }); await wait(80)
const mic = () => s.run(`[...root().querySelectorAll('img[alt^="Loading waits"]')].some(isSeen)`)
is('the microphone sign while the microphone is on', await mic())
await s.give({ status: 'paused', load: 'again' }); await wait(80)
is('and none while it is only near', !(await mic()) && (await dots()) === 7)
await s.give({ status: 'idle', at: 0, total: 0, load: 'none' }); await wait(80); await s.clear()
await s.click(...await s.at('Save')); await s.click(...await s.at('New reply')); await s.click(back.x, back.y)
const why = await s.acts()
is('grey ones say why, and do not shine', why.length === 3 && why.every(a => a.say) && (await s.back('Save')) === CLEAR, why)
await s.give({ status: 'idle', at: 0, total: 0, load: 'none' }, { isWriting: true }); await wait(80); await s.clear(); await s.click(play.x, play.y)
is('while Claude writes play says so', /still writing/.test((await s.acts())[0]?.say), await s.acts())
// Speed held and pulled, with the mouse far outside the player: it shows at once, and stays in its place.
await s.give({ ...whole, speed: 1 }); await wait(120); await s.clear()
const [vx, vy] = await s.at('Speed 1×'), speeds = async () => (await s.acts()).map(a => a.speed), box = await s.box()
await s.move(vx, vy); await s.press(vx, vy)
for (let i = 1; i <= 60; i++) await s.pull(vx, vy - i)
await wait(60)
is('Speed pulled up: faster, and the button says so', /Speed 1\.75×/.test(await s.text()), await s.text())
for (let i = 60; i >= -200; i -= 4) await s.pull(vx, vy - i)
await wait(60)
is('pulled down in one go: slower, to the slowest', /Speed 0\.75×/.test(await s.text()), await s.text())
await s.release(vx, vy + 200)
same('one step after the other, none twice', await speeds(), [1.25, 1.5, 1.75, 1.5, 1.25, 1, 0.75])
const there = await s.at('Speed 0.75×')
is('nothing moved', Math.abs(there[0] - vx) < 1 && Math.abs(there[1] - vy) < 1 && JSON.stringify(await s.box()) === JSON.stringify(box), [there, vx, vy])
await s.give({ ...whole, speed: 1 }); await wait(2200); await s.give({ ...whole, speed: 1.5 }); await wait(80)
is('and then it shows what is reported again', /Speed 1\.5×/.test(await s.text()), await s.text())
// The same sideways, over the buttons beside it and out of the player.
await s.clear()
const [hx, hy] = await s.at('Speed 1.5×')
await s.move(hx, hy); await s.press(hx, hy)
for (let i = 1; i <= 150; i += 3) await s.pull(hx - i, hy)
await wait(60)
is('Speed pulled to the left: slower', /Speed 0\.75×/.test(await s.text()), await s.text())
for (let i = -150; i <= 60; i += 3) await s.pull(hx + i, hy)
await s.release(hx + 60, hy)
same('and to the right: faster, and no other button hears of it', await s.acts(), [1.25, 1, 0.75, 1, 1.25, 1.5, 1.75, 2].map(speed => ({ speed })))
await s.give({ ...whole, speed: 2 }); await wait(80); await s.give({ ...whole, speed: 1.5 }); await wait(80)
// Up and back again, so nothing new is reported; the click after it must show.
const [ux, uy] = await s.at('Speed 1.5×')
await s.move(ux, uy); await s.press(ux, uy); await s.pull(ux, uy - 10); await s.pull(ux, uy + 10); await s.release(ux, uy + 10)
await s.click(ux, uy); await s.give({ ...whole, speed: 1.75 })
is('a click right after a pull shows its speed', /Speed 1\.75×/.test(await s.text()), await s.text())
// Speed says that it slides: a sign that stays where it is, and color that fills the button while it is held.
const sliding = word => s.run(`(()=>{const e=words().find(e=>e.textContent===${JSON.stringify(word)})?.parentElement;if(!e)return 'NO BUTTON';const b=e.getBoundingClientRect(),g=[...e.querySelectorAll('img')].filter(isSeen).map(i=>+(i.getBoundingClientRect().x-b.x).toFixed(1)),r=document.createRange();r.selectNodeContents(e.querySelector('span'));const t=r.getBoundingClientRect(),f=[...root().querySelectorAll('div')].filter(e=>getComputedStyle(e).backgroundColor==='rgba(217, 119, 87, 0.45)'&&e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return r.height>20?Math.round(100*r.width/b.width):-1});return JSON.stringify({signs:g,left:+(t.left-b.left).toFixed(1),right:+(b.right-t.right).toFixed(1),filled:f})})()`).then(all => { try { return JSON.parse(all) } catch { return { signs: [], filled: [], all } } })
const signs = []
for (const speed of [0.75, 1, 1.25, 1.5, 1.75, 2]) { await s.give({ ...whole, speed }); await wait(60); signs.push(await sliding(`Speed ${speed}×`)) }
is('one sign on Speed, in the same place at every speed', signs.every(one => one.signs.length === 1 && one.signs[0] === signs[0].signs[0]), signs)
is('and room on both sides of it all', signs.every(one => one.signs[0] >= 4 && one.right >= 4), signs)
await s.give({ ...whole, speed: 1 }); await wait(2100); await s.give({ ...whole, speed: 1 }); await wait(60)
// The same where there is only room for the number, and beside its neighbors in the smallest windows of each kind.
await s.run(`wrap.style.width='480px'`); await wait(400)
const narrow = []
for (const speed of [0.75, 1.25, 2]) { await s.give({ ...whole, speed }); await wait(60); narrow.push(await sliding(speed + '×')) }
is('in a narrow window too', narrow.every(one => one.signs.length === 1 && one.signs[0] >= 4 && one.right >= 4), narrow)
await s.run(`wrap.style.width='860px'`); await wait(400)
for (const width of [396, 403.2, 600, 604.8]) {
  const all = shape.shapeOf({ width, pos: 0, pull: 0, size: 0, isTelling: false, isMoreOpen: false, isWhole: true, isNewer: true, dots: 'none' }).spots.filter(one => one.key !== 'line').sort((a, b) => a.x - b.x)
  is(`no button over the next one at ${width}`, all.every((one, i) => !i || one.x >= all[i - 1].x + all[i - 1].w - 0.01), all.map(one => [one.key, one.x, one.w]))
}
await s.give({ ...whole, speed: 1 }); await wait(60)
const [fx, fy] = await s.at('Speed 1×'), fills = [(await sliding('Speed 1×')).filled]
await s.move(fx, fy); await s.press(fx, fy); await wait(300); fills.push((await sliding('Speed 1×')).filled)
await s.pull(fx + 10, fy); await s.pull(fx + 28, fy); await wait(300); fills.push((await sliding('Speed 1.5×')).filled)
await s.pull(fx + 200, fy); await wait(300); fills.push((await sliding('Speed 2×')).filled)
await s.pull(fx - 200, fy); await wait(300); fills.push((await sliding('Speed 0.75×')).filled)
await s.release(fx - 200, fy); await wait(100); fills.push((await sliding('Speed 0.75×')).filled)
const about = (got, want) => want === null ? !got.some(one => one > 0) : got.length === 1 && Math.abs(got[0] - want) <= 3
is('held it fills: a fifth at 1×, 60 % at 1.5×, whole at 2×, nothing at 0.75×; and none once let go', [null, 20, 60, 100, null, null].every((want, i) => about(fills[i], want)), fills)
// Keys belong to the message box.
await s.clear(); await s.run('box.focus()'); await s.key(' ', 'Space', 32, ' '); await s.key('a', 'KeyA', 65, 'a'); await s.key('ArrowLeft', 'ArrowLeft', 37); await wait(60)
is('keys go to the message, not to the player', (await s.run('box.textContent')).replace(/\u00a0/g, ' ') === ' a' && !(await s.acts()).length, await s.run('box.textContent'))
same('no faults', await s.faults(), '')
end()
