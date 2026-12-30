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
# orange, mint, white, red, black shell, silver, chrome, honeycomb (which is always drawn as a pattern)
HUES = [(1, .5, 0), (0, 1, .5), (1, 1, 1), (1, 0, 0), (0, 0, 1), (0, 1, 1), (1, 1, 0), (1, 0, 1)]
PAL = np.array(HUES)
HEX = ['\\_/ ', '/ \\_']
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
                    lit = p[w > .1]; unit = lit / lit.max(1, keepdims=True)
                    near = ((unit[:, None] - PAL) ** 2).sum(2).argmin(1)
                    best = 'omwrksch'[int(np.bincount(near, weights=lit.max(1), minlength=8).argmax())]
                    if best == 'h':
                        text = text[:-1] + HEX[y % 2][x % 4]; tint += 'S'; continue
                    tint += best.upper() if w.max() < (.3 if best == 'k' else .62) else best
            text += '\n'; tint += '\n'
        text, tint = list(text), list(tint)
        for col, row, words, colour in m['text']:
            at = row * (m['cols'] + 1) + col
            for k, ch in enumerate(words): text[at + k], tint[at + k] = ch, colour
        text, tint = ''.join(text), ''.join(tint)
        frames.append([text[:-1], tint[:-1]])
    res[id] = {'cols': m['cols'], 'rows': m['rows'], 'frames': frames}
json.dump(res, open(out, 'w'), separators=(',', ':'))
