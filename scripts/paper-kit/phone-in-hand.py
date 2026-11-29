"""
Puts a real app screen into a hand-held phone photo whose screen was made plain green (#00FF00).
  python scripts/paper-kit/phone-in-hand.py <photo.png> <screen.png|webp> <out.webp>
The green area becomes the mask (its rounded corners included); green light spilled onto hands and sheets
is turned back to neutral so it doesn't glow next to a navy screen.
"""
import sys
from PIL import Image, ImageFilter, ImageChops

photo_path, screen_path, out_path = sys.argv[1:4]
photo = Image.open(photo_path).convert('RGB')
w, h = photo.size
px = photo.load()

# the screen: strongly green pixels
mask = Image.new('L', (w, h), 0)
mp = mask.load()
for y in range(h):
    for x in range(w):
        r, g, b = px[x, y]
        if g > 150 and g > r + 70 and g > b + 70:
            mp[x, y] = 255
mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
box = mask.getbbox()
if not box:
    sys.exit('no green screen found')

# the real screen, scaled to cover the green area
screen = Image.open(screen_path).convert('RGB')
bw, bh = box[2] - box[0], box[3] - box[1]
scale = max(bw / screen.width, bh / screen.height)
s = screen.resize((round(screen.width * scale), round(screen.height * scale)), Image.LANCZOS)
left = (s.width - bw) // 2
s = s.crop((left, 0, left + bw, bh))
layer = Image.new('RGB', (w, h))
layer.paste(s, box[:2])

# green spill on skin, sleeves and sheets near the screen goes back to neutral
spill = photo.copy()
sp = spill.load()
for y in range(h):
    for x in range(w):
        r, g, b = sp[x, y]
        top = max(r, b)
        if g > top + 12:
            sp[x, y] = (r, int(top + (g - top) * 0.15), b)

soft = mask.filter(ImageFilter.GaussianBlur(0.8))
out = Image.composite(layer, spill, soft)
# a faint glass sheen so the screen sits in the photo instead of on top of it
sheen = Image.new('RGB', (w, h), (255, 255, 255))
out = Image.composite(Image.blend(out, sheen, 0.04), out, soft)
out.save(out_path, 'WEBP', quality=84, method=6)
print(out_path, out.size, 'screen box', box)
