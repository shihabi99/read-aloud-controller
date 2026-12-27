// Which reply a speaker button belongs to: the helper's own naming, on the real
// app's page as it was recorded at rest (parts and places only, no words), and
// on the same page with something changed.
import fs from 'node:fs'
import { is, end, limit } from '../lib/say.mjs'
import { cut, run, scriptOf } from '../lib/helper.mjs'
limit(30)
const script = scriptOf('')
const naming = cut(script, /^\$walker = /m.test(script) ? '\n$walker = ' : 'function Get-Key(', 'function Get-Name(').replaceAll('[System.Windows.Automation.TreeWalker]::RawViewWalker', '$tree')
const page = fs.readFileSync(import.meta.dirname + '/page-at-rest.txt', 'utf8').split(/\r?\n/)
const parts = page.slice(page.findIndex(l => l.startsWith('Group [] {h-full overflow-y-auto'))).map(l => /^( *)(\w+) \[(.*?)\] \{(.*)\} (empty|-?\d+\.\.-?\d+) name=(.*)$/.exec(l)).filter(Boolean)
  .map(([, deep, kind, id, style, at, name]) => ({ deep: deep.length / 2, kind, id, style, at, name }))
// A second page starts at depth 0 again: one is enough.
const second = parts.findIndex((p, i) => i && !p.deep)
if (second > 0) parts.length = second

const isStrip = (all, i) => all[i].id === '' && all[i].style.startsWith('group/message-row') && all[i + 1]?.kind === 'ToolBar'
const without = (all, from) => { let to = from + 1; while (to < all.length && all[to].deep > all[from].deep) to++; return [...all.slice(0, from), ...all.slice(to)] }
const last = parts.findLastIndex(p => /^_r_\w+_msg_/.test(p.id)), row = parts.findLastIndex((p, i) => i < last && p.style === 'relative')
const reply = /msg_\w+(:[\w:]+)?$/.exec(parts[last].id)[0], aside = /aside:[\w-]+/.exec(parts.find(p => p.id.includes('aside:')).id)[0]
const strip = parts.findIndex((_, i) => isStrip(parts, i)), own = parts.find((p, i) => i > strip && p.name === 'Read aloud').id
const text = all => all.map(p => [p.deep, p.id, p.style.replaceAll("'", ''), p.at, p.name].join('|')).join('\n')
// The person wrote again: the buttons stand in the reply's own row.
const moved = parts.map(p => ({ ...p }))
moved[strip].id = parts[last].id
// A call beside the conversation, as recorded on 27 December: what was said has
// rows between the reply and its buttons, 34 apart, with or without a button.
const strips = parts.findLastIndex((p, i) => i <= strip && p.deep === parts[row].deep), foot = Number(parts[row].at.split(/(?<=\d)\.\./)[1])
const spoken = [0, 1].flatMap(n => { const at = (foot + 34 + n * 170) + '..' + (foot + 170 + n * 170), id = '_r_nmu_spoken:01234567-1234-7123-8123-12345678900' + n, deep = parts[row].deep
  return [{ deep, kind: 'Group', id: '', style: 'relative rounded-lg focus-visible:shadow-focus', at, name: '0' }, { deep: deep + 1, kind: 'Group', id, style: 'group/message-row relative flex w-full', at, name: '0' }] })
const down = parts.slice(strips).map(p => ({ ...p, at: p.at === 'empty' ? p.at : p.at.split(/(?<=\d)\.\./).map(y => Number(y) + 340).join('..') }))
const called = [...parts.slice(0, strips), ...spoken, ...down]
// Claude went on after a notice: another part of the same reply is the newest.
const later = parts.map((p, i) => i === last ? { ...p, id: p.id.replace(/:t\d+$/, ':t9999361') } : p)
// A reply to what was said in a call, as recorded on 27 December: a number for a
// name. The person's own words have such a name too, but no part.
const number = '4a4a4a4a-1234-4123-8123-123456789abc', after = number + ':after:6c6c6c6c-1234-4123-8123-123456789abc'
const numbered = parts.map((p, i) => i === last ? { ...p, id: `_r_nmu_${after}>${after}:t196609` } : p)
const person = parts.map((p, i) => i === last ? { ...p, id: '_r_nmu_' + number } : p)
// Claude had a notice and answered with no word: a row with no name, and one with
// its thoughts, as recorded there too.
const silent = [...parts.slice(0, strips), { deep: parts[row].deep, kind: 'Group', id: '', style: 'relative rounded-lg focus-visible:shadow-focus', at: (foot + 35) + '..' + (foot + 245), name: '0' },
  { deep: parts[row].deep, kind: 'Group', id: '', style: 'relative rounded-lg focus-visible:shadow-focus', at: (foot + 280) + '..' + (foot + 385), name: '0' }, { deep: parts[row].deep + 1, kind: 'Group', id: `_r_nmu_${after}>${after}:grp:th1`, style: 'group/message-row relative flex w-full', at: (foot + 280) + '..' + (foot + 385), name: '0' },
  ...parts.slice(strips).map(p => ({ ...p, at: p.at === 'empty' ? p.at : p.at.split(/(?<=\d)\.\./).map(y => Number(y) + 385).join('..') }))]
const pages = { silent, numbered, person, rest: parts, scrolled: without(parts, row), moved, called, later }

const said = await run(`
$fake = { param($text)
  $stack = @{}; $all = @()
  foreach ($line in $text.Split([char]10)) {
    $f = $line.Trim().Split('|'); $deep = [int]$f[0]; $none = $f[3] -eq 'empty'; $y = if ($none) { 0, 0 } else { $f[3] -split '(?<=\\d)\\.\\.' }
    $at = [pscustomobject]@{ Top = [double]$y[0]; Bottom = [double]$y[1]; IsEmpty = $none }
    $now = [pscustomobject]@{ AutomationId = $f[1].Replace('>', [string][char]0x203A); ClassName = $f[2]; BoundingRectangle = $at; Name = $f[4] }
    $one = [pscustomobject]@{ Current = $now; Cached = $now; Up = $stack[$deep - 1]; Kids = (New-Object Collections.ArrayList); No = $all.Count }
    $one | Add-Member ScriptMethod GetRuntimeId { return 42, $this.No }
    if ($one.Up) { [void]$one.Up.Kids.Add($one) }
    $stack[$deep] = $one; $all += $one
  }
  return ,$all
}
$tree = New-Object psobject
$tree | Add-Member ScriptMethod GetParent { param($x) $x.Up }
$tree | Add-Member ScriptMethod GetLastChild { param($x) if ($x.Kids.Count) { $x.Kids[$x.Kids.Count - 1] } }
$tree | Add-Member ScriptMethod GetPreviousSibling { param($x) if ($x.Up) { $i = $x.Up.Kids.IndexOf($x); if ($i -gt 0) { $x.Up.Kids[$i - 1] } } }
${naming}
$script:seen = @{}
${Object.entries(pages).map(([name, all]) => `$script:tails = @{}; $script:tailNow = @{}
foreach ($one in (& $fake '${text(all)}')) { if ($one.Current.Name -ceq 'Read aloud') { '${name} ' + $one.Current.AutomationId + ' is ' + (Get-Key $one) } }`).join('\n')}
`)
const names = name => said.split('\n').filter(l => l.startsWith(name + ' ')).map(l => l.split(' is ')[1])
is('the recorded page can be read', !said.includes('ERR') && names('rest').length === 2, said.slice(0, 500))
is('an answer given in between has its own name', names('rest')[0] === aside, names('rest')[0])
is('the newest reply, its buttons below all rows, is known by the row above', names('rest')[1] === reply, names('rest')[1])
is('that row not in the page: no other reply is taken for it', names('scrolled')[1] === own, names('scrolled')[1])
is('what was said in a call stands in between: still that reply', names('called').at(-1) === reply, names('called').join(' '))
is('a later part under the same name is another reply', names('later')[1] === reply.replace(/:t\d+$/, ':t9999361') && names('later')[1] !== reply, names('later')[1])
is('a reply with a number for a name is known by it', names('numbered')[1] === `msg_${after}:t196609`, names('numbered')[1])
is('a turn without a word is no new reply', names('silent').at(-1) === reply, names('silent').join(' '))
is('the words of the person are no reply', names('person')[1] === own, names('person')[1])
is('its buttons in its own row again: the same reply', names('moved')[1] === reply, names('moved')[1])
end()
