// The paper atlas's sorting rules (docs/paper-atlas.md): run with npm test.
import { paperProfile, seasonOf, moodOf, occasionOf } from '../src/utils/design/paperAtlas.js'

let failed = 0
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     got ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`)
}

eq('seasons follow US months', ['2026-01-10', '2026-04-02', '2026-07-04', '2026-10-31', '2026-12-01'].map(seasonOf), ['winter', 'spring', 'summer', 'fall', 'winter'])
eq('no date, no season', seasonOf(''), null)

const p = (phase1, extra = {}) => paperProfile({ phase1, ...extra })
eq('partner studying abroad flies, in fall', p({ relationship: 'A partner', reasonId: 'study', startDate: '2026-09-01', endDate: '2026-12-20' }), { bond: 'partner', away: 'study', travel: 'plane', season: 'fall', hour: 'night', span: 'season' })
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

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
