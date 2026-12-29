// Whether README.md and docs/HISTORY.md tell of the version in this folder. A copy
// somebody works on elsewhere is ahead of them: there is nothing to compare then.
import fs from 'node:fs'; import path from 'node:path'; import { is, end, note, MOD } from '../lib/say.mjs'; import { SHOP } from '../lib/find.mjs'
const HOME = path.resolve(SHOP, '..'), read = file => fs.readFileSync(file, 'utf8')
if (path.relative(path.join(HOME, 'mod'), path.resolve(MOD)) !== '') { note('a copy, not the mod of this folder: not compared'); end() }
const { version, description } = JSON.parse(read(MOD + '/.claude-plugin/plugin.json')), readme = read(HOME + '/README.md')
is('README.md names this version, and no other', [...new Set(readme.match(/\bVersion \d+\.\d+\.\d+/g))].join() === 'Version ' + version, readme.match(/\bVersion \d+\.\d+\.\d+/g))
is('docs/HISTORY.md tells of it', read(HOME + '/docs/HISTORY.md').includes(`**${version}**`), version)
// The README writes the keys with spaces and arrows, the mod without.
const plain = readme.replace(/[\s*]/g, '').replaceAll('←', 'Left').replaceAll('→', 'Right')
const keys = description.match(/Ctrl(\+[A-Z][a-z]+)+/g) ?? []
is('the mod names its shortcuts', keys.length > 0, description)
for (const one of keys) is('README.md has ' + one, plain.includes(one))
const words = /argumentHint: '([^']+)'/.exec(read(MOD + '/hooks/register.tsx'))?.[1].split(' | ') ?? []
is('the mod names the words of /read-aloud', words.length > 0)
for (const one of words) is('README.md has /read-aloud ' + one, readme.includes('/read-aloud ' + one))
// People see the description before they install it.
for (const one of ['Windows', 'English']) is('the description says ' + one, description.includes(one), description)
// GitHub makes a name for each heading: small letters, no signs, a line for each space.
const names = new Set([...readme.matchAll(/^#+ (.+)$/gm)].map(([, head]) => head.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replaceAll(' ', '-')))
const links = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map(([, to]) => to).filter(to => !to.startsWith('https://'))
const lost = links.filter(to => to.startsWith('#') ? !names.has(to.slice(1)) : !fs.existsSync(path.join(HOME, to)))
is('every link of README.md leads somewhere', links.length > 0 && !lost.length, lost)
end()
