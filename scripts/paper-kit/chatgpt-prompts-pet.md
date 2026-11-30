# ChatGPT prompts: the pet that grows over the time apart

Paste one prompt per image into ChatGPT (image generation). Save each result as a **PNG with the exact file name** shown
into `scripts/paper-kit/inbox/pet/`. Nothing here goes on the site until the owner picks a style.

## Who the pet is (read this first, then ChatGPT keeps it in mind)

> I'm designing a small companion creature for "While You're Away", a web service where someone writes letters before a
> goodbye and the person they love opens them over the time apart. The brand is a quiet night sky (deep navy #050A19 to
> #18234A), warm paper (#F6F3EA) and one warm porch light (amber #F0B341). Perigan, a pelican mail carrier, already
> delivers the letters. The new creature hatches from an egg that Perigan brings, and it grows over the time the two
> people are apart. It is grown up on the day they meet again.
>
> The creature is **a small round fox kit**: soft cream and warm russet fur, a white chest, big dark kind eyes, short
> legs, a fluffy tail whose tip glows faintly amber like a porch light. Gentle and a little shy. It is not a mascot that
> talks. It is a pet two people raise together. Keep the same creature in every image: the same face, markings, colours
> and amber tail tip.

## Step 1. Pick a style (3 images, one per style, same pose)

Same pose in all three, so only the style differs: **the fox kit sitting, facing us, tail curled around its feet,
looking up as if someone just came home, one front paw slightly lifted in a small wave.** Full body, centered, a lot of
empty space around it.

| File | Prompt (add the BACKGROUND line) |
|---|---|
| style-real.png | The fox kit as a real photograph: a real, living young fox photographed in soft evening window light, shallow depth of field, natural fur detail, no glow effects except a very subtle warm light on the tail tip. Looks like a wildlife photo, not a render. |
| style-cartoon.png | The fox kit as a hand-drawn storybook cartoon: soft gouache and colored-pencil texture, simple rounded shapes, warm muted colors, thin uneven ink outline, like a picture book printed on matte paper. Not 3D, not vector-flat, not glossy. |
| style-anime.png | The fox kit in a gentle Japanese animation style: clean line art, soft cel shading with two tones, big expressive eyes, hand-painted feel, warm evening palette. Original character, not based on any existing anime or game character. |

**BACKGROUND:** Plain solid chroma green background (#00FF00), evenly lit, no floor, no shadow on the background, no
text, no frame, the whole creature inside the image with space around it.

## Step 2. After a style is picked: the four ages (same style as the pick)

Replace `{STYLE}` with the full style sentence of the picked row above.

| File | Prompt |
|---|---|
| pet-egg.png | An egg the size of a small apple, warm cream shell with faint russet speckles, sealed across the middle with a small round amber wax seal like a letter. Resting on its own, slightly tilted. {STYLE} BACKGROUND line. |
| pet-hatch.png | The fox kit just hatched: tiny, wobbly, half of the cream eggshell still on its head like a hat, eyes barely open, tail tip glowing faintly amber. {STYLE} BACKGROUND line. |
| pet-young.png | The same fox kit a few weeks older: a little bigger, curious, sitting up, ears too big for its head, tail tip amber. {STYLE} BACKGROUND line. |
| pet-grown.png | The same fox, grown: still small and round compared with a real adult fox, calm and proud, sitting tall, a full fluffy tail with a warm amber tip. {STYLE} BACKGROUND line. |

## Step 3. Poses for the box (grown and young, same style)

| File | Pose |
|---|---|
| pet-hello.png | Standing up, tail wagging, ears forward: greeting someone who just opened the box. |
| pet-letter.png | Holding a small sealed envelope in its mouth, sitting, proud. |
| pet-read.png | Lying on its belly next to an open letter, reading along, tail curled. |
| pet-sleep.png | Curled up asleep in a ball, tail over its nose, the tail tip glowing softly. |
| pet-wait.png | Sitting by a small lit lantern, looking toward the side, patiently waiting (for the next letter). |
| pet-happy.png | Jumping a little with all four paws off the ground, eyes closed with joy (a reply was written). |
| pet-gentle.png | Holding up a tiny paper sign with both paws, the sign blank so we can put our own words on it. |
| pet-reunion.png | Sitting between two pairs of shoes (one pair facing the other), looking up happily: the day they meet again. |

Each pose: "The same fox kit from before, {pose}. {STYLE} BACKGROUND line."

## Checks before saving

- Same face, markings and amber tail tip as the style image. If it drifts, say "same character as the first image".
- No text in the image (the sign in pet-gentle stays blank).
- The whole creature is inside the frame with green around it.
