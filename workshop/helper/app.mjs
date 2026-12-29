// The helper's own decisions, without a page or a sound: the app is a word
// ("A:Pause": reply A is being read), its sound is fed in by hand.
import { is, end, limit, ROOM } from '../lib/say.mjs'
import { scriptOf, start, swap, tapeOf } from '../lib/helper.mjs'
const fake = `
$script:app='A:Read aloud'
$keep=[Tape].GetMethod('Keep',[Reflection.BindingFlags]'NonPublic,Static')
$fld={ param($n,$v) [Tape].GetField($n,[Reflection.BindingFlags]'NonPublic,Static').SetValue($null,$v) }
function Feed([double]$s){ if(-not [Tape].GetField('isOn',[Reflection.BindingFlags]'NonPublic,Static').GetValue($null)){return}; if([Tape].GetField('isMuted',[Reflection.BindingFlags]'NonPublic,Static').GetValue($null)){return}; & $fld 'loudTick' ([DateTime]::UtcNow.Ticks); $n=[int]($s*24000); $b=New-Object byte[] ($n*2); for($i=0;$i -lt $n;$i++){ $b[$i*2]=12 }; $box=New-Object object[] 1; $box[0]=$b.PSObject.BaseObject; [void]$keep.Invoke($null,$box) }
function Get-Folder { return '${ROOM}' }
$script:view='A'; $script:page=@('A'); $script:mic=$true
function Get-Key($b) { $b.Cached.AutomationId }
function Get-Scene { $sc=@{Pause=$null;Resume=$null;Target=$null;CanLoad=$script:mic;Others=@();Last=$null;Rows=@();Want=$null;IsBusy=(-not $script:mic);IsBlocked=$false}; if($script:mic){$script:hasMic=$true}; $id,$st=$script:app -split ':'; foreach($k in $script:page){ $n = if($k -eq $id){$st}else{'Read aloud'}; $o=[pscustomobject]@{ Cached=[pscustomobject]@{ Name=$n; AutomationId=$k } }; $sc.Last=$o; $sc.Rows+=$o; if($k -eq $script:view){$sc.Want=$o}; if($n -eq 'Pause'){$sc.Pause=$o}elseif($n -eq 'Resume'){$sc.Resume=$o}else{$sc.Others+=$o; if($k -eq $script:view){$sc.Target=$o}} }; if(-not $sc.Want){$sc.Want=$sc.Last}; $sc }
function Push-Button($b) { $script:app = $b.Cached.AutomationId + ':' + @{'Read aloud'='Pause';'Pause'='Resume';'Resume'='Pause'}[$b.Cached.Name] }
function Start-Tape { & $fld 'isMuted' $false; & $fld 'isOn' $true; & $fld 'loudTick' ([DateTime]::UtcNow.Ticks) }
$script:named='^[A-Z]$'
$script:sound=$false
function Test-Sounding { return $script:sound }
$script:q=$false
$script:noq=$false
function Set-Quiet { if($script:noq){return $false}; $script:q=$true; return $true }
function Set-Loud { $script:q=$false }
function Get-Quiet { return $script:q } 
$script:failing=$false
function Test-Failed { return $script:failing }
# The page here changes by an order only: there is nothing to wait for.
function Start-Sleep { }
`
const set = (word, code) => `  if ($line -like '${word}') { ${code}; [Console]::Out.WriteLine('= set'); continue }\n`
const rest = '$line.Substring($line.IndexOf(" ") + 1)'
const orders = [
  ['feed *', `Feed ([double]${rest})`], ['page *', `$script:page = ${rest}.Split(',')`], ['view *', `$script:view = ${rest}`],
  ['hold', '[Mic]::HeldAt = [DateTime]::UtcNow; [Mic]::Held = $true'], ['mic *', "$script:mic = $line -eq 'mic free'"], ['sound *', "$script:sound = $line -eq 'sound on'"],
  ['fail *', "$script:failing = $line -eq 'fail on'"], ['loud *', "$script:noq = $line -eq 'loud on'"], ['app *', `$script:app = ${rest}`],
  // As if that many seconds had gone by since the last press and since the microphone was let go.
  ['later *', `$s = -[double]${rest}; $script:pushedAt = $script:pushedAt.AddSeconds([Math]::Max($s, -($script:pushedAt - [DateTime]::MinValue).TotalSeconds)); if ($script:freeAt) { $script:freeAt = $script:freeAt.AddSeconds([Math]::Max($s, -($script:freeAt - [DateTime]::MinValue).TotalSeconds)) }`],
]
/** Each step: what to send and what must come back (null: nothing does), or how
 *  long to wait. A step of `orders` only sets the scene. A third part is asked about
 *  the answer too, and about what the helper said unasked since the one before: it
 *  gives what is wrong with it, or nothing. */
export const play = (steps, seconds = 45) => {
  limit(seconds)
  let script = scriptOf(tapeOf())
  script = swap(script, '$plain = [Glob', fake + '$plain = [Glob')
  script = swap(script, "  if ($line -like 'speed *')", orders.map(one => set(...one)).join('') + "  if ($line -like 'speed *')")
  script = swap(script, "[Console]::Out.WriteLine('= ' + $state)", "[Console]::Out.WriteLine('= ' + $state + ' app=' + $script:app)")
  let i = 0, told = []
  const next = () => {
    const step = steps[i]
    if (!step) return end()
    if (typeof step[0] === 'number') { i++; return setTimeout(next, step[0]) }
    helper.stdin.write(step[0] + '\n')
    if (step[1] === null) { i++; setTimeout(next, 60) }
  }
  const helper = start(script, line => {
    if (!line.startsWith('= ')) { told.push(line); return }
    const [what, want, more] = steps[i++], said = more?.(line.slice(2).replace(/ app=.*/, ''), told)
    told = []
    is(`${String(i).padStart(3)} ${what.padEnd(16)} ${line.slice(2)}`, want === 'set' ? line === '= set' : new RegExp(`^(?:${want})`).test(line.slice(2)), 'wanted ' + want)
    if (more) is(said || '      and the player takes it so', !said)
    next()
  })
  helper.stderr.on('data', d => is('the helper runs without errors', false, String(d).slice(0, 600)))
  helper.on('exit', () => { is('the helper is still there', false); end() })
  next()
}
