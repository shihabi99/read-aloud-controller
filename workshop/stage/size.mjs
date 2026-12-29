// The three sizes: by click and by pulling, the name of the size to be read all
// the while, the lower edge at rest, and a hand that is lost to another window.
import { is, end, limit, wait } from '../lib/say.mjs'
import { open, player, shape } from './open.mjs'
limit(60)
const now = { status: 'paused', at: 24, total: 94, load: 'more' }, [LARGE, SMALL, MINIMUM] = shape.HEIGHTS
const same = (what, got, want) => is(what, JSON.stringify(got) === JSON.stringify(want), got)
const s = await open(player(now))
const bottom = async () => { const [, y, , h] = await s.box(); return +(y + h).toFixed(1) }
const settle = async want => { for (let i = 0; i < 40 && (await s.high()) !== want; i++) await wait(40); return s.high() }
// "NO NAME", or the name, with OUTSIDE where a part of it cannot be read.
const name = () => s.run(`(()=>{const e=words().find(e=>/^(Large|Small|Minimum)$/.test(e.textContent));if(!e)return 'NO NAME';const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect(),b=e.parentElement.parentElement.getBoundingClientRect(),B=root().getBoundingClientRect();return e.textContent+(r.width>10&&r.left>=b.left-.5&&r.right<=b.right+.5&&r.top>=B.top-.6&&r.bottom<=B.bottom+.6?'':' OUTSIDE')})()`)
const low = await bottom()
same('large', await s.high(), LARGE)
const [x, y] = await s.at('Size')
await s.click(x, y); await wait(60)
same('a click tells the new size', await name(), 'Small')
same('and takes it', [await settle(SMALL), await s.acts()], [SMALL, [{ size: 'small' }]])
for (let i = 0; i < 40 && (await name()) !== 'NO NAME'; i++) await wait(50)
same('the name goes again', await name(), 'NO NAME')
await s.clear()

const [px, py] = await s.at('Size')
await s.move(px, py); await s.press(px, py); await wait(80)
same('held: the name', await name(), 'Small')
await s.run('window.hs=[];new ResizeObserver(()=>hs.push(+root().getBoundingClientRect().height.toFixed(2))).observe(root())')
const names = new Set()
for (let i = 1; i <= 46; i++) { await s.pull(px, py + i); await wait(12); if (i % 6 === 0) names.add(await name()) }
const went = JSON.parse(await s.run('JSON.stringify(hs)'))
is('pulled down: it follows, never the other way', went.length > 5 && went.every((h, i) => !i || h <= went[i - 1] + 0.6), went)
is('the name can be read all along', [...names].every(n => /^(Small|Minimum)$/.test(n)) && names.has('Minimum'), [...names])
same('past the point: minimum', [await settle(MINIMUM), await s.acts()], [MINIMUM, [{ size: 'minimum' }]])
await s.release(px, py + 46)
same('the lower edge never moved', await bottom(), low)
await s.clear()

const [mx, my] = await s.at('Size')
await s.move(mx, my); await s.press(mx, my)
for (let i = 1; i <= 30; i++) { await s.pull(mx, my - i); await wait(8) }
const up = await s.high()
await s.release(mx, my - 30)
// Held halfway the picture stays as it is: no word is cut off there.
await settle(MINIMUM); await s.press(mx, my)
const cuts = []
for (const far of [20, 26, 32, 36, 40, 43]) { await s.pull(mx, my - far); await wait(350); const cut = await s.run(`words().filter(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect().right>e.closest('div').getBoundingClientRect().right+.8}).map(e=>e.textContent).join()`); if (cut) cuts.push(far + ': ' + cut) }
is('held halfway from Minimum: no word cut off', !cuts.length, cuts)
await s.pull(mx, my); await s.release(mx, my)
is('pulled a little and let go: back again', up > MINIMUM && (await settle(MINIMUM)) === MINIMUM && !(await s.acts()).length, up)
await s.press(mx, my); await s.pull(mx, my - 50); await s.pull(mx, my - 100); await s.release(mx, my - 100)
same('a far pull goes over two sizes', await settle(LARGE), LARGE)

for (const want of [SMALL, MINIMUM]) { await s.click(...(await s.at('Size')).slice(0, 2)); await settle(want) }
for (let i = 0; i < 40 && (await name()) !== 'NO NAME'; i++) await wait(50)
await s.clear()
await s.click(...(await s.at('More')).slice(0, 2)); await wait(150)
is('More opens a row above', (await s.high()) > MINIMUM && (await s.text()).includes('Forward 10 s'), await s.text())
await s.click(...(await s.at('Back 10 s')).slice(0, 2))
is('and its buttons work', (await s.acts())[0]?.to < 24, await s.acts())
await s.click(...(await s.at('Less')).slice(0, 2)); await s.click(...(await s.at('Size')).slice(0, 2)); await settle(LARGE)
await s.click(...(await s.at('Size')).slice(0, 2)); await settle(SMALL)

// The hand is lost: no "up" comes. In one case the window goes, in the other the mouse is taken.
await s.run(`window.pid=0;document.addEventListener('pointerdown',e=>pid=e.pointerId,true);document.addEventListener('pointerup',e=>{if(window.eat)e.stopImmediatePropagation()},true)`)
for (const how of ['the window goes', 'the mouse is taken']) {
  for (let i = 0; i < 40 && (await name()) !== 'NO NAME'; i++) await wait(50)
  const [hx, hy] = await s.at('Size')
  await s.move(hx, hy); await s.press(hx, hy); await s.pull(hx, hy + 12); await wait(100)
  const held = await name()
  if (how === 'the window goes') await s.run(`document.hasFocus=()=>false;window.dispatchEvent(new Event('blur'));document.dispatchEvent(new Event('visibilitychange'))`)
  else { await s.run(`[...document.querySelectorAll('*')].forEach(e=>{try{if(e.hasPointerCapture(pid))e.releasePointerCapture(pid)}catch{}})`); await s.pull(hx - 300, hy + 200) }
  let after = ''
  for (let i = 0; i < 30 && (after = await name()) !== 'NO NAME'; i++) await wait(50)
  is(`${how} while Size is held: it lets go`, held !== 'NO NAME' && after === 'NO NAME', [held, after])
  await s.run('eat=true'); await s.release(hx - 300, hy + 200); await s.run('eat=false;delete document.hasFocus;window.dispatchEvent(new Event("focus"))'); await wait(150)
  await s.clear(); await s.click(...(await s.at('Speed 1×')).slice(0, 2))
  same('and the next press works', await s.acts(), [{ word: 'speed' }])
}

// The window made narrow and wide again.
const glide = async (width, want) => { await s.run(`hs.length=0;wrap.style.width='${width}px'`); return [await settle(want), JSON.parse(await s.run('JSON.stringify(hs)'))] }
const [narrow, down] = await glide(360, MINIMUM), [wide, back] = await glide(860, SMALL)
is('a narrow window: minimum, and back in a wide one, one way each', narrow === MINIMUM && wide === SMALL && down.every((h, i) => !i || h <= down[i - 1] + 0.6) && back.every((h, i) => !i || h >= back[i - 1] - 0.6), [narrow, wide])
// "More" left open there: in a wider window it is shut, no word is cut off, and it stays shut.
await s.give({ ...now, speed: 1.25 }); await glide(400, MINIMUM)
const more = await s.part('more', 2)
await s.click(more.x, more.y); await wait(200)
const open400 = await s.high()
await glide(580, SMALL)
const cut = await s.run(`words().filter(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect().right>e.parentElement.getBoundingClientRect().right+.8}).map(e=>e.textContent).join()`)
is('"More" open as the window gets wide: no word cut off', open400 > MINIMUM && !cut, [open400, cut])
await glide(400, MINIMUM); await wait(200)
same('and narrow again it is shut', await s.high(), MINIMUM)
same('no faults', await s.faults(), '')
end()
