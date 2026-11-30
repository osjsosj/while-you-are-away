/**
 * boxModel.js — turns a sender's draft into what the recipient may see on a given day.
 * Runs on the server (/api/box) so locked letters never leave it.
 */
import { stampFor, formatLong, daysBetween, normalizeUnlock, leaverOf } from './diary.js'
import { buildPetConfig } from './pet.js'
import { getPlan, planSlots } from './plan.js'
import { normalizeFilm } from './film.js'
import { cleanSignature } from './sky.js'
import { normalizeDecor, activeDecor, stickersFor } from './decor.js'
import { cleanPins } from './story.js'
import { boxLook } from './design/boxLook.js'
import { paperProfile } from './design/paperAtlas.js'
import { cleanDeco, cleanLift } from './design/deco.js'
import { cleanBackReplies } from './beforeMeet.js'

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Every item in the box with its unlock date (null = open any time). Content not filtered yet. */
export function allItems(draft) {
  const phase1 = draft.phase1 || {}
  const phase2 = draft.phase2 || {}
  const caps = draft.capsuleData || {}
  const start = isISO(phase1.startDate) ? phase1.startDate : null
  const items = []

  const end = isISO(phase1.endDate) ? phase1.endDate : null
  for (const slot of planSlots(getPlan(draft), start, end)) {
    items.push({ ...slot, hint: slot.hint || '', content: caps[slot.id] || {} })
  }

  const unlock = normalizeUnlock(draft.diaryUnlock || phase2.diaryUnlock)
  ;(Array.isArray(draft.diary) ? draft.diary : [])
    .filter((e) => e && e.writtenOn && (e.body || e.photo || e.voice || e.video))
    .forEach((e) => {
      const before = start ? Math.max(0, daysBetween(e.writtenOn, start)) : 0
      items.push({
        id: `d:${e.id}`,
        section: 'before',
        label: e.title || stampFor(e.writtenOn, start || '', 'I', leaverOf(phase1)),
        stamp: stampFor(e.writtenOn, start || '', 'I', leaverOf(phase1)),
        date: formatLong(e.writtenOn) + (e.writtenTime ? `, ${e.writtenTime}` : ''),
        writtenOn: e.writtenOn,
        opensOn: unlock === 'mirror' && start ? addDays(start, before) : null,
        content: { letter: e.body || '', prompt: e.prompt || '', photo: e.photo || null, voice: e.voice || null, video: e.video || null },
      })
    })
  return items
}

const MEDIA_FIELDS = ['photo', 'voice', 'video']

/** A letter counts once it has words or media. Unwritten letters never go in the box, sealed or open. */
export const isWritten = (c = {}) => !!((typeof c.letter === 'string' && c.letter.trim()) || MEDIA_FIELDS.some((f) => c[f]))

/**
 * The recipient's view for `today` (their local date). Locked items keep only their label and date.
 * Returns media refs that the caller turns into signed URLs.
 */
export function recipientView(draft, today) {
  const phase1 = draft.phase1 || {}
  const phase2 = draft.phase2 || {}
  const config = draft.generatedConfig || {}
  const decor = activeDecor(normalizeDecor(draft.decor || { style: 'night' }, ticketLetterIds(draft)))
  const written = allItems(draft).filter((it) => isWritten(it.content))
  const items = written.map((it) => {
    const open = !it.opensOn || it.opensOn <= today
    const base = { id: it.id, section: it.section, label: it.label, hint: it.hint || '', emoji: it.emoji || '', opensOn: it.opensOn, open }
    if (it.section === 'before') Object.assign(base, { stamp: it.stamp, date: it.date, writtenOn: it.writtenOn })
    if (!open) return base
    const c = it.content || {}
    const out = { ...base, letter: c.letter || '', prompt: c.prompt || '', note: typeof c.note === 'string' ? c.note.slice(0, 240) : '' }
    // the sender's own decorations, placed story-style in the editor
    const deco = cleanDeco(c.deco)
    if (deco.length) out.deco = deco
    const lift = cleanLift(c.lift)
    if (lift.length) out.lift = lift
    for (const f of MEDIA_FIELDS) if (c[f]) out[f] = c[f]
    // pieces of their story the sender set beside this letter
    const pins = cleanPins(c.pins).filter((pin) => pin.text !== it.label) // a letter started from a moment already carries it as its title
    if (pins.length) out.pins = pins
    out.empty = !out.letter && !MEDIA_FIELDS.some((f) => out[f])
    // a sticker or two picked from what this letter actually says (never invented: words must appear in it)
    if (decor.letterStickers && decor.style !== 'quiet' && out.letter) {
      const s = stickersFor(`${out.letter} ${out.note}`, 2, decor.motifs.map((m) => m.id))
      if (s.length) out.stickers = s
    }
    return out
  })
  // letters the sender never wrote are already left out; sealed ones keep only their label and date
  const visible = items.filter((it) => (it.open ? !it.empty : true))

  // the film opens with the first letters (the day they part); before that only its existence is known
  const film = normalizeFilm(draft.film)
  const start = isISO(phase1.startDate) ? phase1.startDate : null
  const filmOpen = film.photos.length > 0 && (!start || start <= today)

  return {
    box: {
      appName: config.chosenName || 'Your letter box',
      welcome: config.welcomeMessage || '',
      fromName: phase1.fromName || '',
      toName: phase1.toName || '',
      partDate: isISO(phase1.startDate) ? phase1.startDate : null,
      returnDate: isISO(phase1.endDate) ? phase1.endDate : null,
      theme: config.theme || null,
      accent: typeof draft.accent === 'string' && /^#[0-9a-f]{6}$/i.test(draft.accent) ? draft.accent : null,
      pet: buildPetConfig(phase2),
      signature: cleanSignature(draft.signature),
      decor,
      // colors, stamps and the months pattern from their story; only from what the sender put on letters
      look: boxLook(draft, written, (it) => !it.opensOn || it.opensOn <= today),
      sealVoice: typeof draft.sealVoice === 'string' && /^(media:|data:)/.test(draft.sealVoice) && !(draft.decor && draft.decor.off && draft.decor.off.sealVoice) ? draft.sealVoice : null,
      // the pair's keys for the paper atlas: who they are to each other, why apart, how they travel, the season (docs/paper-atlas.md)
      profile: paperProfile(draft),
      timeline: (phase2.timeline || []).filter((t) => t && t.label).map((t) => ({ date: t.date || '', label: t.label, emoji: t.emoji || '' })),
      // letters written back before they meet carry the replies, each under the letter it answered (docs/pet-rules.md)
      ...(draft.madeBack === 'before' ? { mode: 'before', backReplies: cleanBackReplies(draft.backReplies) } : {}),
    },
    items: visible,
    film: filmOpen ? { photos: film.photos.map((p) => ({ id: p.id, caption: p.caption, photo: p.photo })), voice: film.voice } : null,
  }
}

/** Accept the recipient's local date only if it is within a day of the server's UTC date. */
export function trustedToday(clientDate, now = new Date()) {
  const utc = now.toISOString().slice(0, 10)
  if (!isISO(clientDate)) return utc
  const diff = daysBetween(utc, clientDate)
  return Math.abs(diff) <= 1 ? clientDate : utc
}

/** Letters a ticket may dress: never-said, open-when and special-day letters. */
export function ticketLetterIds(draft) {
  const plan = getPlan(draft)
  return [...plan.anytime, ...plan.neverSaid, ...plan.occasions].map((x) => x.id)
}
