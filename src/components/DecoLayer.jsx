import { useEffect } from 'react'
import { FONTS, COLORS, decoStyle, hasHangul, loadKoreanFaces } from '../utils/design/deco'
import { useMediaUrl } from '../utils/media'

/*
 * The sender's own decorations on a letter (utils/design/deco.js), drawn over the paper.
 * Positions use the letter's width (cqw: .lp is an inline-size container), so they land in the same place on any phone.
 */

/** One item's face (shared by the read-only layer and the editor). */
export function DecoFace({ d }) {
  if (d.kind === 'text') {
    return (
      <span className={`dl-text${d.bg === 'label' ? ' dl-text--label' : ''}`} style={{ fontFamily: FONTS[d.font]?.css, color: COLORS[d.color], fontSize: `calc(${d.s} * 100cqw)` }}>{d.text}</span>
    )
  }
  if (d.kind === 'photo') return <DecoPhoto src={d.src} s={d.s} />
  return <img className="dl-piece" src={d.src} alt="" draggable="false" style={{ width: `calc(${d.s} * 100cqw)` }} />
}

function DecoPhoto({ src, s }) {
  // the recipient gets a signed { url }; the sender's own previews resolve a media: ref
  const ref = typeof src === 'string' ? src : null
  const resolved = useMediaUrl(ref)
  const url = typeof src === 'object' && src ? src.url : resolved
  return (
    <span className="dl-photo" style={{ width: `calc(${s} * 100cqw)` }}>
      {url ? <img src={url} alt="" draggable="false" /> : <span className="dl-photo-empty" />}
    </span>
  )
}

/** The read-only layer on a letter. */
export default function DecoLayer({ items }) {
  const korean = !!items?.some((d) => d.kind === 'text' && hasHangul(d.text))
  useEffect(() => { if (korean) loadKoreanFaces() }, [korean])
  if (!items?.length) return null
  return (
    <div className="dl-layer" aria-hidden="true">
      {items.map((d) => <span key={d.id} className="dl-item" style={decoStyle(d)}><DecoFace d={d} /></span>)}
    </div>
  )
}
