/**
 * demoBox.js — a sample recipient view for local development only (/b/demo, /b/demo-new).
 * Dates are relative to today so the path always has read, waiting and sealed letters.
 * /b/demo-long is a big box (14 diary entries, 60 daily letters, a month in) for checking a long path.
 * Every name and letter here is illustrative.
 */
import { localISODate, formatLong } from '../../utils/diary.js'
import { seasonOf } from '../../utils/design/paperAtlas'

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

// a letter of its own for "Open when you can't sleep" (recorded for the drama, marketing/drama/ep01.md); made up
const SLEEP = 'It’s 3 a.m. there, isn’t it. I knew you’d open this one first.\n\nHere’s what I’d do if I were there: make you the terrible tea you pretend to like, and talk about nothing until you fall asleep mid-sentence. You always do.\n\nSo pretend. I’m on the other end of the bed, talking about nothing.\n\nGo to sleep, bug.'
const LETTER = 'I’m writing this at the kitchen table while you’re asleep.\n\nThe kettle just clicked off and I thought about how you always leave it half full for me. Small things like that are the ones I’ll miss first.\n\nI’ll write again soon.'

export function demoBox(token = 'demo') {
  const today = localISODate()
  const fresh = token === 'demo-new'
  const long = token === 'demo-long'
  const part = addDays(today, fresh ? 3 : long ? -30 : -20)
  const ret = addDays(part, long ? 70 : 60)
  const open = (d) => !d || d <= today

  const beforeDays = long ? [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [14, 10, 7, 5, 3, 1]
  const before = beforeDays.map((n, k) => {
    const writtenOn = addDays(part, -n)
    const opensOn = fresh ? addDays(part, n) : null // demo-new shows sealed entries (the "matching day" setting)
    return {
      id: `d:${k}`,
      section: 'before',
      label: long ? `Day ${n} before` : ['The first night I knew', 'Your laugh on the phone', 'Packing your blue sweater', 'What I didn’t say at dinner', 'The station, practiced', 'Tomorrow'][k],
      stamp: `Written ${n} ${n === 1 ? 'day' : 'days'} before I left`,
      date: formatLong(writtenOn),
      writtenOn,
      opensOn,
    }
  })
  const scheduled = long
    ? Array.from({ length: 60 }, (_, k) => ({ id: `w${k}`, section: 'scheduled', label: `Day ${k + 1}`, opensOn: addDays(part, k + 1) }))
    : Array.from({ length: 8 }, (_, k) => ({ id: `w${k}`, section: 'scheduled', label: `Week ${k + 1}`, opensOn: addDays(part, (k + 1) * 7) }))
  const items = [
    ...before,
    { id: 't0', section: 'tonight', label: 'Read this tonight', opensOn: part },
    ...scheduled,
    { id: 'o0', section: 'occasions', label: 'Your birthday', opensOn: addDays(today, 12) },
    { id: 'l0', section: 'last', label: 'The day we meet again', opensOn: ret },
    { id: 's0', section: 'anytime', label: 'Open when you can’t sleep', hint: 'For 3 a.m. thoughts' },
    { id: 's1', section: 'anytime', label: 'Open when you miss me', hint: '' },
    { id: 's2', section: 'anytime', label: 'Open when you did something brave', hint: 'Tell me everything' },
    { id: 's3', section: 'anytime', label: 'Open on a rainy Sunday', hint: '' },
    { id: 'n0', section: 'never', label: 'The bus stop in 2019' },
    { id: 'n1', section: 'never', label: 'Why I kept the ticket' },
    { id: 'n2', section: 'never', label: 'Your mum’s soup' },
  ].map((it) => {
    const isOpen = open(it.opensOn)
    return isOpen ? { ...it, open: true, letter: it.id === 's0' ? SLEEP : LETTER, empty: false } : { ...it, open: false }
  })

  const photo = { d1: '/site/photos/photo-lakefront.webp', t0: '/site/photos/photo-platform.webp', w1: '/site/photos/photo-gate.webp', n1: '/site/letter-1864.jpg' }
  for (const it of items) if (it.open && photo[it.id]) it.photo = { url: photo[it.id], key: null }

  const opened = fresh ? [] : long ? [...before.map((b) => b.id), 't0', ...scheduled.slice(0, 28).map((w) => w.id), 'n1', 's0'] : ['d:0', 'd:1', 'd:2', 't0', 'w0', 'n1', 's0']
  const replies = fresh ? [] : [
    { item_id: 'd:1', body: 'I didn’t know you remembered that call. I still have the voicemail.', created_at: `${addDays(today, -6)}T21:14:00Z` },
    { item_id: 'w0', body: 'Week one done. The apartment is too quiet without your music.', created_at: `${addDays(today, -12)}T08:40:00Z` },
  ]

  return {
    today,
    box: {
      appName: 'Letters for Sam',
      welcome: 'One for every week you’re away, and a few for the days in between.',
      fromName: 'Jordan',
      toName: 'Sam',
      partDate: part,
      returnDate: ret,
      // the pair's keys (docs/paper-atlas.md): Sam is the one leaving, to study abroad
      profile: { leaver: 'recipient', bond: 'partner', away: 'study', travel: 'plane', season: seasonOf(part), hour: 'night', span: 'season' },
      theme: null,
      accent: null,
      pet: null,
      signature: null,
      decor: { style: 'night', motifs: [], tape: true },
      sealVoice: null,
      timeline: [
        { date: addDays(today, -60), label: 'We booked the train tickets for the move.', emoji: '' },
        { date: addDays(today, -400), label: 'The night at the bus stop.', emoji: '' },
      ],
    },
    items,
    replies,
    opened,
    film: null,
  }
}

/**
 * Local development only: "What these letters changed" for a sample box, without the AI. The moments quote the sample's
 * own letters and replies and go through the same quote check as real ones (checkMoments).
 */
export async function demoChanged({ items = [], replies = [], partDate, returnDate }) {
  const { changedSources, checkMoments, changedFacts } = await import('../../utils/lettersChanged')
  const { sources, byId } = changedSources(items, replies)
  const letter = sources.find((s) => s.who === 'sender')
  const answers = sources.filter((s) => s.who === 'recipient')
  const firstLine = (t) => (String(t).split(/(?<=[.!?])\s+/)[0] || '').trim()
  const raw = []
  if (letter && answers[0]) raw.push({ one: 'time you found you felt the same', many: 'times you found you felt the same', quotes: [{ source: letter.id, text: firstLine(letter.text) }, { source: answers[0].id, text: firstLine(answers[0].text) }] })
  if (answers[1]) raw.push({ one: 'memory you both kept', many: 'memories you both kept', quotes: [{ source: answers[1].id, text: firstLine(answers[1].text) }] })
  if (answers[0]) raw.push({ one: 'thing said for the first time', many: 'things said for the first time', quotes: [{ source: answers[0].id, text: answers[0].text.split(/(?<=[.!?])\s+/).pop() }] })
  return { facts: changedFacts(items, replies, partDate, returnDate), partDate, returnDate, ready: replies.length > 0, moments: checkMoments(raw, byId) }
}
