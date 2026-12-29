// How it looks at every width, size and state: nothing cut off, over another or
// outside; low, in the middle, with round ends; and still where nothing goes on.
import { is, end, limit, note, wait } from '../lib/say.mjs'
import { open, player, shape } from './open.mjs'
limit(60)
const LOOK = `window.look=()=>{const c=root(),B=c.getBoundingClientRect(),out=[],boxes=[];
  const isOut=r=>r.left<B.left-.6||r.right>B.right+.6||r.bottom>B.bottom+.6||r.top<B.top-.6;
  for(const e of words()){const p=e.parentElement,r=p.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(e);const w=g.getBoundingClientRect();if(w.right>r.right+.8||w.left<r.left-.8)out.push('cut off: '+e.textContent);if(isOut(r))out.push('outside: '+e.textContent);boxes.push([e.textContent,r,p])}
  for(const e of c.querySelectorAll('img')){const r=e.getBoundingClientRect();if(r.width&&e.alt)boxes.push([e.alt,r,e])}
  const over=(p,q)=>p.left<q.right-.8&&q.left<p.right-.8&&p.top<q.bottom-.8&&q.top<p.bottom-.8;
  boxes.forEach(([a,p],i)=>boxes.slice(0,i).forEach(([b,q])=>{if(over(p,q))out.push(a+' over '+b)}));
  for(const e of c.querySelectorAll('div')){if(e.children.length||e.textContent)continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')continue;if(isOut(r))out.push('a pill outside');for(const [a,q,own] of boxes)if(!own.contains(e)&&over(r,q))out.push('a pill over '+a)}
  return JSON.stringify([...new Set(out)])}`
const states = { long: { status: 'replaying', at: 754, total: 754, load: 'whole', isNewer: true, isAway: true, speed: 1.25 }, live: { status: 'reading', at: 61, total: 61, load: 'none', isAway: true }, failed: { status: 'paused', at: 700, total: 754, load: 'failed', speed: 1.75 }, mic: { status: 'paused', load: 'waits' }, rest: { status: 'idle', at: 0, total: 0, load: 'none' }, again: { status: 'paused', at: 700, total: 754, load: 'again', speed: 1.25 } }
// Where the parts are, reckoned at every width: none over another, and all buttons but "New"
// in Minimum where they were before "Go to reply" came (0.24.15).
{
  const WERE = { 210: { more: 136, size: 176 }, 336: { more: 262, size: 302 }, 411.6: { reload: 383.6, back: 111.8, play: 189.8, forward: 239.8, new: 315.6, size: 377.6 }, 630: { reload: 546, save: 0, speed: 76, back: 206, play: 299, forward: 358, new: 452, size: 560 } }
  for (const [width, were] of Object.entries(WERE)) {
    const all = shape.shapeOf({ width: +width, pos: width < 400 ? 2 : 0, pull: 0, size: width < 400 ? 2 : 0, isTelling: false, isMoreOpen: false, isWhole: true, isNewer: false, dots: 'none' }).spots
    const moved = Object.entries(were).filter(([key, x]) => Math.abs((all.find(one => one.key === key)?.x ?? -99) - x) > 0.01)
    is(`at ${width} the other buttons stand where they stood`, !moved.length, moved.map(([key]) => key + ' ' + all.find(one => one.key === key)?.x).join())
  }
  const bad = new Set(), over = (p, q) => p.x < q.x + q.w - 0.8 && q.x < p.x + p.w - 0.8 && p.y < q.y + q.h - 0.8 && q.y < p.y + p.h - 0.8
  for (let width = 210; width <= 1200; width += shape.CELL) for (const size of [0, 1, 2]) for (const isNewer of [false, true]) for (const dots of ['none', 'moving', 'waits', 'failed']) {
    const at = shape.goalOf(size, 0, shape.thinOf(width)), all = shape.shapeOf({ width, pos: at, pull: 0, size, isTelling: false, isMoreOpen: false, isWhole: dots === 'none', isNewer, dots })
    const parts = [...all.spots, { key: 'line', ...all.line }, all.clock.w && { key: 'clock', ...all.clock }, all.time && { key: 'time', ...all.time }, dots !== 'failed' && all.dots.w && { key: 'dots', ...all.dots }].filter(Boolean)
    if (!all.spots.some(one => one.key === 'go')) bad.add('no "Go to reply" at ' + Math.round(width))
    // Narrower there is no room for it beside a new reply in Minimum.
    if (dots === 'failed' && (width >= 297 || !isNewer) && !all.spots.some(one => one.key === 'retry')) bad.add(`no "Try again" at ${Math.round(width)}, size ${size}${isNewer ? ', new' : ''}`)
    // The round end of the line is 7 to each side.
    if (dots === 'none' && all.line.x + all.line.w + 7 > all.spots.find(one => one.key === 'go').x - 3) bad.add(`the end of the line on "Go to reply" at ${Math.round(width)}, size ${size}`)
    parts.forEach((p, i) => { if (p.x < -0.1 || p.x + p.w > width + 0.1) bad.add(p.key + ' outside at ' + Math.round(width)); parts.slice(0, i).forEach(q => { if (over(p, q)) bad.add(`${p.key} over ${q.key} at ${Math.round(width)}, size ${size}, ${dots}${isNewer ? ', new' : ''}`) }) })
  }
  is('at every width, size and state: no part over another or outside', !bad.size, [...bad].slice(0, 8).join(' / '))
}
const MOTION = 'window.drawn=0;window.eye??=new MutationObserver(m=>{drawn+=m.length});eye.observe(root(),{subtree:true,childList:true,attributes:true,characterData:true})'
for (const [no, size] of shape.SIZES.entries()) {
  const s = await open(player({}, { size }), { calm: true, dark: no !== 1 })
  await s.run(LOOK)
  // The band takes 24 of each width; words go below 600, large below 396. All in the page: two pictures of the screen for each.
  const all = [1200, 860, 656, 646, 626, 622, 500, 422, 418, 340, 270, 240].flatMap(width => Object.entries(states).map(([name, now], i) => ({ width, name, props: player({ ...now, report: width * 10 + i }, { size }) })))
  const bad = JSON.parse(await s.run(`(async()=>{const next=n=>new Promise(r=>requestAnimationFrame(()=>n>1?next(n-1).then(r):r())),bad=[];for(const one of ${JSON.stringify(all)}){wrap.style.width=one.width+'px';give(one.props);await next(2);let out=JSON.parse(look());for(let i=0;out.length&&i<5;i++){await next(3);out=JSON.parse(look())}if(out.length)bad.push(one.width+' '+one.name+': '+out.join('; '))}return JSON.stringify(bad)})()`))
  is(`${size}: ${all.length} layouts, nothing cut off, over another or outside`, !bad.length, bad.slice(0, 6).join(' / '))
  // The row under "More", at each width.
  if (no === 2) {
    const cut = []
    for (const width of [1200, 860, 560, 550, 546, 500, 440, 340, 310, 300, 270, 262, 255, 240]) {
      await s.run(`wrap.style.width='${width}px'`); await s.give(states.long, { size }); await wait(80)
      const inner = Math.floor((await s.box())[2] / shape.CELL + 0.01) * shape.CELL
      const b = await s.box(), more = shape.shapeOf({ width: inner, pos: 2, pull: 0, size: 2, isTelling: false, isMoreOpen: cut.isOpen === true, isWhole: true, isNewer: true, dots: 'none' }).spots.find(one => one.key === 'more')
      if (!cut.isOpen) { await s.click(b[0] + more.x + more.w / 2, b[1] + more.y + more.h / 2); cut.isOpen = true; await wait(250) }
      const out = JSON.parse(await s.run('look()')), all = await s.run(`[...root().querySelectorAll('img')].filter(isSeen).length`)
      if (out.length || all < 7) cut.push(width + ': ' + out.join('; ') + ' ' + all)
    }
    is('under More: nothing cut off, over another or outside', !cut.length, cut.join(' / '))
    await s.click(...await s.at('10 s').then(() => s.part('more', 2, { isMoreOpen: true })).then(p => [p.x, p.y])); await wait(150)
  }
  await s.run(`wrap.style.width='860px'`)
  for (const now of [{ load: 'more' }, { load: 'whole' }]) {
    await s.give(now, { size }); await wait(150)
    // The 8 below are the app's own, down to the message box.
    const [above, high, below, scrolls] = JSON.parse(await s.run(`(()=>{const b=band.getBoundingClientRect(),r=root().getBoundingClientRect();return JSON.stringify([r.y-b.y,r.height,b.bottom-r.bottom,site.scrollHeight-site.clientHeight].map(Math.round))})()`))
    is(`${size}, ${now.load === 'whole' ? 'loaded' : 'loading'}: low, no empty space around it, no scrolling`, high === shape.HEIGHTS[no] && above >= 0 && above <= 4 && below >= 0 && below <= 8 && scrolls <= 0, `above ${above}, high ${high}, below ${below}, scrolls ${scrolls}`)
  }
  // Round ends: the long pills of the line, and none of them longer than the line.
  await s.give({ load: 'more' }, { size }); await wait(80)
  const ends = JSON.parse(await s.run(`JSON.stringify([...root().querySelectorAll('div')].filter(e=>{const r=e.getBoundingClientRect();return !e.children.length&&r.width>60&&r.height>3&&r.height<10&&getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'}).map(e=>[e.getBoundingClientRect().height,parseFloat(getComputedStyle(e).borderTopLeftRadius)]))`))
  is(`${size}: the line has round ends`, ends.length >= 2 && ends.every(([h, r]) => r >= h / 2 - 0.3), ends)
  if (no === 0) {
    for (const width of [860, 640, 560, 440]) {
      await s.run(`wrap.style.width='${width}px'`); await wait(120)
      const off = await s.run(`(()=>{const B=root().getBoundingClientRect(),e=[...root().querySelectorAll('div')].map(e=>e.getBoundingClientRect()).filter(r=>Math.abs(r.width-32)<.3&&Math.abs(r.height-32)<.3)[0];return e?Math.round(e.x+e.width/2-B.x-B.width/2):999})()`)
      is(`the round button in the middle at ${width}`, Math.abs(off) <= 6, off)
    }
    await s.run(`wrap.style.width='860px'`)
    // Loaded: a picture of the sound in place of the plain line, and no dots.
    const thin = () => s.run(`[...root().querySelectorAll('div')].filter(e=>{const r=e.getBoundingClientRect();return !e.children.length&&Math.abs(r.width-3)<.2&&r.height>=2.5}).length`)
    const loading = await thin()
    await s.give({ load: 'whole' }); await wait(150)
    is('loaded is seen at a glance: the picture of the sound', loading === 0 && (await thin()) > 60, [loading, await thin()])
    // Does this look notice something wrong at all?
    await s.run(`(()=>{const e=words().find(e=>e.textContent==='Save').parentElement;e.style.left='90px'})()`)
    is('(this test notices a button moved over another)', JSON.parse(await s.run('look()')).length > 0)
  }
  is(`${size}: no faults`, (await s.faults()) === '', await s.faults())
  await s.close()
}
// The dots move on through redraws, by the clock; at rest nothing is drawn at all.
const s = await open(player({ load: 'more' }))
const DOTS = `[...root().querySelectorAll('div')].filter(e=>{const r=e.getBoundingClientRect();return !e.children.length&&r.width>3.5&&r.width<6.2&&Math.abs(r.width-r.height)<.3}).map(e=>getComputedStyle(e).backgroundColor).join()`
const seen = new Set()
for (let i = 0; i < 10; i++) { await s.give({ load: 'more', total: 61 + i / 5 }); seen.add(await s.run(DOTS)); await wait(70) }
is('the loading dots move, also while it is drawn anew', seen.size >= 8, seen.size + ' of 10 looks differ')
await s.give({ status: 'paused', load: 'whole' }); await wait(500); await s.run(MOTION); await wait(1500)
is('paused and loaded: nothing is drawn', (await s.run('drawn')) === 0, String(await s.run('drawn')))
await s.give({ status: 'replaying', load: 'whole' }); await wait(200); await s.run(MOTION); await wait(1500)
const drawn = await s.run('drawn')
is('playing: something moves', drawn > 5, String(drawn))
note('changes to the page in 1.5 s of playing:', drawn)
is('no faults', (await s.faults()) === '', await s.faults())
end()
