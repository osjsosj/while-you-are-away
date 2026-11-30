# The recipient's letter box: what we take from Duolingo, and what we don't

Written 2026-11-29. The recipient opens one letter at a time over weeks or months. Duolingo solved a close cousin of
that problem: bring someone back to the next small step, day after day, without making them think about where to go.

## What Duolingo does, and why it works

| What it does | Why it works | Source |
|---|---|---|
| **One path on the home screen**, the next step always obvious | No decision to make before starting. The path itself shows progress and what's next. | [McGowan, UX case study](https://medium.com/usabilitygeek/ux-case-study-duolingo-ade986ec7450), [screensdesign teardown](https://screensdesign.com/apps/duolingo-language-lessons/?via=growthgems) |
| **The next lesson is one tap away** | Getting started is the hardest part; one tap removes it. Duolingo's own accessibility research found starting a lesson was the hardest part for screen-reader users. | [Reimagining Duolingo](https://medium.com/@wndyli/reimagining-duolingo-a-non-visual-approach-to-language-learning-728e4e8733f9) |
| **Short steps** | Completable in minutes, so returning daily is easy. | [screensdesign teardown](https://screensdesign.com/apps/duolingo-language-lessons/?via=growthgems) |
| **A "lesson complete" screen** | A clear end, a reward, progress made visible, and the next step offered right away. | [t-i-show case study](https://t-i-show.medium.com/design-for-learning-apps-ux-research-and-case-study-on-duolingo-1800d33744c9), [McGowan](https://usabilitygeek.com/ux-case-study-duolingo/) |
| **The mascot guides and celebrates** | A character turns system messages into encouragement. | [screensdesign teardown](https://screensdesign.com/apps/duolingo-language-lessons/?via=growthgems) |
| **Locked steps are visible ahead** | You can see what's coming, which is a reason to come back. | (the path itself) |
| **Forced linearity drew backlash** | When the 2022 path removed choosing the next lesson, users protested. Freedom matters. | [NBC News](https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655), [PiunikaWeb](https://piunikaweb.com/2022/10/17/duolingo-app-update-with-path-ui-faces-backlash-from-users/) |

## Our rules (what we take)
1. **The path is home.** Opening the box lands on today's letter, with the next step in the middle of the screen. *(already built)*
2. **One tap opens a ready letter.** No confirm step. *(already built)*
3. **Every opened letter has an ending.** Closing a letter opened for the first time shows a short "letter opened" moment: what they just read, a star added to their sky, how many they've read, when the next one opens, and one next step (write back, or back to the path). The mascot cheers once.
4. **Progress is visible but quiet.** Each part of the path shows a thin bar of letters read, next to the count.
5. **Sealed letters stay in view with their date**, so there is always something to come back for. *(already built)*
6. **A small physical cue.** Opening a new letter gives the lightest vibration where the phone supports it, never sound.

## What we don't take (on purpose)
- **No streaks, no points, no leagues, no "you missed a day".** Letters aren't homework, and our About page promises "No streaks, no guilt." A missed day changes nothing.
- **No forced order where order doesn't matter.** "Open when…" and "Things I never said" stay free to open any time, the freedom Duolingo's users missed.
- **No guilt-trip notifications.** If reminders come later, they say only that a letter is ready, on its day.
- **The mascot never pressures.** It points and celebrates; it never sulks.
