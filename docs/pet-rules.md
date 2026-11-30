# The pet that grows over the time apart

Started 2026-11-29. Report: https://claude.ai/artifact/8KSkq8gVt4c4pnJ82gY1Dg · samples:
https://claude.ai/artifact/T15e15ZTAqKibn7ReLgyMj · art prompts: `scripts/paper-kit/chatgpt-prompts-pet.md`.
Logic: `src/utils/growingPet.js` (tests: `scripts/test-pet.mjs`). Nothing is on screen yet: each screen is shown to the
owner as a sample and built only once confirmed.

## The story

Perigan brings an egg with the first letter. It hatches, grows while the two of them are apart, and is grown on the day
they meet again. The time apart grew something.

## Decided

| When | Decision |
|---|---|
| 2026-11-29 | **It grows by the calendar and is always grown on the return day.** It hatches a week in (sooner for a short time apart), is young about a third of the way through, grown on the return day. With no return date, 90 days. |
| 2026-11-29 | **Letters before we meet: only for recipients of a paid box, $9.99** (the same as the box). The recipient's replies go in with them, each under the letter it answers. |
| 2026-11-29 | **What they write becomes things it keeps.** One keepsake per letter that got a reply (not per reply, so writing more never farms it), one per letter written back for the days before they meet. Each is a paper-kit piece tied to that letter. |

## Rules that follow from the box's promises

- It never gets sick, smaller, sad or stuck. No streaks, no points, no counts shown as scores (docs/recipient-rules.md).
- It doesn't talk. It's a pet two people raise, not a mascot.
- Keepsakes always point at something the two of them wrote.

## What these letters changed (sample 7 confirmed 2026-11-29)

The owner's aim: show, as data, what changed because of the letters, the moments that make this box precious. Not a
fixed list of categories: the AI reads the letters and replies together, understands what was going on, and finds the
moments, such as the times they found they felt the same, or a misunderstanding a letter cleared up.

How it works:

- **Read:** every letter, every reply and every letter written back, in order, with who wrote it and when. Nothing the
  other person couldn't already see goes in (letters are the recipient's to read, replies the sender's).
- **Find:** moments, each with a short plain name the AI gives it from their words ("a misunderstanding the letters
  cleared up", "times you found you felt the same", "things said for the first time"), the date, and the **exact
  quotes it came from** (both sides when there are two). The server checks every quote is word for word in a letter or
  reply and drops any moment whose quotes aren't.
- **Count:** moments are grouped by name and counted; next to them the plain counted facts (letters, replies, words,
  days apart) and a line of when the moments happened.
- **Each of them** can hide any moment, and can write a note on one (a keepsake for the fox).

What it never does: a relationship score or grade, a judgment of who was right, guesses about feelings nobody wrote,
advice, or words of its own put in their mouths. A misunderstanding is only named when a reply says it was cleared up.

## Built

- 2026-11-29 · **Writing back kindly** (samples 3 and 4) in the recipient's reply box: Perigan's sign, four starters, three small promises, and a gentle second look at a line that might sting (`src/utils/kindWords.js`, QA `scripts/qa/kind-reply.mjs`). It never changes a word and never blocks sending. The sign uses Perigan until the fox art exists. Events: `reply_check` shown / reread / sent, no words kept.
- 2026-11-29 · **Letters before we meet** (sample 6, `src/utils/beforeMeet.js`, QA `scripts/qa/before-meet.mjs`). In a
  box with a day to meet again still ahead (every live box is paid), after two letters are read, the recipient sees
  "Letters for Sam, before you meet again": their replies going along, and the three days (a week before, the night
  before, the day). Starting writes a draft with the names and who is away mirrored, the new box ending on the same day,
  and the replies attached; it opens straight in the editor ("Before we meet again"). It never overwrites a box the
  phone is already making. $9.99 at hand-over, the usual checkout. The sender's box then shows "What Emma wrote back",
  each reply under the letter it answered. With no return date, or once it has passed, the old "Write letters for Sam"
  offer stays.
- 2026-11-29 · **The fox beside the replies** (sample 5, `src/components/FoxNews.jsx`, QA `scripts/qa/fox-news.mjs`). On
  the sender's hand-over page, above Emma's replies: the fox's age from the calendar ("Still an egg… It hatches
  December 16"), what it picked up from the latest letter answered, and what it keeps (the kit piece of each answered
  letter). The egg is drawn; the fox's own picture comes with the art.

- 2026-11-29 · **What these letters changed** (sample 7; `src/utils/lettersChanged.js`, `api/_lib/changed.js`, the
  `changed` and `hideMoment` actions in `api/box.js`, `src/components/LettersChanged.jsx`; QA
  `scripts/qa/letters-changed.mjs`; one real read: `node --env-file=.env.local scripts/try-changed.mjs`). Shown to both:
  in the recipient's box (Until) and on the sender's hand-over page, once there are three replies (or on the day they
  meet, with one). Sonnet 5.5 reads the opened letters and the replies once; every quote is checked word for word
  against its source; read again only when something new was written, at most once a day. Measured on the sample story
  (10 letters, 4 replies): about $0.007 and 3 seconds per read. It found a misunderstanding cleared up, a memory both
  kept and a thing said for the first time, and left out the sore line ("You always made us late though. Whatever.").
  Stored in `public.box_changed` (`supabase/changed.sql`, to run once in the Supabase SQL Editor); until that table
  exists the section stays hidden. The privacy page says what is sent and kept. The owner created the table on
  2026-11-29 (checked: the live project answers for `box_changed`).

- 2026-11-30 · **Moved into the offer** (owner's call): "What these letters changed" is read and shown only inside the
  recipient's invitation to write letters back before they meet (the page that asks them to pay), as the reason to
  write back. It's gone from the Until tab and from the sender's hand-over page. It reads once there is a reply and the
  offer shows; the moments stay stored in `box_changed` for later use.

## Still open (asked of the owner)

- The art style (real, cartoon, anime), from the ChatGPT samples.
- A native app: later, once the web version is used.
