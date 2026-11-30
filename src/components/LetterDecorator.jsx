import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DecoFace } from './DecoLayer'
import { PIECES, FONTS, COLORS, SIZE, MAX_DECO, cleanDeco, cleanLift, liftCss, isKitPiece, decoStyle, hasHangul, loadKoreanFaces } from '../utils/design/deco'
import { uploadMedia, compressImageBlob, NeedSignInError } from '../utils/media'

/*
 * Decorate a letter, story-style (docs/letter-design-rules.md): place real paper pieces, your own words and your own
 * photos on the letter. Drag to move; the round handle resizes and turns; tap the paper to let go.
 * The paper's own pieces (its stamp, tape, pressed flower) can be picked up and moved too: they're hidden where the
 * design put them (`lift`) and placed again as decorations.
 * `preview` is the letter itself (LetterPaper), drawn underneath; decorations are kept relative to its width.
 */

const uid = () => `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
// the paper's own kit pieces in a letter (not the sender's copies, not hidden ones)
const ownPieces = (lp) => [...lp.querySelectorAll('img')].filter((x) => !x.closest('.ld-layer') && !x.classList.contains('dl-piece') && isKitPiece(x.getAttribute('src')) && getComputedStyle(x).visibility !== 'hidden')
// how far a piece is turned on the page, from its transform
function tiltOf(el) {
  const m = getComputedStyle(el).transform.match(/matrix\(([^)]+)\)/)
  if (!m) return 0
  const [a, b] = m[1].split(',').map(Number)
  return Math.round((Math.atan2(b, a) * 180) / Math.PI)
}

export default function LetterDecorator({ initial = [], initialLift = [], preview, onDone, onCancel }) {
  const [items, setItems] = useState(() => cleanDeco(initial))
  const [lift, setLift] = useState(() => cleanLift(initialLift))
  const [sel, setSel] = useState(null)
  const [tray, setTray] = useState(null) // null | 'pieces' | 'text'
  const [draft, setDraft] = useState({ text: '', font: 'hand', color: 'ink', bg: 'none', editing: null })
  const [note, setNote] = useState('')
  const paper = useRef(null)
  const fileRef = useRef(null)
  const gesture = useRef(null)

  // the editing layer lives inside the letter itself, exactly where the recipient's layer will be: nothing to measure
  const [lpEl, setLpEl] = useState(null)
  useLayoutEffect(() => {
    const lp = paper.current?.querySelector('.lp') || null
    setLpEl(lp)
    if (lp && ownPieces(lp).length) setNote('The stamps and tape already on the letter move too. Drag one.')
  }, [])
  // Korean words get a Korean hand (or myeongjo, or gothic), loaded only when there are some
  const korean = hasHangul(draft.text) || items.some((d) => d.kind === 'text' && hasHangul(d.text))
  useEffect(() => { if (korean) loadKoreanFaces() }, [korean])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const box = () => paper.current?.querySelector('.lp')?.getBoundingClientRect() || paper.current?.getBoundingClientRect()
  const update = (id, patch) => setItems((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)))
  const full = items.length >= MAX_DECO

  // a new item lands in the middle of what's on screen
  const place = (item) => {
    if (full) { setNote(`That’s ${MAX_DECO}, the most one letter can hold. Remove one to add another.`); return }
    const r = box()
    const view = paper.current?.parentElement
    const mid = r && view ? (view.scrollTop + view.clientHeight / 2 - (r.top - view.getBoundingClientRect().top + view.scrollTop)) / r.width : 0.4
    const d = { id: uid(), x: 0.5, y: clamp(mid, 0.1, 3), at: 't', s: SIZE[item.kind][1], r: [-4, 3, -2, 5][items.length % 4], ...item }
    setItems((list) => [...list, d])
    setSel(d.id)
    setTray(null)
    setNote('')
  }

  const addText = () => {
    const text = draft.text.trim().slice(0, 80)
    if (!text) return
    if (draft.editing) { update(draft.editing, { text, font: draft.font, color: draft.color, bg: draft.bg }); setTray(null) } else place({ kind: 'text', text, font: draft.font, color: draft.color, bg: draft.bg })
    setDraft({ text: '', font: draft.font, color: draft.color, bg: draft.bg, editing: null })
  }

  const addPhoto = async (file) => {
    if (!file) return
    if (!file.type?.startsWith('image/')) { setNote('That isn’t a photo. Pick an image.'); return }
    setNote('Adding your photo…')
    try {
      const src = await uploadMedia(file)
      place({ kind: 'photo', src })
    } catch (err) {
      // signed out, or saving is down for a moment: keep a small copy in the draft instead of losing the photo.
      // It moves to your account the next time you're signed in and saving works (migrateDraftMedia).
      try {
        const blob = await compressImageBlob(file, 900, 0.8)
        if (!/^image\/(jpeg|png|webp)$/.test(blob.type)) throw err
        const src = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob) })
        place({ kind: 'photo', src })
      } catch {
        setNote(err instanceof NeedSignInError || !err?.message ? 'That photo couldn’t be added. Try another.' : err.message)
      }
    }
  }

  // pick up one of the paper's own pieces: every copy of it becomes a decoration where it sat, and the drag goes on
  const liftPiece = (e) => {
    const el = e.target
    const lp = paper.current?.querySelector('.lp')
    if (!lp || el.tagName !== 'IMG' || el.closest('.ld-layer') || !isKitPiece(el.getAttribute('src'))) return false
    const src = el.getAttribute('src')
    const copies = ownPieces(lp).filter((x) => x.getAttribute('src') === src)
    if (!copies.length) return false
    if (items.length + copies.length > MAX_DECO) { setNote(`That’s ${MAX_DECO}, the most one letter can hold. Remove one to move this.`); return true }
    const r = lp.getBoundingClientRect()
    const made = copies.map((x, i) => {
      const b = x.getBoundingClientRect()
      const cy = b.top + b.height / 2 - r.top
      const at = cy > r.height / 2 ? 'b' : 't'
      return { id: `${uid()}${i}`, kind: 'piece', src, x: clamp((b.left + b.width / 2 - r.left) / r.width, 0.02, 0.98), at, y: (at === 't' ? cy : r.height - cy) / r.width, s: clamp((x.offsetWidth || b.width) / r.width, SIZE.piece[0], SIZE.piece[2]), r: tiltOf(x) }
    })
    const d = made[Math.max(0, copies.indexOf(el))]
    setItems((list) => [...list, ...made])
    setLift((l) => cleanLift([...l, src]))
    setNote('')
    setSel(d.id)
    const cy = d.at === 'b' ? r.bottom - d.y * r.width : r.top + d.y * r.width
    gesture.current = { id: d.id, mode: 'move', r, cx: r.left + d.x * r.width, cy, sx: e.clientX, sy: e.clientY, d0: d, dist0: 1, ang0: 0 }
    return true
  }

  // drag to move; the handle resizes and turns (one finger, like a story)
  const start = (e, d, mode) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSel(d.id)
    const r = box()
    const cy = d.at === 'b' ? r.bottom - d.y * r.width : r.top + d.y * r.width
    const cx = r.left + d.x * r.width
    gesture.current = { id: d.id, mode, r, cx, cy, sx: e.clientX, sy: e.clientY, d0: d, dist0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, ang0: Math.atan2(e.clientY - cy, e.clientX - cx) }
  }
  const move = (e) => {
    const g = gesture.current
    if (!g) return
    const { r, d0 } = g
    if (g.mode === 'move') {
      const x = clamp(d0.x + (e.clientX - g.sx) / r.width, 0.02, 0.98)
      const yPx = clamp(g.cy - r.top + (e.clientY - g.sy), 0, r.height)
      const at = yPx > r.height / 2 ? 'b' : 't'
      update(g.id, { x, at, y: (at === 't' ? yPx : r.height - yPx) / r.width })
    } else {
      const dist = Math.hypot(e.clientX - g.cx, e.clientY - g.cy)
      const ang = Math.atan2(e.clientY - g.cy, e.clientX - g.cx)
      const [lo, , hi] = SIZE[d0.kind]
      update(g.id, { s: clamp(d0.s * (dist / g.dist0), lo, hi), r: Math.round((((d0.r + ((ang - g.ang0) * 180) / Math.PI) + 540) % 360) - 180) })
    }
  }
  const end = () => { gesture.current = null }

  const selected = items.find((d) => d.id === sel)
  const remove = () => { setItems((list) => list.filter((d) => d.id !== sel)); setSel(null) }
  const toFront = () => setItems((list) => [...list.filter((d) => d.id !== sel), selected])

  return createPortal(
    <div className="ld" role="dialog" aria-modal="true" aria-label="Decorate this letter">
      <header className="ld-top">
        <button type="button" className="ld-link" onClick={onCancel}>Cancel</button>
        <p className="ld-title">Decorate</p>
        <button type="button" className="ld-done" onClick={() => onDone(cleanDeco(items), cleanLift(lift))}>Done</button>
      </header>

      <div className="ld-view" onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div className="ld-paper" ref={paper} onPointerDown={(e) => { if (!liftPiece(e)) setSel(null) }}>
          {lift.length > 0 && <style>{liftCss('ld-paper', lift)}</style>}
          {preview}
          {lpEl && createPortal(
          <div className="ld-layer">
            {items.map((d) => (
              <span key={d.id} className={`ld-item${sel === d.id ? ' is-sel' : ''}`} style={decoStyle(d)} onPointerDown={(e) => start(e, d, 'move')}
                onDoubleClick={() => d.kind === 'text' && (setDraft({ text: d.text, font: d.font, color: d.color, bg: d.bg, editing: d.id }), setTray('text'))}>
                <DecoFace d={d} />
                {sel === d.id && <span className="ld-handle" role="slider" aria-label="Resize and turn" aria-valuenow={Math.round(d.s * 100)} tabIndex={0} onPointerDown={(e) => start(e, d, 'turn')} />}
              </span>
            ))}
          </div>,
          lpEl)}
        </div>
      </div>

      {note && <p className="ld-note" role="status">{note}</p>}

      {selected && !tray && (
        <div className="ld-selbar">
          {selected.kind === 'text' && <button type="button" onClick={() => { setDraft({ text: selected.text, font: selected.font, color: selected.color, bg: selected.bg, editing: selected.id }); setTray('text') }}>Edit</button>}
          <button type="button" onClick={toFront}>Bring forward</button>
          <button type="button" className="ld-del" onClick={remove}>Remove</button>
        </div>
      )}

      <nav className="ld-tools" aria-label="Add">
        <button type="button" onClick={() => setTray(tray === 'pieces' ? null : 'pieces')} aria-expanded={tray === 'pieces'}><span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 3h12v14H4z" strokeDasharray="2 2" /><path d="M7 7h6v5H7z" /></svg></span>Stamps</button>
        <button type="button" onClick={() => { setDraft((x) => ({ ...x, text: '', editing: null })); setTray(tray === 'text' ? null : 'text') }} aria-expanded={tray === 'text'}><span aria-hidden="true">Aa</span>Words</button>
        <button type="button" onClick={() => fileRef.current?.click()}><span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="1.5" /><path d="M3 13l4-4 3 3 2-2 5 5" /><circle cx="13" cy="8" r="1.3" /></svg></span>Photo</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = '' }} />
      </nav>

      {tray === 'pieces' && (
        <div className="ld-tray" role="group" aria-label="Paper pieces">
          {PIECES.map((g) => (
            <div key={g.group} className="ld-group">
              <p className="ld-group-name">{g.group}</p>
              <div className="ld-grid">
                {g.items.map((src) => (
                  <button key={src} type="button" className="ld-piece" onClick={() => place({ kind: 'piece', src })} aria-label={`Add ${src.split('/').pop().replace('.webp', '').replace(/-/g, ' ')}`}>
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tray === 'text' && (
        <div className="ld-tray ld-tray--text">
          <label htmlFor="ld-text" className="ld-group-name">Your words</label>
          <input id="ld-text" className="ld-input" value={draft.text} maxLength={80} autoFocus placeholder="bear, the doors!" onChange={(e) => setDraft({ ...draft, text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addText()}
            style={{ fontFamily: FONTS[draft.font].css }} />
          <div className="ld-row" role="radiogroup" aria-label="Lettering">
            {Object.entries(FONTS).map(([k, f]) => <button key={k} type="button" role="radio" aria-checked={draft.font === k} className="ld-chip" style={{ fontFamily: f.css }} onClick={() => setDraft({ ...draft, font: k })}>{f.label}</button>)}
          </div>
          <div className="ld-row" role="radiogroup" aria-label="Color">
            {Object.entries(COLORS).map(([k, c]) => <button key={k} type="button" role="radio" aria-checked={draft.color === k} aria-label={k} className="ld-swatch" style={{ background: c }} onClick={() => setDraft({ ...draft, color: k })} />)}
            <button type="button" role="switch" aria-checked={draft.bg === 'label'} className="ld-chip" onClick={() => setDraft({ ...draft, bg: draft.bg === 'label' ? 'none' : 'label' })}>On a label</button>
          </div>
          <button type="button" className="ld-add" onClick={addText} disabled={!draft.text.trim()}>{draft.editing ? 'Save words' : 'Add to the letter'}</button>
        </div>
      )}
    </div>,
    document.body,
  )
}
