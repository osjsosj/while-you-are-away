import { petStage, petKeepsakes } from '../utils/growingPet'
import { formatLong } from '../utils/diary'

/*
 * The fox the two of them are raising, as the sender sees it beside the replies (docs/pet-rules.md, sample 5).
 * It grows by the calendar and is grown on the day they meet again; each letter that got a reply gave it something to
 * keep (a paper-kit piece tied to that letter). The fox's own picture comes with the art; until then the egg is drawn
 * and later ages show only what it keeps.
 */

const LINE = {
  egg: (s) => `Still an egg, keeping warm. It hatches ${formatLong(s.nextOn)}.`,
  hatchling: () => 'Just hatched, and growing up while you’re apart.',
  young: (s) => `Growing up. It’s grown on ${formatLong(s.schedule.grown)}, the day you meet again.`,
  grown: () => 'Grown, just in time for the day you meet again.',
}

function Egg() {
  return (
    <svg className="fx-egg" width="64" height="74" viewBox="0 0 132 150" aria-hidden="true">
      <path d="M66 8C38 8 18 52 18 86c0 30 21 50 48 50s48-20 48-50C114 52 94 8 66 8z" fill="#FBF6E9" stroke="#D9CDB3" strokeWidth="3" />
      <circle cx="48" cy="58" r="4" fill="#C58B5A" opacity=".55" /><circle cx="84" cy="46" r="3.5" fill="#C58B5A" opacity=".5" /><circle cx="88" cy="98" r="4" fill="#C58B5A" opacity=".45" />
      <circle cx="66" cy="90" r="15" fill="#E09A1F" /><circle cx="66" cy="90" r="9" fill="none" stroke="#B8770F" strokeWidth="3" />
    </svg>
  )
}

export default function FoxNews({ partDate, returnDate, today, items = [], replies = [], toName = 'they' }) {
  const s = petStage(partDate, returnDate, today)
  if (!s.schedule) return null
  const kept = petKeepsakes(items, replies).reverse() // newest first
  const latest = kept[0]
  return (
    <section className="fx" aria-labelledby="fx-title">
      <div className="fx-top">
        {s.stage === 'egg' && <Egg />}
        <div className="fx-text">
          <h3 id="fx-title" className="fx-title">Your fox</h3>
          <p className="fx-line">{LINE[s.stage](s)}</p>
        </div>
      </div>
      {latest ? (
        <p className="fx-news"><b>It picked up something from “{latest.letter}”.</b> {toName} wrote back. It’s keeping {kept.length} {kept.length === 1 ? 'thing' : 'things'} now.</p>
      ) : (
        <p className="fx-news">Each letter {toName} writes back on gives it one thing to keep.</p>
      )}
      {kept.length > 0 && (
        <ul className="fx-kept" aria-label="What it’s keeping">
          {kept.slice(0, 6).map((k) => (
            <li key={k.id}><img src={k.piece} alt="" loading="lazy" /><span>{k.letter}</span></li>
          ))}
        </ul>
      )}
    </section>
  )
}
