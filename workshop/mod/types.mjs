// Whether the mod's code fits together and calls only what a mod may call.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
import { is, end, limit, MOD } from '../lib/say.mjs'; import { modTypes, typescript } from '../lib/find.mjs'
limit(60)
const ts = createRequire(import.meta.url)(process.env.READ_ALOUD_TS ?? typescript())
const files = ['hooks', 'types', 'tests'].flatMap(dir => fs.existsSync(`${MOD}/${dir}`) ? fs.readdirSync(`${MOD}/${dir}`, { recursive: true }).filter(f => /\.tsx?$/.test(f)).map(f => path.join(MOD, dir, f)) : [])
is('there is code to look at', files.length > 3, files)
const program = ts.createProgram([modTypes(), ...files], {
  target: ts.ScriptTarget.ES2023, lib: ['lib.es2023.d.ts'], types: [], module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true, noUncheckedIndexedAccess: true, noUnusedLocals: true, noEmit: true, skipLibCheck: true, jsx: ts.JsxEmit.React, jsxFactory: 'h', jsxFragmentFactory: 'Fragment' })
for (const one of ts.getPreEmitDiagnostics(program)) {
  const at = one.file ? `${path.basename(one.file.fileName)}:${one.file.getLineAndCharacterOfPosition(one.start).line + 1}` : ''
  is(at, false, ts.flattenDiagnosticMessageText(one.messageText, '\n').slice(0, 400))
}
end()
