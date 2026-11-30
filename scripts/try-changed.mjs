/* One real read of "What these letters changed" on the sample story, to check what it finds and what it costs.
 * Costs a few cents (Sonnet 5.5). Needs ANTHROPIC_API_KEY:  node --env-file=.env.local scripts/try-changed.mjs */
import { DRAFT } from './shots/story.mjs'
import { recipientView } from '../src/utils/boxModel.js'
import { readChanged } from '../api/_lib/changed.js'
import { groupMoments } from '../src/utils/lettersChanged.js'

const view = recipientView(DRAFT, '2027-03-31')
const open = view.items.filter((i) => i.open && i.letter)
const pick = (n) => open[n % open.length]
// replies written to probe it: a misunderstanding cleared up, a shared memory, a first-time thank-you, and a sore line it should leave out
const replies = [
  { item_id: pick(0).id, body: 'I thought you were in a hurry to leave that night. Reading this, I finally get why you packed so early. I’m sorry I was cold at the station.', created_at: '2026-12-10T05:00:00Z' },
  { item_id: pick(1).id, body: 'I remember the long way home too. I wasn’t laughing at the wind, I was laughing because you kept apologizing to it.', created_at: '2026-12-20T04:00:00Z' },
  { item_id: pick(2).id, body: 'I never told you this, but the Ventra card is still in my coat. I touch it on the train every morning.', created_at: '2027-01-15T13:00:00Z' },
  { item_id: pick(3).id, body: 'You always made us late though. Whatever.', created_at: '2027-02-02T22:00:00Z' },
]
const t = Date.now()
const { moments, usage } = await readChanged({ items: view.items, replies, fromName: view.box.fromName, toName: view.box.toName })
const cost = usage ? (usage.input_tokens * 2 + (usage.cache_read_input_tokens || 0) * 0.1 + (usage.cache_creation_input_tokens || 0) * 2.5 + usage.output_tokens * 10) / 1e6 : 0
console.log(`letters read: ${open.length}, replies: ${replies.length}, ${((Date.now() - t) / 1000).toFixed(1)}s`)
console.log('usage', JSON.stringify(usage), `≈ $${cost.toFixed(4)}`)
for (const g of groupMoments(moments)) {
  console.log(`\n${g.moments.length} ${g.moments.length === 1 ? g.one : g.many}`)
  for (const m of g.moments) for (const q of m.quotes) console.log(`   ${q.who} (${q.source}): “${q.text}”`)
}
