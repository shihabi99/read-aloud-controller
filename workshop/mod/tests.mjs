// The mod's own tests, and the shop's copy of them: a test that was lost from the
// mod still counts. They run in a copy, so nothing is written into the mod.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'
import { is, end, MOD, ROOM } from '../lib/say.mjs'; import { claude, SHOP } from '../lib/find.mjs'
const COPY = ROOM + '/mod', TEST = COPY + '/tests/control.test.tsx', ours = fs.readFileSync(SHOP + '/control.test.tsx', 'utf8')
fs.cpSync(MOD, COPY, { recursive: true })
const run = whose => {
  const it = spawnSync(claude(), ['plugin', 'test', COPY], { encoding: 'utf8', timeout: 60000, windowsHide: true }), said = it.stdout + it.stderr
  is(whose, it.status === 0 && /\d+ pass/.test(said) && !/[1-9]\d* fail/.test(said), said.split('\n').filter(l => l.trim() && !l.startsWith('(pass)')).join('\n').slice(0, 2500))
}
const own = fs.existsSync(TEST) ? fs.readFileSync(TEST, 'utf8') : ''
if (own && own !== ours) run("the mod's own tests")
fs.mkdirSync(COPY + '/tests', { recursive: true }); fs.writeFileSync(TEST, ours)
run("the shop's tests of the mod")
end()
