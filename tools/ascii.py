"""Sets the PNG frames in characters, by matching each cell's shape to the closest glyph.
Usage: python3 tools/ascii.py <png-dir> <monospace.ttf> src/ascii.json"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, font, out = sys.argv[1:4]
CW, CH, PAD = 10, 20, 3
GLYPHS = " .'`,:;-_=+*/\\|()[]<>^~\"!ilxoXO0T7LJYVvcnu%#&8@MW"
f = ImageFont.truetype(font, 20)
def soft(a, s=1.6): return np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(s)), float) / 255
G = []
for c in GLYPHS:
    im = Image.new('L', (CW, CH)); ImageDraw.Draw(im).text((0, 16), c, 255, font=f, anchor='ls')
    G.append(soft(np.asarray(im, float) / 255).ravel())
G = np.array(G)
full = G.mean(1).max()
res = {}
for id, m in json.load(open(src + '/meta.json')).items():
    frames = []
    for n in range(m['frames']):
        rgb = np.asarray(Image.open(f'{src}/{id}-{n}.png').convert('RGB'), float) / 255
        lum = soft(rgb.max(2)) * full * 1.5
        text, tint = '', ''
        for y in range(m['rows']):
            for x in range(m['cols']):
                s = np.s_[y * CH:(y + 1) * CH, x * CW:(x + 1) * CW]
                cell = lum[s].ravel()
                # the shape of the cell, plus how dark it is overall
                cost = ((G - cell) ** 2).mean(1) + 2.0 * (G.mean(1) - cell.mean()) ** 2
                c = GLYPHS[int(cost.argmin())]
                p = rgb[s].reshape(-1, 3); w = p.max(1); r, g_, b = (p * w[:, None]).sum(0)
                text += c
                if c == ' ': tint += ' '
                else:
                    scores = {'o': np.sum(w[(p[:, 0] > p[:, 1] * 1.3)]), 'm': np.sum(w[(p[:, 1] > p[:, 0] * 1.3)]), 'w': np.sum(w[np.abs(p[:, 0] - p[:, 2]) < .1])}
                    best = max(scores, key=scores.get)
                    tint += best.upper() if w.max() < .62 else best
            text += '\n'; tint += '\n'
        frames.append([text[:-1], tint[:-1]])
    res[id] = {'cols': m['cols'], 'rows': m['rows'], 'frames': frames}
json.dump(res, open(out, 'w'), separators=(',', ':'))
