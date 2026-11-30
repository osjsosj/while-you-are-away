/*
 * The pet that grows over the time apart (docs/pet-rules.md). Decided 2026-11-29: it grows by the calendar and is always
 * grown on the day they meet again; what the two of them write gives it things to keep. Nothing here can make it shrink,
 * sicken or wait: there's no wrong pace, no streak and no score.
 */
import { daysBetween } from './diary.js'
import { kitStamp, kitFlower } from './paperKit.js'

export const STAGES = ['egg', 'hatchling', 'young', 'grown']
// with no return date, the time apart is taken as this many days
const OPEN_ENDED = 90
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/**
 * The days each stage starts, from the day they part to the day they meet again. It hatches a week in (sooner for a short
 * time apart), is young about a third of the way through, and is grown on the return day itself.
 */
export function petSchedule(partDate, returnDate) {
  if (!isDate(partDate)) return null
  const span = isDate(returnDate) && daysBetween(partDate, returnDate) > 0 ? daysBetween(partDate, returnDate) : OPEN_ENDED
  const hatch = Math.max(1, Math.min(7, Math.floor(span / 4)))
  const young = Math.min(span - 1, Math.max(hatch + 1, Math.round(span * 0.375)))
  const grown = isDate(returnDate) && daysBetween(partDate, returnDate) > 0 ? returnDate : addDays(partDate, OPEN_ENDED)
  return { egg: partDate, hatchling: addDays(partDate, hatch), young: span > 2 ? addDays(partDate, young) : grown, grown }
}

/** Where the pet is on a given day: its stage, the next one and when, and how far through its growing it is (0..1). */
export function petStage(partDate, returnDate, today) {
  const s = petSchedule(partDate, returnDate)
  if (!s || !isDate(today)) return { stage: 'egg', next: null, nextOn: null, progress: 0, schedule: s }
  let i = 0
  for (let k = 1; k < STAGES.length; k++) if (today >= s[STAGES[k]]) i = k
  const total = Math.max(1, daysBetween(s.egg, s.grown))
  const progress = Math.min(1, Math.max(0, daysBetween(s.egg, today) / total))
  const next = STAGES[i + 1] || null
  return { stage: STAGES[i], next, nextOn: next ? s[next] : null, progress, schedule: s }
}

/**
 * The things it keeps. One for each letter that got a reply (not one per reply, so writing more never "farms" it), and
 * one for each letter the recipient wrote back for the days before they meet. Each is a piece of the paper kit tied to
 * that letter, so a keepsake always points at something the two of them actually wrote.
 */
export function petKeepsakes(items = [], replies = [], backLetters = []) {
  const firstReply = new Map()
  for (const r of replies) {
    if (!r?.item_id) continue
    const at = r.created_at || ''
    if (!firstReply.has(r.item_id) || at < firstReply.get(r.item_id)) firstReply.set(r.item_id, at)
  }
  const pieceFor = (it) => (it.stickers || []).map(kitStamp).find(Boolean) || kitFlower(it.id || it.label || '')
  const out = []
  for (const it of items) {
    if (!firstReply.has(it.id)) continue
    out.push({ id: `r:${it.id}`, kind: 'reply', letterId: it.id, letter: it.label || '', piece: pieceFor(it), at: firstReply.get(it.id) })
  }
  for (const b of backLetters) {
    if (!b?.id) continue
    out.push({ id: `b:${b.id}`, kind: 'back', letterId: b.id, letter: b.label || '', piece: pieceFor(b), at: b.writtenAt || '' })
  }
  return out.sort((a, b) => String(a.at).localeCompare(String(b.at)))
}
