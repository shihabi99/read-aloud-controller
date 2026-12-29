// The stage: Edge without a window draws the mod's player with the app's own
// drawing code and styles; a real mouse and a real keyboard work on it.
import http from 'node:http'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'
import { edge, typescript } from '../lib/find.mjs'; import { keep, MOD, ROOM, wait } from '../lib/say.mjs'; import { APP, DRAWING, RUNTIME } from './keep.mjs'
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', json: 'application/json', svg: 'image/svg+xml' }
const ts = createRequire(import.meta.url)(process.env.READ_ALOUD_TS ?? typescript())
const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: 99, module: 99, jsx: 2, jsxFactory: 'h', jsxFragmentFactory: 'Fragment' } }).outputText
/** The player's own measures: no test has a place of a button in it. */
export const shape = await import('data:text/javascript;base64,' + Buffer.from(compile(`${MOD}/hooks/shape.ts`)).toString('base64'))

const styles = [...fs.readFileSync(APP + '/index.html', 'utf8').matchAll(/href="([^"]+\.css)"/g)].map(m => m[1])
const drawing = fs.readFileSync(APP + DRAWING.file, 'utf8').replaceAll(DRAWING.store, 'store:globalThis.__store??BI,floatGround') + `;globalThis.__x={${DRAWING.marks}};`
const nameOf = file => file.split('/').pop().replace(/\.tsx?$/, '')
const mods = ['bar.tsx', 'shape.ts', 'signs.ts'].map(f => `${MOD}/hooks/${f}`)
const served = {
  modules: [{ module: './m.tsx', entry: 'client:bar', component: 'default' }], runtime: 'client:rt',
  limits: { nodes: 20000, depth: 32, chars: 100000, values: 20000, dataDepth: 32 },
  files: [...mods.map(f => ({ key: 'client:' + nameOf(f), source: compile(f).replace(/from '\.\/([\w-]+)'/g, "from 'client:$1'") })), { key: 'client:rt', source: fs.readFileSync(RUNTIME, 'utf8') }],
}
const pageOf = (dark, width) => `<!doctype html><html class="cds-root antialiased" data-app-host data-theme="claude" data-mode="${dark ? 'dark' : 'light'}" lang="en"><head><meta charset="utf-8">${styles.map(h => `<link rel="stylesheet" href="${h}">`).join('')}</head><body class="bg-surface-1 text-primary font-sans" style="margin:0;padding:20px;height:100vh;box-sizing:border-box;display:flex;flex-direction:column"><div id="talk" style="flex:1 1 0;min-height:0;overflow:hidden"></div><div id="wrap" style="width:${width}px"><div id="band"><div id="site" role="group" tabindex="-1" data-engine-site="AbovePrompt" data-engine-site-drawn="true" class="pointer-events-auto isolate -mx-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-1 outline-none [contain:paint] [scrollbar-gutter:stable]"><div><div id="host" data-plugin-drawn="AbovePrompt" class="[contain:none]"></div></div></div></div><div id="box" data-chat-input-container style="height:48px;border:1px solid var(--cds-border);border-radius:16px;margin-top:8px;padding:12px" tabindex="0" contenteditable="true"></div></div></body></html>`

// One browser for all pages of a test.
let page = ''
const server = http.createServer((ask, answer) => {
  const name = decodeURIComponent(ask.url.split('?')[0]), say = (type, all) => { answer.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=999' }); answer.end(all) }
  if (name === '/') { answer.writeHead(200, { 'content-type': TYPES.html }); return answer.end(page) }
  if (name === DRAWING.file) return say(TYPES.js, drawing)
  if (name.includes('..') || !fs.existsSync(APP + name)) { if (name !== '/favicon.ico') console.log('       not kept from the app:', name); answer.writeHead(404); return answer.end() }
  say(TYPES[name.split('.').pop()] ?? 'application/octet-stream', fs.readFileSync(APP + name))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = keep(spawn(edge(), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--disable-extensions', '--disable-background-networking', '--disable-background-timer-throttling', `--user-data-dir=${ROOM}/edge`, '--remote-debugging-port=0', '--window-size=1300,560', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }))
const port = await new Promise((done, no) => {
  let said = ''
  const late = setTimeout(() => no(Error('no browser: ' + said.slice(-300))), 20000)
  browser.stderr.on('data', d => { said += d; const m = /ws:\/\/[^:]+:(\d+)\//.exec(said); if (m) { clearTimeout(late); done(m[1]) } })
})

const levels = Array.from({ length: 120 }, (_, i) => String(20 + Math.round(75 * Math.abs(Math.sin(i * 0.9) * Math.sin(i * 0.31 + 1)))).padStart(2, '0')).join('')
/** What the hooks module gives the player to draw. */
export const player = (now = {}, more = {}) => ({ player: { status: 'paused', at: 24, total: 61, load: 'more', isNewer: false, isOther: false, isAway: false, speed: 1, levels: now.load === 'whole' ? levels : '', report: 1, after: '', ...now }, size: 'large', isWriting: false, ...more })

export const open = async (props = player(), { dark = true, width = 860, calm = false } = {}) => {
  page = pageOf(dark, width)
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
  const line = new WebSocket(tab.webSocketDebuggerUrl)
  await new Promise(done => { line.onopen = done })
  let count = 0, loaded
  const waiting = new Map(), thrown = []
  line.onmessage = m => {
    const d = JSON.parse(m.data)
    if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id) }
    else if (d.method === 'Page.loadEventFired') loaded?.()
    else if (d.method === 'Runtime.exceptionThrown') thrown.push((d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 300))
  }
  const send = (method, params = {}) => new Promise(done => { waiting.set(++count, done); line.send(JSON.stringify({ id: count, method, params })) })
  const run = async code => {
    const { result, error } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })
    if (error || result.exceptionDetails) throw Error((result?.exceptionDetails.exception?.description ?? error?.message ?? 'no answer').slice(0, 500))
    return result.result.value
  }
  await Promise.all([send('Runtime.enable'), send('Page.enable'), send('Page.bringToFront'), send('Emulation.setFocusEmulationEnabled', { enabled: true }),
    send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 560, deviceScaleFactor: 1.25, mobile: false }),
    send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: calm ? 'reduce' : 'no-preference' }] })])
  const load = new Promise(done => { loaded = done })
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` })
  await load
  // As the hooks module wraps it.
  const tree = { type: 'Box', props: { flexDirection: 'column' }, children: [
    { type: 'Box', props: { marginTop: -shape.OVER / shape.HALF_ROW, marginBottom: -shape.UNDER / shape.HALF_ROW }, children: [{ type: 'Client', props: { key: 'bar', module: './m.tsx', props, width: '100%' }, client: { plugin: 'p' } }] },
    { type: 'Box', props: { height: 0 }, children: [] }] }
  await run(`(async()=>{window.posts=[];window.faults=[];globalThis.__store={clientModule:async()=>(${JSON.stringify(served)}),clientFault:(...a)=>{faults.push(JSON.stringify(a))},clientPress:async()=>({handled:true}),message:async(s,m)=>{posts.push(m.data);return {handled:true}}};
    const m=await import('${DRAWING.file}');const H=document.getElementById('host');document.getElementById('band').className='min-h-0 min-w-0 text-body text-primary '+__x.MC;m.Kp(H,__x.WQ);window.tree=${JSON.stringify(tree)};
    window.draw=()=>m.CH(H,m.A7(tree),{handlers:{press(){},input(){},select(){}},clients:{sessionId:'s',component:'AbovePrompt',requestId:'r',clientModules:{p:'hash'},floatGround:null,onLeaves(){}}});
    window.give=p=>{tree=structuredClone(tree);const f=t=>t.type==='Client'?t:(t.children??[]).map(f).find(Boolean);if(!p.player.after){const l=posts.at(-1);p.player.after=l?l.id+' '+l.acts.at(-1).n:''}f(tree).props.props=p;draw()};
    draw();window.root=()=>document.querySelector('[data-client-key]');
    window.isSeen=e=>e.getBoundingClientRect().width>0;window.words=()=>[...root().querySelectorAll('span')].filter(e=>!e.children.length&&e.textContent&&isSeen(e))})()`)
  for (let i = 0; !(await run('!!root()?.querySelector("span")')); i++) { if (i > 200) throw Error('the player was not drawn: ' + thrown + (await run('faults.join()+" "+document.visibilityState+" "+host.innerHTML.slice(0,400)'))); await wait(30) }
  await wait(150)

  const mouse = (type, x, y, buttons = type === 'mousePressed' ? 1 : 0) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 })
  let past = 0, report = 100
  const all = async () => { const seen = new Map(); for (const post of JSON.parse(await run('JSON.stringify(posts)'))) for (const act of post.acts) if (act.n > past) seen.set(act.n, act); return [...seen.values()] }
  return {
    run, send,
    move: (x, y) => mouse('mouseMoved', x, y), press: (x, y) => mouse('mousePressed', x, y), release: (x, y) => mouse('mouseReleased', x, y),
    pull: (x, y) => mouse('mouseMoved', x, y, 1),
    click: async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await wait(60) },
    key: async (key, code, no, text) => { await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: no, text }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: no }) },
    /** What was pressed since the last clear(). */
    acts: async () => (await all()).map(({ n, ...act }) => act),
    clear: async () => { past = Math.max(past, ...(await all()).map(a => a.n)) },
    give: async (now, more) => { await run(`give(${JSON.stringify(player({ report: ++report, ...now }, more))})`); await wait(60) },
    /** The middle, width and height of the button with that word. */
    at: async (word, nth = 0) => JSON.parse(await run(`(()=>{const e=words().filter(e=>e.textContent===${JSON.stringify(word)})[${nth}];if(!e)return 'null';const r=e.parentElement.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,r.width,r.height])})()`)) ?? (() => { throw Error('no button says ' + word) })(),
    /** A part of the player by the player's own measures: its middle and its width. */
    part: async (key, size = 0, more = {}) => {
      const [x, y, w] = JSON.parse(await run('(()=>{const r=root().getBoundingClientRect();return JSON.stringify([r.x,r.y,r.width])})()'))
      const all = shape.shapeOf({ width: Math.floor(w / shape.CELL + 0.01) * shape.CELL, pos: size, pull: 0, size, isTelling: false, isMoreOpen: false, isWhole: true, isNewer: false, dots: 'none', ...more })
      const r = key === 'line' ? all.line : all.spots.find(s => s.key === key)
      return { x: x + r.x + r.w / 2, y: y + r.y + r.h / 2, w: r.w, left: x + r.x }
    },
    box: async () => JSON.parse(await run('(()=>{const r=root().getBoundingClientRect();return JSON.stringify([r.x,r.y,r.width,r.height])})()')),
    high: async () => +(await run('root().getBoundingClientRect().height')).toFixed(1),
    text: () => run('words().map(e=>e.textContent).join("|")'),
    back: word => run(`getComputedStyle(words().find(e=>e.textContent===${JSON.stringify(word)}).parentElement).backgroundColor`),
    faults: async () => [...JSON.parse(await run('JSON.stringify(faults)')), ...thrown].join(' '),
    close: async () => { await send('Page.close').catch(() => {}); line.close() },
  }
}
