// Makes page-lab.exe from page-lab.cs, with the compiler that comes with Windows.
// The check does it by itself where it is missing or older.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { PARTS } from '../lib/find.mjs'
// Each state of the source has a file of its own: another copy of this folder may have another one.
const SOURCE = path.join(import.meta.dirname, 'page-lab.cs')
export const EXE = PARTS + '/page-lab-' + createHash('md5').update(fs.readFileSync(SOURCE)).digest('hex').slice(0, 8) + '.exe'
export const isOld = () => !fs.existsSync(EXE)
const net = path.join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319')
const uses = ['WPF/PresentationCore', 'WPF/PresentationFramework', 'WPF/WindowsBase', 'WPF/UIAutomationProvider', 'WPF/UIAutomationTypes', 'System.Xaml'].map(n => '/r:' + path.join(net, n + '.dll'))
export const make = () => { fs.mkdirSync(PARTS, { recursive: true }); const part = EXE + '.' + process.pid; const said = execFileSync(path.join(net, 'csc.exe'), ['/nologo', '/target:exe', '/platform:x64', '/optimize', ...uses, '/out:' + path.resolve(part), SOURCE], { encoding: 'utf8' }); fs.renameSync(part, EXE); return said || EXE + ' made' }
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) console.log(make())
