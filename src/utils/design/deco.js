/*
 * Decorations the sender places on a letter themselves, story-style: real paper pieces from the kit, their own words,
 * their own photos. Kept small and safe: at most MAX per letter, positions relative to the letter's width so they land
 * in the same place on any phone, and pinned to the top or the bottom of the letter so longer text doesn't push them
 * onto the words. cleanDeco runs on the server before a recipient ever sees one.
 *
 * An item: { id, kind: 'piece' | 'text' | 'photo', src?, text?, font?, color?, bg?, x, y, at: 't' | 'b', s, r }
 *   x: center, 0..1 of the letter's width; y: center, in letter widths from the top (at 't') or the bottom (at 'b')
 *   s: size (width for pieces and photos, font size for text) in letter widths; r: rotation in degrees
 */

export const MAX_DECO = 12

const STAMPS = ['plane', 'train', 'bus', 'ship', 'bike', 'music', 'flower', 'snow', 'coffee', 'moon', 'heart', 'city', 'beach', 'mountain', 'dog', 'cat', 'school', 'cake', 'rain', 'home', 'car', 'camera', 'pizza', 'holiday', 'sun']
const TAPES = ['masking', 'washi-grid', 'washi-sage', 'rose', 'kraft']
const FLOWERS = ['daisy', 'lavender', 'fern', 'rose', 'poppy', 'baby', 'leaf']

/** The pieces a sender can place, grouped the way the tray shows them. */
export const PIECES = [
  { group: 'Stamps', items: STAMPS.map((n) => `/paper/stamp-${n}.webp`) },
  { group: 'Tape', items: TAPES.map((n) => `/paper/tape-${n}.webp`) },
  { group: 'Pressed flowers', items: FLOWERS.map((n) => `/paper/flower-${n}.webp`) },
  { group: 'Seals and things', items: ['/paper/seal-oxblood.webp', '/paper/seal-navy.webp', '/paper/object-clip.webp', '/paper/object-ticket.webp', '/paper/object-postmark.webp'] },
]
const PIECE_SET = new Set(PIECES.flatMap((g) => g.items))

export const FONTS = {
  // Korean words fall through to a Korean face of the same kind (a hand for the hand, a myeongjo for the serif)
  hand: { label: 'Hand', css: "'Caveat', 'Nanum Pen Script', 'Comic Neue', cursive" },
  serif: { label: 'Serif', css: "'Literata', 'Gowun Batang', Georgia, serif" },
  clean: { label: 'Clean', css: "'Schibsted Grotesk', 'Gowun Dodum', system-ui, sans-serif" },
}

export const hasHangul = (t) => /[ᄀ-ᇿ㄰-㆏가-힯]/.test(String(t || ''))

/** Load the Korean faces once, only when some decoration actually has Korean in it. */
export function loadKoreanFaces() {
  if (typeof document === 'undefined' || document.getElementById('deco-ko-fonts')) return
  const l = document.createElement('link')
  l.id = 'deco-ko-fonts'
  l.rel = 'stylesheet'
  l.href = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&display=swap'
  document.head.appendChild(l)
}
export const COLORS = { ink: '#221D19', white: '#FFFFFF', amber: '#E09A1F', red: '#B23A3A', navy: '#1F2B4D' }
export const BGS = ['none', 'label']

// sizes in letter widths, per kind: [smallest, default, largest]
export const SIZE = { piece: [0.07, 0.24, 0.8], text: [0.035, 0.075, 0.2], photo: [0.16, 0.42, 0.9] }

const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d)
const isPhotoSrc = (v) => typeof v === 'string' && (/^media:[\w./-]{1,300}$/.test(v) || /^data:image\/(jpeg|png|webp);base64,/.test(v))

/** Only well-formed decorations survive; anything else is dropped, never guessed. */
export function cleanDeco(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const d of list) {
    if (!d || typeof d !== 'object' || out.length >= MAX_DECO) continue
    const kind = d.kind
    if (!SIZE[kind]) continue
    const base = {
      id: typeof d.id === 'string' ? d.id.slice(0, 40) : `d${out.length}`,
      kind,
      x: num(d.x, 0, 1, 0.5),
      y: num(d.y, 0, 6, 0.3),
      at: d.at === 'b' ? 'b' : 't',
      s: num(d.s, SIZE[kind][0], SIZE[kind][2], SIZE[kind][1]),
      r: num(d.r, -180, 180, 0),
    }
    if (kind === 'piece') {
      if (!PIECE_SET.has(d.src)) continue
      out.push({ ...base, src: d.src })
    } else if (kind === 'text') {
      const text = typeof d.text === 'string' ? d.text.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
      if (!text) continue
      out.push({ ...base, text, font: FONTS[d.font] ? d.font : 'hand', color: COLORS[d.color] ? d.color : 'ink', bg: BGS.includes(d.bg) ? d.bg : 'none' })
    } else if (kind === 'photo') {
      if (!isPhotoSrc(d.src)) continue
      out.push({ ...base, src: d.src })
    }
  }
  return out
}

/**
 * The paper's own pieces (the stamp, the tape, the pressed flower the design put there) that the sender picked up
 * and moved: kept as kit paths, hidden where the design put them, and placed again as decorations.
 */
export function cleanLift(list) {
  if (!Array.isArray(list)) return []
  return [...new Set(list.filter((v) => PIECE_SET.has(v)))].slice(0, MAX_DECO)
}
export const isKitPiece = (src) => PIECE_SET.has(src)
/** CSS that hides those pieces inside one letter (scoped by a class), never the sender's own copies (.dl-piece). */
export function liftCss(scope, lift) {
  return cleanLift(lift).map((src) => `.${scope} img[src="${src}"]:not(.dl-piece){visibility:hidden}`).join(' ')
}

/*
 * The design record: what a sender chose when decorating, with none of what they wrote or showed. Which kit pieces,
 * which lettering, ink and label, where each sits, how big and how turned; which of the paper's own pieces they moved;
 * and the letter it was on (its form, paper, kind and who they are to each other). Never the words (only how many
 * letters, and whether they're Korean), never a photo (only where it sits). Kept to learn which designs people make
 * (docs/design-data.md). cleanDesign runs again on the server, so only this shape is ever stored.
 */
const short = (src) => String(src).replace(/^\/paper\//, '').replace(/\.webp$/, '')
const KIT_SHORT = new Set([...PIECE_SET].map(short))
const word = (v) => (typeof v === 'string' && /^[a-z][a-z-]{0,23}$/.test(v) ? v : null)
const r2 = (v) => Math.round(Number(v) * 100) / 100

export function designRecord(deco, lift, ctx = {}) {
  const items = cleanDeco(deco).map((d) => {
    const base = { k: d.kind, x: r2(d.x), y: r2(d.y), at: d.at, s: r2(d.s), r: Math.round(d.r) }
    if (d.kind === 'piece') return { ...base, p: short(d.src) }
    if (d.kind === 'text') return { ...base, f: d.font, c: d.color, b: d.bg, n: d.text.length, ko: hasHangul(d.text) ? 1 : 0 }
    return base
  })
  return cleanDesign({ v: 2, items, lift: cleanLift(lift).map(short), form: ctx.form, paper: ctx.paper, section: ctx.section, bond: ctx.bond, slot: ctx.slot, away: ctx.away, season: ctx.season, leaver: ctx.leaver, span: ctx.span, length: ctx.length, photo: ctx.photo, voice: ctx.voice })
}

/** Only the design record's own shape survives (server and client alike). */
export function cleanDesign(rec) {
  if (!rec || typeof rec !== 'object' || !Array.isArray(rec.items)) return null
  const items = []
  for (const d of rec.items.slice(0, MAX_DECO)) {
    if (!d || !SIZE[d.k]) continue
    const base = { k: d.k, x: num(d.x, 0, 1, 0.5), y: num(d.y, 0, 6, 0.3), at: d.at === 'b' ? 'b' : 't', s: num(d.s, SIZE[d.k][0], SIZE[d.k][2], SIZE[d.k][1]), r: Math.round(num(d.r, -180, 180, 0)) }
    if (d.k === 'piece') { if (!KIT_SHORT.has(d.p)) continue; items.push({ ...base, p: d.p }) }
    else if (d.k === 'text') items.push({ ...base, f: FONTS[d.f] ? d.f : 'hand', c: COLORS[d.c] ? d.c : 'ink', b: BGS.includes(d.b) ? d.b : 'none', n: Math.round(num(d.n, 1, 80, 1)), ko: d.ko ? 1 : 0 })
    else items.push(base)
  }
  const lift = Array.isArray(rec.lift) ? [...new Set(rec.lift.filter((p) => KIT_SHORT.has(p)))].slice(0, MAX_DECO) : []
  if (!items.length && !lift.length) return null
  return {
    v: rec.v === 2 ? 2 : 1, items, lift, form: word(rec.form), paper: word(rec.paper), section: word(rec.section), bond: word(rec.bond), slot: typeof rec.slot === 'string' && /^[a-z0-9]{1,24}$/.test(rec.slot) ? rec.slot : null,
    // v2: the letter's context, kept for later use (docs/design-data.md); still no words, names or photos
    away: word(rec.away), season: word(rec.season), leaver: word(rec.leaver), span: word(rec.span), length: ['short', 'medium', 'long'].includes(rec.length) ? rec.length : null, photo: rec.photo ? 1 : 0, voice: rec.voice ? 1 : 0,
  }
}

/** Where an item sits, as CSS (the letter is an inline-size container, so cqw is its width). */
export function decoStyle(d) {
  const pos = d.at === 'b' ? { bottom: `calc(${d.y} * 100cqw)` } : { top: `calc(${d.y} * 100cqw)` }
  return { left: `${d.x * 100}%`, ...pos, transform: `translate(-50%, ${d.at === 'b' ? '50%' : '-50%'}) rotate(${d.r}deg)` }
}
