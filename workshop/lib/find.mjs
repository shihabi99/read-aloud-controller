// Where things are on this computer. Their folders change names with each
// update, so they are looked for, the newest first.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
export const SHOP = path.resolve(import.meta.dirname, '..').replaceAll('\\', '/')
/** What the tests take from the Claude app of this computer, or make here. It is the
 * app's own code: kept outside this folder, so that nobody passes it on with it. */
export const PARTS = path.join(os.homedir(), '.claude', 'read-aloud-control-parts').replaceAll('\\', '/')
const HOME = os.homedir(), LOCAL = process.env.LOCALAPPDATA ?? path.join(HOME, 'AppData/Local')
const PROGRAMS = [process.env.ProgramFiles ?? 'C:/Program Files', process.env['ProgramFiles(x86)'] ?? 'C:/Program Files (x86)']
const ages = f => { try { return fs.statSync(f).mtimeMs } catch { return 0 } }
/** The files a pattern stands for ("*" for any one folder), the newest first. */
export const found = (...parts) => {
  let all = ['']
  for (const part of parts.join('/').replaceAll('\\', '/').split('/')) {
    all = all.flatMap(base => {
      if (part !== '*') return [base === '' ? part : base + '/' + part]
      try { return fs.readdirSync(base + '/').map(one => base + '/' + one) } catch { return [] }
    })
  }
  return all.filter(f => fs.existsSync(f)).sort((a, b) => ages(b) - ages(a))
}
const first = (what, all) => { if (!all[0]) throw Error(`${what} was not found on this computer`); return all[0] }

const TS = 'resources/app/extensions/node_modules/typescript/lib/typescript.js'
export const typescript = () => first('TypeScript (it comes with VS Code or Cursor)', [
  ...found(LOCAL, 'Programs/Microsoft VS Code/*', TS), ...found(LOCAL, 'Programs/Microsoft VS Code', TS), ...PROGRAMS.flatMap(p => [...found(p, 'Microsoft VS Code/*', TS), ...found(p, 'Microsoft VS Code', TS), ...found(p, 'cursor', TS)]),
  ...found(LOCAL, 'Programs/cursor', TS), ...found(process.env.APPDATA ?? '', 'npm/node_modules/typescript/lib/typescript.js')])
/** Claude Code itself: checks a mod's form and runs its tests. */
export const claude = () => first('Claude Code', [process.env.CLAUDE_CODE_EXECPATH, ...found(LOCAL, 'Claude-Data/*/claude-code/*/*/claude.exe'), ...found(LOCAL, 'Claude-Data/*/claude-code/*/claude.exe'), ...found(process.env.APPDATA ?? '', 'Claude/claude-code/*/claude.exe'), ...found(HOME, '.local/bin/claude.exe')].filter(f => f && fs.existsSync(f)))
export const edge = () => first('Microsoft Edge', PROGRAMS.flatMap(p => found(p, 'Microsoft/Edge/Application/msedge.exe')))
/** What a mod may call. Claude Code puts it down as its skill for mods is loaded. */
export const modTypes = () => {
  const kept = PARTS + '/claude-code.d.ts', [now] = found(LOCAL, 'Temp/claude/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts')
  // Temp is cleaned now and then: a copy stays.
  if (now && ages(now) !== ages(kept)) try { fs.mkdirSync(PARTS, { recursive: true }); fs.copyFileSync(now, kept) } catch {}
  return first('the list of what a mod may call: load the skill plugin-authoring once in Claude Code. It', [now, ...found(kept)].filter(Boolean))
}
/** The app's packed drawing code. Its folder may not be listed, only asked for. */
export const appPack = () => {
  try {
    const at = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-AppxPackage Claude | Sort-Object Version | Select-Object -Last 1).InstallLocation'], { encoding: 'utf8', timeout: 20000, windowsHide: true }).trim()
    const pack = at + '/app/resources/ion-dist.asar'
    return at && fs.existsSync(pack) ? pack : null
  } catch { return null }
}
