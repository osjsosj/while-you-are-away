# ChatGPT prompts for the letter paper kit

Paste one prompt per image into ChatGPT (image generation). Save each result as a **PNG with the exact file name** shown,
into `scripts/paper-kit/inbox/`. Then `python scripts/paper-kit/cutout.py scripts/paper-kit/inbox` cuts and optimizes them into `public/paper/`.

Every prompt ends with the same style line so the kit stays one family:
**STYLE:** Photographed flat from directly above, realistic scan of a real physical object, soft even light, transparent background (PNG). Not a cartoon, not a 3D render, not an illustration, no glossy look, no drop shadow, no text other than what is described.

## A. Engraved stamps (new themes; letters about these get a stamp instead of nothing)
Stamp base: *A single vintage postage stamp with perforated edges and real paper fibers. Intaglio engraving printed in one ink color on aged off-white stamp paper, fine line work and cross-hatching like a 1950s banknote engraving. A small denomination number in the top corner and tiny serif lettering along the bottom. No country name. Slight ink unevenness, a faint crease.*

| File | Ink | Scene | Lettering |
|---|---|---|---|
| stamp-heart.png | deep crimson | two hands holding a sealed envelope with a small heart drawn on it | LOVE LETTERS |
| stamp-city.png | slate grey | a city street at dusk with brownstones, a corner deli and a fire escape | MAIN STREET |
| stamp-beach.png | teal | a quiet beach with a lifeguard tower, two towels and gentle waves | SUMMER COAST |
| stamp-mountain.png | pine green | a hiking trail winding toward a mountain lake | TRAIL MAIL |
| stamp-dog.png | warm brown | a scruffy dog sitting by a front door with a leash in its mouth | GOOD DOG |
| stamp-cat.png | charcoal | a cat sleeping on a windowsill next to a potted plant | WINDOWSILL |
| stamp-school.png | navy | a graduation cap and a diploma tied with ribbon on a stack of books | CLASS OF |
| stamp-cake.png | rose | a homemade birthday cake with a few candles on a kitchen table | MANY HAPPY |
| stamp-rain.png | blue-grey | an umbrella on a rainy sidewalk with reflections of street lamps | RAINY DAY |
| stamp-home.png | brick red | a small house with a porch light on and a mailbox at the gate | HOME POST |
| stamp-car.png | olive | a station wagon on an open highway with telephone poles | ROAD TRIP |
| stamp-camera.png | sepia | an old film camera and a strip of photo negatives | PHOTO POST |
| stamp-pizza.png | burnt orange | a pizza box on a fire escape at night with the city behind | LATE NIGHT |
| stamp-holiday.png | forest green | a small decorated pine tree by a frosted window | SEASON'S POST |
| stamp-sun.png | golden ochre | a sunrise over a wheat field with a single farmhouse | FIRST LIGHT |

Example of one full prompt (do the same for each row):
> A single vintage postage stamp with perforated edges and real paper fibers. Intaglio engraving printed in one ink color, deep crimson, on aged off-white stamp paper: two hands holding a sealed envelope with a small heart drawn on it. Fine line work and cross-hatching like a 1950s banknote engraving. A small denomination number in the top corner and tiny serif lettering LOVE LETTERS along the bottom. No country name. Slight ink unevenness, a faint crease. Photographed flat from directly above, realistic scan of a real physical object, soft even light, transparent background (PNG). Not a cartoon, not a 3D render, not an illustration, no glossy look, no drop shadow, no text other than what is described.

## B. Seals, tape and small things
| File | Prompt (add the STYLE line) |
|---|---|
| seal-oxblood.png | A single round wax seal in deep oxblood red, slightly uneven edges where the wax spread, a simple pressed crescent moon in the center, real wax sheen kept matte. |
| seal-navy.png | A single round wax seal in deep navy blue, slightly uneven edges, a simple pressed star in the center, matte real wax. |
| tape-washi-grid.png | One horizontal strip of off-white washi tape with a faint pale blue grid pattern, both ends torn, slightly translucent. |
| tape-washi-sage.png | One horizontal strip of muted sage green washi tape, both ends torn, slightly translucent. |
| object-clip.png | One old brass paper clip, slightly bent, a little tarnished. |
| object-corners.png | Four black photo album corners laid out in a row, real paper with a slight sheen worn off. |
| object-ticket.png | One small torn movie ticket stub from a 1960s-style cinema, red ink, serial number, worn edges. |
| object-postmark.png | One circular rubber-stamp postmark in faded black ink on nothing (only the ink), uneven pressure, wavy cancellation lines to the right, no readable town name. |

## C. Pressed flowers (more variety)
| File | Prompt (add the STYLE line) |
|---|---|
| flower-rose.png | One small pressed and dried garden rose with a short stem and two leaves, faded pink, flattened like in an old book. |
| flower-poppy.png | One pressed red poppy with a thin stem, faded and translucent petals. |
| flower-baby.png | A small sprig of pressed baby's breath, tiny white flowers on thin stems. |
| flower-leaf.png | One pressed autumn maple leaf, faded orange and red, flattened. |

## D. Paper surfaces (only if you want to replace the current four)
These need a full-frame texture without transparency:
| File | Prompt |
|---|---|
| paper-night.png | Full frame close-up scan of warm cream laid writing paper, fine horizontal laid lines, soft cotton fibers, very even light, no objects, no text, no edges visible, seamless texture. |
| paper-scrapbook.png | Full frame close-up scan of light brown kraft paper, natural fibers and small flecks, very even light, no objects, no text, seamless texture. |
| paper-flowers.png | Full frame close-up scan of soft blush handmade cotton rag paper with tiny embedded petal flecks, very even light, no objects, no text, seamless texture. |
| paper-quiet.png | Full frame close-up scan of bright white heavy cold-press watercolor paper, fine tooth, very even light, no objects, no text, seamless texture. |

## E. Blank wax seals (for the pair's own initials; batch 2)
The sealed letter presses the pair's initials into the seal, so the wax needs a smooth, empty center.
| File | Prompt (add the STYLE line) |
|---|---|
| seal-blank-oxblood.png | A single round wax seal in deep oxblood red, uneven organic edges where the wax spread, a smooth flat empty center with no design or letters, matte real wax with a slight raised rim. |
| seal-blank-navy.png | The same blank wax seal in deep navy blue, smooth flat empty center, no design, matte real wax. |
| seal-blank-forest.png | The same blank wax seal in deep forest green, smooth flat empty center, no design, matte real wax. |
| seal-blank-gold.png | The same blank wax seal in muted antique gold, smooth flat empty center, no design, matte real wax. |

# Batch 2 (2026-11-28) — make these next, with the same STYLE line
Section E above (blank wax seals) is part of this batch too.

## F. Pieces for two kinds of letter that have no piece yet
The homepage shows one real piece per kind of letter. "The days before" and "Open when…" borrow other stamps for now.
| File | Prompt (add the STYLE line) |
|---|---|
| object-diary.png | A small closed linen-covered diary, faded navy cloth cover, a thin ribbon bookmark hanging out of the bottom, slightly worn corners. |
| object-envelope.png | One cream paper envelope seen from the front, the words "open when…" handwritten in pencil in the middle in loose cursive, slightly creased, a little worn at the corners. |

## G. The brand mark as a real object (Instagram profile picture, app icon)
| File | Prompt |
|---|---|
| brand-seal.png | A single round wax seal in warm amber gold wax, uneven organic edges, pressed with a simple emblem: a small solid circle inside a thin ring, centered. Matte real wax, photographed from directly above on a plain deep navy blue paper background, soft even light. Not a cartoon, not a 3D render, no text. |
| brand-seal-clear.png | The same amber wax seal with the circle-inside-a-ring emblem, transparent background (PNG), photographed from directly above, matte real wax. |

## H. Still-life photos for Pinterest and Instagram backgrounds (no people)
| File | Prompt |
|---|---|
| still-desk.png | A realistic photograph from directly above of a wooden desk near a window at dusk: a few cream letters, two envelopes with vintage engraved postage stamps, a pencil, a strip of masking tape and a dark red wax seal. Warm low light, soft shadows, lots of empty space on the left side for text. No people, no hands, no readable writing, no logos. 2:3 portrait. |
| still-suitcase.png | A realistic photograph of an open suitcase on a bed, half packed with a folded sweater, and a small bundle of letters tied with string resting on top. Soft morning window light, calm and quiet, empty space at the top for text. No people, no readable writing, no logos. 2:3 portrait. |
