// Every button does its one thing, wherever it is hit; the buttons stay where
// they are and never blink.
import { is, end, limit, wait } from '../lib/say.mjs'
import { open, player } from './open.mjs'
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
// Keys belong to the message box.
await s.clear(); await s.run('box.focus()'); await s.key(' ', 'Space', 32, ' '); await s.key('a', 'KeyA', 65, 'a'); await s.key('ArrowLeft', 'ArrowLeft', 37); await wait(60)
is('keys go to the message, not to the player', (await s.run('box.textContent')).replace(/\u00a0/g, ' ') === ' a' && !(await s.acts()).length, await s.run('box.textContent'))
same('no faults', await s.faults(), '')
end()
