/*
 * What these letters changed (docs/pet-rules.md, sample 7). Shared by the server (which asks the AI and checks every
 * quote) and the page (which groups and counts). A moment is { id, one, many, quotes: [{ who, source, text }], date }:
 * `one` and `many` are how its kind reads after a number ("1 misunderstanding the letters cleared up", "3 times you
 * found you felt the same"). No score, no verdict: only their own words, counted.
 */

const flat = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()
const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const words = (t) => (String(t || '').match(/[\p{L}\p{N}’']+/gu) || []).length

function hash(s) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0
  return h.toString(36)
}

/**
 * The sources the AI reads: each open, written letter (by the sender) and each reply (by the recipient), with a short id
 * it quotes from. Returns { sources: [{ id, who, title, date, text }], byId }.
 */
export function changedSources(items = [], replies = []) {
  const sources = []
  const labels = new Map()
  items.filter((it) => it.open && it.letter).forEach((it, i) => {
    labels.set(it.id, it.label)
    sources.push({ id: `L${i + 1}`, who: 'sender', title: it.label || '', date: it.opensOn || it.writtenOn || '', text: String(it.letter).slice(0, 6000) })
  })
  replies.filter((r) => r && r.body).forEach((r, i) => {
    sources.push({ id: `R${i + 1}`, who: 'recipient', title: labels.has(r.item_id) ? `Reply to “${labels.get(r.item_id)}”` : 'Reply', date: String(r.created_at || '').slice(0, 10), text: String(r.body).slice(0, 5000) })
  })
  return { sources, byId: new Map(sources.map((s) => [s.id, s])) }
}

/**
 * Only moments whose quotes are really there survive: each quote must be word for word (spacing, case and curly quotes
 * aside) in the source it names. A moment keeps at most three quotes and needs at least one.
 */
export function checkMoments(raw, byId) {
  const out = []
  const seen = new Set()
  for (const m of Array.isArray(raw) ? raw : []) {
    const one = String(m?.one || '').trim().slice(0, 70)
    const many = String(m?.many || '').trim().slice(0, 70)
    if (!one || !many) continue
    const quotes = []
    for (const q of Array.isArray(m.quotes) ? m.quotes : []) {
      const src = byId.get(q?.source)
      const text = String(q?.text || '').trim()
      if (!src || flat(text).length < 6 || !flat(src.text).includes(flat(text))) continue
      quotes.push({ who: src.who, source: src.title, text: text.slice(0, 300), date: isISO(src.date) ? src.date : '' })
      if (quotes.length === 3) break
    }
    if (!quotes.length) continue
    const id = hash(`${flat(many)}|${quotes.map((q) => flat(q.text)).join('|')}`)
    if (seen.has(id)) continue
    seen.add(id)
    const date = quotes.map((q) => q.date).filter(Boolean).sort().pop() || ''
    out.push({ id, one, many, quotes: quotes.map(({ who, source, text }) => ({ who, source, text })), date })
    if (out.length === 12) break
  }
  return out
}

/** Moments grouped by kind and counted, biggest first; hidden ones left out. */
export function groupMoments(moments = [], hidden = []) {
  const off = new Set(hidden)
  const groups = new Map()
  for (const m of moments) {
    if (off.has(m.id)) continue
    const key = flat(m.many)
    if (!groups.has(key)) groups.set(key, { one: m.one, many: m.many, moments: [] })
    groups.get(key).moments.push(m)
  }
  return [...groups.values()].sort((a, b) => b.moments.length - a.moments.length)
}

/** The plain counted facts beside them: letters written, replies, words to each other, days apart. */
export function changedFacts(items = [], replies = [], partDate, returnDate) {
  const letters = items.filter((it) => it.open ? !!it.letter : true)
  const wordCount = items.reduce((n, it) => n + words(it.letter), 0) + replies.reduce((n, r) => n + words(r.body), 0)
  const days = isISO(partDate) && isISO(returnDate) ? Math.round((Date.parse(returnDate) - Date.parse(partDate)) / 86400000) : null
  return { letters: letters.length, replies: replies.length, words: wordCount, days }
}

/** Whether there's enough to read yet: three replies, or the day they meet again with at least one. */
export function changedReady(replies = [], returnDate, today) {
  const n = replies.filter((r) => r && r.body).length
  return n >= 3 || (n >= 1 && isISO(returnDate) && isISO(today) && today >= returnDate)
}
