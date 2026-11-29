/*
 * The letter paper kit: real-looking engraved stamps, tape, pressed flowers and paper surfaces (made with Higgsfield and
 * ChatGPT, see scripts/paper-kit/). On letters they take the place of emoji stickers: a sticker whose theme has a stamp
 * becomes that stamp, and a sticker without one is simply left off the paper. Fewer, truer things.
 */

// sticker id → engraved stamp, by what the sticker shows. The first match wins, so specific themes come first.
const STAMPS = [
  ['cake', /birthday-cake|cupcake|shortcake|party-popper|balloon|partying/],
  ['holiday', /christmas-tree|wrapped-gift|sparkler/],
  ['heart', /heart|love-letter|love-you|kissing|two-hearts|revolving/],
  ['plane', /airplane|small-airplane|airport/],
  ['train', /train|railway|locomotive|metro|monorail|tram|light-rail/],
  ['bus', /^bus$|bus-stop|oncoming-bus|minibus|trolleybus/],
  ['car', /automobile|sport-utility|racing-car|motorway|fuel-pump/],
  ['ship', /ferry|ship|sailboat|motor-boat|speedboat|anchor/],
  ['bike', /bicycle/],
  ['pizza', /pizza|hamburger|hot-dog|french-fries/],
  ['dog', /dog|poodle/],
  ['cat', /cat(-|$)|^cat/],
  ['school', /graduation|school|books|open-book|closed-book|notebook|backpack|-book$/],
  ['camera', /camera|film-frames|film-projector|framed-picture/],
  ['music', /microphone|musical|headphone|guitar|radio|piano/],
  ['coffee', /hot-beverage|coffee|pancakes|doughnut|croissant|custard/],
  ['flower', /blossom|bouquet|rose$|tulip|sunflower|hibiscus|white-flower|cherry-blossom/],
  ['rain', /umbrella|rain|lightning/],
  ['beach', /beach|desert-island|water-wave|palm-tree/],
  ['mountain', /national-park|camping|^mountain$|sunrise-over-mountains/],
  ['snow', /snow|evergreen/],
  ['home', /^house|houses|home/],
  ['city', /cityscape|office-building|classical-building|bridge-at-night/],
  ['sun', /^sun$|sunrise|sun-with-face|sun-behind/],
  ['moon', /moon|night-with-stars|star$|glowing-star|shooting-star|milky-way/],
]

/** The theme a sticker belongs to (plane, coffee, snow…), or null. Shared by stamps and the photo atlas. */
export function kitTheme(stickerId) {
  if (typeof stickerId !== 'string' || !stickerId) return null
  return STAMPS.find(([, re]) => re.test(stickerId))?.[0] || null
}

/** The engraved stamp for a sticker, or null when the kit has none for it. */
export function kitStamp(stickerId) {
  const theme = kitTheme(stickerId)
  return theme ? `/paper/stamp-${theme}.webp` : null
}

const pick = (list, seed = '') => {
  let h = 0
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return list[h % list.length]
}

// what holds a photo on each paper; scrapbook photos are clipped, the others taped
const HOLDS = {
  night: ['/paper/tape-masking.webp', '/paper/tape-washi-grid.webp'],
  scrapbook: ['/paper/object-clip.webp', '/paper/tape-kraft.webp'],
  flowers: ['/paper/tape-rose.webp', '/paper/tape-washi-sage.webp'],
}
/** Tape (or a paper clip) for a photo on this paper, the same one for the same letter. Quiet paper has none. */
export const kitTape = (style, seed = '') => (HOLDS[style] ? pick(HOLDS[style], seed) : null)

const FLOWERS = ['daisy', 'lavender', 'fern', 'rose', 'poppy', 'baby', 'leaf'].map((f) => `/paper/flower-${f}.webp`)
/** A pressed flower for the flowers paper, the same one for the same letter. */
export const kitFlower = (seed = '') => pick(FLOWERS, seed)
