import { useState } from 'react'
import { groupMoments } from '../utils/lettersChanged'
import './lettersChanged.css'

/*
 * What these letters changed (docs/pet-rules.md, sample 7): the plain counted facts, then the moments the AI found in
 * their letters and replies, grouped and counted, each showing the exact words it came from. Either of them can hide a
 * moment (for both). No score, no verdict.
 */

const at = (iso, from, to) => {
  const a = Date.parse(from), b = Date.parse(to), t = Date.parse(iso)
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(t) || b <= a) return null
  return Math.min(1, Math.max(0, (t - a) / (b - a)))
}
const short = (iso) => {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : ''
}
const quoteCount = (g) => { const n = g.moments.reduce((k, m) => k + m.quotes.length, 0); return `${n} ${n === 1 ? 'quote' : 'quotes'}` }
const num = (n) => Number(n || 0).toLocaleString('en-US')

export default function LettersChanged({ changed, fromName = '', toName = '', viewer = 'recipient', onHide }) {
  const [open, setOpen] = useState(0)
  const [gone, setGone] = useState(() => new Set())
  if (!changed) return null
  const { facts = {}, moments = [], ready, partDate, returnDate } = changed
  const groups = groupMoments(moments, [...gone])
  const who = (q) => (q.who === 'sender' ? fromName || 'Them' : toName || 'You')
  const hide = (id) => { setGone((g) => new Set(g).add(id)); onHide?.(id) }
  const dots = moments.filter((m) => !gone.has(m.id)).map((m) => at(m.date, partDate, returnDate)).filter((x) => x !== null)

  return (
    <section className="lc" aria-labelledby="lc-title">
      <h2 id="lc-title" className="lc-title">What these letters changed</h2>
      <dl className="lc-facts">
        <div><dt>letters</dt><dd>{num(facts.letters)}</dd></div>
        <div><dt>replies</dt><dd>{num(facts.replies)}</dd></div>
        <div><dt>words</dt><dd>{num(facts.words)}</dd></div>
        {facts.days ? <div><dt>days apart</dt><dd>{num(facts.days)}</dd></div> : null}
      </dl>

      {!ready || !groups.length ? (
        <p className="lc-wait">{!ready
          ? (viewer === 'sender' ? `Once ${toName || 'they'} has written back a few times, the moments these letters changed show here, in your own words.` : `Once you’ve written back a few times, the moments these letters changed show here, in your own words.`)
          : 'Nothing to count yet. It reads your letters and replies again when there’s more.'}</p>
      ) : (
        <>
          <h3 className="lc-sub">Moments found in your words</h3>
          <ul className="lc-groups">
            {groups.map((g, i) => {
              const n = g.moments.length
              const isOpen = open === i
              return (
                <li key={g.many} className={isOpen ? 'lc-group is-open' : 'lc-group'}>
                  <button type="button" className="lc-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                    <b>{n}</b><span>{n === 1 ? g.one : g.many}</span>
                    <small>{isOpen ? 'Hide words' : quoteCount(g)}</small>
                  </button>
                  {isOpen && g.moments.map((m) => (
                    <div key={m.id} className="lc-moment">
                      {m.quotes.map((q, k) => (
                        <blockquote key={k} className="lc-quote">
                          <span className="lc-who">{who(q)}{q.source ? `, ${q.source}` : ''}</span>
                          <span className="lc-words">“{q.text}”</span>
                        </blockquote>
                      ))}
                      <div className="lc-moment-foot">
                        {m.date && <span>{short(m.date)}</span>}
                        <button type="button" className="lc-hide" onClick={() => hide(m.id)}>Hide this for both of us</button>
                      </div>
                    </div>
                  ))}
                </li>
              )
            })}
          </ul>
          {dots.length > 0 && partDate && returnDate && (
            <div className="lc-time" aria-label="When they happened">
              <div className="lc-line" aria-hidden="true">{dots.map((x, i) => <i key={i} style={{ left: `${x * 100}%` }} />)}</div>
              <div className="lc-ends"><span>{short(partDate)}</span><span>{short(returnDate)}</span></div>
            </div>
          )}
        </>
      )}
      <p className="lc-note">Found by reading your letters and replies together. Every moment shows the words it came from. No scores, and nobody is ever “right”.</p>
    </section>
  )
}

