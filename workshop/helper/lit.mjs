// The player and the helper together: what the helper answers goes into the player's own
// reckoning of whether Reload is lit. Lit, a press on it loads the reply again; grey, the
// player says why (89).
import fs from 'node:fs'; import { createRequire } from 'node:module'
import { MOD } from '../lib/say.mjs'; import { cut } from '../lib/helper.mjs'; import { typescript } from '../lib/find.mjs'; import { play } from './app.mjs'
const ts = createRequire(import.meta.url)(process.env.READ_ALOUD_TS ?? typescript()), read = file => fs.readFileSync(`${MOD}/hooks/${file}`, 'utf8').replaceAll('\r\n', '\n')
const code = cut(read('register.tsx'), 'const LOADS', '\n') + '\n' + cut(read('shape.ts'), 'export const dotsOf', '\n\n').replace('export ', '') + '\n' + cut(read('bar.tsx'), 'const nowOf', '\n}\n') + '\n}\n'
const { LOADS, nowOf } = new Function(ts.transpile(code, { target: ts.ScriptTarget.ES2023 }) + '\nreturn { LOADS, nowOf }')()
const isLit = said => {
  const [status, at, total, load] = said.split(' ')
  return nowOf({ guess: null, heardAt: Date.now() }, { isWriting: false, player: { status, at: +at, total: +total, load: LOADS[+load] ?? 'none', speed: 1 } }).canReload
}
const lit = said => isLit(said) ? '' : 'Reload is grey at: ' + said, grey = said => isLit(said) ? 'Reload is lit at: ' + said : ''
play([
  ['press', 'reading .*app=A:Pause', grey], ['feed 10', 'set'], ['find', 'reading 10.00 10.00 0', grey],
  // Paused with the app's own button: half of it is read, and nothing comes in.
  ['app A:Resume', 'set'], ['find', 'paused 10.00 10.00', grey], ['reload', 'paused 10.00 10.00 .*app=A:Resume', grey],
  ['seek 4', 'paused 4.00 10.00', grey], ['find', 'paused 4.00 10.00', grey],
  // Let go on from there, unheard, and paused with the player.
  ['press', 'replaying 4.00 10.00 1 app=A:Pause', grey], ['pause', 'paused 4.* 10.00 1', grey], ['seek 99', 'paused 10.00 10.00 1', grey], ['press', 'reading 10.00 10.00 0', grey],
  // Windows does not let us turn it down: then the app itself is paused, also with our button.
  ['loud on', 'set'], ['pause', 'paused 10.00 10.00', grey], ['reload', 'paused 10.00 10.00 .*app=A:Resume', grey], ['loud off', 'set'],
  // Paused in the app, and its row leaves the page.
  ['page B', 'set'], ['view B', 'set'], ['find', '(idle|paused) 10.00 10.00', grey], ['page A', 'set'], ['view A', 'set'], ['find', 'paused 10.00 10.00', grey],
  // It ends while it is paused: over, but not whole. It can be loaded again.
  ['app A:Read aloud', 'set'], ['find', 'idle 10.00 10.00 0', lit], ['seek 3', 'replaying 3.00 10.00 0', lit], ['pause', 'paused 3.* 10.00 0', lit], ['find', 'paused 3.* 10.00 0', lit],
  ['reload', 'paused 3.* 10.00 5 app=A:Pause', grey], ['feed 12', 'set'], ['app A:Read aloud', 'set'], ['later 6', 'set'], ['find', 'paused 3.* 12.00 3', lit],
  // And so can a whole one.
  ['reload', 'paused 3.* 12.00 5 app=A:Pause', grey], ['forget', null], ['find', '(idle|none) 0.00 0.00 0', grey],
])
