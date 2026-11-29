/*
 * The paper atlas (docs/paper-atlas.md): sorts each pair by plain keys and picks the real printed photos their letters get.
 * Only photos that exist (ATLAS_FILES, written by scripts/paper-kit/photos.py) are ever picked, so a missing one simply
 * leaves the paper as it was.
 */
import { ATLAS_FILES } from '../atlasFiles.js'
import { kitTheme } from '../paperKit.js'
import { leaverOf } from '../diary.js'

const HAVE = new Set(ATLAS_FILES)
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s)

/** A photo's URL if it exists, else null. */
export const atlasUrl = (id) => (HAVE.has(id) ? `/paper/atlas/${id}.webp` : null)

/** US seasons by month. */
export function seasonOf(iso) {
  if (!isDate(iso)) return null
  const m = Number(iso.slice(5, 7))
  return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall'
}

const BOND = { 'A partner': 'partner', 'A parent': 'family', 'A child': 'family', 'A friend': 'friend' }
const AWAY = new Set(['military', 'study', 'work', 'move', 'distance', 'other'])
const TRAVEL_FOR = { military: 'bus', move: 'car' }

/**
 * The pair's keys, from what the sender told us. Plain words only: no names, no text.
 * draft: the sender's draft (server side, in recipientView).
 */
export function paperProfile(draft = {}) {
  const p1 = draft.phase1 || {}
  const away = AWAY.has(p1.reasonId) ? p1.reasonId : 'other'
  const ticket = draft.decor?.ticket?.kind
  const travel = ['plane', 'train', 'bus'].includes(ticket) ? ticket : TRAVEL_FOR[away] || 'plane'
  const hours = draft.story?.stats?.talkHours
  const night = !hours || !Number.isInteger(hours.start) ? true : hours.start >= 21 || (Number.isInteger(hours.end) && hours.end <= 4)
  const start = isDate(p1.startDate) ? p1.startDate : null
  const end = isDate(p1.endDate) ? p1.endDate : null
  const days = start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) : null
  return {
    leaver: leaverOf(p1),
    bond: BOND[p1.relationship] || 'friend',
    away,
    travel,
    season: seasonOf(start),
    hour: night ? 'night' : 'day',
    span: days === null ? 'open' : days <= 35 ? 'short' : days <= 120 ? 'season' : 'long',
  }
}

/** The travel key when no profile came with the box (older boxes, previews). */
const travelOf = (box) => box.profile?.travel || (['plane', 'train', 'bus', 'car'].includes(box.transport) ? box.transport : 'plane')

// the mood of an "Open when…" reason, from its words (first match wins)
const MOODS = [
  ['night', /sleep|3 ?a\.?m|night|awake|insomnia|dark/],
  ['tea', /sick|ill|cold|flu|fever|hurt/],
  ['cake', /birthday/],
  ['rain', /bad day|sad|cry|hard|down|stress|tired|rain|anxious|worr/],
  ['home', /miss|lonely|homesick|alone|home/],
  ['lights', /happy|good news|proud|celebrat|did it|brave|won|pass|got the job/],
  ['sunday', /bored|weekend|sunday|lazy|morning off/],
  ['walk', /angry|mad|fight|upset|frustrat/],
  ['morning', /first|new|start|nervous|interview|exam/],
]
export function moodOf(label = '') {
  const t = String(label).toLowerCase()
  return MOODS.find(([, re]) => re.test(t))?.[0] || 'letters'
}

const OCCASIONS = [
  ['birthday', /birthday|bday/],
  ['thanksgiving', /thanksgiving/],
  ['holiday', /christmas|holiday|hanukkah|xmas/],
  ['newyear', /new year/],
  ['graduation', /graduat|commencement/],
  ['anniversary', /anniversary|valentine/],
]
export function occasionOf(label = '') {
  const t = String(label).toLowerCase()
  return OCCASIONS.find(([, re]) => re.test(t))?.[0] || null
}

/**
 * The printed photo for one letter's form, or null. form: the form name from letterForm; head: its head data.
 * A photo the sender added always wins; the caller shows this only where the paper would otherwise be empty.
 */
export function atlasFor(form, head, item, box) {
  const travel = travelOf(box)
  switch (form) {
    // the recipient's tonight: their seat if they're the one leaving, what they see from home if the sender is
    case 'ticket': return box.profile?.leaver === 'sender' ? atlasUrl(`stay-${travel}`) : atlasUrl(`window-${travel}-night`)
    case 'sealed': return atlasUrl(`reunion-${travel}`)
    case 'envelope': return atlasUrl(`liner-${moodOf(item.label)}`) || atlasUrl('liner-letters')
    case 'card': { const o = occasionOf(item.label); return o ? atlasUrl(`card-${o}`) : null }
    case 'postcard': {
      const theme = kitTheme(head?.sticker)
      return (theme && atlasUrl(`postcard-${theme}`)) || atlasUrl(`postcard-${seasonOf(item.opensOn) || box.profile?.season || seasonOf(box.partDate)}`)
    }
    default: return null
  }
}

/** The season's light across every letter (the season they part in). */
export const lightFor = (box) => atlasUrl(`light-${box.profile?.season || seasonOf(box.partDate)}`)

/** The first picture in the recipient's letter box. */
export function heroFor(profile) {
  if (!profile) return null
  const away = profile.away === 'other' ? 'distance' : profile.away
  return atlasUrl(`hero-${profile.bond}-${away}`) || atlasUrl(`hero-${profile.bond}-distance`) || atlasUrl(`hero-${profile.bond}-other`)
}
