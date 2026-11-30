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

export const MAX_DECO = 10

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
  hand: { label: 'Hand', css: "'Caveat', 'Comic Neue', cursive" },
  serif: { label: 'Serif', css: "'Literata', Georgia, serif" },
  clean: { label: 'Clean', css: "'Schibsted Grotesk', system-ui, sans-serif" },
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

/** Where an item sits, as CSS (the letter is an inline-size container, so cqw is its width). */
export function decoStyle(d) {
  const pos = d.at === 'b' ? { bottom: `calc(${d.y} * 100cqw)` } : { top: `calc(${d.y} * 100cqw)` }
  return { left: `${d.x * 100}%`, ...pos, transform: `translate(-50%, ${d.at === 'b' ? '50%' : '-50%'}) rotate(${d.r}deg)` }
}
