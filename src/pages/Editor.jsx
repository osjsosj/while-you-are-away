import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDraft, saveDraft } from '../utils/storage'
import { getPlan, normalizePlan, planSlots, SCHEDULES, SECTION_INFO, suggestedCount } from '../utils/plan'
import { formatLong, localISODate } from '../utils/diary'
import FlowFrame from '../components/FlowFrame'
import MomentMedia from '../components/MomentMedia'
import Companion from '../components/Companion'
import FilmEditor from '../components/FilmEditor'
import SignaturePad from '../components/SignaturePad'
import { Motif, StyleSwatch } from '../components/Decor'
import SignInModal from '../components/SignInModal'
import { uploadMedia, NeedSignInError, useMediaUrl } from '../utils/media'
import { useRecorder, fmtSeconds } from '../utils/useRecorder'
import { STYLES, TICKETS, stickerId, stickerLabel, stickersFor } from '../utils/decor'
import { buildSummary, isFilled } from '../utils/summary'
import { cleanPins, draftWithStory, letterFromFinding, storyFindings, storyFromDraft, stickersToDraw } from '../utils/story'
import { allItems, isWritten, recipientView } from '../utils/boxModel'
import { explainLook } from '../utils/design/boxLook'
import { drawSticker, PaymentRequiredError, SignInRequiredError } from '../utils/aiService'
import { ChatInvite, FindingsPanel, PinList, StoryEntry } from '../components/StoryFinds'
import { loadLocalChat } from '../utils/chat/local'
import DesignWhy from '../components/DesignWhy'
import { BEFORE_INFO } from '../utils/beforeMeet'
import LetterPaper from '../components/LetterPaper'
import LetterDecorator from '../components/LetterDecorator'
import { designRecord } from '../utils/design/deco'
import { paperProfile } from '../utils/design/paperAtlas'
import { track } from '../utils/track'
import { kitStamp } from '../utils/paperKit'
import '../styles/editor.css'
import './diary.css'
import { letterForm, marginNotes, firstsOf } from '../utils/design/letterForm'
import { sheetStyle } from '../utils/design/paperStyle'
import { useStoryFonts } from '../components/storyLook'

/* Step 4: write. The letter box is laid out the way it will open, section by section. */

const SECTIONS = ['tonight', 'scheduled', 'never', 'anytime', 'occasions', 'last']
const ADDABLE = { never: 'neverSaid', anytime: 'anytime', occasions: 'occasions' }
const ADD_PLACEHOLDER = {
  never: 'The night we first met',
  anytime: 'Open when you can’t sleep',
  occasions: 'Your birthday',
}

export default function Editor() {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(() => {
    // a story found before the box had a plan: make its letters now, once
    const d = getDraft()
    if (d.storyPending) saveDraft({ ...(draftWithStory(d, d.story) || {}), storyPending: false })
    return getDraft()
  })
  const [openId, setOpenId] = useState(null)
  const [companionOpen, setCompanionOpen] = useState(false)
  const [seed, setSeed] = useState('')
  const [finds, setFinds] = useState(null) // null, or { target: a letter id or null }

  const update = (patch) => {
    saveDraft(patch)
    setDraft(getDraft())
  }

  const p1 = draft.phase1 || {}
  const plan = useMemo(() => getPlan(draft), [draft])
  const caps = useMemo(() => draft.capsuleData || {}, [draft.capsuleData])
  const slots = useMemo(() => planSlots(plan, p1.startDate, p1.endDate), [plan, p1.startDate, p1.endDate])
  const filled = slots.filter((s) => isFilled(caps[s.id])).length
  const diary = Array.isArray(draft.diary) ? draft.diary : []
  // the weekly funnel counts how far people get into writing: the 1st, 3rd and 5th letter, once each per browser
  useEffect(() => {
    for (const n of [1, 3, 5]) {
      if (filled < n) break
      const key = `wya_written_${n}`
      try { if (localStorage.getItem(key)) continue; localStorage.setItem(key, '1') } catch { continue }
      track('letters_written', { step: n })
    }
  }, [filled])
  const name = draft.generatedConfig?.chosenName || draft.phase2?.appName || 'Your letter box'

  const setPlan = (next) => update({ plan: normalizePlan(next) })
  const setCap = (id, patch) => update({ capsuleData: { ...(getDraft().capsuleData || {}), [id]: { ...(getDraft().capsuleData?.[id] || {}), ...patch } } })

  const summary = useCallback(() => buildSummary(getDraft()), [])

  // what we found in their chats: letters made from it in advance, and pins on letters
  // the chat story and what they told the planning guide, together
  const story = useMemo(() => storyFromDraft(draft), [draft])

  // moments the sticker library had nothing for: draw one each, in this box's art style (a few per visit)
  const drawing = useRef(false)
  useEffect(() => {
    const todo = stickersToDraw(story, getDraft().drawTried || [])
    if (!todo.length || drawing.current) return
    drawing.current = true
    const written = allItems(getDraft()).filter((it) => isWritten(it.content))
    const art = explainLook(getDraft(), written)?.look?.art || 'flat'
    ;(async () => {
      for (const t of todo) {
        const d = getDraft()
        const tried = [...(d.drawTried || []), t.id]
        try {
          const { id } = await drawSticker(t.subject, art)
          saveDraft({ drawTried: tried, drawnStickers: { ...(d.drawnStickers || {}), [t.id]: id } })
        } catch (err) {
          // signed out or out of free drawings: stop for now and try again next visit
          if (err instanceof SignInRequiredError || err instanceof PaymentRequiredError) break
          saveDraft({ drawTried: tried })
        }
        setDraft(getDraft())
      }
      drawing.current = false
    })()
  }, [story])
  const takeStory = (raw) => {
    const patch = draftWithStory(getDraft(), raw)
    if (patch) update(patch)
  }
  const chatWaiting = useMemo(() => !!loadLocalChat(), [])
  const loadSampleStory = async () => {
    const { SAMPLE_STORY } = await import('./lab/sampleStory')
    takeStory(SAMPLE_STORY)
  }
  const pinnedOn = useMemo(() => {
    const out = {}
    for (const sl of slots) for (const pin of caps[sl.id]?.pins || []) (out[`${pin.kind}:${pin.ref}`] ||= []).push(sl.label)
    return out
  }, [slots, caps])
  const letterFor = useMemo(() => Object.fromEntries([...plan.neverSaid, ...plan.anytime].filter((x) => x.from).map((x) => [x.from, { id: x.id, label: x.label }])), [plan])
  const pinTo = (id, pin) => setCap(id, { pins: cleanPins([...(getDraft().capsuleData?.[id]?.pins || []), pin]) })
  const unpinFrom = (id, pin) => setCap(id, { pins: (getDraft().capsuleData?.[id]?.pins || []).filter((x) => !(x.kind === pin.kind && x.ref === pin.ref)) })
  const startFrom = (item) => {
    const l = letterFromFinding(item)
    const id = `${l.list === 'anytime' ? 's' : 'n'}st${Date.now().toString(36)}`
    const now = getPlan(getDraft())
    update({ plan: normalizePlan({ ...now, [l.list]: [...now[l.list], { id, label: l.label, hint: l.hint, from: item.key }] }) })
    setCap(id, { pins: [item.pin] })
    setFinds(null)
    setOpenId(id)
  }
  const askAbout = (slot) => {
    setSeed(`Can you help me with “${slot.label}”? `)
    setCompanionOpen(true)
  }

  const current = openId ? slots.find((s) => s.id === openId) : null
  const right = (
    <div className="we-top-actions">
      <button type="button" className="wf-btn wf-btn--ghost wf-btn--small" onClick={() => navigate('/preview')}>Preview</button>
      <button type="button" className="wf-btn wf-btn--small" onClick={() => navigate('/export')}>Hand it over</button>
    </div>
  )

  return (
    <FlowFrame right={right}>
      <div className={`we${companionOpen ? ' we--with-companion' : ''}`}>
        <p className="wf-note">For {p1.toName || 'them'}{p1.startDate ? ` · you part ${formatLong(p1.startDate)}` : ''}</p>
        <h1 className="wf-h1" style={{ marginTop: 6 }}>{name}</h1>
        <div className="we-progress" aria-label={`${filled} of ${slots.length} letters written`}>
          <div className="we-progress-bar"><span style={{ transform: `scaleX(${slots.length ? filled / slots.length : 0})` }} /></div>
          <p className="wf-note">{filled} of {slots.length} letters written. Write in any order; nothing has to be finished today.</p>
        </div>

        {story && <StoryEntry story={story} onOpen={() => setFinds({ target: null })} />}
        {!story?.hasChat && (
          <>
            <ChatInvite ready={chatWaiting} onOpen={() => navigate('/chats')} />
            {import.meta.env.DEV && <button type="button" className="we-add" style={{ marginBottom: 24 }} onClick={loadSampleStory}>Dev only: load a sample chat story</button>}
          </>
        )}

        <DecorStrip decor={draft.decor} onEdit={() => navigate('/generate')} />
        <DesignWhy draft={draft} onVariant={(v) => update({ lookVariant: v })} onNotes={(off) => update({ decor: { ...(draft.decor || {}), off: { ...(draft.decor?.off || {}), notes: off } } })} />

        <button type="button" className="we-diary" onClick={() => navigate('/diary')}>
          <span>
            <span className="we-diary-title">{SECTION_INFO.before.title}</span>
            <span className="we-diary-sub">
              {diary.length ? `${diary.length} ${diary.length === 1 ? 'moment' : 'moments'} so far · add today’s` : 'Collect small moments before you part: a note, a photo, ten seconds of your voice.'}
            </span>
          </span>
          <span className="wf-dot" aria-hidden="true" />
        </button>

        <FilmEditor
          film={draft.film}
          onChange={(film) => update({ film })}
          toName={p1.toName}
          fromName={p1.fromName}
          startDate={p1.startDate}
          title={name}
          closing={draft.generatedConfig?.welcomeMessage}
        />

        <SealVoice value={draft.sealVoice} toName={p1.toName} onChange={(sealVoice) => update({ sealVoice })} />

        <section className="we-section" aria-labelledby="we-sign">
          <div className="we-section-head">
            <div>
              <h2 id="we-sign" className="wf-h2">Sign your letters</h2>
              <p className="wf-note">Sign once with your finger or mouse. It goes under every letter, in your own hand.</p>
            </div>
          </div>
          <SignaturePad value={draft.signature} onSave={(signature) => update({ signature })} name={p1.fromName} />
        </section>

        {SECTIONS.map((sec) => (
          <Section
            key={sec}
            sec={sec}
            plan={plan}
            slots={slots.filter((s) => s.section === sec)}
            caps={caps}
            p1={p1}
            onOpen={setOpenId}
            onPlan={setPlan}
            info={sec === 'occasions' && draft.madeBack === 'before' ? { ...BEFORE_INFO, blurb: `${BEFORE_INFO.blurb}${draft.backReplies?.length ? ` Your ${draft.backReplies.length} ${draft.backReplies.length === 1 ? 'reply goes' : 'replies go'} in with them, each under the letter it answers.` : ''}` } : null}
          />
        ))}

        <MissingSections plan={plan} p1={p1} onPlan={setPlan} />

        <div className="we-footer">
          <button type="button" className="wf-btn wf-btn--ghost" onClick={() => navigate('/preview')}>See it as {p1.toName || 'they'} will</button>
          <button type="button" className="wf-btn" onClick={() => navigate('/export')}>Hand it over</button>
        </div>
      </div>

      {!companionOpen && (
        <button type="button" className="we-companion-fab" onClick={() => setCompanionOpen(true)}>
          <span className="wf-dot" aria-hidden="true" /> Need help with the words?
        </button>
      )}
      <Companion open={companionOpen} onClose={() => setCompanionOpen(false)} summary={summary} seed={seed} onSeedUsed={() => setSeed('')} />

      {current && (
        <LetterSheet
          key={current.id}
          slot={current}
          content={caps[current.id] || {}}
          plan={plan}
          toName={p1.toName}
          onChange={(patch) => setCap(current.id, patch)}
          onPlan={setPlan}
          onAsk={() => { setOpenId(null); askAbout(current) }}
          onClose={() => setOpenId(null)}
          onFromStory={storyFindings(story).length ? () => setFinds({ target: current.id }) : null}
          fromChat={!!story?.hasChat}
          onUnpin={(pin) => unpinFrom(current.id, pin)}
        />
      )}

      {finds && story && (
        <FindingsPanel
          story={story}
          target={finds.target ? { id: finds.target, label: slots.find((x) => x.id === finds.target)?.label || 'this letter', pins: caps[finds.target]?.pins || [] } : null}
          pinnedOn={pinnedOn}
          letterFor={letterFor}
          onPin={(pin) => pinTo(finds.target, pin)}
          onUnpin={(pin) => unpinFrom(finds.target, pin)}
          onStart={startFrom}
          onOpenLetter={(id) => { setFinds(null); setOpenId(id) }}
          onClose={() => setFinds(null)}
        />
      )}
    </FlowFrame>
  )
}

function Section({ sec, plan, slots, caps, p1, onOpen, onPlan, info: infoOverride = null }) {
  const info = infoOverride || SECTION_INFO[sec]
  const listKey = ADDABLE[sec]
  const [adding, setAdding] = useState(false)
  if (sec === 'tonight' && !plan.tonight) return null
  if (sec === 'last' && (!plan.last || !p1.endDate)) return null
  if (sec === 'scheduled' && !plan.scheduled.enabled) return null
  if (listKey && !slots.length && !adding) return null

  const removeSection = () => {
    if (sec === 'tonight') onPlan({ ...plan, tonight: false })
    if (sec === 'last') onPlan({ ...plan, last: false })
    if (sec === 'scheduled') onPlan({ ...plan, scheduled: { ...plan.scheduled, enabled: false } })
  }

  return (
    <section className="we-section" aria-labelledby={`we-${sec}`}>
      <div className="we-section-head">
        <div>
          <h2 id={`we-${sec}`} className="wf-h2">{info.title}</h2>
          <p className="wf-note">{info.blurb}</p>
        </div>
        {(sec === 'tonight' || sec === 'last' || sec === 'scheduled') && (
          <button type="button" className="wf-link we-small-link" onClick={removeSection}>Remove</button>
        )}
      </div>

      {sec === 'scheduled' && <ScheduleSettings plan={plan} p1={p1} caps={caps} onPlan={onPlan} />}

      <div className="we-list">
        {slots.map((s) => {
          const c = caps[s.id]
          const done = isFilled(c)
          const sub = s.opensOn ? (sec === 'last' ? `Sealed until ${formatLong(s.opensOn)}` : `Opens ${formatLong(s.opensOn)}`) : s.hint || (sec === 'anytime' ? 'They can open this any time' : '')
          return (
            <button key={s.id} type="button" className={`we-row${done ? ' is-done' : ''}`} onClick={() => onOpen(s.id)}>
              <span className="we-row-text">
                <span className="we-row-title">{s.label}</span>
                {sub && <span className="we-row-sub">{sub}</span>}
                {done && c.letter && <span className="we-row-excerpt">{c.letter.trim().replace(/\s+/g, ' ').slice(0, 90)}</span>}
              </span>
              <span className="we-row-state">
                {done ? <MediaMarks c={c} /> : <span className="we-write">Write</span>}
              </span>
            </button>
          )
        })}
      </div>

      {listKey && (adding
        ? <AddForm sec={sec} p1={p1} onCancel={() => setAdding(false)} onAdd={(item) => { onPlan({ ...plan, [listKey]: [...plan[listKey], { ...item, id: `${listKey === 'neverSaid' ? 'n' : listKey === 'anytime' ? 's' : 'o'}${Date.now().toString(36)}` }] }); setAdding(false) }} />
        : <button type="button" className="we-add" onClick={() => setAdding(true)}>+ Add a letter</button>)}
    </section>
  )
}

function MediaMarks({ c }) {
  const marks = [c.letter?.trim() && 'Letter', c.photo && 'Photo', c.video && 'Video', c.voice && 'Voice'].filter(Boolean)
  return <span className="we-marks" aria-label={`Written: ${marks.join(', ')}`}>{marks.map((m) => <span key={m}>{m}</span>)}</span>
}

function ScheduleSettings({ plan, p1, caps, onPlan }) {
  const { schedule, count } = plan.scheduled
  const suggestion = suggestedCount(schedule, p1.startDate, p1.endDate)
  const writtenBeyond = Object.keys(caps).filter((k) => /^w\d+$/.test(k) && Number(k.slice(1)) >= count && isFilled(caps[k])).length
  const set = (patch) => onPlan({ ...plan, scheduled: { ...plan.scheduled, ...patch } })
  return (
    <div className="we-settings">
      <div className="wf-pills" role="radiogroup" aria-label="How often">
        {Object.entries(SCHEDULES).map(([k, v]) => (
          <button key={k} type="button" role="radio" aria-checked={schedule === k} className="wf-pill" onClick={() => set({ schedule: k, count: p1.endDate ? suggestedCount(k, p1.startDate, p1.endDate) : count })}>{v.label}</button>
        ))}
      </div>
      <div className="we-count">
        <label htmlFor="we-count">Letters</label>
        <button type="button" className="we-step" aria-label="One fewer" onClick={() => set({ count: Math.max(1, count - 1) })}>−</button>
        <input id="we-count" className="wf-input" inputMode="numeric" value={count} onChange={(e) => set({ count: Math.max(1, Math.min(120, Number(e.target.value.replace(/\D/g, '')) || 1)) })} />
        <button type="button" className="we-step" aria-label="One more" onClick={() => set({ count: Math.min(120, count + 1) })}>+</button>
        {p1.endDate && count !== suggestion && (
          <button type="button" className="wf-link we-small-link" onClick={() => set({ count: suggestion })}>{suggestion} would last until you meet again</button>
        )}
      </div>
      {writtenBeyond > 0 && <p className="wf-note">{writtenBeyond} written {writtenBeyond === 1 ? 'letter is' : 'letters are'} past this count. They’re kept, and come back if you add more.</p>}
    </div>
  )
}

function AddForm({ sec, p1, onAdd, onCancel }) {
  const [label, setLabel] = useState('')
  const [date, setDate] = useState('')
  const needDate = sec === 'occasions'
  const ok = label.trim() && (!needDate || /^\d{4}-\d{2}-\d{2}$/.test(date))
  return (
    <form className="we-addform" onSubmit={(e) => { e.preventDefault(); if (ok) onAdd({ label: label.trim(), ...(needDate ? { date } : {}) }) }}>
      <div className="wf-row">
        <div>
          <label className="wf-label" htmlFor={`we-add-${sec}`}>{sec === 'anytime' ? 'Open when…' : sec === 'occasions' ? 'Which day?' : 'What is it about?'}</label>
          <input id={`we-add-${sec}`} className="wf-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={ADD_PLACEHOLDER[sec]} maxLength={80} autoFocus />
        </div>
        {needDate && (
          <div>
            <label className="wf-label" htmlFor="we-add-date">Date</label>
            <input id="we-add-date" type="date" className="wf-input" min={p1.startDate || localISODate()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        )}
      </div>
      <div className="we-addform-actions">
        <button type="submit" className="wf-btn wf-btn--small" disabled={!ok}>Add</button>
        <button type="button" className="wf-link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function MissingSections({ plan, p1, onPlan }) {
  const opts = []
  if (!plan.tonight) opts.push(['Tonight', () => onPlan({ ...plan, tonight: true })])
  if (!plan.scheduled.enabled) opts.push(['While we’re apart', () => onPlan({ ...plan, scheduled: { enabled: true, schedule: plan.scheduled.schedule, count: plan.scheduled.count || suggestedCount(plan.scheduled.schedule, p1.startDate, p1.endDate) } })])
  if (!plan.neverSaid.length) opts.push(['Things I never said', () => onPlan({ ...plan, neverSaid: [{ id: `n${Date.now().toString(36)}`, label: 'Something I never told you' }] })])
  if (!plan.anytime.length) opts.push(['Open when…', () => onPlan({ ...plan, anytime: [{ id: `s${Date.now().toString(36)}`, label: 'Open when you miss me' }] })])
  if (!plan.last && p1.endDate) opts.push(['The day we meet again', () => onPlan({ ...plan, last: true })])
  if (!opts.length) return null
  return (
    <section className="we-section we-missing" aria-labelledby="we-more">
      <h2 id="we-more" className="wf-h2">Add a section</h2>
      <p className="wf-note" style={{ marginBottom: 12 }}>Anything you set aside while planning is still here.</p>
      <div className="wf-pills">
        {opts.map(([label, fn]) => <button key={label} type="button" className="wf-pill" onClick={fn}>+ {label}</button>)}
      </div>
    </section>
  )
}

/* How this letter will arrive on their phone (utils/design/letterForm.js), said while it's being written,
   with the one thing that would make it more theirs when nothing is pinned yet. */
function ArrivesAs({ slot, pins = [], toName, canAdd }) {
  const d = getDraft()
  const p1 = d.phase1 || {}
  const f = letterForm({ id: slot.id, section: slot.section, label: slot.label, opensOn: slot.opensOn, writtenOn: slot.writtenOn, pins: pins || [] }, { fromName: p1.fromName, toName: p1.toName, partDate: p1.startDate, returnDate: p1.endDate, transport: d.decor?.ticket?.kind })
  const design = f.why[0]?.design
  if (!design) return null
  const plain = !pins?.length && ['leaf', 'classic'].includes(f.form)
  return (
    <p className="we-arrives">
      <span>{toName || 'They'} will open this as {design}.</span>
      {plain && canAdd && <span className="we-arrives-tip"> Pin a moment to make it a postcard from that place, or a saying to have it written large on top.</span>}
    </p>
  )
}

function LetterSheet({ slot, content, plan, toName, onChange, onPlan, onAsk, onClose, onFromStory, fromChat = true, onUnpin }) {
  const listKey = ADDABLE[slot.section]
  const item = listKey ? plan[listKey].find((x) => x.id === slot.id) : null
  const [letter, setLetter] = useState(content.letter || '')
  const [title, setTitle] = useState(item?.label || '')
  const letterRef = useRef(null)
  // the letter grows with what they write, so long letters read as a page, not a scroll box
  useLayoutEffect(() => {
    const el = letterRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(240, el.scrollHeight + 4)}px`
  }, [letter])
  const [note, setNote] = useState(content.note || '')
  const [noteOpen, setNoteOpen] = useState(!!content.note)
  const [decorating, setDecorating] = useState(false)
  const decoCount = Array.isArray(content.deco) ? content.deco.length : 0

  const typed = useDeferredValue(`${letter} ${note}`)
  const stuck = useMemo(() => {
    const dc = getDraft().decor
    if (!dc || dc.style === 'quiet' || dc.off?.letterStickers) return []
    return stickersFor(typed, 2, (dc.motifs || []).map((m) => m.id))
  }, [typed])

  const saveLetter = (v) => {
    setLetter(v)
    onChange({ letter: v })
  }
  const editItem = (patch) => onPlan({ ...plan, [listKey]: plan[listKey].map((x) => (x.id === slot.id ? { ...x, ...patch } : x)) })
  const close = () => {
    if (item && title.trim() && title.trim() !== item.label) editItem({ label: title.trim() })
    onClose()
  }
  const removeItem = () => {
    onPlan({ ...plan, [listKey]: plan[listKey].filter((x) => x.id !== slot.id) })
    onClose()
  }

  return (
    <div className="we-sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="we-sheet-title" onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <article className="we-sheet">
        <button type="button" className="we-icon-btn we-sheet-close" onClick={close} aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
        <p className="we-sheet-meta">
          {SECTION_INFO[slot.section]?.title}
          {slot.opensOn ? `, ${slot.section === 'last' ? 'sealed until' : 'opens'} ${formatLong(slot.opensOn)}` : slot.section === 'anytime' ? ', they can open it any time' : ''}
        </p>
        {item ? (
          <>
            <label htmlFor="we-sheet-title" className="wf-sr">Title</label>
            <input id="we-sheet-title" className="we-title-input" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} onBlur={() => (title.trim() ? editItem({ label: title.trim() }) : setTitle(item.label))} />
            {slot.section === 'occasions' && (
              <label className="we-date">Opens on <input type="date" value={item.date || ''} onChange={(e) => e.target.value && editItem({ date: e.target.value })} /></label>
            )}
          </>
        ) : (
          <h2 id="we-sheet-title" className="we-sheet-h">{slot.label}</h2>
        )}
        {slot.hint && <p className="we-hint">{slot.hint}</p>}
        <PinList pins={content.pins} onRemove={onUnpin} />
        <ArrivesAs slot={slot} pins={content.pins} toName={toName} canAdd={!!onFromStory} />
        {onFromStory && <button type="button" className="we-from-story" onClick={onFromStory}>{fromChat ? '+ Add something from your chats' : '+ Add something from your story'}</button>}

        <label htmlFor="we-letter" className="wf-sr">Your letter</label>
        <textarea
          id="we-letter"
          ref={letterRef}
          className="we-letter"
          value={letter}
          onChange={(e) => saveLetter(e.target.value)}
          placeholder={`Dear ${toName || 'you'},`}
          rows={10}
          autoFocus={!letter}
        />
        <MomentMedia value={{ photo: content.photo || null, video: content.video || null, voice: content.voice || null }} onChange={(v) => onChange(v)} />
        <button type="button" className="we-decorate" onClick={() => setDecorating(true)}>
          <span className="we-decorate-main"><span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 3h12v14H4z" strokeDasharray="2 2" /><path d="M7 7h6v5H7z" /></svg></span> {decoCount ? `Decorated (${decoCount}). Change it` : 'Decorate this letter'}</span>
          <span className="we-decorate-sub">Stamps, tape, your own words and photos, wherever you like</span>
        </button>
        {decorating && (
          <LetterDecorator
            initial={content.deco || []}
            initialLift={content.lift || []}
            preview={<DecoratePreview slot={slot} letter={letter} content={content} toName={toName} />}
            onCancel={() => setDecorating(false)}
            onDone={(deco, lift) => { onChange({ deco, lift }); setDecorating(false); logDesign(slot, content, deco, lift) }}
          />
        )}

        {noteOpen ? (
          <div className="we-note">
            <label htmlFor="we-note" className="we-note-label">A folded note inside <span>{toName || 'They'} taps it to unfold it. A line, a joke, a small secret.</span></label>
            <textarea id="we-note" className="we-note-input" rows={2} maxLength={240} value={note} onChange={(e) => { setNote(e.target.value); onChange({ note: e.target.value }) }} placeholder="Bring an umbrella. Or don’t, and I’ll share mine." />
          </div>
        ) : (
          <button type="button" className="we-note-add" onClick={() => setNoteOpen(true)}>+ Hide a folded note inside</button>
        )}

        <div className="we-sheet-actions">
          <button type="button" className="wf-btn wf-btn--ink" onClick={close}>Done</button>
          <button type="button" className="we-ask" onClick={onAsk}><span className="wf-dot" aria-hidden="true" /> Help me with this one</button>
          {item && <button type="button" className="we-remove" onClick={removeItem}>Remove this letter</button>}
        </div>
        <p className="we-saved" aria-live="polite">
          {stuck.some(kitStamp) && <span className="we-stuck">{stuck.filter(kitStamp).map((id) => <Motif key={id} id={id} kit size={22} label={stickerLabel(id)} />)} from your words, on this letter.</span>}
          Saved as you type.
        </p>
      </article>
    </div>
  )
}

/** The design choices alone (no words, no photos) from decorating, kept to learn which designs people make. */
function logDesign(slot, content, deco, lift) {
  try {
    const d = getDraft()
    const p1 = d.phase1 || {}
    const form = letterForm({ id: slot.id, section: slot.section, label: slot.label, opensOn: slot.opensOn, writtenOn: slot.writtenOn, pins: content.pins || [] }, { fromName: p1.fromName, toName: p1.toName, partDate: p1.startDate, returnDate: p1.endDate, transport: d.decor?.ticket?.kind })
    const pr = paperProfile(d)
    const chars = String(content.letter || '').length
    const design = designRecord(deco, lift, { form: form?.form, paper: d.decor?.style, section: slot.section, bond: pr.bond, slot: slot.id, away: pr.away, season: pr.season, leaver: pr.leaver, span: pr.span, length: chars < 300 ? 'short' : chars < 1200 ? 'medium' : 'long', photo: !!content.photo, voice: !!content.voice })
    if (design) track('letter_decorated', { design })
  } catch { /* the log must never get in the way of the letter */ }
}

/** The letter exactly as it will arrive (the recipient's own view of this draft), under the decorations being placed. */
function DecoratePreview({ slot, letter, content, toName }) {
  const { box, item, items } = useMemo(() => {
    const v = recipientView(getDraft(), '2999-12-31')
    return { box: v.box, items: v.items, item: v.items.find((i) => i.id === slot.id) || { id: slot.id, section: slot.section, label: slot.label, opensOn: slot.opensOn, open: true } }
  }, [slot])
  useStoryFonts(box.look?.typeKey)
  const photoUrl = useMediaUrl(content.photo || null)
  const look = box.look || null
  const paper = look?.paper || null
  const live = { ...item, letter, pins: content.pins || item.pins || [] }
  const form = letterForm(live, { fromName: box.fromName, toName: box.toName || toName, partDate: box.partDate, returnDate: box.returnDate, profile: box.profile, transport: box.decor?.ticket?.kind, nickname: look?.seal?.text, seal: look?.seal, stamps: look?.stamps, months: look?.pattern?.months })
  const meta = live.section === 'before' ? `${live.stamp || ''} · ${live.date || ''}` : live.opensOn ? formatLong(live.opensOn) : SECTION_INFO[live.section]?.title || ''
  return (
    <div className={`wb-sheet wb-sheet--${box.decor?.style || 'night'}${paper ? ' wb-sheet--story' : ''} ld-sheet`} style={sheetStyle(paper)}>
      <LetterPaper decor={box.decor} paper={paper} title={live.label} meta={meta} prompt={live.prompt} letter={letter} stickers={live.stickers || []} pins={live.pins} form={form}
        notes={marginNotes(live, look?.facts || null, form, firstsOf(items))} photoUrl={photoUrl} fromName={box.fromName} signature={box.signature} note={content.note} textSizeControl={false} />
    </div>
  )
}

function DecorStrip({ decor, onEdit }) {
  if (!decor || !STYLES[decor.style]) return null
  const off = decor.off || {}
  const bits = [
    ...(decor.motifs || []).filter((m) => !off[`motif:${m.id}`] && stickerId(m.id)).map((m) => stickerLabel(m.id).toLowerCase()),
    decor.postmark && !off.postmark && `${decor.postmark.place} postmark`,
    decor.ticket && !off.ticket && TICKETS[decor.ticket.kind] && TICKETS[decor.ticket.kind].label.toLowerCase(),
  ].filter(Boolean)
  return (
    <button type="button" className="we-decor" onClick={onEdit}>
      <span className="we-decor-sw"><StyleSwatch style={decor.style} /></span>
      <span className="we-decor-text">
        <span className="we-decor-title">{STYLES[decor.style].name} paper{bits.length ? `, ${bits.join(', ')}` : ''}</span>
        <span className="we-decor-sub">How every letter is dressed. Change it any time.</span>
      </span>
      <span className="we-decor-motifs" aria-hidden="true">{(decor.motifs || []).slice(0, 2).map((m) => <Motif key={m.id} id={m.id} kit="prefer" size={30} />)}</span>
    </button>
  )
}

function SealVoice({ value, toName, onChange }) {
  const url = useMediaUrl(value || null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(null)
  const save = async (blob) => {
    setBusy(true)
    setError('')
    try { onChange(await uploadMedia(blob)) } catch (err) {
      if (err instanceof NeedSignInError) setPending(blob)
      else setError(err.message || 'That didn’t save. Try again.')
    } finally { setBusy(false) }
  }
  const rec = useRecorder(save)
  return (
    <section className="we-section we-seal" aria-labelledby="we-seal">
      <div className="we-section-head">
        <div>
          <h2 id="we-seal" className="wf-h2">The first thing {toName || 'they'} hear{toName ? 's' : ''}</h2>
          <p className="wf-note">About ten seconds of your voice. It plays when {toName || 'they'} tap{toName ? 's' : ''} the seal to open the box. Say hello the way you always do.</p>
        </div>
      </div>
      <div className="we-seal-row">
        <button type="button" className={`wm-btn we-film-btn${rec.recording ? ' wm-btn--rec' : ''}`} onClick={rec.recording ? rec.stop : rec.start} disabled={busy && !rec.recording} aria-pressed={rec.recording}>
          {rec.recording ? `Stop · ${fmtSeconds(rec.seconds)}` : value ? 'Record it again' : 'Record your hello'}
        </button>
        {value && (url ? <audio src={url} controls preload="metadata" /> : <span className="wm-loading" />)}
        {value && <button type="button" className="wf-link we-small-link" onClick={() => onChange(null)}>Remove</button>}
      </div>
      {busy && <p className="wf-note" role="status">Saving…</p>}
      {(error || rec.error) && <p className="wf-error" role="alert">{error || rec.error}</p>}
      {pending && <SignInModal onClose={() => setPending(null)} onDone={() => { const b = pending; setPending(null); save(b) }} />}
    </section>
  )
}
