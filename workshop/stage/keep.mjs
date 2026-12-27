// Takes from the installed app what the stage draws with (its drawing code and
// styles), so that the checks do not depend on an app update. It is kept outside
// this folder: it is the app's own code, not ours to pass on.
//   node stage/keep.mjs          renew the copy
// Its parts have short names that change from version to version: where they are
// not found any more, DRAWING below has to be brought up to date by hand.
import fs from 'node:fs'; import path from 'node:path'; import { appPack, claude, PARTS } from '../lib/find.mjs'
export const DRAWING = { file: '/assets/v1/c2719cf1b-C9o9ophW.js', store: 'store:BI,floatGround', marks: ['WQ', 'MC'] }
export const APP = PARTS + '/app', RUNTIME = PARTS + '/rt.js'
export const isKept = () => fs.existsSync(APP + DRAWING.file) && fs.existsSync(RUNTIME)
export const pack = file => {
  const fd = fs.openSync(file, 'r'), first = Buffer.alloc(16)
  fs.readSync(fd, first, 0, 16, 0)
  const list = Buffer.alloc(first.readUInt32LE(12))
  fs.readSync(fd, list, 0, list.length, 16)
  const base = 8 + first.readUInt32LE(4), files = new Map()
  const walk = (dir, at) => { for (const [name, one] of Object.entries(dir.files)) one.files ? walk(one, `${at}/${name}`) : one.offset !== undefined && files.set(`${at}/${name}`, one) }
  walk(JSON.parse(list.toString('utf8')), '')
  return { has: name => files.has(name), read: name => { const one = files.get(name), all = Buffer.alloc(one.size); fs.readSync(fd, all, 0, one.size, base + Number(one.offset)); return all } }
}
/** What the installed app has to say: '' while the copy still is what it draws with. */
export const news = () => {
  const at = appPack()
  if (!at) return 'the installed app could not be read'
  const app = pack(at)
  if (!app.has(DRAWING.file)) return 'the app draws with a newer file'
  return app.read(DRAWING.file).equals(fs.readFileSync(APP + DRAWING.file)) ? '' : 'the app draws with other code'
}
/**
 * What runs a player's drawing code in the app, out of Claude Code itself. It
 * stands there in two pieces, with one number left out between them.
 */
const runtime = () => {
  const all = fs.readFileSync(claude()), piece = (mark, before, after) => { const at = all.indexOf(mark); if (at < 0) throw Error('Claude Code runs drawing code in another way: bring runtime() in keep.mjs up to date'); return all.toString('latin1', at - before, at + after) }
  const a = piece('nests in a Client), Raster', 2000, 14000), b = piece('unmount: id => {', 9000, 2000)
  const from = a.indexOf('  const { freeze, defineProperty'), gap = 'blur >= 0 && blur <= ', cut = a.indexOf(gap, from)
  const next = b.indexOf("')\n      }\n      const closureKey"), to = b.indexOf('\n})', b.indexOf('unmount: id => {'))
  if (from < 0 || cut < 0 || next < 0 || to < 0) throw Error('Claude Code runs drawing code in another way: bring runtime() in keep.mjs up to date')
  return OURS + a.slice(from, cut + gap.length) + "64)) {\n        fail('blur" + b.slice(next, to) + '\n}\n'
}
const OURS = `export const Fragment=Symbol('f');const flat=c=>c.flat(9).flatMap(x=>x==null||x===false||x===true?[]:typeof x==='number'?[String(x)]:x.type===Fragment?flat(x.children):[x])
export const h=(type,props,...kids)=>{const {children,hover,onPress,...rest}=props??{};if(typeof type==='function')return type({...rest,hover,onPress,children:kids.length?kids:children});const n={type,props:rest};if(hover)n.hover=hover;if(onPress)n.onPress=onPress;n.children=flat(kids.length?kids:children===undefined?[]:[children]);return n}
export const install=(host,limits)=>{const wasm=undefined;
`
export const renew = () => {
  const at = appPack()
  if (!at) throw Error('the installed app could not be read')
  const app = pack(at)
  if (!app.has(DRAWING.file) || !app.read(DRAWING.file).includes(DRAWING.store)) throw Error('this app draws in another way: bring DRAWING up to date first')
  const code = runtime()
  const todo = ['/index.html', '/client-shell-v1.html', DRAWING.file], done = new Set()
  fs.rmSync(APP, { recursive: true, force: true })
  // Everything the drawing code asks for at its start, and the styles with their fonts.
  while (todo.length) {
    const name = todo.pop()
    if (done.has(name) || !app.has(name)) continue
    done.add(name)
    const all = app.read(name)
    fs.mkdirSync(path.dirname(APP + name), { recursive: true })
    fs.writeFileSync(APP + name, all)
    const text = /\.(js|css|html)$/.test(name) ? all.toString() : ''
    const asked = name.endsWith('.html') ? [...text.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g)] : name.endsWith('.css') ? [...text.matchAll(/url\(["']?([^"')]+)["']?\)/g)] : [...text.matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)]
    for (const [, one] of asked) if (!one.startsWith('data:')) todo.push(path.posix.resolve(path.posix.dirname(name), one.split(/[?#]/)[0]))
  }
  fs.writeFileSync(RUNTIME, code)
  return done.size + ' files kept, ' + Math.round([...done].reduce((sum, name) => sum + fs.statSync(APP + name).size, 0) / 1e5) / 10 + ' MB'
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) console.log(renew())
