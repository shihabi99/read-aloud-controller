// /clear in the middle of a reply; and one that was dropped halfway.
import { is, end, limit } from '../lib/say.mjs'; import { open, wait } from './open.mjs'
limit(55)
const d = await open(['msg_Z', 'msg_A']), { now } = d
const isHeard = async () => / tone$/.test(await d.says()) && await d.volume() > 0.5
d.title('while it is heard: its beginning is not on the new tape')
await d.press(); await d.heard(2.5); d.helper.stdin.write('forget\n'); await wait(50); await d.look(); await d.heard(0.8)
d.tell('end'); await d.until(() => now.state !== 'reading'); await wait(300); await d.look(); is('it does not count as whole', now.load !== '3', now.words)
await d.anew()
d.title('while it loads unheard; then the first reply of the new conversation comes')
await d.press(); await d.heard(1.3); await d.press(); await wait(300)
d.tell('page -'); await wait(200); d.helper.stdin.write('forget\n'); await wait(1200); await d.look(); is('it stays unheard', await d.volume() < 0.5)
d.tell('page msg_N'); await wait(300); await d.look(); await wait(300); is('and is not heard all at once as that one comes', !(await isHeard()), d.page.said.at(-1))
await d.click('msg_N'); is('the new one is read', await d.heard(1, 'msg_N') && now.state === 'reading', now.words); is('and heard', await isHeard(), d.page.said.at(-1))
d.title("another session's helper has the app's volume; the app drops the reading halfway")
d.tell('page msg_K msg_L'); await d.anew(); await d.press(); await d.heard(2.3)
await d.lab(`$script:lock = New-Object IO.FileStream ([Hush].GetField('note', [Reflection.BindingFlags]'NonPublic,Static').GetValue($null)), 'OpenOrCreate', 'ReadWrite', 'None'`)
await d.act('move -2'); await wait(500); await d.look(); d.tell('stop'); await wait(1500); await d.look()
is('it does not count as whole', now.load !== '3', now.words)
await d.lab('$script:lock.Dispose()'); await d.end(); end()
