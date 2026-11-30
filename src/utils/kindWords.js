/*
 * Writing back without reopening old fights (docs/pet-rules.md, sample 3 and 4). Starters to begin a reply, three small
 * promises, and a gentle second look at lines that can sting. It only ever asks: the words are never changed and sending
 * is never blocked. Grounded in research on responding to a partner's good news (Gable et al., 2004) and on turning
 * toward bids for connection (Gottman).
 */

export const STARTERS = ['I remember it like this…', 'Reading it now, I feel…', 'What I never told you…', 'Thank you for…']

export const PROMISES = [
  'Their memory, your memory. Both can be true.',
  'Old fights stay in the past. Save the “but you…” for a call.',
  'Say how it feels now, not who was right.',
]

// lines that tend to sound like an old argument, in English and Korean; matched on the reply only, never stored
const STINGS = [
  /\byou (?:always|never)\b/i,
  /\bbut you\b/i,
  /\byour fault\b/i,
  /\bwhy (?:did|didn['’]t|would|wouldn['’]t) you\b/i,
  /\byou should(?:n['’]t)? have\b/i,
  /\bwhatever\b/i,
  /(?:너는|넌|니가|네가)\s*(?:항상|맨날|늘|절대)/,
  /너\s*때문에/,
  /왜\s*그랬/,
  /(?:근데|그런데)\s*(?:너|넌|니가)/,
]

/** The first line in a reply that might sting, as { phrase, index }, or null. */
export function stingOf(text) {
  const s = String(text || '')
  let best = null
  for (const re of STINGS) {
    const m = re.exec(s)
    if (m && (!best || m.index < best.index)) best = { phrase: m[0], index: m.index }
  }
  return best
}

/** A short excerpt around the line, cut at word edges: { before, phrase, after }, with … where text was cut. */
export function stingExcerpt(text, sting, reach = 28) {
  const s = String(text || '')
  const start = Math.max(0, sting.index - reach)
  const end = Math.min(s.length, sting.index + sting.phrase.length + reach)
  let before = s.slice(start, sting.index)
  let after = s.slice(sting.index + sting.phrase.length, end)
  if (start > 0) before = `…${before.replace(/^\S*\s/, '')}`
  if (end < s.length) after = `${after.replace(/\s\S*$/, '')}…`
  return { before, phrase: sting.phrase, after }
}

/** Put a starter into the reply: on its own when empty, else on a new line after what's there. */
export function withStarter(text, starter) {
  const s = String(text || '').replace(/\s+$/, '')
  const lead = starter.replace(/…$/, ' ')
  return s ? `${s}\n${lead}` : lead
}
