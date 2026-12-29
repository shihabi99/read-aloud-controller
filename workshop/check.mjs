// Says whether a version of the mod is good, in the shortest reliable time.
//   node check.mjs <mod folder>             everything
//   node check.mjs <mod folder> --quick     the most telling ones
//   node check.mjs <mod folder> --only a,b  these alone, with all they say
//   --lanes <n>                             how many at once: with more than 4 they disturb each other
//   --times                                 how long each took
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'
import { SHOP, typescript } from './lib/find.mjs'; import { isOld, make } from './lab/make.mjs'; import { isKept, renew } from './stage/keep.mjs'

// The seconds each takes: the longest go first, so none is waited for at the end.
const QUICK = new Set(['mod/types', 'mod/form', 'mod/docs', 'mod/tests', 'helper/flow', 'helper/names', 'helper/keys', 'stage/press', 'lab/day', 'lab/mic', 'lab/kill', 'lab/share'])
const TESTS = Object.entries({
  'helper/slow': 27, 'lab/halfway': 22, 'lab/meanwhile': 40, 'lab/twice': 19, 'lab/strip': 13, 'lab/deaf': 7, 'lab/untold': 23, 'lab/linger': 25,
  'mod/types': 3, 'mod/form': 2, 'mod/docs': 1, 'mod/tests': 14,
  'helper/flow': 9, 'helper/new': 6, 'helper/reload': 6, 'helper/lit': 4, 'helper/fail': 5, 'helper/names': 3, 'helper/keys': 3, 'helper/sound': 7,
  'stage/press': 13, 'stage/speed': 10, 'stage/line': 7, 'stage/size': 13, 'stage/looks': 19,
  'lab/day': 12, 'lab/mic': 12, 'lab/silent': 13, 'lab/leave': 24, 'lab/call': 23, 'lab/many': 8, 'lab/end': 38, 'lab/race': 36, 'lab/hover': 14, 'lab/behind': 15,
  'lab/volume': 10, 'lab/kill': 13, 'lab/low': 20, 'lab/cut': 21, 'lab/hole': 18, 'lab/broken': 4, 'lab/rest': 16, 'lab/tail': 21, 'lab/late': 15, 'lab/lost': 23, 'lab/stale': 24, 'lab/redial': 18, 'lab/dial': 17, 'lab/slip': 33, 'lab/soon': 28, 'lab/early': 29, 'lab/talk': 20, 'lab/spoken': 32, 'lab/calling': 22,
  'lab/away': 22, 'lab/newer': 23, 'lab/quick': 39, 'lab/reload': 25, 'lab/clear': 22, 'lab/fast': 14, 'lab/share': 20, 'lab/heir': 32, 'lab/whose': 16, 'lab/still': 12, 'lab/gone': 19, 'lab/ended': 18, 'lab/taken': 18, 'lab/unseen': 16, 'lab/return': 15, 'lab/goto': 17, 'lab/full': 30,
}).sort((a, b) => b[1] - a[1]).map(([name]) => name)
const MOST = 75 // seconds for one test

const words = process.argv.slice(2), after = flag => words.includes(flag) ? words[words.indexOf(flag) + 1] : undefined
const only = after('--only')?.split(','), LANES = Number(after('--lanes') ?? (words.includes('--quick') ? 5 : 4))
const mod = words.find((w, i) => !w.startsWith('--') && !['--only', '--lanes'].includes(words[i - 1]))
const stop = what => { console.log(what); process.exit(1) }
if (!mod || !fs.existsSync(mod + '/hooks')) stop('BAD   no mod in the folder ' + (mod ?? '(none given): node check.mjs <mod folder>'))
if (!(LANES >= 1)) stop('BAD   --lanes needs a number')
let todo = only ? TESTS.filter(t => only.some(o => t === o || t.endsWith('/' + o))) : words.includes('--quick') ? TESTS.filter(t => QUICK.has(t)) : TESTS
const unknown = (only ?? []).filter(o => !TESTS.some(t => t === o || t.endsWith('/' + o)))
if (!todo.length || unknown.length) stop(`BAD   there is no such test: ${unknown.join(' ')}; there are: ${TESTS.join(' ')}`)

// Folders of the same few names each time: Windows remembers a volume for every
// place a program ever ran from. A folder left by a check that was killed is cleaned.
const isAlive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
const clean = dir => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
const takeRoom = () => {
  const NAME = 'read-aloud-check-', tmp = os.tmpdir()
  for (const one of fs.readdirSync(tmp).filter(f => f.startsWith(NAME))) {
    let owner = 0
    try { owner = Number(fs.readFileSync(`${tmp}/${one}/owner`, 'utf8')) } catch {}
    // Without an owner it may be one that is being made right now.
    try { if (owner ? !isAlive(owner) : Date.now() - fs.statSync(`${tmp}/${one}`).mtimeMs > 60_000) clean(path.join(tmp, one)) } catch {}
  }
  for (let i = 1; ; i++) {
    const dir = path.join(tmp, NAME + i)
    try { fs.mkdirSync(dir) } catch { continue }
    fs.writeFileSync(dir + '/owner', String(process.pid))
    return dir
  }
}
const ROOM = takeRoom(), running = new Set()
const kill = child => { if (child.exitCode === null) spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true }) }
process.on('exit', () => { for (const one of running) kill(one); try { clean(ROOM) } catch { console.log('could not be removed: ' + ROOM) } })
for (const sign of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sign, () => { console.log('stopped'); process.exit(1) })

// What is missing on this computer is made or taken from the app once. Where the
// app draws in a new way, the tests of the drawing cannot run: that is said.
let left = 0, whyLeft = ''
if (isOld() && todo.some(t => t.startsWith('lab/'))) make()
if (!isKept() && todo.some(t => t.startsWith('stage/'))) {
  try { renew() } catch (e) { whyLeft = e.message; const all = todo.length; todo = todo.filter(t => !t.startsWith('stage/')); left = all - todo.length }
  if (!todo.length) stop('BAD   none of these tests could run: ' + whyLeft)
}
let ts
try { ts = typescript() } catch (e) { stop('BAD   ' + e.message) }
/**
 * One test in a room of its own, its stand-in under a name of its own: tests at
 * the same time must not see each other's. Good is only: it ended well, and said
 * so last.
 */
const run = name => new Promise(done => {
  const room = path.join(ROOM, name.replace('/', '-')), began = performance.now()
  fs.mkdirSync(room, { recursive: true })
  const env = { ...process.env, MOD: path.resolve(mod), READ_ALOUD_CHECK: room, READ_ALOUD_TS: ts, READ_ALOUD_NAME: path.basename(ROOM).split('-').at(-1) + '-' + path.basename(name), TEMP: room, TMP: room }
  const child = spawn(process.execPath, [`${SHOP}/${name}.mjs`], { env, windowsHide: true })
  let said = '', isLate = false
  running.add(child)
  child.stdin.on('error', () => {})
  child.stdout.on('data', d => { said += d }); child.stderr.on('data', d => { said += d })
  const timer = setTimeout(() => { isLate = true; kill(child) }, MOST * 1000)
  child.on('close', code => {
    clearTimeout(timer); running.delete(child)
    if (isLate) said += `\n   BAD  not done after ${MOST} s`
    try { clean(room) } catch { /* once more at the end */ }
    done({ name, said, isGood: code === 0 && said.trimEnd().endsWith('all ok'), took: (performance.now() - began) / 1000 })
  })
})
/** What went wrong, each with the step it belongs to. */
const why = said => {
  const lines = said.trimEnd().split('\n'), out = []
  let step = ''
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(' --- ')) step = lines[i].split(' --- ')[1]
    if (!lines[i].startsWith('   BAD')) continue
    if (step) { out.push('      (' + step.trim() + ')'); step = '' }
    out.push(lines[i].slice(0, 700))
    while (i + 1 < lines.length && out.length < 30 && !/^ {3}(ok|BAD) |^ {8}|^\d+ BAD|^all ok/.test(lines[i + 1])) out.push('        ' + lines[++i].slice(0, 300))
  }
  return (out.length ? out : ['   BAD  it broke off:', ...lines.slice(-8)]).slice(0, 30).join('\n')
}

const began = performance.now(), results = [], queue = [...todo]
await Promise.all(Array.from({ length: Math.min(LANES, queue.length) }, async () => { while (queue.length) results.push(await run(queue.shift())) }))
if (only) for (const one of results) console.log(`== ${one.name}\n${one.said.trimEnd()}`)
// Many at once can disturb each other: what failed gets one more try, alone.
const bad = [], shaky = []
for (const one of results.filter(r => !r.isGood)) {
  const again = await run(one.name)
  if (again.isGood) shaky.push(one); else bad.push(again)
}
for (const one of bad) console.log(`BAD   ${one.name}\n${why(one.said)}`)
for (const one of shaky) console.log(`shaky ${one.name}: failed among the others, good alone\n${why(one.said)}`)
if (words.includes('--times')) console.log(results.toSorted((a, b) => b.took - a.took).map(r => `${r.name} ${r.took.toFixed(0)}`).join(', '))
let version = '?'
try { version = JSON.parse(fs.readFileSync(mod + '/.claude-plugin/plugin.json', 'utf8')).version } catch {}
console.log(`${bad.length ? 'BAD ' : 'GOOD'}  version ${version}: ${todo.length - bad.length} of ${todo.length} tests good${shaky.length ? `, ${shaky.length} of them shaky` : ''}${left ? `, ${left} NOT RUN (how it looks: ${whyLeft})` : ''}, in ${((performance.now() - began) / 1000).toFixed(0)} s`)
process.exit(bad.length ? 1 : 0)
