# Design data: from decorating choices to training data

Started 2026-11-29. Senders decorate letters story-style (docs/letter-design-rules.md § 6b). Each time they press
Done, we keep **what they chose, never what they wrote or showed**, so that later we can learn which designs people
make and suggest better ones. This file holds what is kept, why it is safe to keep, and the steps to turn it into
training data. The steps are decided one at a time with the owner; each decision is written under its step.

## What is kept (schema v1)

An `events` row named `letter_decorated` (api/track.js), `props.design` shaped by `designRecord` / `cleanDesign` in
`src/utils/design/deco.js`. The server runs `cleanDesign` again, so nothing outside this shape is stored.

```json
{
  "v": 1,
  "items": [
    { "k": "piece", "p": "stamp-plane", "x": 0.8, "y": 0.2, "at": "t", "s": 0.2, "r": 9 },
    { "k": "text", "f": "hand", "c": "ink", "b": "label", "n": 16, "ko": 0, "x": 0.3, "y": 0.5, "at": "t", "s": 0.08, "r": 4 },
    { "k": "photo", "x": 0.5, "y": 0.9, "at": "b", "s": 0.4, "r": -3 }
  ],
  "lift": ["flower-baby"],
  "form": "ticket", "paper": "flowers", "section": "tonight", "bond": "partner", "slot": "t0"
}
```

| Field | Meaning |
|---|---|
| `items[].k` | piece (a kit piece), text (their words), photo (their photo) |
| `p` | which kit piece (`public/paper/<p>.webp`) |
| `x`, `y`, `at` | center, in letter widths, from the top (`t`) or bottom (`b`) |
| `s`, `r` | size in letter widths, turn in degrees |
| `f`, `c`, `b` | lettering, ink, label or not |
| `n`, `ko` | how many characters (never which), and whether they're Korean |
| `lift` | the paper's own pieces they picked up (moved, or removed if no item with that `p` remains) |
| `form`, `paper`, `section`, `bond`, `slot` | the letter it was on: its form, the feel, its kind, who they are to each other, which letter in the box |

Never kept: the words, photos, names, emails, box tokens. Recipients' views are not logged. The anonymous visitor id
is the same one behind the usage counts, and is off for Do Not Track and Global Privacy Control.

The privacy page says so (src/pages/legal/docs.js, "usage counts" paragraph). Collection starts with that notice;
nothing collected before it is used, following the FTC's 2024 warning that quietly widening a privacy policy to train
AI on data already collected can be unfair or deceptive.

## What the research says

- **Layout models learn exactly this shape.** LayoutTransformer and LayoutDM model a design as a list of elements
  with a type, position and size, and generate or complete layouts from it; they were trained on public design
  sets such as Crello (about 23K templates). Our record is the same shape, so the known methods apply.
- **Volume first.** Those sets are tens of thousands of designs. Until we have that, counting beats training:
  Canva's privacy page gives "which fonts are most popular" as its example of learning from design data, to suggest
  combinations.
- **Edits are implicit preference.** Work on learning from user edits treats the version a person kept as preferred
  over what they were shown, but warns the signal is noisy: kept can mean "not worth changing". The `lift` field is
  our version of that signal (the design's own piece, moved or removed).
- **Canva's line:** metadata such as popular colors and fonts may be used; private design content is not.

## The steps (decided one at a time)

1. **Collect** — done 2026-11-29: schema v1, privacy notice, server-side shape check, tests.
2. **Decide what the AI should do** — decided 2026-11-30: **nothing goes into the service yet; keep the data well so
   it can be used later.** The record grew to v2 (the letter's context: why apart, season, who leaves, how long apart,
   letter length, whether it has a photo or voice note), and the AI's "What these letters changed" moments are kept in
   `box_changed`. The three uses below stay on the shelf (samples: https://claude.ai/artifact/MWwg9CdpXzZE7AhEKK2WMG).
   - **A · Picked for this letter** (recommended first): the pieces most used on letters like this one (bond, letter
     kind, paper) at the front of the tray, with why. Needs dozens of designs; counts, no model. Logs what was picked and
     whether a suggestion was used.
   - **B · Where others put it**: after placing a piece, dashed spots where others put it on that form; tap to snap.
     Needs hundreds; clustering positions, still no model.
   - **C · Start me off**: a whole starting look (three or four pieces) to keep, swap or clear. Needs thousands; first
     the most common layout, later a trained layout model (LayoutTransformer family).
   - For all: show why a suggestion appears; use a choice in counts only when at least five different visitors made
     it, so no one's own layout is ever shown back; words and photos were never kept; suggestions can be turned off.
3. **Enough data, cleaned** — one design per letter (the last Done per visitor and `slot`), drop empty and test
   traffic, check balance across bonds, papers and forms.
4. **Training format** — JSONL: input = the letter's context, output = the items in a fixed order, numbers rounded to
   a grid (as in LayoutTransformer).
5. **Hold-out and measure** — split by visitor, not by letter; measure overlap with real choices and whether
   suggestions are kept.
6. **First use: counts, then a model** — popular pieces and positions per context first; a trained or prompted model
   once the counts stop improving.

## Sources

- LayoutTransformer: https://arxiv.org/pdf/2006.14615
- LayoutDM: https://arxiv.org/pdf/2305.02567v1.pdf
- Crello and Visual Layout Composer (CVPR 2024): https://openaccess.thecvf.com/content/CVPR2024/papers/Shabani_Visual_Layout_Composer_Image-Vector_Dual_Diffusion_Model_for_Design_Layout_CVPR_2024_paper.pdf
- Canva privacy policy: https://www.canva.com/en_in/trust/privacy/
- FTC guidance on AI training and privacy policy changes (2024), summarized: https://www.sheppard.com/insights/blogs/ftc-warns-about-changing-terms-of-service-or-privacy-policy-to-train-ai-on-previously-collected-data
- Learning from user edits: https://arxiv.org/pdf/2404.15269.pdf, https://www.arxiv.org/pdf/2601.19055
