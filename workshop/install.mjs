// Puts a version of the mod in use, only if every check is good; or an older one back.
//   node install.mjs <mod folder>
//   node install.mjs --back <version>
//   node install.mjs --running     whether the player runs in this conversation; ask one turn later
//   --live <folder>       where the app loads it from, if not in this conversation's folder
//   --versions <folder>   where versions are kept, if not in the usual place
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'
const words = process.argv.slice(2), FLAGS = ['--live', '--back', '--versions']
const after = flag => words.includes(flag) ? words[words.indexOf(flag) + 1] : undefined
const stop = what => { console.log('NOT INSTALLED: ' + what); process.exit(1) }
const HOME = path.join(os.homedir(), '.claude'), id = process.env.CLAUDE_CODE_SESSION_ID
// The app loads a mod only from the folder of the conversation it is in, and that
// gets a new number when it is taken up again from an earlier message.
const live = after('--live') ?? (id && path.join(HOME, 'dev-mods', id, 'read-aloud-control')), back = after('--back'), kept = after('--versions') ?? path.join(os.homedir(), '.claude/read-aloud-control-versions')
const mod = back ? path.join(kept, back) : words.find((w, i) => !w.startsWith('--') && !FLAGS.includes(words[i - 1]))

const plugin = dir => { try { return JSON.parse(fs.readFileSync(dir + '/.claude-plugin/plugin.json', 'utf8')) } catch { return null } }
/** The files of a mod. `.claude-plugin/types` is made by Claude Code itself. */
const files = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => path.relative(dir, path.join(f.parentPath, f.name)).replaceAll('\\', '/')).filter(f => !f.startsWith('.claude-plugin/types/')).sort()
const text = dir => files(dir).map(f => f + '\0' + fs.readFileSync(`${dir}/${f}`, 'base64')).join('\n')
/** Makes `to` hold what `from` holds. What else is there goes only where it is code. */
const copy = (from, to) => {
  const all = files(from)
  // Windows keeps the old date at a copy: --running needs the time it was put there.
  for (const f of all) { fs.mkdirSync(path.dirname(`${to}/${f}`), { recursive: true }); fs.copyFileSync(`${from}/${f}`, `${to}/${f}`); fs.utimesSync(`${to}/${f}`, new Date(), new Date()) }
  for (const f of files(to)) if (!all.includes(f) && /^(hooks|tests|types)\//.test(f)) fs.rmSync(`${to}/${f}`)
  for (const f of all) if (!fs.readFileSync(`${from}/${f}`).equals(fs.readFileSync(`${to}/${f}`))) stop(`${to}/${f} was not written as it should be`)
}

if (!live) stop('this is no conversation of Claude Code: say where the app loads the mod from, --live <folder>')
if (words.includes('--running')) {
  const log = path.join(os.tmpdir(), 'read-aloud-control.log'), time = file => { try { return fs.statSync(file).mtimeMs } catch { return 0 } }
  const since = time(live + '/hooks/register.tsx')
  // The log is one for all conversations. What counts is a helper of this one, begun after the files were put there.
  const asked = since && spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
$all = @{}; foreach ($p in Get-CimInstance Win32_Process) { $all[[int]$p.ProcessId] = $p }
$one = $all[${process.pid}]; for ($i = 0; $i -lt 30 -and $one -and $one.Name -ne 'claude.exe'; $i++) { $one = $all[[int]$one.ParentProcessId] }
if ($one -and $one.Name -eq 'claude.exe') { foreach ($p in $all.Values) { if ($p.ParentProcessId -eq $one.ProcessId -and $p.Name -eq 'powershell.exe' -and $p.CommandLine -like "*ReadLine().Replace('@@'*") { ([DateTimeOffset]$p.CreationDate).ToUnixTimeMilliseconds() } } }`], { encoding: 'utf8', windowsHide: true, timeout: 20000 })
  const isRunning = since > 0 && (asked.stdout ?? '').trim().split(/\s+/).some(t => Number(t) > since)
  console.log(isRunning ? `RUNNING: version ${plugin(live).version}, its helper was started since it was installed` : since ? 'NOT RUNNING: it is in the folder of this conversation, but no helper was started here since. Load the skill plugin-authoring and end the turn.' : `NOT RUNNING: it is not in the folder of this conversation, ${live}`)
  // A name that ends in "_" is only a button's: "New reply" cannot work with that.
  const last = isRunning && /last=(\S*)\s*$/.exec(fs.readFileSync(log, 'utf8').trimEnd())?.[1]
  if (last && last.endsWith('_')) console.log('BUT it does not know the newest reply by its name: scrolled up, or the app names it in a new way. Look: node look.mjs')
  process.exit(isRunning ? 0 : 1)
}
if (!mod) stop('say which mod: node install.mjs <mod folder> --live <folder>')
const is = plugin(mod)
if (!is) stop(back ? `there is no version ${back}; there are: ${fs.existsSync(kept) ? fs.readdirSync(kept).join(' ') : 'none'}` : `no mod in ${mod}`)
if (!/^\d+\.\d+\.\d+$/.test(is.version)) stop(`"${is.version}" is no version number`)
// Never writes over something else by a mistyped name.
if (fs.existsSync(live) && fs.readdirSync(live).length && plugin(live)?.name !== is.name) stop(`${live} holds something that is not this mod`)

if (!back) {
  const place = path.join(kept, is.version), before = text(mod)
  if (fs.existsSync(place) && text(place) !== before) stop(`version ${is.version} is kept already, with other contents: give this one a new number in .claude-plugin/plugin.json`)
  if (spawnSync(process.execPath, [import.meta.dirname + '/check.mjs', mod], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0) stop('the check found something bad')
  if (text(mod) !== before) stop('its files changed while they were checked')
  if (!fs.existsSync(place)) copy(mod, place)
}
copy(mod, live)
console.log(`Version ${is.version} is in ${live}. It is in use once this turn has ended; then ask: node install.mjs --running`)
