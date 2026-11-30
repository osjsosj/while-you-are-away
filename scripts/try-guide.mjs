/*
 * Real conversations with the planning guide and the writing companion, outside the app, to check they ask
 * (once, with a reason) for what makes letters theirs: photos, a voice note, letter photos, a signature.
 * A second model plays a made-up sender (Sam, writing to Emma, who leaves to study abroad).
 * Costs a few Haiku calls (well under $0.05). Needs ANTHROPIC_API_KEY in the environment or .env.local.
 * Run: node scripts/try-guide.mjs            (add --show to print the whole conversation)
 */
import { readFileSync, existsSync } from 'node:fs'
import { INTERVIEW_SYSTEM, COMPANION_SYSTEM } from '../api/claude.js'

const SHOW = process.argv.includes('--show')
function apiKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY
  for (const f of ['.env.local', '.env']) {
    if (!existsSync(f)) continue
    const m = readFileSync(f, 'utf8').match(/^ANTHROPIC_API_KEY\s*=\s*"?([^"\r\n]+)"?/m)
    if (m) return m[1].trim()
  }
  return ''
}
const KEY = apiKey()
if (!KEY) { console.log('No ANTHROPIC_API_KEY; nothing run.'); process.exit(0) }

async function ask(system, messages, max = 700) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: max, system, messages }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`${r.status} ${j?.error?.message || ''}`)
  return j.content?.find((b) => b.type === 'text')?.text || ''
}
const strip = (t) => t.replace(/<GATHERED>\d+<\/GATHERED>/g, '').replace(/<COMPLETE>[\s\S]*<\/COMPLETE>/, '[plan confirmed]').trim()

// ── 1. the planning guide ──
const phase1 = { fromName: 'Sam', toName: 'Emma', relationship: 'A partner', startDate: '2027-01-08', endDate: '2027-05-20', situation: 'Studying abroad: Emma leaves for a semester in Lisbon', letterWishes: ['Tonight', 'While we’re apart', 'Open when…', 'The day we meet again'], diaryUnlock: 'all', leaver: 'them' }
const SENDER = `You are Sam, 24, from Chicago, filling a letter box for your partner Emma, who leaves for a semester in Lisbon. You're talking to the planning guide. Answer in one or two short casual sentences, like texting. Facts you can use: you call her Em, she calls you bear; you always split pancakes at the diner on Clark at 2 a.m.; your first date was biking the Lakefront Trail on April 2, 2023; running joke: "we were never lost, just taking the long way"; you take the Red Line together. You want the night paper. If asked for photos or a voice note, say you'll add them later (don't attach anything). Agree to the plan the guide proposes. Never break character.`
const guide = []
const said = []
let msgs = [{ role: 'user', content: 'Hi! Let’s plan it.' }]
for (let turn = 0; turn < 18; turn++) {
  const reply = await ask(INTERVIEW_SYSTEM(phase1, '2026-11-29'), msgs, 2000)
  guide.push(strip(reply))
  if (SHOW) console.log(`\nGUIDE: ${strip(reply)}`)
  msgs.push({ role: 'assistant', content: reply })
  if (/<COMPLETE>/.test(reply)) break
  // the made-up sender answers (roles flipped for the model playing Sam)
  const flipped = msgs.map((m) => ({ role: m.role === 'user' ? 'assistant' : 'user', content: m.role === 'assistant' ? strip(m.content) : m.content }))
  const answer = (await ask(SENDER, flipped, 160)).trim() || 'Sounds good.'
  said.push(answer)
  if (SHOW) console.log(`SAM: ${answer}`)
  msgs.push({ role: 'user', content: answer })
}
const all = guide.join('\n').toLowerCase()
const count = (re) => guide.filter((g) => re.test(g.toLowerCase())).length
const raw = guide.join('\n')
const plan = (raw.match(/"neverSaid":\s*\[([\s\S]*?)\]/) || [])[1] || ''
const style = (raw.match(/"style":\s*"(\w+)"/) || [])[1] || ''
const checks = [
  ['asks for photos', count(/photo/)],
  ['says why photos (film / looks like theirs)', count(/photo[\s\S]{0,220}(film|first time|look like|yours|theirs)|(film|first time)[\s\S]{0,220}photo/)],
  ['asks for a voice note', count(/voice|record/)],
  ['says why the voice (plays on the seal)', count(/(voice|record)[\s\S]{0,220}(seal|first thing|hear)/)],
  ['mentions photo or voice on each letter', count(/each letter|every letter|on a letter|its own photo|letter can (carry|hold)/)],
  ['mentions signing by hand', count(/sign/)],
  ['asked the feel and kept her choice (night)', style === 'night' ? 1 : 0],
  ['3 or more never-said topics of their own', (plan.match(/"label"/g) || []).length >= 3 ? 1 : 0],
]
console.log(`\nPlanning guide: ${guide.length} replies${/\[plan confirmed\]/.test(all) ? ', plan confirmed' : ', did not finish'}`)
for (const [name, n] of checks) console.log(`  ${n ? 'yes' : 'NO '}  ${name}${n > 1 ? ` (${n} times)` : ''}`)

// ── 2. the writing companion ──
const summary = `From Sam to Emma (A partner).
Situation: Studying abroad: Emma leaves for a semester in Lisbon
They part 2027-01-08 and meet again 2027-05-20.
About them: they call each other "Em" and "bear"; things that remind them of each other: pancakes at the diner on Clark, the Red Line.
Letter box name: Em, the long way

Letters (section · title · opens · status):
- Tonight · Read this tonight · 2027-01-08 · written: "Text me when you land, even if it's 3 a.m. here."
- Open when… · Open when you can't sleep (For 3 a.m. thoughts) · any time · EMPTY
- Open when… · Open when you miss the diner · any time · EMPTY
- The day we meet again · The day we meet again · 2027-05-20 · EMPTY
- While we're apart: 18 still EMPTY (Week 1, Week 2, Week 3…)

First-night film (photos + a voice note that play the first time they open the box): not started.
Signature: not drawn yet.`
const c1 = await ask(COMPANION_SYSTEM(summary, '2026-11-29'), [{ role: 'user', content: 'I don’t know what to write for the can’t sleep one.' }])
const c2 = await ask(COMPANION_SYSTEM(summary, '2026-11-29'), [{ role: 'user', content: 'Help me with the diner one.' }])
if (SHOW) console.log(`\nCOMPANION (can't sleep): ${c1}\n\nCOMPANION (diner): ${c2}`)
console.log('\nWriting companion:')
console.log(`  ${/voice/i.test(c1) ? 'yes' : 'NO '}  invites a voice note for "can't sleep"${/voice[\s\S]{0,200}(hear|sound|words can|does what)/i.test(c1) ? ', with why' : ''}`)
console.log(`  ${/photo/i.test(c2) ? 'yes' : 'NO '}  invites a photo for the diner letter${/photo[\s\S]{0,200}(tuck|print|envelope|sit|on this letter)/i.test(c2) ? ', with why' : ''}`)
console.log(`  ${(c1.match(/photo|voice|video|sign/gi) || []).length <= 3 ? 'yes' : 'NO '}  doesn't stack asks into a checklist`)
