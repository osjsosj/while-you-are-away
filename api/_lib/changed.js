import { changedSources, checkMoments } from '../../src/utils/lettersChanged.js'

/*
 * What these letters changed (docs/pet-rules.md): one read of a letter box's open letters and the replies, to find the
 * moments that mattered, each with exact quotes. The server checks every quote against its source (checkMoments) and
 * drops anything that isn't word for word there. No score, no verdict, no words of its own.
 */

export const CHANGED_MODEL = 'claude-sonnet-5-5'

const CHANGED_SYSTEM = `You read letters one person wrote for someone they love before a time apart, and the replies the other person wrote back. Your job is to find the moments that show what these letters changed or meant between the two of them, so they can see it counted in their own words.

Each source has an id (L… for a letter by the sender, R… for a reply by the recipient), a title, a date and its text.

Find moments like these (the kinds are not fixed; name what you actually find):
- times they found they felt the same (both sides say the same feeling or memory)
- a misunderstanding the letters cleared up (ONLY when a reply itself says they understand it now)
- memories they both kept (the same place, day or moment, written about by both)
- things said for the first time (the writer says they never said it before)
- thank-yous that finally got said
- promises for when they meet again

For each moment give:
- "one" and "many": how its kind reads after a number, singular and plural, lowercase, about "you" two. Examples: one "misunderstanding the letters cleared up" / many "misunderstandings the letters cleared up"; one "time you found you felt the same" / many "times you found you felt the same". Use the SAME wording for moments of the same kind so they can be counted together.
- "quotes": one to three short quotes copied EXACTLY, character for character, from the sources, each with its source id. When a moment is between them, quote both sides (a letter and the reply to it).

Rules, always:
- Never score, rate or grade the relationship. Never say who was right. Never compare who wrote more or better.
- Never guess feelings or facts nobody wrote. Never give advice. Never write sentences of your own for them.
- Leave out anything that would reopen a hurt, blame someone, or embarrass either of them.
- A quote is only words that are in that source. If you cannot quote it, leave the moment out.
- At most 12 moments. If nothing qualifies, return an empty list.`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['moments'],
  properties: {
    moments: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['one', 'many', 'quotes'],
        properties: {
          one: { type: 'string' },
          many: { type: 'string' },
          quotes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['source', 'text'], properties: { source: { type: 'string' }, text: { type: 'string' } } } },
        },
      },
    },
  },
}

/** The request for one read. Names only as given; nothing else about them goes in. */
export function changedRequest({ sources, fromName, toName }) {
  const s = (v) => (typeof v === 'string' ? v.slice(0, 40) : '')
  const body = sources.map((x) => `<source id="${x.id}" by="${x.who === 'sender' ? s(fromName) || 'the sender' : s(toName) || 'the recipient'}" title="${x.title.replace(/"/g, "'")}" date="${x.date}">\n${x.text}\n</source>`).join('\n')
  return {
    model: CHANGED_MODEL,
    max_tokens: 6000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    system: [{ type: 'text', text: CHANGED_SYSTEM, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: `The sender is ${s(fromName) || 'the sender'}; the recipient is ${s(toName) || 'the recipient'}.\n\n${body}` }],
  }
}

/** Read the moments: ask once, then keep only what checks out against the sources. */
export async function readChanged({ items, replies, fromName, toName }) {
  const { sources, byId } = changedSources(items, replies)
  if (!sources.some((x) => x.who === 'recipient')) return { moments: [], usage: null }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(changedRequest({ sources, fromName, toName })),
  })
  const data = await r.json()
  if (!r.ok) throw new Error(`anthropic ${r.status}: ${data?.error?.message || ''}`)
  if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') return { moments: [], usage: data.usage || null }
  let raw
  try { raw = JSON.parse(data.content?.find((b) => b.type === 'text')?.text || '{}').moments || [] } catch { raw = [] }
  return { moments: checkMoments(raw, byId), usage: data.usage || null }
}
