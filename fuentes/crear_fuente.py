"""Genera c64-bench.woff a partir del juego de caracteres 8x8 de la demo de Opus 5.6.
Uso: python3 crear_fuente.py   (necesita fontTools)"""
import re, pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
aqui = pathlib.Path(__file__).parent
js = (aqui / '../demos/opus-5.6/js/vic.js').read_text()
G = {}
for k in re.search(r"const t = `(.*?)`", js, re.S)[1].split():
    G[k[0]] = [0, 0] + [int(k[1+i*2:3+i*2], 16) for i in range(7)]
extra = {'@': '3C666E6E60623C', '+': '0018187E181800', '_': '000000000000FF', '[': '3C30303030303C', ']': '3C0C0C0C0C0C3C',
         ';': '00001800181830', '·': '00001818000000', '—': '000000FF000000', '–': '0000007E000000', '×': '00663C183C6600',
         '▶': '60787E7F7E7860', '→': '00080CFE0C0800', '█': 'FFFFFFFFFFFFFF', '♥': '367F7F7F3E1C08', '«': '003366CC663300',
         '»': '00CC663366CC00', '…': '000000000000DB', '╱': '03060C183060C0', '╲': 'C06030180C0603', '’': '18183000000000',
         '“': '66666600000000', '”': '66666600000000'}
for k, v in extra.items(): G[k] = [0, 0] + [int(v[i*2:i*2+2], 16) for i in range(7)]
G['█'] = [0] + [255] * 8
for a, b, p, q in [('Ñ','N',0x34,0x2c),('Ü','U',0x66,0),('Á','A',12,24),('É','E',12,24),('Í','I',12,24),('Ó','O',12,24),('Ú','U',12,24)]:
    G[a] = [p, q] + G[b][2:]
P = 100
def dibuja(f):
    pen = TTGlyphPen(None); on = lambda x, y: 0 <= x < 8 and 0 <= y < 9 and f[y] >> (7 - x) & 1
    def r(x0, y0, x1, y1):
        a, b, c, d = x0*P, (9-y1)*P, x1*P, (9-y0)*P
        pen.moveTo((a, b)); pen.lineTo((a, d)); pen.lineTo((c, d)); pen.lineTo((c, b)); pen.closePath()
    # Tramos horizontales y verticales: se solapan, y así no quedan rendijas entre píxeles
    for y in range(9):
        x = 0
        while x < 8:
            if on(x, y):
                n = x
                while on(n, y): n += 1
                r(x, y, n, y + 1); x = n
            x += 1
    for x in range(8):
        y = 0
        while y < 9:
            if on(x, y):
                n = y
                while on(x, n): n += 1
                if n - y > 1: r(x, y, x + 1, n)
                y = n
            y += 1
    return pen.glyph()
nom = {c: 'u%04X' % ord(c) for c in G}
cmap = {ord(c): n for c, n in nom.items()}
cmap.update({ord(c.lower()): n for c, n in nom.items() if len(c.lower()) == 1})
cmap[32] = cmap[160] = 'space'
gl = {'.notdef': dibuja([0]*9), 'space': dibuja([0]*9), **{nom[c]: dibuja(f) for c, f in G.items()}}
fb = FontBuilder(8 * P, isTTF=True); fb.setupGlyphOrder(list(gl)); fb.setupCharacterMap(cmap); fb.setupGlyf(gl)
fb.setupHorizontalMetrics({n: (8 * P, 0 if n in ('space', '.notdef') else gl[n].xMin) for n in gl})
fb.setupHorizontalHeader(ascent=900, descent=-100)
fb.setupNameTable({'familyName': 'C64 Bench', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-100, usWinAscent=900, usWinDescent=100, sCapHeight=700); fb.setupPost(isFixedPitch=1)
fb.font.flavor = 'woff'; fb.save(aqui / 'c64-bench.woff'); print(len(gl), 'signos')
