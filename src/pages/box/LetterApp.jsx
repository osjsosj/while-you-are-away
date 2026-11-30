import { StickerArtContext } from '../../utils/stickerArt'
import { heroFor } from '../../utils/design/paperAtlas'
import { useEffect, useMemo, useRef, useState } from 'react'
import { daysBetween, formatLong } from '../../utils/diary'
import { moonOn } from '../../utils/sky'
import Moon from '../../components/Moon'
import Mascot, { Says } from '../../components/Mascot'
import { Motif, TicketBanner } from '../../components/Decor'
import { buildPath, currentNodeId, foldUnit, offsetFor, untilStats } from './journey'
import './letterapp.css'
import { letterForm } from '../../utils/design/letterForm'

/* The recipient's letter box as an app: a menu (Letters, Photos, My replies, Until we meet) around
   a path that walks through time. Shared by the live box and the sender's preview. */

const TABS = [
  { id: 'letters', label: 'Letters', Icon: EnvelopeIcon },
  { id: 'photos', label: 'Photos', Icon: PhotoIcon },
  { id: 'replies', label: 'My replies', Icon: ReplyIcon },
  { id: 'until', label: 'Until we meet', Icon: MoonIcon },
]

/* `look` (optional) dresses the box from the senders' story: { theme: CSS variables set on the app root, hero: a node shown above the path, pathArt: sticker ids set beside the path }. */
/** Draws every sticker in the box's art style (look.art). */
export default function LetterApp(props) {
  return (
    <StickerArtContext.Provider value={props.look?.art || 'flat'}>
      <LetterAppBody {...props} />
    </StickerArtContext.Provider>
  )
}

function LetterAppBody({ box, items, replies = [], opened = [], today, onOpen, offline = false, film = null, onFilm = null, story = null, footer = null, look = null }) {
  const [tab, setTab] = useState('letters')
  const openSet = useMemo(() => new Set(opened), [opened])
  const units = useMemo(() => buildPath(items, box), [items, box])
  const current = currentNodeId(units, openSet)
  const main = useRef(null)

  const go = (id) => {
    setTab(id)
    main.current?.scrollIntoView?.({ block: 'start' })
    window.scrollTo?.({ top: 0 })
  }

  return (
    <div className={`la${look?.theme ? ' la--story' : ''}`} style={look?.theme}>
      <aside className="la-side" aria-label="Letter box">
        <div className="la-side-in">
        <div className="la-brand">
          <span className="la-brand-dot" aria-hidden="true" />
          <span>
            <span className="la-brand-name">{box.appName}</span>
            <span className="la-brand-from">From {box.fromName || 'someone who loves you'}</span>
          </span>
        </div>
        <nav className="la-nav" aria-label="Sections">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" className="la-nav-item" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon />
              <span>{label}</span>
              {id === 'replies' && replies.length > 0 && <span className="la-count">{replies.length}</span>}
            </button>
          ))}
        </nav>
        </div>
      </aside>

      <header className="la-top">
        <span className="la-brand-dot" aria-hidden="true" />
        <span className="la-top-name">{box.appName}</span>
        <Countdown box={box} today={today} compact />
      </header>

      <main className="la-main" ref={main}>
        {offline && <p className="la-offline">Offline. Showing what was saved on this phone.</p>}
        <div className="la-view" key={tab}>
          {tab === 'letters' && <LettersView box={box} items={items} units={units} openSet={openSet} current={current} onOpen={onOpen} today={today} look={look} />}
          {tab === 'photos' && <PhotosView items={items} film={film} onOpen={onOpen} onFilm={onFilm} fromName={box.fromName} />}
          {tab === 'replies' && <RepliesView items={items} replies={replies} onOpen={onOpen} fromName={box.fromName} onGo={() => go('letters')} />}
          {tab === 'until' && <UntilView box={box} items={items} today={today}>{story}</UntilView>}
        </div>
        {footer}
      </main>

      <aside className="la-rail" aria-label="At a glance">
        {tab !== 'until' && <RailCountdown box={box} today={today} onMore={() => go('until')} />}
        <RailNext units={units} current={current} openSet={openSet} onOpen={onOpen} />
        <RailMoon today={today} />
      </aside>

      <nav className="la-tabbar" aria-label="Sections">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" className="la-tab" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon />
            <span>{label === 'Until we meet' ? 'Until' : label === 'My replies' ? 'Replies' : label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

/** Perigan, helping out when a screen has nothing to show yet. */
function Guide({ children }) {
  return (
    <div className="la-help">
      <Mascot move="idle" size={92} />
      <Says>{children}</Says>
    </div>
  )
}

/* ---------- Letters: the path ---------- */

const TOPIC_LABELS = { before: 'Days before', tonight: 'Tonight', apart: 'While apart', last: 'Reunion', anytime: 'Open when', never: 'Never said' }

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Bring today's letter to the middle of the screen. */
function scrollToCurrent(smooth = true) {
  const el = document.querySelector('.la-step.is-current')
  el?.scrollIntoView?.({ block: 'center', behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' })
}

function LettersView({ box, items, units, openSet, current, onOpen, today, look }) {
  const [expanded, setExpanded] = useState(() => new Set())
  const [active, setActive] = useState(null)
  const [away, setAway] = useState(null) // 'up' | 'down' when today's letter is off screen
  const ticket = box.decor?.ticket
  const ticketFor = (i) => (ticket?.letterId === i.id
    ? <button key={i.id} type="button" className="la-ticket" onClick={() => onOpen(i.id)} aria-label={`${i.label}${openSet.has(i.id) ? '' : ', new'}`}><TicketBanner ticket={{ ...ticket, title: i.label }} compact /></button>
    : null)
  const anytime = items.filter((i) => i.section === 'anytime')
  const never = items.filter((i) => i.section === 'never')
  const topics = [...units.map((u) => u.id), ...(anytime.length ? ['anytime'] : []), ...(never.length ? ['never'] : [])]
  const open = (key) => setExpanded((s) => new Set(s).add(key))

  // land on today's letter, if it is below the first screen
  useEffect(() => {
    const el = document.querySelector('.la-step.is-current')
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.7) scrollToCurrent(false)
  }, [])

  // which topic is on screen, and whether today's letter is
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const seen = new Map()
    const topicIO = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.dataset.topic, e.isIntersecting ? e.boundingClientRect.top : null)
      const visible = [...seen].filter(([, top]) => top !== null).sort((a, b) => a[1] - b[1])
      if (visible.length) setActive(visible[0][0])
    }, { rootMargin: '-120px 0px -55% 0px' })
    document.querySelectorAll('[data-topic]').forEach((el) => topicIO.observe(el))
    const el = document.querySelector('.la-step.is-current')
    const nowIO = el && new IntersectionObserver(([e]) => setAway(e.isIntersecting ? null : e.boundingClientRect.top < 0 ? 'up' : 'down'))
    if (el) nowIO.observe(el)
    return () => { topicIO.disconnect(); nowIO?.disconnect() }
  }, [current, expanded, topics.length])

  const jump = (t) => document.getElementById(`la-topic-${t}`)?.scrollIntoView?.({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' })

  let index = 0
  return (
    <>
      {/* the first picture of their box, chosen for who they are to each other and why they're apart (docs/paper-atlas.md) */}
      {heroFor(box.profile) && <figure className="la-photo" aria-hidden="true"><img src={heroFor(box.profile)} alt="" /></figure>}
      {look?.hero}
      <h1 className="la-h1">{box.appName}</h1>
      {box.welcome && <p className="la-lede">{box.welcome}</p>}
      {topics.length > 1 && (
        <nav className="la-topics" aria-label="Jump to">
          {topics.map((t) => (
            <button key={t} type="button" className="la-topic" aria-current={active === t ? 'true' : undefined} onClick={() => jump(t)}>{TOPIC_LABELS[t]}</button>
          ))}
        </nav>
      )}
      {units.length === 0 && anytime.length === 0 && never.length === 0 && <Guide>Nothing has arrived yet. The first letter opens on the day you part.</Guide>}
      {units.map((u) => (
        <section key={u.id} id={`la-topic-${u.id}`} data-topic={u.id} className={`la-unit la-unit--${u.id}`} aria-labelledby={`la-u-${u.id}`}>
          <div className="la-banner">
            <h2 id={`la-u-${u.id}`}>{u.title}</h2>
            <p>{u.sub}</p>
            <span className="la-banner-count">{u.nodes.filter((n) => openSet.has(n.item.id)).length} of {u.nodes.length} read</span>
            <span className="la-banner-bar" aria-hidden="true"><i style={{ width: `${Math.round((u.nodes.filter((n) => openSet.has(n.item.id)).length / Math.max(1, u.nodes.length)) * 100)}%` }} /></span>
          </div>
          <ol className="la-path">
            {foldUnit(u, openSet, current, expanded).map((row) => {
              if (row.fold) return <FoldRow key={row.fold.key} fold={row.fold} onOpen={() => open(row.fold.key)} />
              const n = row.node
              const i = index++
              const art = look?.pathArt?.length && i % 3 === 1 && current !== n.item.id ? look.pathArt[Math.floor(i / 3) % look.pathArt.length] : null
              return <PathNode key={n.item.id} node={n} i={i} read={openSet.has(n.item.id)} isCurrent={current === n.item.id} onOpen={onOpen} today={today} fromName={box.fromName} art={art} paper={paperOf(n.item, box)} />
            })}
          </ol>
        </section>
      ))}
      {anytime.length > 0 && (
        <section id="la-topic-anytime" data-topic="anytime" className="la-shelf" aria-labelledby="la-anytime">
          <h2 id="la-anytime" className="la-h2">Open when…</h2>
          <p className="la-sub">For the moment it’s written for. Open these whenever you need one.</p>
          <div className="la-envelopes">
            {anytime.map((i, k) => ticketFor(i) || (
              <button key={i.id} type="button" className={`la-env${openSet.has(i.id) ? ' is-read' : ''}`} style={{ '--d': `${k * 60}ms` }} onClick={() => onOpen(i.id)}>
                <span className="la-env-flap" aria-hidden="true" />
                <span className="la-env-label">{i.label}</span>
                {i.hint && <span className="la-env-hint">{i.hint}</span>}
              </button>
            ))}
          </div>
        </section>
      )}
      {never.length > 0 && (
        <section id="la-topic-never" data-topic="never" className="la-shelf" aria-labelledby="la-never">
          <h2 id="la-never" className="la-h2">Things I never said</h2>
          <p className="la-sub">Folded small, the way you’d slip a note into a pocket.</p>
          <div className="la-notes">
            {never.map((i, k) => ticketFor(i) || (
              <button key={i.id} type="button" className={`la-note${openSet.has(i.id) ? ' is-read' : ''}`} style={{ '--r': `${(k % 2 ? 1 : -1) * (1.5 + (k % 3))}deg`, '--d': `${k * 70}ms` }} onClick={() => onOpen(i.id)}>
                <span className="la-note-label">{i.label}</span>
                <span className="la-note-state">{openSet.has(i.id) ? 'Read' : 'Unfold'}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {away && (
        <button type="button" className="la-today" onClick={() => scrollToCurrent(true)}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: away === 'up' ? 'rotate(180deg)' : undefined }}><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" /></svg>
          Today’s letter
        </button>
      )}
    </>
  )
}

/** A folded stretch of the path: letters already read, or ones still sealed. Tap to show them. */
function FoldRow({ fold, onOpen }) {
  const n = fold.nodes.length
  const last = fold.nodes[n - 1]?.item
  const text = fold.kind === 'sealed'
    ? `${n} more sealed${last?.opensOn ? ` · the last opens ${formatLong(last.opensOn)}` : ''}`
    : fold.kind === 'unit' ? `${n} letters · all read` : `${n} letters already read`
  return (
    <li className={`la-fold la-fold--${fold.kind}`}>
      <button type="button" className="la-fold-btn" aria-expanded="false" onClick={onOpen}>
        <span className="la-fold-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="la-fold-text">{text}</span>
        <span className="la-fold-show">Show</span>
      </button>
    </li>
  )
}

function PathNode({ node, i, read, isCurrent, onOpen, today, fromName, art = null, paper = null }) {
  const { item, kind, badge, mark, caption } = node
  const [peek, setPeek] = useState(false)
  useEffect(() => {
    if (!peek) return
    const t = setTimeout(() => setPeek(false), 2600)
    return () => clearTimeout(t)
  }, [peek])
  const locked = !item.open
  const fresh = !locked && !read
  const state = locked ? 'locked' : read ? 'read' : 'fresh'
  const big = kind === 'tonight' || kind === 'last'
  const off = offsetFor(i)
  const soon = locked && item.opensOn ? daysBetween(today, item.opensOn) : null
  const name = kind === 'before' ? badge : item.label
  const label = locked
    ? `${name}, sealed${item.opensOn ? `, opens ${formatLong(item.opensOn)}` : ''}`
    : `${name}${caption ? `, ${caption}` : ''}${paper && fresh ? `, ${PAPER_NAMES[paper]}` : ''}${fresh ? ', new' : ', read'}`

  return (
    <li className={`la-step la-step--${state} la-step--${kind}${big ? ' la-step--big' : ''}${isCurrent ? ' is-current' : ''}`} style={{ '--x': off, '--d': `${Math.min(i, 14) * 55}ms` }}>
      {isCurrent && (
        <span className="la-callout" aria-hidden="true">{locked ? (soon === 1 ? 'Tomorrow' : soon ? `In ${soon} days` : 'Soon') : 'Open'}</span>
      )}
      {art && <Motif id={art} kit size={48} className={`la-step-art ${off > 0 ? 'is-left' : 'is-right'}`} tilt={off > 0 ? 8 : -8} />}
      <button type="button" className="la-node" aria-label={label} onClick={() => (locked ? setPeek(true) : onOpen(item.id))} disabled={item.empty}>
        <span className="la-node-face" aria-hidden="true">
          {locked ? <LockGlyph big={big} kind={kind} /> : kind === 'before' ? <span className="la-node-d"><b>{mark?.big ?? badge}</b>{mark?.small && <small>{mark.small}</small>}</span> : kind === 'occasion' ? <GiftGlyph /> : kind === 'last' ? <HeartGlyph /> : read ? <CheckGlyph /> : <PaperGlyph form={paper} />}
        </span>
      </button>
      <span className="la-step-text" aria-hidden="true">
        <span className="la-step-name">{kind === 'before' ? item.label !== item.stamp ? item.label : (item.stamp || badge) : name}</span>
        <span className="la-step-date">{locked && item.opensOn ? `Opens ${formatLong(item.opensOn)}` : caption}</span>
      </span>
      {peek && <span className="la-peek" role="status">{item.opensOn ? `Sealed until ${formatLong(item.opensOn)}.` : 'Sealed for now.'} {kind === 'last' ? `${fromName || 'They'}’ll be there.` : ''}</span>}
      {isCurrent && (
        <div className={`la-guide${off > 0 ? ' is-left' : ''}`}>
          <Says tail="down">{locked ? (soon === 1 ? 'Nothing to do yet. The next one opens tomorrow.' : soon ? `Nothing to do yet. The next one opens in ${soon} days.` : 'Sealed for now.') : kind === 'last' ? 'Today’s the day. This one waited for you.' : 'This one’s ready. Tap it when you are.'}</Says>
          <Mascot size={96} move={locked ? 'doze' : kind === 'last' ? 'bow' : 'cheer'} flip={off <= 0} />
        </div>
      )}
    </li>
  )
}

/* ---------- Photos ---------- */

function PhotosView({ items, film, onOpen, onFilm, fromName }) {
  const shots = [
    ...(film?.photos || []).map((p) => ({ key: `f-${p.id}`, url: p.url, caption: p.caption, film: true })),
    ...items.filter((i) => i.open && i.photo?.url).map((i) => ({ key: i.id, url: i.photo.url, caption: i.label, id: i.id })),
  ]
  return (
    <>
      <h1 className="la-h1">Photos</h1>
      <p className="la-lede">Every photo {fromName || 'they'} tucked into a letter, gathered in one place as the letters open.</p>
      {onFilm && (
        <button type="button" className="la-film" onClick={onFilm}>
          <span className="la-film-play" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg></span>
          <span><span className="la-film-title">Watch our film again</span><span className="la-film-sub">The one that opened your letter box</span></span>
        </button>
      )}
      {shots.length === 0
        ? <Guide>No photos yet. When a letter with a photo opens, it lands here.</Guide>
        : (
          <ul className="la-photos">
            {shots.map((s, k) => (
              <li key={s.key} style={{ '--d': `${Math.min(k, 12) * 50}ms` }}>
                <button type="button" onClick={() => (s.film ? onFilm?.() : onOpen(s.id))} aria-label={s.caption || 'Photo'}>
                  <img src={s.url} alt="" loading="lazy" />
                  {s.caption && <span>{s.caption}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
    </>
  )
}

/* ---------- My replies ---------- */

function RepliesView({ items, replies, onOpen, fromName, onGo }) {
  const byItem = new Map(items.map((i) => [i.id, i]))
  const sorted = [...replies].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  return (
    <>
      <h1 className="la-h1">My replies</h1>
      <p className="la-lede">What you wrote back. {fromName || 'They'} can read every one.</p>
      {sorted.length === 0 ? (
        <>
          <Guide>You haven’t written back yet. Every letter has room for a reply at the bottom.</Guide>
          <button type="button" className="la-btn la-btn--ghost" onClick={onGo}>Go to my letters</button>
        </>
      ) : (
        <ul className="la-replies">
          {sorted.map((r, k) => {
            const it = byItem.get(r.item_id)
            return (
              <li key={`${r.item_id}-${k}`} style={{ '--d': `${Math.min(k, 10) * 50}ms` }}>
                <button type="button" className="la-reply" onClick={() => it && onOpen(it.id)} disabled={!it}>
                  <span className="la-reply-to">To “{it?.label || 'a letter'}”</span>
                  <span className="la-reply-body">{r.body}</span>
                  <span className="la-reply-date">{new Date(r.created_at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/* ---------- Until we meet ---------- */

function useNow(ms = 60000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

function UntilView({ box, items, today, children }) {
  const now = useNow()
  const s = untilStats(box, today, now, items)
  const from = box.fromName || 'them'
  return (
    <>
      <h1 className="la-h1">Until we meet</h1>
      {s.mode === 'open' && <p className="la-lede">There’s no date set yet. {s.since !== null ? `It’s been ${s.since} ${s.since === 1 ? 'day' : 'days'} since you said goodbye, and ${s.fullMoons} full ${s.fullMoons === 1 ? 'moon' : 'moons'}.` : ''}</p>}
      {s.mode === 'after' && <p className="la-lede">You made it. The last letter is open.</p>}
      {(s.mode === 'apart' || s.mode === 'before') && (
        <>
          <p className="la-lede">{s.mode === 'before' ? `You haven’t parted yet. ` : ''}Here is the time between now and seeing {from} again, in every unit we could think of.</p>
          <section className="la-big" aria-label="Time left">
            <div className="la-big-top">
              <p className="la-big-num"><span className="num">{s.daysLeft}</span><span className="la-big-unit">{s.daysLeft === 1 ? 'day' : 'days'}</span></p>
              <Mascot move="flyleft" size={96} />
            </div>
            <p className="la-big-sub">until {formatLong(box.returnDate)}</p>
            {s.elapsed !== null && (
              <div className="la-progress" role="img" aria-label={`${Math.round(s.elapsed * 100)} percent of the time apart has passed`}>
                <div className="la-progress-track"><span style={{ transform: `scaleX(${Math.max(0.02, s.elapsed)})` }} /></div>
                <div className="la-progress-ends"><span>Goodbye</span><span><b className="num">{Math.round(s.elapsed * 100)}%</b> of the way</span><span>Together</span></div>
              </div>
            )}
          </section>
          <ul className="la-units">
            <li><span className="la-unit-num num">{s.weeks}</span><span className="la-unit-label">{s.weeks === 1 ? 'week' : 'weeks'}{s.weekDays ? ` and ${s.weekDays} ${s.weekDays === 1 ? 'day' : 'days'}` : ''}</span></li>
            <li><span className="la-unit-num num">{s.hoursLeft.toLocaleString('en-US')}</span><span className="la-unit-label">hours</span></li>
            <li><span className="la-unit-num num">{s.fullMoons.length}</span><span className="la-unit-label">full {s.fullMoons.length === 1 ? 'moon' : 'moons'} to go{s.fullMoons[0] ? `, the next on ${formatLong(s.fullMoons[0]).replace(/, \d{4}$/, '')}` : ''}</span></li>
            {s.daysTotal !== null && <li><span className="la-unit-num num">{Math.max(0, s.daysTotal - s.daysLeft)}</span><span className="la-unit-label">days behind you, of {s.daysTotal}</span></li>}
          </ul>
          {s.lookback && (
            <section className="la-mirror" aria-labelledby="la-mirror-h">
              <h2 id="la-mirror-h" className="la-h2">{s.daysLeft} days ago</h2>
              <p className="la-mirror-lede">The time still ahead is as long as the stretch back to {formatLong(s.lookback.day)}{s.lookback.where ? `, ${s.lookback.where}` : ''}.</p>
              {s.lookback.event
                ? (
                  <p className="la-mirror-event">
                    <span>{s.lookback.event.gap === 0 ? 'That very day' : `${formatLong(s.lookback.event.date).replace(/, \d{4}$/, '')}, ${Math.abs(s.lookback.event.gap)} ${Math.abs(s.lookback.event.gap) === 1 ? 'day' : 'days'} ${s.lookback.event.gap > 0 ? 'later' : 'earlier'}`}</span>
                    {s.lookback.event.text}
                  </p>
                )
                : <p className="la-mirror-event la-mirror-event--quiet"><span>Then</span>That’s how long it feels, and how fast it went.</p>}
            </section>
          )}
        </>
      )}
      {children}
    </>
  )
}

/* ---------- rail (desktop) ---------- */

function Countdown({ box, today, compact = false }) {
  let text = ''
  if (box.partDate && today < box.partDate) {
    const n = daysBetween(today, box.partDate)
    text = n === 1 ? 'Starts tomorrow' : `Starts in ${n} days`
  } else if (box.returnDate && today < box.returnDate) {
    const n = daysBetween(today, box.returnDate)
    text = compact ? `${n}d to go` : `${n} ${n === 1 ? 'day' : 'days'} until we meet again`
  } else if (box.returnDate && today === box.returnDate) text = 'Today is the day'
  if (!text) return null
  return <span className="la-chip"><span className="la-chip-dot" aria-hidden="true" />{text}</span>
}

function RailCountdown({ box, today, onMore }) {
  const now = useNow()
  const s = untilStats(box, today, now)
  return (
    <section className="la-card">
      <h2 className="la-card-h">Until we meet</h2>
      {s.daysLeft !== undefined ? (
        <>
          <p className="la-card-num"><span className="num">{s.daysLeft}</span> {s.daysLeft === 1 ? 'day' : 'days'}</p>
          {s.elapsed !== null && <div className="la-progress-track la-progress-track--sm"><span style={{ transform: `scaleX(${Math.max(0.02, s.elapsed)})` }} /></div>}
          <p className="la-card-sub">{s.elapsed !== null ? `${Math.round(s.elapsed * 100)}% of the time apart is behind you.` : `Until ${formatLong(box.returnDate)}.`}</p>
        </>
      ) : <p className="la-card-sub">{s.since !== null && s.since !== undefined ? `Day ${s.since} apart.` : 'No date set yet.'}</p>}
      <button type="button" className="la-link" onClick={onMore}>See it all</button>
    </section>
  )
}

function RailNext({ units, current, openSet, onOpen }) {
  const node = units.flatMap((u) => u.nodes).find((n) => n.item.id === current)
  if (!node) return null
  const it = node.item
  const ready = it.open && !openSet.has(it.id)
  return (
    <section className="la-card">
      <h2 className="la-card-h">{ready ? 'Waiting for you' : 'Next letter'}</h2>
      <p className="la-card-letter">{it.label}</p>
      <p className="la-card-sub">{node.kind === 'before' ? `${node.badge} · ` : ''}{ready ? 'It’s open. Take your time.' : it.opensOn ? `Opens ${formatLong(it.opensOn)}.` : 'Sealed for now.'}</p>
      {ready && <button type="button" className="la-btn" onClick={() => onOpen(it.id)}>Open it</button>}
    </section>
  )
}

function RailMoon({ today }) {
  const m = moonOn(today)
  if (!m) return null
  return (
    <section className="la-card la-card--moon">
      <Moon phase={m.phase} label={`${m.name}, ${Math.round(m.lit * 100)}% lit`} />
      <div>
        <h2 className="la-card-h">Tonight’s moon</h2>
        <p className="la-card-sub">{m.name}, {Math.round(m.lit * 100)}% lit. The same one, wherever you both are.</p>
      </div>
    </section>
  )
}

/* ---------- glyphs ---------- */

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
function EnvelopeIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...S}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3.5 7l8.5 6.5L20.5 7" /></svg> }
function PhotoIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...S}><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-8 8" /></svg> }
function ReplyIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 5.5h16v10H9.5L5 19.5v-4H4z" /><path d="M8 9.5h8M8 12.5h5" /></svg> }
function MoonIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" /></svg> }
function LockGlyph({ big, kind }) {
  if (kind === 'last') return <svg width={big ? 34 : 26} height={big ? 34 : 26} viewBox="0 0 24 24" {...S} strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
  return <svg width={big ? 30 : 24} height={big ? 30 : 24} viewBox="0 0 24 24" {...S} strokeWidth="1.8"><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
}
/* The paper an unread letter will open as (utils/design/letterForm.js), so the path previews what waits. */
const PAPER_NAMES = { postcard: 'a postcard', saying: 'a note', tally: 'a receipt of your numbers', leaf: 'a page of your calendar', ticket: 'a ticket', card: 'a card', sealed: 'a sealed letter', diary: 'a diary page', envelope: 'an envelope', folded: 'a folded note' }
function paperOf(item, box) {
  if (!item.open || item.empty) return null
  const f = letterForm(item, { fromName: box.fromName, toName: box.toName, partDate: box.partDate, returnDate: box.returnDate, profile: box.profile, transport: box.decor?.ticket?.kind, nickname: box.look?.seal?.text, seal: box.look?.seal, stamps: box.look?.stamps, months: box.look?.pattern?.months })
  return PAPER_NAMES[f.form] ? f.form : null
}
function PaperGlyph({ form }) {
  const g = { width: 30, height: 30, viewBox: '0 0 24 24', ...S, strokeWidth: 1.8 }
  if (form === 'postcard') return <svg {...g}><rect x="2.5" y="5" width="19" height="14" rx="1.5" /><rect x="15" y="7.5" width="4" height="4.5" /><path d="M5.5 9h6M5.5 12h6M5.5 15h4" /></svg>
  if (form === 'saying') return <svg {...g}><path d="M5 17c0-4 1.5-7 4.5-8.5M13 17c0-4 1.5-7 4.5-8.5" /><circle cx="7" cy="16" r="2" /><circle cx="15" cy="16" r="2" /></svg>
  if (form === 'tally') return <svg {...g}><path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" /><path d="M9 8h6M9 11.5h6M9 15h3.5" /></svg>
  if (form === 'leaf') return <svg {...g}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9.5h16M8.5 3v4M15.5 3v4" /><rect x="7.5" y="12.5" width="3" height="3" fill="currentColor" /></svg>
  if (form === 'ticket') return <svg {...g}><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /><path d="M15 7.5v9" strokeDasharray="1.6 1.6" /></svg>
  return <EnvelopeGlyph />
}
function EnvelopeGlyph() { return <svg width="30" height="30" viewBox="0 0 24 24" {...S} strokeWidth="1.9"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3.5 7l8.5 6.5L20.5 7" /></svg> }
function CheckGlyph() { return <svg width="28" height="28" viewBox="0 0 24 24" {...S} strokeWidth="2.2"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> }
function GiftGlyph() { return <svg width="28" height="28" viewBox="0 0 24 24" {...S} strokeWidth="1.9"><rect x="4" y="9" width="16" height="11" rx="1.5" /><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z" /></svg> }
function HeartGlyph() { return <svg width="34" height="34" viewBox="0 0 24 24" {...S} strokeWidth="1.9"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg> }
