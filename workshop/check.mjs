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
  'mod/types': 3, 'mod/form': 2, 'mod/docs': 1, 'mod/tests': 14,
  'helper/flow': 14, 'helper/new': 6, 'helper/reload': 14, 'helper/lit': 7, 'helper/fail': 9, 'helper/names': 4, 'helper/keys': 4, 'helper/sound': 11,
  'stage/press': 13, 'stage/speed': 10, 'stage/line': 7, 'stage/size': 13, 'stage/looks': 19,
  'lab/day': 14, 'lab/mic': 15, 'lab/silent': 10, 'lab/two': 13, 'lab/leave': 29, 'lab/call': 18, 'lab/many': 8, 'lab/end': 40, 'lab/race': 40, 'lab/hover': 18, 'lab/behind': 20,
  'lab/volume': 14, 'lab/kill': 14, 'lab/low': 24, 'lab/cut': 25, 'lab/hole': 20, 'lab/broken': 6, 'lab/rest': 17, 'lab/tail': 26, 'lab/late': 18, 'lab/lost': 22, 'lab/stale': 26, 'lab/redial': 28, 'lab/dial': 45, 'lab/slip': 45, 'lab/soon': 35, 'lab/early': 45, 'lab/talk': 25, 'lab/spoken': 30, 'lab/calling': 25,
  'lab/away': 35, 'lab/newer': 45, 'lab/quick': 35, 'lab/reload': 26, 'lab/clear': 22, 'lab/fast': 18, 'lab/share': 20, 'lab/heir': 25, 'lab/whose': 20, 'lab/still': 20, 'lab/gone': 25, 'lab/ended': 20, 'lab/taken': 25, 'lab/unseen': 25, 'lab/return': 25, 'lab/goto': 30,
}).sort((a, b) => b[1] - a[1]).map(([name]) => name)
const MOST = 75 // seconds for one test

const words = process.argv.slice(2), after = flag => words.includes(flag) ? words[words.indexOf(flag) + 1] : undefined
const only = after('--only')?.split(','), LANES = Number(after('--lanes') ?? (words.includes('--quick') ? 5 : 4))
const mod = words.find((w, i) => !w.startsWith('--') && !['--only', '--lanes'].includes(words[i - 1]))
const stop = what => { console.log(what); process.exit(1) }
if (!mod || !fs.existsSync(mod + '/hooks')) stop('BAD   no mod in the folder ' + (mod ?? '(none given): node check.mjs <mod folder>'))
if (!(LANES >= 1)) stop('BAD   --lanes needs a number')
let todo = only ? TESTS.filter(t => only.some(o => t === o || t.endsWith('/' + o))) : words.includes('--quick') ? TESTS.filter(t => QUICK.has(t)) : TESTS
if (!todo.length || only && todo.length < only.length) stop('BAD   there is no such test; there are: ' + TESTS.join(' '))

// Folders of the same few names each time: Windows remembers a volume for every
// place a program ever ran from. A folder left by a check that was killed is cleaned.
const isAlive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
const clean = dir => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
const takeRoom = () => {
  const NAME = 'read-aloud-check-', tmp = os.tmpdir()
  for (const one of fs.readdirSync(tmp).filter(f => f.startsWith(NAME))) {
    let owner = 0
    try { owner = Number(fs.readFileSync(`${tmp}/${one}/owner`, 'utf8')) } catch {}
    try { if (!owner || !isAlive(owner)) clean(path.join(tmp, one)) } catch {}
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
