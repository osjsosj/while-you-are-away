// The paper atlas's sorting rules (docs/paper-atlas.md): run with npm test.
import { paperProfile, seasonOf, moodOf, occasionOf } from '../src/utils/design/paperAtlas.js'
import { leaveWords, stampFor } from '../src/utils/diary.js'
import { letterForm } from '../src/utils/design/letterForm.js'
import { withPlanFloor } from '../src/utils/plan.js'
import { cleanDeco, cleanLift, liftCss, hasHangul, designRecord, cleanDesign, MAX_DECO } from '../src/utils/design/deco.js'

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
eq('decorations: at most '+MAX_DECO+', sizes and positions kept in range', (() => { const d = cleanDeco(Array.from({ length: 14 }, () => ({ kind: 'piece', src: '/paper/tape-rose.webp', x: 3, y: -1, s: 9, r: 999 }))); return [d.length, d[0].x, d[0].y, d[0].s, d[0].r] })(), [MAX_DECO, 1, 0, 0.8, 180])

eq('moved paper pieces: only kit paths, once each', cleanLift(['/paper/stamp-plane.webp', '/paper/stamp-plane.webp', 'https://x.test/a.png', '/paper/tape-rose.webp\"]{}']), ['/paper/stamp-plane.webp'])
eq('moved paper pieces: hidden only inside their own letter, never the sender’s copy', liftCss('lp-a', ['/paper/flower-daisy.webp']), '.lp-a img[src="/paper/flower-daisy.webp"]:not(.dl-piece){visibility:hidden}')
eq('Korean words are told apart for the Korean faces', [hasHangul('곰아 문!'), hasHangul('bear, the doors!'), hasHangul('ㅋㅋ')], [true, false, true])

eq('design record: no words, no photo, no stray fields; only kit pieces', (() => { const r = designRecord([{ kind: 'text', text: 'bear, the doors!', x: 0.3, y: 0.5, s: 0.08, r: 4 }, { kind: 'photo', src: 'media:u/p.jpg', x: 0.5, y: 0.9, s: 0.4, r: -3 }], ['/paper/flower-baby.webp'], { form: 'ticket', paper: 'flowers', section: 'tonight', bond: 'partner', name: 'Emma' }); const j = JSON.stringify(r); return [j.includes('bear'), j.includes('media:'), j.includes('Emma'), r.items[0].n, r.lift[0]] })(), [false, false, false, 16, 'flower-baby'])
eq('design record: the server drops anything not in its shape', JSON.stringify(cleanDesign({ items: [{ k: 'text', text: 'secret', n: 6 }, { k: 'piece', p: '../evil' }], lift: ['x'], form: 'Ticket!' })), JSON.stringify({ v: 1, items: [{ k: 'text', x: 0.5, y: 0.3, at: 't', s: 0.075, r: 0, f: 'hand', c: 'ink', b: 'none', n: 6, ko: 0 }], lift: [], form: null, paper: null, section: null, bond: null, slot: null, away: null, season: null, leaver: null, span: null, length: null, photo: 0, voice: 0 }))

eq('design record v2: the letter’s context is kept for later, still only plain words', (() => { const r = designRecord([{ kind: 'piece', src: '/paper/stamp-plane.webp', x: 0.5, y: 0.2 }], [], { form: 'ticket', away: 'study', season: 'winter', leaver: 'recipient', span: 'season', length: 'short', photo: true, voice: false, name: 'Emma' }); return [r.v, r.away, r.season, r.leaver, r.span, r.length, r.photo, r.voice, JSON.stringify(r).includes('Emma')] })(), [2, 'study', 'winter', 'recipient', 'season', 'short', 1, 0, false])

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
