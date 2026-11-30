// The paper atlas's sorting rules (docs/paper-atlas.md): run with npm test.
import { paperProfile, seasonOf, moodOf, occasionOf } from '../src/utils/design/paperAtlas.js'
import { leaveWords, stampFor } from '../src/utils/diary.js'
import { letterForm } from '../src/utils/design/letterForm.js'
import { withPlanFloor } from '../src/utils/plan.js'
import { cleanDeco, MAX_DECO } from '../src/utils/design/deco.js'

let failed = 0
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     got ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`)
}

eq('seasons follow US months', ['2026-01-10', '2026-04-02', '2026-07-04', '2026-10-31', '2026-12-01'].map(seasonOf), ['winter', 'spring', 'summer', 'fall', 'winter'])
eq('no date, no season', seasonOf(''), null)

const p = (phase1, extra = {}) => paperProfile({ phase1, ...extra })
eq('partner studying abroad flies, in fall', p({ relationship: 'A partner', reasonId: 'study', startDate: '2026-09-01', endDate: '2026-12-20' }), { leaver: 'unknown', bond: 'partner', away: 'study', travel: 'plane', season: 'fall', hour: 'night', span: 'season' })
eq('a parent writing to a recruit: family, bus', p({ relationship: 'A child', reasonId: 'military', startDate: '2026-06-01', endDate: '2027-06-01' }).travel, 'bus')
eq('a move goes by car', p({ relationship: 'A friend', reasonId: 'move', startDate: '2026-03-01', endDate: '' }).travel, 'car')
eq('no return date is open', p({ relationship: 'A friend', reasonId: 'move', startDate: '2026-03-01', endDate: '' }).span, 'open')
eq('someone else counts as a friend', p({ relationship: 'Someone else', reasonId: 'other' }).bond, 'friend')
eq('the ticket they chose wins', p({ relationship: 'A partner', reasonId: 'study' }, { decor: { ticket: { kind: 'train' } } }).travel, 'train')
eq('daytime talkers', p({ relationship: 'A partner', reasonId: 'distance' }, { story: { stats: { talkHours: { start: 12, end: 18 } } } }).hour, 'day')
eq('a short stretch', p({ relationship: 'A partner', reasonId: 'work', startDate: '2026-05-01', endDate: '2026-05-20' }).span, 'short')

eq('moods from the open-when words', ['you can’t sleep', 'you had a bad day', 'you miss me', 'you’re sick', 'you got the job', 'it’s your birthday', 'it’s a lazy Sunday', 'we had a fight', 'your first day', 'you need a laugh'].map(moodOf),
  ['night', 'rain', 'home', 'tea', 'lights', 'cake', 'sunday', 'walk', 'morning', 'letters'])
eq('occasions from the card names', ['Your birthday', 'Thanksgiving', 'Christmas Eve', 'New Year’s Eve', 'Graduation day', 'Our anniversary', 'Fourth of July'].map(occasionOf),
  ['birthday', 'thanksgiving', 'holiday', 'newyear', 'graduation', 'anniversary', null])

eq('who leaves, from the first steps', ['me', 'them', 'both', undefined].map((leaver) => p({ relationship: 'A partner', reasonId: 'study', leaver }).leaver), ['sender', 'recipient', 'both', 'unknown'])
eq('the words follow who left (to the recipient)', ['sender', 'recipient', 'both', 'unknown'].map((l) => leaveWords(l, 'I')), ['I left', 'you left', 'we left', 'we parted'])
eq('and to the sender, in their own diary', ['sender', 'recipient', 'both', 'unknown'].map((l) => leaveWords(l, 'you')), ['you leave', 'they leave', 'you both leave', 'you part'])
eq('a diary stamp when the sender leaves', stampFor('2026-08-10', '2026-08-20', 'I', 'sender'), 'Written 10 days before I left')
eq('a diary stamp when the recipient leaves', stampFor('2026-08-19', '2026-08-20', 'I', 'recipient'), 'Written the day before you left')
const box = (leaver) => ({ fromName: 'Sam', toName: 'Emma', partDate: '2026-09-01', returnDate: '2026-12-20', profile: { leaver } })
eq('the ticket is the leaver’s: the sender’s own', (({ passenger, forName, from }) => ({ passenger, forName, from }))(letterForm({ id: 't0', section: 'tonight' }, box('sender')).head), { passenger: 'Sam', forName: 'Emma', from: undefined })
eq('the ticket is the leaver’s: the recipient’s', (({ passenger, forName, from }) => ({ passenger, forName, from }))(letterForm({ id: 't0', section: 'tonight' }, box('recipient')).head), { passenger: 'Emma', forName: undefined, from: 'Sam' })
eq('a diary page says who left', letterForm({ id: 'd:1', section: 'before', writtenOn: '2026-08-29' }, box('sender')).head.before, '3 days before I left')

const thin = { neverSaid: [{ id: 'n0', label: 'Things I never said', hint: '' }], anytime: [{ id: 's0', label: 'Open when you miss the diner', hint: '' }] }
const floored = withPlanFloor(thin, 'partner')
eq('a plan floor: generic labels go, three real topics each', [floored.neverSaid.length, floored.neverSaid.some((x) => x.label === 'Things I never said'), floored.anytime[0].label, floored.anytime.length], [3, false, 'Open when you miss the diner', 3])
eq('a full plan is left alone', withPlanFloor({ neverSaid: [1, 2, 3].map((i) => ({ id: `n${i}`, label: `Mine ${i}` })), anytime: [1, 2, 3].map((i) => ({ id: `s${i}`, label: `Open when ${i}` })) }).neverSaid.map((x) => x.label), ['Mine 1', 'Mine 2', 'Mine 3'])

eq('decorations: only kit pieces, the sender’s own photos and short text survive', cleanDeco([
  { kind: 'piece', src: '/paper/stamp-plane.webp', x: 0.5, y: 0.2 },
  { kind: 'piece', src: 'https://evil.example/x.png' },
  { kind: 'photo', src: 'media:abc/2026-11/p.jpg' },
  { kind: 'photo', src: 'javascript:alert(1)' },
  { kind: 'text', text: '   bear,   the doors!  ', font: 'comic', color: 'neon' },
  { kind: 'text', text: '' },
  { kind: 'sticker', src: '/paper/stamp-plane.webp' },
]).map((d) => `${d.kind}:${d.src || d.text}${d.font ? `:${d.font}:${d.color}` : ''}`), ['piece:/paper/stamp-plane.webp', 'photo:media:abc/2026-11/p.jpg', 'text:bear, the doors!:hand:ink'])
eq('decorations: at most ten, sizes and positions kept in range', (() => { const d = cleanDeco(Array.from({ length: 14 }, () => ({ kind: 'piece', src: '/paper/tape-rose.webp', x: 3, y: -1, s: 9, r: 999 }))); return [d.length, d[0].x, d[0].y, d[0].s, d[0].r] })(), [MAX_DECO, 1, 0, 0.8, 180])

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
