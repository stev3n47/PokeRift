"""Draw a sheet's cut frames in a grid, each numbered, to pick animations by eye."""
import sys
from PIL import Image, ImageDraw
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutframes import cut, crop
apart = '--apart' in sys.argv  # cut as a fighter with "apart": true
sys.argv = [x for x in sys.argv if x != '--apart']
a, frames = cut(sys.argv[1], apart=apart)
start, count = int(sys.argv[3]) if len(sys.argv) > 3 else 0, int(sys.argv[4]) if len(sys.argv) > 4 else 80
zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
fs = frames[start:start + count]
big = lambda f: f['box'][2] - f['box'][0] > 200 or f['box'][3] - f['box'][1] > 200
sizes = [f for f in fs if not big(f)] or fs
cw = int(max(f['box'][2] - f['box'][0] for f in sizes) * zoom) + 6
ch = int(max(f['box'][3] - f['box'][1] for f in sizes) * zoom) + 18
cols = max(1, min(10, 1400 // cw))
sheet = Image.new('RGBA', (cols * cw, ((len(fs) + cols - 1) // cols) * ch), (60, 60, 70, 255))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    x, y = (i % cols) * cw, (i // cols) * ch
    im = crop(a, f)
    if big(f): im = im.resize((cw - 6, max(1, im.height * (cw - 6) // im.width)))
    if big(f): im = im.crop((0, 0, im.width, min(im.height, ch - 18)))
    if zoom != 1.0: im = im.resize((max(1, int(im.width * zoom)), max(1, int(im.height * zoom))), Image.NEAREST)
    sheet.alpha_composite(im, (x + 3, y + 14 + (ch - 18 - im.height)))
    d.text((x + 2, y + 1), '%d r%d' % (start + i, f['row']), fill=(255, 255, 0, 255))
    d.rectangle([x, y, x + cw - 1, y + ch - 1], outline=(90, 90, 100, 255))
sheet.save(sys.argv[2])
print(len(frames), 'frames; drew', start, 'to', start + len(fs) - 1, sheet.size)
