# ChatGPT prompts: photographs for the whole service (quality pass)

Written 2026-11-28 after reviewing every page at full size. Save each result as **PNG with the exact file name**
into `scripts/paper-kit/inbox/`, then say so. Claude places, crops, grades and compresses them.

## Why these images (what's weak now)
1. **The photos don't belong together.** A Japanese station (Toyama), a Swedish sea, an 1864 letter and a Chicago bike path,
   all with different color and grain. For a US service with one story (Sam and Emma, Chicago), that reads as stock.
2. **The homepage hero is only words on a starry sky.** No image at the top that makes you feel a goodbye.
3. **The real app screens float on flat dark.** Shown in a hand, in a room, they look like a real thing in a real life.

## The look (paste this at the end of every prompt)
**LOOK:** Shot on 35mm film, Kodak Portra 400, natural available light, blue hour or late evening with warm practical
lights (lamps, porch lights, station lights), muted navy blues and warm amber, soft film grain, slight imperfections,
quiet documentary feeling, American setting. No text, no logos, no brand names, no watermarks. People only from behind,
from a distance, or as hands; never a clear face. Not glossy, not a stock photo look, not an illustration, not a 3D render.

## 1. Homepage hero (the most important image)
| File | Size | Prompt (+ LOOK) | Goes to |
|---|---|---|---|
| hero-goodbye-wide.png | 16:9 | Departures curb at O'Hare-style airport at blue hour, seen from a distance: two people hugging beside an open car trunk with a single suitcase, the terminal glowing behind them, a few taillights blurred. Lots of dark sky in the upper half for a headline. | Home, behind "Goodbyes can be prepared." (desktop) |
| hero-goodbye-tall.png | 9:16 | The same moment framed vertically: the two people small in the lower third, the glowing terminal and dark sky above, room for a headline in the upper half. | Home hero on phones |

## 2. One photo series, one story (replaces the four Wikimedia photos)
| File | Size | Prompt (+ LOOK) | Goes to |
|---|---|---|---|
| photo-platform.png | 3:2 | A Midwest train platform at dusk, a lone traveler from behind with a duffel bag waiting under a lamp, the train's headlight far down the track. | About ("People have always written before parting"), the About tile on Home |
| photo-gate.png | 3:2 | An airport gate at night, empty seats, a carry-on bag and a folded paper letter resting on the seat, a plane outside the big window under the jet bridge lights. | About series, Services tile |
| photo-kitchen.png | 3:2 | A kitchen table at night under one warm pendant lamp: a few handwritten letters (writing not readable), a mug of tea, a pencil, a phone face down. The rest of the room dark. | Home "Write" step background, Contact |
| photo-lakefront.png | 4:5 | The Chicago lakefront bike path at early morning, empty, the skyline soft in the distance, two bicycles leaning on a bench. | The Sam and Emma story (replaces lakefront-trail.jpg in examples) |
| photo-dorm.png | 4:5 | A small dorm room in a European city at night: a half-unpacked suitcase on the bed, string lights, a phone glowing on the pillow, a tiled rooftop view through the window. | Study abroad story, guides |
| photo-porch.png | 3:2 | A small American house at dusk with the porch light on, a mailbox at the gate, a car just pulling into the driveway with headlights on. | "The day we meet again", pricing section |

## 3. Real screens in real hands (Claude puts the actual app screen into the phone)
Ask for the phone screen to be **plain flat bright green (#00FF00), fully lit, no reflections**, so the real screen can be placed in it exactly.
| File | Size | Prompt (+ LOOK) | Goes to |
|---|---|---|---|
| hand-phone-train.png | 4:5 | A hand holding a modern smartphone upright on a train at night, the window behind showing city lights streaking past. The phone screen is plain flat bright green (#00FF00), fully lit, no reflections, straight on. | Home "They open them one at a time" step |
| hand-phone-bed.png | 4:5 | Someone lying in bed in the dark holding a smartphone above them with both hands, seen from beside the pillow, only hands and a sleeve visible, soft glow on the sheets. The phone screen is plain flat bright green (#00FF00), fully lit, no reflections. | Home "Open when you can't sleep" moment, Instagram |
| hand-phone-table.png | 4:5 | A phone lying on a wooden kitchen table next to a mug and a letter, seen from directly above, a hand reaching for it. The phone screen is plain flat bright green (#00FF00), fully lit, no reflections. | Home "Write" step |

## 4. Guide headers (one per guide page; also Pinterest)
| File | Size | Prompt (+ LOOK) |
|---|---|---|
| guide-open-when.png | 3:2 | A small stack of cream envelopes tied with string on a wooden table, each with a handwritten word on it (not readable), a pressed flower and a wax seal beside them, from above. |
| guide-deployment.png | 3:2 | An olive military-style duffel bag by a front door at dawn, a bundle of letters tucked in its side pocket, boots beside it. No insignia, no flags. |
| guide-college.png | 3:2 | A college dorm move-in day: a cardboard box with a lamp sticking out, a bundle of letters on top, a parking lot with trees and a brick dorm behind, late summer afternoon. |
| guide-long-distance.png | 3:2 | A phone propped on a windowsill at night showing a dark screen, two coffee mugs, one of them unused, city lights outside. |
| guide-study-abroad.png | 3:2 | A passport, a boarding pass with no readable text and a folded letter on top of an open suitcase, morning window light. |
| guide-how-to.png | 3:2 | Hands writing a letter with a pencil at a desk by a window, the letter's words not readable, a few envelopes and stamps beside it. |

## Not in this list on purpose
- **Faces of people.** AI faces in a service about real relationships would feel fake, and Instagram limits undisclosed AI people.
- **The founder.** "Why I made this" is Jin's real story; only real photos belong there (send any you'd like to use).
- **The 1864 letter.** It's a real historical letter and stays real.
- **App screens.** They are always real recordings of the app, never generated.
