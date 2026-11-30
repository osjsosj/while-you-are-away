import { track } from '../utils/track'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getDraft, saveDraft } from '../utils/storage'
import { localISODate, formatLong, daysBetween } from '../utils/diary'
import Dog from '../components/pets/Dog'
import Cat from '../components/pets/Cat'
import FilmPlayer from '../components/FilmPlayer'
import Constellation from '../components/Constellation'
import Moon from '../components/Moon'
import { moonOn } from '../utils/sky'
import { filmFrom } from '../utils/film'
import { postmarkLetterId } from '../utils/decor'
import { letterForm, marginNotes, firstsOf } from '../utils/design/letterForm'
import LetterPaper from '../components/LetterPaper'
import KeepsakeBook from '../components/KeepsakeBook'
import { Motif } from '../components/Decor'
import LetterApp from './box/LetterApp'
import { storyLook, useStoryFonts } from '../components/storyLook'
import { sheetStyle } from '../utils/design/paperStyle'
import { StickerArtContext } from '../utils/stickerArt'
import Mascot, { Says } from '../components/Mascot'
import { loadMove } from '../utils/mascot'
import { STARTERS, PROMISES, stingOf, stingExcerpt, withStarter } from '../utils/kindWords'
import { beforeMeetDraft } from '../utils/beforeMeet'
import LettersChanged from '../components/LettersChanged'
import './box.css'

/* The recipient's letter box, opened from the link the sender hands over. */

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
/** A letter box reply the page can draw: a box object and a list of letters. */
const isBoxReply = (j) => !!j && typeof j === 'object' && !!j.box && typeof j.box === 'object' && !Array.isArray(j.box) && Array.isArray(j.items)
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

function useBox(token) {
  const cacheKey = `wya_box_${token}`
  const [data, setData] = useState(() => { const c = read(cacheKey); return isBoxReply(c) ? c : null })
  const [status, setStatus] = useState(data ? 'cached' : 'loading')

  const load = useCallback(async () => {
    // local development only: /b/demo renders a sample box without the server
    if (import.meta.env.DEV && token.startsWith('demo')) {
      const { demoBox } = await import('./box/demoBox')
      setData(demoBox(token))
      return setStatus('live')
    }
    // a request that hangs is treated like no signal after 15 seconds, so nobody waits on a spinner forever
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15000)
    try {
      const res = await fetch(`/api/box?token=${encodeURIComponent(token)}&today=${localISODate()}`, { signal: ctrl.signal })
      if (res.status === 404) return setStatus('missing')
      if (!res.ok) throw new Error(String(res.status))
      const json = await res.json()
      // only a reply shaped like a letter box is kept and shown; anything else counts as a failed load
      if (!isBoxReply(json)) throw new Error('bad reply')
      setData(json)
      write(cacheKey, json)
      setStatus('live')
    } catch {
      setStatus((s) => (s === 'loading' ? 'offline-empty' : 'offline'))
    } finally {
      clearTimeout(timer)
    }
  }, [token, cacheKey])

  useEffect(() => {
    // fetching on mount; state is only set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const post = async (payload) => {
    if (import.meta.env.DEV && token.startsWith('demo') && payload.action === 'changed') {
      const { demoChanged } = await import('./box/demoBox')
      return { changed: await demoChanged({ items: data?.items || [], replies: data?.replies || [], partDate: data?.box?.partDate, returnDate: data?.box?.returnDate }) }
    }
    if (import.meta.env.DEV && token.startsWith('demo') && payload.action === 'hideMoment') return { ok: true }
    if (import.meta.env.DEV && token.startsWith('demo')) {
      return { reply: { item_id: payload.itemId, body: payload.body, created_at: new Date().toISOString() } }
    }
    const res = await fetch(`/api/box?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, today: localISODate() }),
    })
    if (!res.ok) throw new Error(String(res.status))
    return res.json()
  }

  const patch = (fn) =>
    setData((d) => {
      const next = fn(d)
      write(cacheKey, next)
      return next
    })

  return { data, status, post, patch }
}

export default function Box() {
  const { token } = useParams()
  const { data, status, post, patch } = useBox(token)
  const [openId, setOpenId] = useState(null)
  const [sealed, setSealed] = useState(() => !read(`wya_seen_${token}`))
  const [playing, setPlaying] = useState(false)
  const [filmSeen, setFilmSeen] = useState(() => !!read(`wya_film_${token}`))
  const [bookOpen, setBookOpen] = useState(false)
  // the letter opened for the first time just now, and the one whose ending is showing (docs/recipient-rules.md, rule 3)
  const firstOpen = useRef(null)
  const [doneId, setDoneId] = useState(null)
  const [replyFocus, setReplyFocus] = useState(false)
  // What these letters changed: read only for the offer to write back before they meet (the page that asks them to pay),
  // once per visit; the server reads again only when something new was written
  const [changed, setChanged] = useState(null)
  const askedChanged = useRef(false)
  useEffect(() => {
    if (!data || askedChanged.current) return
    const day = data.today || localISODate()
    const offer = (data.opened || []).length >= 2 && data.box?.mode !== 'before' && (data.replies || []).length > 0 && !!beforeMeetDraft({ box: data.box, items: data.items, replies: data.replies, today: day })
    if (!offer) return
    askedChanged.current = true
    post({ action: 'changed', today: day }).then((r) => setChanged(r?.changed || null)).catch(() => {})
  }, [data, post])

  const reported = useRef(false)
  useEffect(() => {
    if (status === 'live' && !reported.current) {
      reported.current = true
      track('box_opened', {}, { anon: false }) // recipients are counted, never identified
    }
  }, [status])
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
  }, [])
  useEffect(() => {
    if (data?.box) document.title = data.box.appName
  }, [data])
  useStoryFonts(data?.box?.look?.typeKey)

  if (status === 'missing') return <Message title="This letter box isn’t here" body="The link may be incomplete. Ask the person who sent it for the full link." />
  if (!data) {
    // any failed load with nothing saved on this phone says so (a second try reports 'offline', not 'offline-empty')
    return status === 'offline-empty' || status === 'offline'
      ? <Message title="Your letters didn’t load" body="Check your signal and open the link again. Nothing is lost. Once it opens while connected, it will be here even without signal." />
      : <div className="wb wb-center" aria-busy="true"><span role="img" aria-label="Loading"><Mascot move="walk" size={120} /></span></div>
  }

  const { box, items, replies = [], opened = [] } = data
  const film = filmFrom(data.film)
  if (sealed) {
    return <Seal box={box} voiceUrl={box.sealVoice?.url || null} onOpen={() => { write(`wya_seen_${token}`, true); setSealed(false) }} />
  }
  // the film plays by itself once, the first time it's there (the day they part), and any time from "Our story"
  if (film && (playing || !filmSeen)) {
    return (
      <div className="wb" style={box.accent ? { '--light': box.accent } : undefined}>
        <FilmPlayer {...film} paper={box.decor?.style} fromName={box.fromName} title={box.appName} closing={box.welcome} onDone={() => { write(`wya_film_${token}`, true); setFilmSeen(true); setPlaying(false) }} />
      </div>
    )
  }

  const openSet = new Set(opened)
  const current = items.find((i) => i.id === openId)

  const markOpened = (id) => {
    if (openSet.has(id)) return
    firstOpen.current = id
    try { navigator.vibrate?.(12) } catch { /* not every phone */ }
    patch((d) => ({ ...d, opened: [...(d.opened || []), id] }))
    post({ action: 'open', itemId: id }).catch(() => {})
  }

  const today = data.today || localISODate()
  // the ticket's stub counts down to the return, and on that day it tears off to open the last letter
  const lastItem = items.find((i) => i.section === 'last')
  const ticketItem = items.find((i) => i.section === 'tonight' && i.open)
  const homeIn = /^\d{4}-\d{2}-\d{2}$/.test(box.returnDate || '') ? daysBetween(today, box.returnDate) : null
  const tearReady = homeIn !== null && homeIn <= 0 && !!lastItem?.open && !openSet.has(lastItem.id)
  const stubFor = (it) => (it?.section !== 'tonight' || homeIn === null ? null : {
    days: homeIn,
    ready: tearReady,
  })
  return (
    <div className="wb wb--app" style={box.accent ? { '--light': box.accent } : undefined}>
      <LetterApp
        look={storyLook(box)}
        box={box}
        items={items}
        replies={replies}
        opened={opened}
        today={today}
        offline={status === 'offline'}
        film={film}
        onFilm={film ? () => setPlaying(true) : null}
        onOpen={(id) => {
          // the day they meet again: the last letter opens by tearing the stub off the first one's ticket
          if (tearReady && id === lastItem.id && ticketItem) { setOpenId(ticketItem.id); markOpened(ticketItem.id); return }
          setOpenId(id); markOpened(id)
        }}
        story={<><OurSky ids={opened} />{data.keepsake && <KeepIt box={box} onOpen={() => setBookOpen(true)} />}<Story box={box} token={token} today={today} /><BackReplies box={box} /><WriteBack box={box} opened={opened.length} items={items} replies={replies} today={today} changed={changed} onHide={(id) => post({ action: 'hideMoment', id }).catch(() => {})} /></>}
      />
      <InstallHint token={token} />
      {doneId && (
        <LetterDone
          item={items.find((i) => i.id === doneId)}
          items={items}
          opened={opened}
          fromName={box.fromName}
          onWrite={() => { const id = doneId; setDoneId(null); setReplyFocus(true); setOpenId(id) }}
          onClose={() => setDoneId(null)}
        />
      )}
      {bookOpen && <KeepsakeBook box={box} items={items.filter((i) => i.open)} replies={replies} onClose={() => setBookOpen(false)} />}
      {current && (
        <LetterSheet
          key={current.id}
          item={current}
          stub={stubFor(current)}
          onTear={() => { setOpenId(lastItem.id); markOpened(lastItem.id) }}
          replies={replies.filter((r) => r.item_id === current.id)}
          toName={box.toName}
          fromName={box.fromName}
          signature={box.signature}
          decor={box.decor}
          paper={box.look?.paper || null}
          art={box.look?.art}
          look={box.look || null}
          partDate={box.partDate}
          returnDate={box.returnDate}
          profile={box.profile || null}
          firsts={firstsOf(items)}
          showPostmark={current.id === postmarkLetterId(items)}
          onClose={() => { if (firstOpen.current === current.id) { firstOpen.current = null; setDoneId(current.id) } setOpenId(null); setReplyFocus(false) }}
          focusReply={replyFocus}
          onReply={async (body) => {
            const { reply } = await post({ action: 'reply', itemId: current.id, body })
            patch((d) => ({ ...d, replies: [...(d.replies || []), reply] }))
            track('reply_sent', {}, { anon: false })
          }}
        />
      )}
    </div>
  )
}

/**
 * The ending of a letter opened for the first time (docs/recipient-rules.md, rule 3): what they read, a star added
 * to their sky, how many so far, when the next one opens, and one next step. No streaks, no points.
 */
function LetterDone({ item, items, opened, fromName, onWrite, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (!item) return null
  const n = new Set([...opened, item.id]).size
  const next = items.filter((i) => !i.open && i.opensOn).sort((a, b) => a.opensOn.localeCompare(b.opensOn))[0]
  const anytime = items.filter((i) => i.open && !opened.includes(i.id) && i.id !== item.id && (i.section === 'anytime' || i.section === 'never')).length
  const from = fromName || 'them'
  return (
    <div className="wb-done-wrap" role="dialog" aria-modal="true" aria-labelledby="wb-done-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="wb-done">
        <div className="wb-done-top">
          <Mascot move="cheer" size={92} />
          <div>
            <p className="wb-done-kicker">Letter opened</p>
            <h2 id="wb-done-title">{item.label}</h2>
          </div>
        </div>
        <div className="wb-done-sky"><Constellation ids={[...new Set([...opened, item.id])]} /></div>
        <p className="wb-done-count">{n === 1 ? 'Your first letter, and the first star in your sky.' : `${n} letters opened. One more star in your sky.`}</p>
        <p className="wb-done-next">
          {next ? <>The next one, <b>{next.label}</b>, opens {formatLong(next.opensOn)}.</> : 'Every dated letter is open now.'}
          {anytime > 0 && ` ${anytime === 1 ? 'One letter' : `${anytime} letters`} you can open any time ${anytime === 1 ? 'is' : 'are'} still waiting.`}
        </p>
        <div className="wb-done-actions">
          <button type="button" className="wb-btn wb-btn--light" onClick={onWrite}>Write back to {from}</button>
          <button type="button" className="wb-done-later" onClick={onClose}>Back to my letters</button>
        </div>
      </div>
    </div>
  )
}

function Message({ title, body }) {
  return (
    <div className="wb wb-center">
      <div className="wb-message">
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
    </div>
  )
}

/** The first open: Perigan has brought the box. Tap him and he sets the letter down. */
export function Seal({ box, onOpen, voiceUrl = null }) {
  const [listening, setListening] = useState(false)
  const [dropping, setDropping] = useState(false)
  const audio = useRef(null)
  const done = useRef(false)
  const finish = () => {
    if (done.current) return
    done.current = true
    audio.current?.pause()
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return onOpen()
    setDropping(true)
    setTimeout(onOpen, 1900) // the length of the put-down move
  }
  const tap = () => {
    if (!voiceUrl || listening) return finish()
    setListening(true)
    const a = audio.current
    a.onended = () => setTimeout(finish, 500)
    a.play().catch(finish)
    setTimeout(finish, 15000) // never keep them waiting on a long note
  }
  useEffect(() => { loadMove('putdown').catch(() => {}) }, []) // ready before they tap
  const from = box.fromName || 'Someone'
  return (
    <div className="wb wb-center wb-seal-screen">
      <div className="wb-seal-card">
        {voiceUrl && <audio ref={audio} src={voiceUrl} preload="auto" />}
        <p className="wb-quiet">From {box.fromName || 'someone who loves you'}</p>
        <h1>{box.appName}</h1>
        {box.welcome && <p className="wb-welcome">{box.welcome}</p>}
        {!dropping && <Says tail="down" className="wb-seal-says">{listening ? `${from} has something to say…` : voiceUrl ? `Tap me. ${from} has something to say.` : 'This is for you. Tap me to open it.'}</Says>}
        <button type="button" className="wb-perigan" onClick={tap} disabled={dropping} aria-label={voiceUrl ? `Open your letter box and hear ${box.fromName || 'a voice note'}` : 'Open your letter box'}>
          <Mascot move={dropping ? 'putdown' : 'idle'} size={190} />
        </button>
        {listening && !dropping && <p className="wb-quiet wb-listening"><button type="button" onClick={finish}>Open now</button></p>}
      </div>
    </div>
  )
}

const SECTION_TITLES = {
  tonight: 'Tonight',
  before: 'Written in the days before',
  scheduled: 'Letters while we’re apart',
  never: 'Things I never said',
  anytime: 'Open when…',
  occasions: 'Special days',
  last: 'The day we meet again',
}

/** One open letter, its stickers drawn in the box's art style. */
export function LetterSheet({ art = 'flat', ...props }) {
  return (
    <StickerArtContext.Provider value={art || 'flat'}>
      <LetterSheetBody {...props} />
    </StickerArtContext.Provider>
  )
}

function LetterSheetBody({ item, replies, toName, fromName, stub = null, onTear, profile = null, focusReply = false, signature = null, decor = null, paper = null, look = null, partDate = null, returnDate = null, firsts = {}, showPostmark = false, onClose, onReply, preview = false }) {
  const [text, setText] = useState('')
  // "Write back" from the letter's ending: go straight to the reply box
  useEffect(() => {
    if (!focusReply) return undefined
    const t = setTimeout(() => { const el = document.getElementById('wb-reply-input'); el?.scrollIntoView?.({ block: 'center' }); el?.focus?.({ preventScroll: true }) }, 350)
    return () => clearTimeout(t)
  }, [focusReply])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // a gentle second look at a line that might sting: shown once per wording, never blocks, never changes a word
  const [check, setCheck] = useState(null)
  const [checked, setChecked] = useState('')
  const excerpt = check ? stingExcerpt(text, check) : null
  const reread = () => {
    const el = document.getElementById('wb-reply-input')
    track('reply_check', { kind: 'reread' }, { anon: false })
    setChecked(text)
    setCheck(null)
    if (el && check) { el.focus(); el.setSelectionRange(check.index, check.index + check.phrase.length) }
  }
  const addStarter = (s) => {
    setText((t) => withStarter(t, s))
    setTimeout(() => { const el = document.getElementById('wb-reply-input'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } }, 0)
  }
  const [sent, setSent] = useState(0) // bumps on each reply sent, so the pelican flies off again
  useEffect(() => {
    if (!sent) return
    const t = setTimeout(() => setSent(0), 2600)
    return () => clearTimeout(t)
  }, [sent])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  const send = async (force = false) => {
    if (!text.trim()) return
    const sting = stingOf(text)
    if (sting && !force && checked !== text) { setCheck(sting); track('reply_check', { kind: 'shown' }, { anon: false }); return }
    if (force) track('reply_check', { kind: 'sent' }, { anon: false })
    setCheck(null)
    setBusy(true)
    setError('')
    try {
      await onReply(text.trim())
      setText('')
      setSent((n) => n + 1)
    } catch {
      setError('Couldn’t send. Check your connection and try again; your words are still here.')
    } finally {
      setBusy(false)
    }
  }

  const style = decor?.style || 'night'
  const form = letterForm(item, { fromName, toName, partDate, returnDate, profile, transport: decor?.ticket?.kind, nickname: look?.seal?.text, seal: look?.seal, stamps: look?.stamps, months: look?.pattern?.months })
  const notes = marginNotes(item, look?.facts || null, form, firsts)
  const meta = item.section === 'before' ? `${item.stamp} · ${item.date}` : item.opensOn ? formatLong(item.opensOn) : SECTION_TITLES[item.section] || ''

  return (
    <div className="wb-sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="wb-sheet-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <article className={`wb-sheet wb-sheet--${style}${paper ? ' wb-sheet--story' : ''}`} style={sheetStyle(paper)}>
        <button type="button" className="wb-close" onClick={onClose} aria-label="Close letter">
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
        <LetterPaper
          decor={decor}
          paper={paper}
          title={item.label}
          titleId="wb-sheet-title"
          meta={meta}
          prompt={item.prompt}
          letter={item.letter}
          stickers={item.stickers || []}
          deco={item.deco || []}
          lift={item.lift || []}
          stub={stub && { ...stub, onTear }}
          pins={item.pins || []}
          form={form}
          notes={notes}
          photoUrl={item.photo?.url}
          videoUrl={item.video?.url}
          voiceUrl={item.voice?.url}
          fromName={fromName}
          signature={signature}
          note={item.note}
          showPostmark={showPostmark}
          isTicket={decor?.ticket?.letterId === item.id}
          celebrate={!!decor?.celebrate && item.section === 'occasions'}
        />

        {preview ? (
          <p className="wb-quiet wb-small" style={{ marginTop: 28 }}>Here, {toName || 'they'} can write back to you. Replies arrive on your hand-over page.</p>
        ) : (
        <section className="wb-replies" aria-labelledby="wb-replies-title">
          <h3 id="wb-replies-title">Write back</h3>
          {replies.map((r, i) => (
            <div key={i} className="wb-reply">
              <p>{r.body}</p>
              <p className="wb-reply-date">{new Date(r.created_at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
            </div>
          ))}
          <div className="wb-kind">
            <span className="wb-kind-bird" aria-hidden="true"><Mascot move="idle" size={56} /></span>
            <p className="wb-kind-sign">Perigan carries kind words best.</p>
          </div>
          <div className="wb-starters" role="group" aria-label="Start with">
            {STARTERS.map((s) => <button key={s} type="button" className="wb-starter" onClick={() => addStarter(s)}>{s}</button>)}
          </div>
          <label htmlFor="wb-reply-input" className="wb-sr">Your reply</label>
          <textarea id="wb-reply-input" className="wb-textarea" rows={4} value={text} onChange={(e) => { setText(e.target.value); if (check) setCheck(null) }} placeholder={`Write something back${fromName ? ` to ${fromName}` : ''}…`} />
          <ul className="wb-promises">{PROMISES.map((p) => <li key={p}>{p}</li>)}</ul>
          {check && (
            <div className="wb-check" role="alertdialog" aria-labelledby="wb-check-title" aria-describedby="wb-check-why">
              <p id="wb-check-title" className="wb-check-title">This line might sting.</p>
              <p className="wb-check-quote">“{excerpt.before}<mark>{excerpt.phrase}</mark>{excerpt.after}”</p>
              <p id="wb-check-why" className="wb-check-why">Words like this can sound like an old argument, even when you don’t mean one. Want to read it once more?</p>
              <div className="wb-check-actions">
                <button type="button" className="wb-btn" onClick={reread}>Read it again</button>
                <button type="button" className="wb-check-send" onClick={() => send(true)}>Send it as it is</button>
              </div>
              <p className="wb-check-note">We never change your words. It’s your reply.</p>
            </div>
          )}
          {!check && <button type="button" className="wb-btn" onClick={() => send()} disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send reply'}</button>}
          {error && <p className="wb-error" role="alert">{error}</p>}
          {sent > 0 && (
            <p className="wb-sent" role="status" key={sent}>
              <Mascot move="fly" loop size={64} className="mascot-away" />
              Your reply is on its way{fromName ? ` to ${fromName}` : ''}.
            </p>
          )}
          {!error && !sent && toName && <p className="wb-quiet wb-small">{fromName || 'They'} will see your reply.</p>}
        </section>
        )}
      </article>
    </div>
  )
}

export function Story({ box, token, today: day }) {
  const petKey = `wya_pet_${token}`
  const [pet, setPet] = useState(() => read(petKey) || { feedCount: 0, lastFed: null })
  const [now] = useState(() => Date.now())
  const canFeed = pet.feedCount < 10 && (!pet.lastFed || now - new Date(pet.lastFed).getTime() >= 7 * 86400000)
  const feed = () => {
    if (!canFeed) return
    const next = { feedCount: pet.feedCount + 1, lastFed: new Date().toISOString() }
    setPet(next)
    write(petKey, next)
  }
  const today = day || localISODate()
  return (
    <>
      {box.decor?.song && (
        <section className="wb-section" aria-labelledby="wb-song">
          <h2 id="wb-song">Our song</h2>
          <a className="wb-song" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(box.decor.song.title)}`} target="_blank" rel="noopener noreferrer">
            <Motif id="musical-notes" kit size={40} />
            <span><span className="wb-row-title">{box.decor.song.title}</span><span className="wb-row-sub">Play it when you miss {box.fromName || 'me'}</span></span>
          </a>
        </section>
      )}
      <Moons partDate={box.partDate} today={today} />
      {box.pet && (
        <section className="wb-section wb-pet" aria-labelledby="wb-pet-name">
          <div className="wb-pet-art" aria-hidden="true">
            {box.pet.type === 'cat'
              ? <Cat bodyColor={box.pet.bodyColor} patternType={box.pet.patternType} eyeColor={box.pet.eyeColor} feedCount={pet.feedCount} />
              : <Dog color={box.pet.color} earType={box.pet.earType} feedCount={pet.feedCount} />}
          </div>
          <h2 id="wb-pet-name">{box.pet.name}</h2>
          <p className="wb-quiet">{pet.feedCount >= 10 ? 'Fully grown, and very loved.' : `Fed ${pet.feedCount} of 10 times. Once a week.`}</p>
          <button type="button" className="wb-btn wb-btn--light" onClick={feed} disabled={!canFeed}>
            {pet.feedCount >= 10 ? 'All grown up' : canFeed ? `Feed ${box.pet.name}` : 'Fed this week'}
          </button>
        </section>
      )}
      {box.timeline.length > 0 && (
        <section className="wb-section" aria-labelledby="wb-story">
          <h2 id="wb-story">Our story</h2>
          <ol className="wb-timeline">
            {box.timeline.map((t, i) => (
              <li key={i} className={t.date && t.date > today ? 'is-future' : ''}>
                <p className="wb-row-sub">{t.date ? formatLong(t.date) : ''}</p>
                <p className="wb-row-title">{t.label}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {!box.decor?.song && !box.partDate && !box.pet && box.timeline.length === 0 && <p className="wb-note">Nothing here yet.</p>}
    </>
  )
}

/** From the day they meet again (when the sender chose the keepsake): every letter and reply, to keep. */
function KeepIt({ box, onOpen }) {
  return (
    <section className="wb-section wb-keep" aria-labelledby="wb-keep-title">
      <h2 id="wb-keep-title">Keep them all</h2>
      <p className="wb-quiet">Every letter from {box.fromName || 'them'} and everything you wrote back, in one book to print or save as a PDF.</p>
      <button type="button" className="wb-btn wb-btn--light" onClick={onOpen}>Open the book</button>
    </section>
  )
}

/** After a few letters, the recipient can make a box of their own for the sender. Their names are filled in on this phone only. */
export function WriteBack({ box, opened, items = [], replies = [], today = localISODate(), preview = false, changed = null, onHide }) {
  const navigate = useNavigate()
  const [busyDraft, setBusyDraft] = useState(false)
  const them = (box.fromName || '').trim()
  if (opened < 2 || !them) return null
  // a box with a day they meet again: letters back for the last days before it, with the replies along
  const before = box.mode === 'before' ? null : beforeMeetDraft({ box, items, replies, today })
  if (before) {
    const startBefore = () => {
      if (preview) return
      const d = getDraft()
      const p = d.phase1 || {}
      // never touch a box this phone is already making
      if ((p.toName || p.fromName) && d.madeBack !== 'before') { setBusyDraft(true); return }
      if (d.madeBack !== 'before') saveDraft(before)
      track('make_back', { where: 'before_meet' }, { anon: false })
      navigate('/editor?utm_source=box&utm_medium=before_meet')
    }
    const answered = [...new Set(before.backReplies.map((r) => r.label).filter(Boolean))]
    return (
      <section className="wb-section wb-back wb-before" aria-labelledby="wb-back-title">
        <p className="wb-before-kicker">Your turn</p>
        <h2 id="wb-back-title">Letters for {them}, before you meet again</h2>
        <p className="wb-quiet">{them} wrote for your time apart. Now write a few for {them} to open in the days before {formatLong(box.returnDate)}.</p>
        {changed?.ready && changed.moments?.length > 0 && <LettersChanged changed={changed} fromName={them} toName={box.toName} viewer="recipient" onHide={onHide} />}
        {before.backReplies.length > 0 && (
          <div className="wb-before-replies">
            <p className="wb-before-replies-title">What I wrote back <span>goes in with your letters</span></p>
            <p className="wb-before-replies-sub">Your {before.backReplies.length} {before.backReplies.length === 1 ? 'reply comes' : 'replies come'} along, each under the letter it answers, so {them} reads the whole conversation again.</p>
            <ul>{answered.slice(0, 3).map((l) => <li key={l}>{l}</li>)}{answered.length > 3 && <li className="wb-before-more">and {answered.length - 3} more</li>}</ul>
          </div>
        )}
        <p className="wb-before-replies-title wb-before-when-title">{them} opens them</p>
        <ul className="wb-before-when">
          {before.plan.occasions.map((o) => <li key={o.id}><b>{formatShort(o.date)}</b><span>{o.label}</span></li>)}
        </ul>
        <button type="button" className="wb-btn wb-btn--light" onClick={startBefore}>Start writing</button>
        <p className="wb-quiet wb-small">$9.99 when you hand them over, the same as {them}’s letter box. Every word stays yours.</p>
        {busyDraft && <p className="wb-error" role="alert">This phone is already making a letter box. Hand that one over first, then come back here.</p>}
      </section>
    )
  }
  const start = () => {
    if (preview) return
    const d = getDraft()
    const p = d.phase1 || {}
    // never touch a box this phone is already making
    if (!p.toName && !p.fromName) saveDraft({ phase1: { ...p, toName: them, fromName: (box.toName || '').trim() }, madeBack: true })
    track('make_back', { where: 'box_story' }, { anon: false })
    navigate('/interview?utm_source=box&utm_medium=make_back')
  }
  return (
    <section className="wb-section wb-back" aria-labelledby="wb-back-title">
      <h2 id="wb-back-title">Letters for {them}</h2>
      <p className="wb-quiet">{them} wrote these for your time apart. You can write some back, for {them} to open on the days you pick. Every word stays yours. Free to start.</p>
      <button type="button" className="wb-btn wb-btn--light" onClick={start}>Write letters for {them}</button>
    </section>
  )
}

const formatShort = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/** In a box written back before they meet: the replies that came along, each under the letter it answered. */
export function BackReplies({ box }) {
  const list = box.backReplies || []
  if (!list.length) return null
  const from = (box.fromName || '').trim()
  return (
    <section className="wb-section wb-backreplies" aria-labelledby="wb-backreplies-title">
      <h2 id="wb-backreplies-title">What {from || 'they'} wrote back</h2>
      <p className="wb-quiet">To your letters, while you were apart.</p>
      <ol className="wb-backreplies-list">
        {list.map((r, i) => (
          <li key={i}>
            <p className="wb-backreplies-on">On “{r.label}”</p>
            <p className="wb-backreplies-body">{r.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function InstallHint({ token }) {
  const key = `wya_hint_${token}`
  const [show, setShow] = useState(() => !read(key) && !window.matchMedia?.('(display-mode: standalone)').matches)
  if (!show) return null
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <aside className="wb-hint">
      <p>
        <strong>Keep it close.</strong>{' '}
        {ios ? 'Tap Share, then “Add to Home Screen”.' : 'Use your browser menu: “Add to Home screen”.'} It opens even without signal.
      </p>
      <button type="button" onClick={() => { write(key, true); setShow(false) }} aria-label="Dismiss">
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 3l10 10M13 3L3 13" /></svg>
      </button>
    </aside>
  )
}

/** The constellation of letters opened so far. */
export function OurSky({ ids, label }) {
  if (!ids?.length) return null
  const n = ids.length
  return (
    <section className="wb-sky" aria-label="Your constellation">
      <Constellation ids={ids} />
      <p className="wb-note">{label || `${n} ${n === 1 ? 'letter' : 'letters'} opened. Each one is a star.`}</p>
    </section>
  )
}

function Moons({ partDate, today }) {
  if (!partDate) return null
  const then = moonOn(partDate)
  const now = today > partDate ? moonOn(today) : null
  if (!then) return null
  return (
    <section className="wb-section" aria-labelledby="wb-moon">
      <h2 id="wb-moon">The same moon</h2>
      <div className="wb-moons">
        <figure>
          <Moon phase={then.phase} label={`${then.name}, ${Math.round(then.lit * 100)}% lit`} />
          <figcaption><span className="wb-row-title">{today >= partDate ? 'The night we said goodbye' : 'The night we say goodbye'}</span><span className="wb-row-sub">{then.name} · {formatLong(partDate)}</span></figcaption>
        </figure>
        {now && (
          <figure>
            <Moon phase={now.phase} label={`${now.name}, ${Math.round(now.lit * 100)}% lit`} />
            <figcaption><span className="wb-row-title">Tonight</span><span className="wb-row-sub">{now.name} · wherever we both are</span></figcaption>
          </figure>
        )}
      </div>
    </section>
  )
}
