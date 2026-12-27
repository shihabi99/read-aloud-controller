// What every test uses to say how it went, and to leave nothing running.
// check.mjs takes a test for good only when its last line is "all ok".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
let bad = 0
export const wait = ms => new Promise(done => setTimeout(done, ms))
export const note = (...words) => console.log('       ', ...words)
export const is = (what, ok, got = '') => {
  console.log(ok ? '   ok  ' : '   BAD ', what, ok ? '' : '— ' + (typeof got === 'string' ? got : JSON.stringify(got)))
  if (!ok) bad++
  return ok
}
export const near = (what, got, want, by) => is(`${what} (about ${want})`, Math.abs(got - want) <= by, String(got))
export const end = () => { console.log(bad ? bad + ' BAD' : 'all ok'); process.exit(bad ? 1 : 0) }
const fail = what => { is(what, false); end() }
process.on('uncaughtException', e => fail('the test broke: ' + (e.stack ?? e).toString().slice(0, 600)))
process.on('unhandledRejection', e => fail('the test broke: ' + (e?.stack ?? e).toString().slice(0, 600)))

// Whatever a test starts goes when it ends, in whatever way that is.
const started = []
export const keep = child => { started.push(child); return child }
process.on('exit', () => { for (const one of started) try { one.kill('SIGKILL') } catch {} })
if (process.env.READ_ALOUD_CHECK) {
  // Our input closes when check.mjs is gone, also when it was killed.
  process.stdin.on('end', () => process.exit(1)).resume()
  process.stdin.unref?.()
}
/** Longer than this is a failure, not something to wait for. */
export const limit = seconds => setTimeout(() => fail(`not done after ${seconds} s`), seconds * 1000).unref()

/** The mod to test, and a folder of this test's own. */
export const MOD = path.resolve(process.env.MOD ?? process.argv[2] ?? 'no-mod-folder-given').replaceAll('\\', '/')
export const ROOM = (process.env.READ_ALOUD_CHECK ?? fs.mkdtempSync(path.join(os.tmpdir(), 'read-aloud-one-'))).replaceAll('\\', '/')
if (!process.env.READ_ALOUD_CHECK) process.on('exit', () => { try { fs.rmSync(ROOM, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }) } catch {} })
