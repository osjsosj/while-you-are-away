# The paper atlas: sorting each pair, and the real photos their letters get

Written 2026-11-28. The aim: whoever opens a letter feels the paper was made for the two of them. Not a theme they
picked from a list, but things that match who they are to each other, why they're apart, when it happens, and how
they travel. Every photo on a letter is a real-looking printed photograph (made with ChatGPT from
`scripts/paper-kit/chatgpt-prompts-letters.md`), chosen by the rules below. Nothing here invents facts about them:
every key comes from what the sender told us (the first steps, the planning guide, the chat numbers).

## 1. The keys (how each pair is sorted)

| Key | Values | Comes from | Rule |
|---|---|---|---|
| **leaver** | `sender`, `recipient`, `both`, `unknown` | first steps: "Who's doing the leaving?" (added 2026-11-28) | I'm the one leaving → `sender`, They're the one leaving → `recipient`, We're both heading off → `both`. Boxes made before the question → `unknown`. |
| **bond** | `partner`, `family`, `friend` | first steps: "Who are they to you?" | A partner → `partner`. A parent / A child → `family`. A friend / Someone else → `friend`. |
| **away** | `military`, `study`, `work`, `move`, `distance`, `other` | first steps: "What's taking you two apart?" | Taken as given. `other` borrows `distance` for photos. |
| **travel** | `plane`, `train`, `bus`, `car` | the ticket on the paper, else the reason | The ticket kind if the design step picked one. Otherwise study, work, distance and other → `plane`, military → `bus`, move → `car`. |
| **season** | `winter`, `spring`, `summer`, `fall` | the day they part (US seasons) | Dec–Feb winter, Mar–May spring, Jun–Aug summer, Sep–Nov fall. A letter that opens on its own date uses that date's season. |
| **hour** | `night`, `day` | chat numbers: the hours they talk most | Talking starts at 9 p.m. or later, or ends between midnight and 4 a.m. → `night`. Otherwise `day`. Without chat numbers → `night` (letters are mostly read at night). |
| **span** | `short`, `season`, `long`, `open` | the two dates | Up to 35 days `short`, up to 120 `season`, more `long`, no return date `open`. |
| **themes** | the 25 stamp themes | moments found in their chats or told to the guide | Each moment's sticker becomes a theme (the same mapping as the engraved stamps). |

The keys are worked out on the server with the box (`paperProfile`) and sent as plain words (no names, no text).

## 2. What each kind of letter gets

| Letter | Photo | Chosen by | Why it feels like theirs |
|---|---|---|---|
| **Tonight** (ticket) | `window-{travel}-night` beside the ticket, or `stay-{travel}` when the sender is the one leaving | leaver, travel | If the recipient leaves: the view from the seat they'll be in tonight. If the sender leaves: what the recipient sees from home as they go (taillights from the porch, a plane's lights crossing the night sky). The ticket's passenger is whoever leaves. |
| **Words** | "before I left" / "before you left" / "before we left" / "before we parted" | leaver | Diary stamps and pages say who actually left. |
| **While apart** (weekly postcard, when the sender added no photo) | `postcard-{theme}` if the letter carries a moment; else `postcard-{season}` | the letter's moment, else the season it opens in | A printed postcard of the thing they share (the diner, the lake path, the snow) or of the season the recipient is living through when they open it. |
| **Open when…** (envelope) | an envelope liner `liner-{mood}` | the words of the reason | Inside the flap, a photo that fits the moment it's for: a dark window for "can't sleep", rain for a bad day, a kitchen for homesick. |
| **Special days** (card) | `card-{occasion}` | the occasion's name | Birthday candles, a Thanksgiving table, New Year's Eve lights, a graduation cap on a chair. |
| **The day we meet again** (sealed) | `reunion-{travel}` under the seal | travel | Where they'll actually see each other: an arrivals hall, a train platform, a bus depot, a porch with the car pulling in. |
| **The days before** (diary) | none | | A diary is only ink. Nothing printed. |
| **Things I never said** (folded) | none | | Only words, on purpose. |
| **Every letter** | a light `light-{season}` across the paper | season | Summer leaf shadows, winter window light, spring blossom shadows, fall low sun through blinds, falling softly across the page as if it lay on a table by a window. |
| **Their letter box** (the recipient's app, top) | `hero-{bond}-{away}` | bond and reason | A first picture that already looks like their life: two mugs for partners apart, a move-in box for a parent and a freshman, a duffel by the door for a deployment. |

## 3. Rules for every photo
1. **It's a printed picture, not their memory.** Postcards, liners, windows and cards are things people buy or find.
   They never pretend to be a photo the sender took, so they carry no caption claiming a place or a date of theirs.
2. **A photo the sender added always wins.** Atlas photos only fill places that would otherwise be empty.
3. **No faces.** People appear only from behind, far away, or as hands.
4. **One look.** 35mm film, Portra 400 color, blue hour and warm practical light, soft grain, American settings
   (Europe only for study abroad). The same LOOK line ends every prompt.
5. **Quiet paper stays quiet.** The `quiet` style shows the photo smaller and without tape.
6. **Only what exists is used.** The picker reads `public/paper/atlas.json`; a missing photo falls back to today's paper.
7. **Never on locked letters.** A sealed letter shows its reunion photo only once it opens.
