// The mod's helper as its files have it, with only those names replaced by which
// it would find the real app, its volume and its notes.
import fs from 'node:fs'; import { spawn } from 'node:child_process'
import { keep, MOD } from './say.mjs'
const text = (file, name) => {
  const found = new RegExp(name + ' = (`[\\s\\S]*?[^\\\\]`)').exec(fs.readFileSync(`${MOD}/hooks/${file}`, 'utf8'))
  if (!found) throw Error(`${name} is not in ${file} any more`)
  return found[1]
}
/** Replaces what must be there: a test on something that is gone proves nothing. */
export const swap = (all, from, to) => {
  if (!all.includes(from)) throw Error('not in the helper any more: ' + from)
  return all.replaceAll(from, () => to)
}
export const tapeOf = (app = 'no-such-app') => {
  const tape = swap(swap(eval(text('tape.ts', 'TAPE_SOURCE')), '~claude~', `~${app}~`), 'read-aloud-control.level', app + '.level')
  if (/read-aloud-control\.|~claude~/.test(tape)) throw Error('a name of the real app is left in the tape')
  return tape
}
export const scriptOf = (TAPE_SOURCE, app = 'no-such-app') => {
  // The helpers of one test find each other, and nobody else's. Versions before 0.18 had no such thing.
  const ROOM_SOURCE = fs.existsSync(`${MOD}/hooks/room.ts`) ? swap(eval(text('room.ts', 'ROOM_SOURCE')), 'read-aloud-control.room', `${app}.${process.pid}.room`) : ''
  let all = eval(text('presser.ts', 'PRESSER_SCRIPT'))
  for (const [from, to] of [['Get-Process claude', 'Get-Process ' + app], ['read-aloud-control.log', app + '.log']]) all = swap(all, from, to)
  // Versions up to 0.25.0 have a lock of this name.
  all = all.replaceAll('read-aloud-control.press', app + '.press')
  // A link would open in the real app: here it is only told. Versions before 0.25 open none.
  if (/Process\]::Start|claude:\/\//.test(all)) all = swap(all, '[void][Diagnostics.Process]::Start($to)', "[Console]::Out.WriteLine('!link ' + $to); [Console]::Out.Flush()")
  if (/Process\]::Start|Start-Process|Invoke-Item/.test(all)) throw Error('the helper could still open something in the real app')
  // The shortcut belongs to the real player, whatever a test sends.
  all = all.replace(/(?<!bool )RegisterHotKey\([^)]*\)/g, 'false')
  if (/read-aloud-control\.|Get-Process claude|~claude~/.test(all)) throw Error('a name of the real app is left in the helper')
  return all
}
/** A helper that runs; `hear` gets each line it says. */
export const start = (script, hear) => {
  const helper = keep(spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "Invoke-Expression ([Console]::In.ReadLine().Replace('@@', [string][char]10))"], { windowsHide: true }))
  let rest = ''
  helper.stdin.on('error', () => {})
  helper.stdin.write(script.split('\n').join('@@') + '\n')
  helper.stdout.on('data', d => { rest += d; const lines = rest.split('\n'); rest = lines.pop(); for (const one of lines) hear(one.trim()) })
  return helper
}
/** Runs one PowerShell text to its end; what it said, with what went wrong. */
export const run = script => new Promise(done => {
  let said = ''
  // Not Exit: that may take 2 s more.
  const it = start(script + '\n[Diagnostics.Process]::GetCurrentProcess().Kill()', line => { said += line + '\n' })
  it.stderr.on('data', d => { said += 'ERR ' + String(d).slice(0, 900) + '\n' })
  it.on('exit', () => done(said.trim()))
})
/** C# with "~" for a double quote, made ready in PowerShell. */
export const made = source => `Add-Type -TypeDefinition (@'\n${source}\n'@).Replace('~', [string][char]34)\n`
/** The part of a text from one mark up to another. */
export const cut = (all, from, to) => {
  const a = all.indexOf(from), b = all.indexOf(to, a)
  if (a < 0 || b < 0) throw Error('not in the helper any more: ' + (a < 0 ? from : to))
  return all.slice(a, b)
}
