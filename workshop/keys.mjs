// The shortcut, for real: pressed in a browser window of its own, with F24 in
// place of Space (F22 and F23 are held for the arrows, and not pressed). It must reach the helper once, type nothing, and not turn the
// text around. Takes the keyboard for some seconds: only where nobody is there.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process'
const MOD=process.env.MOD,TAPE_SOURCE='',room=fs.mkdtempSync(path.join(os.tmpdir(),'read-aloud-keys-'));const wait=ms=>new Promise(r=>setTimeout(r,ms))
const s=eval(fs.readFileSync(MOD+'/hooks/presser.ts','utf8').match(/PRESSER_SCRIPT = (`[\s\S]*`)/)[1]),from=s.indexOf('public static class Keys {'),own=s.slice(from,s.indexOf('public static class Ear {')).replaceAll('~','"').replace('Key = { 0x20, 0x25, 0x27 }','Key = { 0x87, 0x85, 0x86 }')
if(!own.includes('0x87, 0x85, 0x86')||!own.includes('keybd_event(0xE8, 0, 0'))throw Error('the shortcut is made another way now')
const bare=own.replace('class Keys','class Bare').replace(/keybd_event\(0xE8, 0, 0, UIntPtr\.Zero\);.*\n/,'\n')
fs.writeFileSync(room+'/keys.ps1','\ufeff'+`Add-Type -TypeDefinition @'
using System; using System.Threading; using System.Runtime.InteropServices;
${own}
${bare}
public static class Hand { public struct Q { public uint a, b; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Q q); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] static extern void keybd_event(byte k, byte c, uint f, UIntPtr x);
  public static uint Idle() { var q = new Q(); q.a = 8; GetLastInputInfo(ref q); return ((uint)Environment.TickCount - q.b) / 1000; }
  static void Key(byte k, byte c, bool up, bool ext) { keybd_event(k, c, (uint)((up ? 2 : 0) | (ext ? 1 : 0)), UIntPtr.Zero); Thread.Sleep(25); }
  public static void Press(bool f24) { Key(0xA2, 0x1D, false, false); Key(0xA1, 0x36, false, true); if (f24) { Key(0x87, 0x76, false, false); Key(0x87, 0x76, true, false); } Thread.Sleep(40); Key(0xA1, 0x36, true, true); Key(0xA2, 0x1D, true, false); }
  public static void Tap() { Key(0x12, 0x38, false, false); Key(0x12, 0x38, true, false); } }
'@
while ($null -ne ($l = [Console]::In.ReadLine())) { switch -wildcard ($l) {
 'idle' { "idle $([Hand]::Idle())" }  'front' { "front $([Hand]::GetForegroundWindow().ToInt64())" }  'to *' { [Hand]::Tap(); [void][Hand]::SetForegroundWindow([IntPtr][int64]$l.Substring(3)); Start-Sleep -Milliseconds 200; "front $([Hand]::GetForegroundWindow().ToInt64())" }
 'keys on' { [Keys]::Set($true); Start-Sleep -Milliseconds 300; "ours $([Keys]::IsOurs)" } 'keys off' { [Keys]::Set($false); Start-Sleep -Milliseconds 700; "ours $([Keys]::IsOurs)" }
 'bare on' { [Bare]::Set($true); Start-Sleep -Milliseconds 300; "ours $([Bare]::IsOurs)" } 'bare off' { [Bare]::Set($false); Start-Sleep -Milliseconds 700; "ours $([Bare]::IsOurs)" }
 'tap' { [Hand]::Press($false); 'tapped' } 'press' { [Hand]::Press($true); 'pressed' } } }`)
const p=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',room+'/keys.ps1'],{windowsHide:true});let keys=0,back=null,b='';p.stderr.on('data',d=>console.log('ERR',String(d).slice(0,500)));p.stdout.on('data',d=>{b+=d;let k;while((k=b.indexOf('\n'))>=0){const l=b.slice(0,k).trim();b=b.slice(k+1);if(l==='!key')keys++;else if(l)back?.(l)}})
const say=l=>new Promise(r=>{back=r;p.stdin.write(l+'\n')});let bad=0;const is=(what,ok,got)=>{console.log(ok?'   ok  ':'   BAD ',what,ok?'':'— '+JSON.stringify(got));if(!ok)bad++}
const idle=+(await say('idle')).split(' ')[1];if(idle<+(process.env.IDLE??300)){console.log('skipped: the computer is in use (idle '+idle+' s)');p.kill();process.exit(0)}
const was=(await say('front')).split(' ')[1];let e,w
try{
 e=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--no-first-run','--mute-audio','--user-data-dir='+room+'/edge','--remote-debugging-port=0','--window-position=40,40','--window-size=420,260','--app=data:text/html,<title>keys</title><textarea id=t autofocus style="width:90%"></textarea>'],{stdio:['ignore','ignore','pipe']})
 const port=await new Promise((d,x)=>{let t='';const k=setTimeout(()=>x(Error('no browser')),20000);e.stderr.on('data',c=>{t+=c;const m=/ws:\/\/[^:]+:(\d+)\//.exec(t);if(m){clearTimeout(k);d(m[1])}})})
 let tab;for(let i=0;i<60&&!tab;i++){tab=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page'&&t.url.startsWith('data:'));await wait(100)}
 w=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(d=>w.onopen=d);let n=0;const on=new Map();w.onmessage=m=>{const d=JSON.parse(m.data);on.get(d.id)?.(d)};const run=x=>new Promise(d=>{on.set(++n,r=>d(r.result?.result?.value));w.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression:x}}))})
 await run('window.focus();t.focus()');await wait(500);const front=(await say('front')).split(' ')[1];const has=await run('document.hasFocus()');if(!has){console.log('skipped: the test window did not get the keyboard',front,was);process.exitCode=0}
 else{const state=async()=>JSON.parse(await run('JSON.stringify([t.dir,t.value])'));const clean=()=>run('t.dir="";t.value="";t.focus()')
  await clean();await say('tap');await wait(200);const plain=await state();console.log('       Control and Shift alone turn the text here:',plain[0]==='rtl'?'yes':'no ('+plain[0]+')')
  is('it is free',(await say('bare on'))==='ours True');await clean();keys=0;await say('press');await wait(300);const b1=await state();console.log('       without the guard the text turns:',b1[0]==='rtl'?'yes':'no ('+b1[0]+')','heard',keys);await say('bare off')
  is('it is let go and taken again',(await say('keys on'))==='ours True');await clean();keys=0;await say('press');await wait(300);const b2=await state();is('heard once',keys===1,keys);is('the text stays as it is',b2[0]==='',b2);is('nothing is typed',b2[1]==='',b2)
  await say('press');await say('press');await wait(300);is('each press counts',keys===3,keys);await say('keys off');keys=0;await say('press');await wait(200);is('let go: not heard any more',keys===0,keys)}
}catch(x){console.log('BAD',x.message);bad++}finally{try{w?.send(JSON.stringify({id:99999,method:'Browser.close'}))}catch{}await wait(500);await say('to '+was);p.kill();e?.kill();await wait(500);try{fs.rmSync(room,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
console.log(bad?bad+' BAD':'all ok');process.exit(bad?1:0)
