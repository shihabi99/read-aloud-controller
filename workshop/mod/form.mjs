// Whether Claude Code takes the mod as it is.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import { is, end, MOD } from '../lib/say.mjs'; import { claude } from '../lib/find.mjs'
const it = spawnSync(claude(), ['plugin', 'validate', MOD], { encoding: 'utf8', timeout: 40000, windowsHide: true }), said = it.stdout + it.stderr
is('Claude Code takes the mod', it.status === 0 && /Validation passed/.test(said), said.slice(-900))
is('and every part of it runs', !/never runs/.test(said), said.slice(-900))
// By these words install.mjs --running knows a helper of the player.
is('its helper is begun in the way install.mjs looks for', /PRESSER_START =\s*"[^"\n]*ReadLine\(\)\.Replace\('@@'/.test(fs.readFileSync(MOD + '/hooks/presser.ts', 'utf8')))
end()
