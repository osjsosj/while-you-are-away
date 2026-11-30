/* The pet's growth and keepsakes (src/utils/growingPet.js, docs/pet-rules.md). */
import { petSchedule, petStage, petKeepsakes } from '../src/utils/growingPet.js'
import { stingOf, stingExcerpt, withStarter } from '../src/utils/kindWords.js'
import { beforeMeetDates, beforeMeetDraft, cleanBackReplies } from '../src/utils/beforeMeet.js'
import { recipientView } from '../src/utils/boxModel.js'
import { changedSources, checkMoments, groupMoments, changedFacts, changedReady } from '../src/utils/lettersChanged.js'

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

// letters before we meet
eq('the three days before they meet, only the ones still to come', [beforeMeetDates('2027-03-31', '2027-01-10').map((d) => d.date), beforeMeetDates('2027-03-31', '2027-03-28').map((d) => d.date), beforeMeetDates('2027-03-31', '2027-03-31')], [['2027-03-24', '2027-03-30', '2027-03-31'], ['2027-03-30', '2027-03-31'], []])
const box = { fromName: 'Sam', toName: 'Emma', returnDate: '2027-03-31', profile: { bond: 'partner', leaver: 'recipient' } }
const draft = beforeMeetDraft({ box, items: [{ id: 'a', label: 'Bikes on the Lakefront Trail' }], replies: [{ item_id: 'a', body: 'I remember it like this.', created_at: '2026-12-10T05:00:00Z' }], today: '2027-01-10' })
eq('names and who is away are mirrored; the new box ends on the same day', [draft.phase1.fromName, draft.phase1.toName, draft.phase1.leaver, draft.phase1.relationship, draft.phase1.startDate, draft.phase1.endDate, draft.madeBack], ['Emma', 'Sam', 'me', 'A partner', '2027-01-10', '2027-03-31', 'before'])
eq('the replies come along under the letter each answered', draft.backReplies, [{ label: 'Bikes on the Lakefront Trail', body: 'I remember it like this.', at: '2026-12-10T05:00:00Z' }])
eq('no day to meet again, or it has passed: nothing to offer', [beforeMeetDraft({ box: { ...box, returnDate: null }, today: '2027-01-10' }), beforeMeetDraft({ box, today: '2027-04-01' })], [null, null])
eq('replies are kept short and well-formed', cleanBackReplies([{ label: 'x', body: '  ' }, { label: 'y', body: 'b'.repeat(3000), at: 'z' }, 'junk']).map((r) => r.body.length), [2000])
const view = recipientView({ ...draft, capsuleData: { 'o-week': { letter: 'One more week.' } } }, '2027-03-25')
eq('the box written back carries its replies to the sender, and the letter opens on its day', [view.box.mode, view.box.backReplies.length, view.items.map((i) => [i.label, i.open])], ['before', 1, [['A week before we meet', true]]])

// what these letters changed
const L = [{ id: 't0', label: 'Read this tonight', open: true, letter: 'I know packing early looked like I wanted to go. I never wanted to go.', opensOn: '2026-12-09' }, { id: 'w9', label: 'Week 9', open: false }]
const R = [{ item_id: 't0', body: 'I thought you were in a hurry to leave. Now I get it.', created_at: '2026-12-10T05:00:00Z' }]
const src = changedSources(L, R)
eq('sources: open letters by the sender, replies by the recipient, sealed letters left out', src.sources.map((x) => [x.id, x.who, x.title]), [['L1', 'sender', 'Read this tonight'], ['R1', 'recipient', 'Reply to “Read this tonight”']])
const found = checkMoments([
  { one: 'misunderstanding the letters cleared up', many: 'misunderstandings the letters cleared up', quotes: [{ source: 'L1', text: 'I know packing early looked like I wanted to go.' }, { source: 'R1', text: 'I thought you were in a hurry to leave.  Now I get it.' }] },
  { one: 'thing you never said', many: 'things you never said', quotes: [{ source: 'R1', text: 'I always loved you more than you loved me.' }] },
  { one: 'x', many: 'xs', quotes: [{ source: 'L9', text: 'I never wanted to go.' }] },
], src.byId)
eq('a moment survives only with words really in the source it names (spacing aside)', found.map((m) => [m.one, m.quotes.map((q) => q.who), m.date]), [['misunderstanding the letters cleared up', ['sender', 'recipient'], '2026-12-10']])
eq('moments of a kind are counted together; a hidden one is left out', groupMoments([...found, { ...found[0], id: 'other' }], ['other']).map((g) => [g.many, g.moments.length]), [['misunderstandings the letters cleared up', 1]])
eq('the counted facts', changedFacts(L, R, '2026-12-09', '2027-03-31'), { letters: 2, replies: 1, words: 28, days: 112 })
eq('ready after three replies, or on the day they meet with one', [changedReady(R, '2027-03-31', '2027-01-01'), changedReady(R, '2027-03-31', '2027-03-31'), changedReady([...R, ...R, ...R], null, '2027-01-01')], [false, true, true])

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
