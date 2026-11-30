/* The pet's growth and keepsakes (src/utils/growingPet.js, docs/pet-rules.md). */
import { petSchedule, petStage, petKeepsakes } from '../src/utils/growingPet.js'
import { stingOf, stingExcerpt, withStarter } from '../src/utils/kindWords.js'

let failed = 0
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`)
}

// the sample story: apart December 9 to March 31 (112 days)
eq('the stages of the sample story', petSchedule('2026-12-09', '2027-03-31'), { egg: '2026-12-09', hatchling: '2026-12-16', young: '2027-01-20', grown: '2027-03-31' })
eq('always grown on the day they meet again, whatever was written', petStage('2026-12-09', '2027-03-31', '2027-03-31').stage, 'grown')
eq('an egg before they part', petStage('2026-12-09', '2027-03-31', '2026-12-01').stage, 'egg')
eq('mid-way: young, grown next, on the return day', (({ stage, next, nextOn }) => [stage, next, nextOn])(petStage('2026-12-09', '2027-03-31', '2027-02-01')), ['young', 'grown', '2027-03-31'])
eq('a short time apart still hatches, grows and is grown on the day', petSchedule('2026-12-09', '2026-12-13'), { egg: '2026-12-09', hatchling: '2026-12-10', young: '2026-12-11', grown: '2026-12-13' })
eq('no return date: grown after 90 days', petSchedule('2026-12-09', null).grown, '2027-03-09')
eq('no dates: an egg, never an error', petStage(null, null, '2026-12-09').stage, 'egg')

const items = [{ id: 'a', label: 'Bikes on the Lakefront Trail', stickers: ['bicycle'] }, { id: 'b', label: 'Read this tonight' }, { id: 'c', label: 'Week 3' }]
const replies = [{ item_id: 'a', created_at: '2026-12-10T05:00:00Z' }, { item_id: 'a', created_at: '2026-12-11T05:00:00Z' }, { item_id: 'b', created_at: '2026-12-09T23:00:00Z' }]
const kept = petKeepsakes(items, replies, [{ id: 'm1', label: 'The night before', writtenAt: '2027-03-20' }])
eq('one keepsake per letter answered, not per reply; letters written back count too', kept.map((k) => k.id), ['r:b', 'r:a', 'b:m1'])
eq('a keepsake is a kit piece tied to the letter (its stamp when it has one)', kept.find((k) => k.id === 'r:a').piece, '/paper/stamp-bike.webp')

// writing back kindly
eq('a line that might sting is found, in English and Korean', [stingOf('You always made us late, but it was nice.')?.phrase, stingOf('근데 넌 맨날 늦었잖아')?.phrase, stingOf('I remember the bench. Thank you.')], ['You always', '근데 넌', null])
eq('the earliest one is the one shown', stingOf('Why did you go? You never said.').phrase, 'Why did you')
eq('an early line keeps every word before it', stingExcerpt('I know you always tried.', stingOf('I know you always tried.')), { before: 'I know ', phrase: 'you always', after: ' tried.' })
eq('a late line is cut at a word edge', stingExcerpt('It was a lovely long weekend by the lake, but you never called back that night', stingOf('It was a lovely long weekend by the lake, but you never called back that night')).before, '…long weekend by the lake, ')
eq('a starter begins an empty reply, or a new line after one', [withStarter('', 'I remember it like this…'), withStarter('Hi.', 'Thank you for…')], ['I remember it like this ', 'Hi.\nThank you for '])

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
