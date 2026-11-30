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

## Still open (asked of the owner)

- The art style (real, cartoon, anime), from the ChatGPT samples.
- The AI "what we both remembered" page: quotes side by side, no verdicts or scores (the 2026-11-25 decision).
- A native app: later, once the web version is used.
