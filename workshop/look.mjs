// Whether the real app's page is still built as the helper expects. It only reads,
// through what Windows gives to screen readers, and presses nothing. It prints
// what it thinks of the parts, never a word of the conversation.
//   node look.mjs [<mod folder>]     with the naming of this version, else of the one in use
// The last line is the one to see before a version is called good: Claude must be
// at rest, as the newest reply has no buttons while it works.
import os from 'node:os'
process.env.MOD ??= process.argv[2] ?? `${os.homedir()}/.claude/dev-mods/${process.env.CLAUDE_CODE_SESSION_ID}/read-aloud-control`
const { isKept, news } = await import('./stage/keep.mjs'), { run, scriptOf } = await import('./lib/helper.mjs')
const said = await run(`
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$A = [System.Windows.Automation.AutomationElement]
$walker = [System.Windows.Automation.TreeWalker]::RawViewWalker
function Say($how, $what, $why) { '{0} | {1} | {2}' -f $how, $what, $(if ($why) { $why } else { '-' }) }
$app = @(Get-Process claude -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 })[0]
if (-not $app) { Say 'cannot tell now' 'the page' 'the app has no window open'; return }
$cache = New-Object System.Windows.Automation.CacheRequest
foreach ($p in $A::NameProperty, $A::AutomationIdProperty, $A::BoundingRectangleProperty) { $cache.Add($p) }
$isButton = New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
$root = $A::FromHandle($app.MainWindowHandle)
# The first look wakes the page up for screen readers; it is whole a moment later.
for ($try = 0; $try -lt 5; $try++) {
  $use = $cache.Activate(); try { $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $isButton) } finally { $use.Dispose() }
  if ($all.Count -gt 12) { break }; Start-Sleep -Milliseconds 700
}
$names = @(foreach ($one in $all) { $one.Cached.Name })
if ($names.Count -le 12) { Say 'cannot tell now' 'the page' 'it shows hardly any buttons'; return }

if ($names -ccontains 'Dictate') { Say 'ok' 'the microphone button is named "Dictate"' '' }
elseif ($names -cmatch 'dictati|^Connecting|^End voice mode$|^Turn (on|off) microphone$') { Say 'cannot tell now' 'the microphone button' 'the microphone is in use' }
else { Say 'changed' 'the microphone button' 'no button is named "Dictate"' }

$speak = @(); $lone = 0; $copies = 0
for ($i = 0; $i -lt $names.Count; $i++) {
  if ('Copy', 'Copied' -ccontains $names[$i]) { $copies++ }
  if ('Read aloud', 'Pause', 'Resume' -cnotcontains $names[$i]) { continue }
  $before = @($names[([Math]::Max(0, $i - 3))..([Math]::Max(0, $i - 1))])
  if ($before -ccontains 'Copy' -or $before -ccontains 'Copied') { $speak += $all[$i] } elseif ($names[$i] -ceq 'Read aloud') { $lone++ }
}
if ($speak.Count -and -not $lone) { Say 'ok' 'each speaker button stands just after Copy' "$($speak.Count) of them" }
elseif ($lone) { Say 'changed' 'the speaker buttons' "$lone stand elsewhere than after Copy" }
elseif ($names -clike 'Read aloud: *') { Say 'cannot tell now' 'the speaker buttons' 'a voice call is on' }
else { Say 'cannot tell now' 'the speaker buttons' "none in the page ($copies times Copy): Claude is at work, or no reply is in view" }

$rows = 0; $strip = $null; $other = 0; $scroll = $false
foreach ($one in $speak) {
  $up = $one; $name = ''
  for ($i = 0; $i -lt 4 -and -not $name; $i++) {
    $up = $walker.GetParent($up); if (-not $up) { break }
    $id = $up.Current.AutomationId
    if ($id -cmatch 'msg_[A-Za-z0-9]+|^_r_[a-z0-9]+_.*[^A-Za-z0-9_:-][A-Za-z0-9]' -or $id -cmatch '^_r_[a-z0-9]+_[A-Za-z]+:[A-Za-z0-9-]+') { $name = $id }
    elseif (-not $id -and $up.Current.ClassName -cmatch 'message-row') { $strip = $up; break }
  }
  if ($name) { $rows++ } elseif (-not $strip) { $other++ }
  for ($i = 0; $up -and $i -lt 16; $i++) { if ($up.Current.ClassName -cmatch 'overflow-y-auto') { $scroll = $true; break }; $up = $walker.GetParent($up) }
}
if (-not $speak.Count) { foreach ($what in 'the names of the rows', 'the scroll area', "the newest reply's strip") { Say 'cannot tell now' $what 'no speaker button to start from' }; return }
if ($other) { Say 'changed' 'the names of the rows' "$other speaker buttons stand in a row with no name known" }
elseif ($rows) { Say 'ok' 'the rows have names of the known forms' "$rows of them" }
else { Say 'cannot tell now' 'the names of the rows' 'only the newest reply has a speaker button now' }
if ($scroll) { Say 'ok' 'the scroll area is found above them' '' } else { Say 'changed' 'the scroll area' 'not found above the speaker buttons' }
if (-not $strip) { Say 'cannot tell now' "the newest reply's strip" 'its buttons stand in a named row now'; return }
# As the helper does: the nearest row of the page just above the strip.
$one = $strip; $found = ''
for ($i = 0; $i -lt 9 -and -not $found; $i++) {
  for ($side = $walker.GetPreviousSibling($one); $side; $side = $walker.GetPreviousSibling($side)) {
    if ($side.Current.ClassName -cnotmatch '(^| )relative( |$)' -or $side.Current.BoundingRectangle.IsEmpty) { continue }
    $gap = $one.Current.BoundingRectangle.Top - $side.Current.BoundingRectangle.Bottom
    $found = if ($gap -gt -60 -and $gap -lt 120) { 'near' } else { 'far' }; break
  }
  $one = $walker.GetParent($one); if (-not $one -or $one.Current.ClassName -cmatch 'overflow-y-auto') { break }
}
if ($found -eq 'near') { Say 'ok' "the newest reply's strip stands right below its row" '' }
elseif ($found) { Say 'cannot tell now' "the newest reply's strip" 'the row above it is not in the page: scrolled up' }
else { Say 'changed' "the newest reply's strip" 'no row is found above it' }
`)
const lines = said.split('\n').map(l => l.split(' | ')).filter(l => l.length === 3)
for (const [how, what, why] of lines) console.log(how.padEnd(17), what + (why === '-' ? '' : ' — ' + why))
// An error does not end the look: what came after it may still be right.
const isBroken = !lines.length || said.includes('ERR ')
if (isBroken) console.log('the look itself had an error; look once more:\n' + (said.split('\n').filter(l => l.startsWith('ERR')).join('\n') || said).slice(0, 800))
// The helper's own look, once, up to the names. Nothing in it presses a button. It works alone: the players' helper is left out of it.
const all = scriptOf(''), helper = all.slice(0, all.indexOf('function Push-Button(')).replaceAll('Get-Process no-such-app', 'Get-Process claude').replace('[Room]::Join()', '')
const told = (await run(helper + "\n$scene = Read-Scene\nif ($scene.Last) { 'last ' + $script:isTail + ' ' + $script:lastKey } else { 'none' }" + (helper.includes('public class Reply {') ? "\nif ($scene.Last) { [Reply]::Mark($scene.Last); 'open ' + [Reply]::IsOpen((Get-AppWindow)) + ' ' + (-not [double]::IsNaN([Reply]::Down($scene.Last))) }" : '') + (helper.includes("static void Keep(") ? "\nif ($scene.Last) { [Reply]::Window = Get-AppWindow; [Reply]::Keep('x', $scene.Last); Start-Sleep -Milliseconds 1200; 'way ' + ([Reply]::Home('x') -ne '') + ' ' + [Reply]::IsAway('x') }" : ''))).split('\n')
const known = told.findLast(l => /^(last|none)/.test(l)) ?? 'nothing said', open = told.findLast(l => l.startsWith('open '))
const how = known.startsWith('last True') || /^last False (msg_|[a-z]+:)/.test(known) ? 'ok' : known.startsWith('last') ? 'changed' : 'cannot tell now'
console.log(how.padEnd(17) + 'the helper knows the newest reply by its name — ' + known + (how === 'changed' ? ' (or it is scrolled up, out of the page)' : ''))
lines.push([how])
if (open) { const isGood = open === 'open 1 True'; lines.push([isGood ? 'ok' : 'changed']); console.log((isGood ? 'ok' : 'changed').padEnd(17), 'the page says which conversation is open, and where a reply stands' + (isGood ? '' : ' — ' + open)) }
// For "Go to reply". Never the name itself, and no link is opened.
const way = told.findLast(l => l.startsWith("way "))
if (way) { const isGood = way === "way True False"; lines.push([isGood ? "ok" : "changed"]); console.log((isGood ? "ok" : "changed").padEnd(17), "the way back to a conversation is known, and this one counts as open" + (isGood ? "" : " — " + way)) }
const drawing = isKept() ? news() : 'its copy could not be found, nothing was kept yet'
console.log((drawing ? drawing.includes('could not') ? 'cannot tell now' : 'changed' : 'ok').padEnd(17), 'the drawing code the stage tests use' + (drawing ? ` — ${drawing}: node ${import.meta.dirname.replaceAll('\\', '/')}/stage/keep.mjs` : ''))
process.exit(isBroken || lines.some(l => l[0] === 'changed') || drawing && !drawing.includes('could not') ? 1 : 0)
