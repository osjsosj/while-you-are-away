/*
 * Letters before we meet (docs/pet-rules.md, sample 6; decided 2026-11-29): someone who received a paid letter box writes
 * back, for the sender to open in the days before they meet again. $9.99, the same as the box (the usual checkout when
 * they hand it over). Their replies go along, each under the letter it answers, so the sender reads the whole
 * conversation again: letters before → replies → letters before we meet.
 */

export const BEFORE_INFO = { title: 'Before we meet again', blurb: 'Letters they open in the last days before you’re together. Each opens on its day.' }

const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** The days the letters open: a week before, the night before, and the day itself. Only days still to come. */
export function beforeMeetDates(returnDate, today) {
  if (!isISO(returnDate) || !isISO(today)) return []
  return [
    { id: 'o-week', label: 'A week before we meet', date: addDays(returnDate, -7), when: 'a week before' },
    { id: 'o-eve', label: 'The night before', date: addDays(returnDate, -1), when: 'the night before' },
    { id: 'o-day', label: 'On the way to you', date: returnDate, when: 'on the day' },
  ].filter((d) => d.date > today)
}

/** The replies that go along: the letter each answers and the reply itself, oldest first. Never more than 40. */
export function cleanBackReplies(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter((r) => r && typeof r.body === 'string' && r.body.trim() && typeof r.label === 'string')
    .map((r) => ({ label: r.label.trim().slice(0, 120), body: r.body.trim().slice(0, 2000), at: typeof r.at === 'string' ? r.at.slice(0, 40) : '' }))
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, 40)
}

// the new box's names and who is away, mirrored from the box they received
const LEAVER_BACK = { recipient: 'me', sender: 'them', both: 'both' }
const REL_FOR_BOND = { partner: 'A partner', friend: 'A friend' }

/** The draft that starts the letters: names and dates mirrored, the three days set, the replies along. */
export function beforeMeetDraft({ box, items = [], replies = [], today }) {
  const dates = beforeMeetDates(box?.returnDate, today)
  if (!dates.length || !box?.fromName) return null
  const labels = new Map(items.map((i) => [i.id, i.label]))
  const back = cleanBackReplies(replies.map((r) => ({ label: labels.get(r.item_id) || '', body: r.body, at: r.created_at })))
  return {
    phase1: {
      fromName: (box.toName || '').trim(),
      toName: box.fromName.trim(),
      relationship: REL_FOR_BOND[box.profile?.bond] || '',
      leaver: LEAVER_BACK[box.profile?.leaver] || '',
      startDate: today,
      endDate: box.returnDate,
      situation: 'Before we meet again',
      letterIds: ['occasions'],
    },
    phase1Done: true,
    madeBack: 'before',
    plan: { scheduled: { enabled: false, schedule: 'weekly', count: 0 }, anytime: [], neverSaid: [], occasions: dates.map(({ id, label, date }) => ({ id, label, hint: '', date })), tonight: false, last: false },
    backReplies: back,
  }
}
