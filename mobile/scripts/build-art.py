# Draws the illustrations used on cards that have no photo -> assets/art.
#   python -I scripts/build-art.py      (run from the mobile folder)
from math import cos, sin, pi
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'art'
OUT.mkdir(parents=True, exist_ok=True)
K, W, N, G, R = '#111111', '#FFFFFF', '#89CFF0', '#F2B441', '#E4572E'
V = '#00AA6C'  # vegetables and leaves stay green
S = 3


class Pen:
    """Draws in a 400x400 square centred on the image."""
    def __init__(self, w, h, bg):
        self.im = Image.new('RGB', (w * S, h * S), bg)
        self.d, self.k = ImageDraw.Draw(self.im), h * S / 400
        self.ox = (w * S - 400 * self.k) / 2

    def p(self, *v): return [(self.ox + v[i] * self.k, v[i + 1] * self.k) for i in range(0, len(v), 2)]
    def ell(self, x, y, rx, ry, c): self.d.ellipse(self.p(x - rx, y - ry, x + rx, y + ry), fill=c)
    def box(self, a, b, c, e, f, r=0): self.d.rounded_rectangle(self.p(a, b, c, e), r * self.k, fill=f)
    def poly(self, c, *v): self.d.polygon(self.p(*v), fill=c)
    def line(self, c, w, *v): self.d.line(self.p(*v), fill=c, width=int(w * self.k), joint='curve')
    def pie(self, x, y, r, a, b, c): self.d.pieslice(self.p(x - r, y - r, x + r, y + r), a, b, fill=c)

    def star(self, x, y, r, c):
        v = []
        for i in range(10):
            q = r if i % 2 == 0 else r * .42
            v += [x + q * sin(i * pi / 5), y - q * cos(i * pi / 5)]
        self.poly(c, *v)


def festival(p):
    for i, x in enumerate(range(-90, 500, 70)):
        y = 92 + 45 * (1 - ((x + 23 - 200) / 320) ** 2)
        p.poly([N, G, W][i % 3], x, y, x + 46, y, x + 23, y + 60)
    p.line(K, 5, *[v for x in range(-120, 521, 20) for v in (x, 92 + 45 * (1 - ((x - 200) / 320) ** 2))])
    for x, r in ((90, 34), (200, 46), (310, 34)):
        p.box(x - 16, 280 - r * 1.3, x + 16, 280 + r * 1.3, K, 3)
        p.ell(x, 280, r, r * 1.12, R)


def concert(p):
    p.poly('#F7E3B0', 60, 0, 140, 0, 260, 400, 20, 400)
    p.poly('#D3ECF9', 260, 0, 340, 0, 380, 400, 140, 400)
    p.box(174, 90, 226, 225, K, 26)
    p.line(K, 9, 145, 190, 152, 245, 200, 270, 248, 245, 255, 190)
    p.line(K, 10, 200, 268, 200, 330)
    p.box(150, 325, 250, 340, K, 7)


def exhibition(p):
    p.box(90, 70, 310, 300, K, 6); p.box(106, 86, 294, 284, W)
    p.ell(250, 135, 26, 26, G); p.poly(N, 106, 284, 180, 160, 254, 284); p.poly('#4A9CC7', 190, 284, 245, 200, 294, 284)


def holiday(p):
    for x, y, r, c in ((200, 180, 120, N), (20, 120, 66, G), (380, 250, 76, R)):
        for i in range(12):
            a = i * pi / 6
            p.line(c, 9, x + r * .35 * cos(a), y + r * .35 * sin(a), x + r * cos(a), y + r * sin(a))
        p.ell(x, y, r * .14, r * .14, c)


def city(p):
    p.ell(330, 90, 42, 42, G)
    for x, y, w, c in ((-60, 230, 70, N), (20, 160, 80, K), (110, 210, 70, '#4A9CC7'), (190, 110, 80, K), (280, 190, 80, N), (370, 230, 80, K)):
        p.box(x, y, x + w, 360, c)
        for wy in range(y + 18, 335, 34):
            for wx in (x + 14, x + w - 28): p.box(wx, wy, wx + 14, wy + 16, '#F7E3B0')
    p.box(-160, 358, 560, 366, K)


def sport(p):
    for side in (-1, 1):
        p.line(G, 16, 200 + side * 65, 95, 200 + side * 112, 105, 200 + side * 105, 160, 200 + side * 60, 185)
    p.box(130, 70, 270, 185, G, 10); p.pie(200, 178, 70, 0, 180, G)
    p.box(188, 240, 212, 300, G); p.box(140, 295, 260, 330, K, 6); p.star(200, 150, 42, W)


def market(p):
    p.box(70, 160, 82, 335, K); p.box(318, 160, 330, 335, K)
    p.box(60, 250, 340, 335, W, 4); p.box(60, 250, 340, 268, K)
    for i in range(6):
        x, c = 50 + i * 50, [R, W][i % 2]
        p.box(x, 90, x + 50, 162, c); p.pie(x + 25, 160, 25, 0, 180, c)
    for i in range(5): p.ell(104 + i * 48, 232, 22, 22, [G, V, R][i % 3])


def film(p):
    p.box(90, 160, 310, 320, K, 10); p.poly(K, 88, 150, 300, 95, 308, 127, 96, 182)
    for i in range(4):
        x, y = 112 + i * 50, 144 - i * 13
        p.poly(W, x, y, x + 23, y - 6, x + 31, y + 26, x + 8, y + 32)
    p.poly(G, 172, 205, 172, 285, 245, 245)


def food_event(p):
    p.ell(200, 200, 110, 110, W); p.ell(200, 200, 74, 74, '#E8F5FC'); p.star(200, 205, 46, G)
    p.line(K, 14, 50, 150, 50, 310); p.line(K, 8, 31, 150, 69, 150)
    for x in (34, 50, 66): p.line(K, 7, x, 90, x, 152)
    p.line(K, 14, 350, 95, 350, 310); p.box(343, 95, 372, 195, K, 14)


def religious(p):
    for x, r in ((200, 1), (90, .7), (310, .7)):
        p.box(x - 26 * r, 320 - 150 * r, x + 26 * r, 320, W, 6)
        p.ell(x, 320 - 185 * r, 16 * r, 32 * r, G); p.ell(x, 320 - 176 * r, 8 * r, 17 * r, R)
    p.box(40, 320, 360, 336, K, 6)


def steam(p):
    for x in (155, 200, 245): p.line(K, 7, x, 60, x + 12, 82, x - 4, 106, x + 8, 130)


def base(p): p.ell(200, 215, 160, 105, W); p.ell(200, 212, 122, 74, '#E8F5FC')
def plate(p): base(p); p.ell(170, 208, 58, 36, G); p.ell(245, 195, 38, 24, R); p.ell(225, 245, 36, 18, V)
def drink(p): steam(p); p.poly(W, 110, 155, 290, 155, 265, 300, 135, 300); p.poly('#A9552B', 124, 180, 276, 180, 259, 290, 141, 290); p.box(90, 305, 310, 322, K, 8)
def sweet(p): p.poly(R, 125, 215, 275, 215, 248, 330, 152, 330); p.ell(200, 200, 92, 45, W); p.ell(200, 160, 64, 40, '#F7E3B0'); p.ell(200, 112, 20, 20, R)
def soup(p): steam(p); p.pie(200, 185, 135, 0, 180, K); p.ell(200, 185, 135, 36, G); p.ell(160, 183, 24, 9, V); p.ell(235, 190, 28, 10, R)
def bread(p):
    p.pie(200, 200, 125, 180, 360, '#D98E3F'); p.box(75, 204, 325, 226, V, 10); p.box(75, 228, 325, 256, '#8A3F20', 10); p.box(75, 258, 325, 300, '#D98E3F', 18)
    for x, y in ((150, 140), (200, 112), (250, 140), (200, 160)): p.ell(x, y, 8, 5, W)


def grill(p):
    for y in (130, 200, 270):
        p.line(K, 8, 40, y, 360, y)
        for i, c in enumerate(('#8A3F20', V, '#8A3F20', G, '#8A3F20')): p.box(80 + i * 48, y - 24, 122 + i * 48, y + 24, c, 12)


def fish(p): base(p); p.poly('#4C86A8', 255, 212, 315, 178, 315, 246); p.ell(185, 212, 90, 38, '#4C86A8'); p.ell(130, 204, 7, 7, W); p.line(W, 5, 162, 186, 174, 212, 162, 238)


events = {'festival': (festival, '#FCEFD2'), 'concert': (concert, '#FFF8E8'), 'exhibition': (exhibition, '#E8F5FC'), 'holiday': (holiday, '#FDF3E3'), 'city': (city, '#DFF1FA'),
          'sport': (sport, '#E8F5FC'), 'market': (market, '#DFF1FA'), 'film': (film, '#FCEFD2'), 'food': (food_event, '#BDE2F5'), 'religious': (religious, '#DCEAF2')}
foods = {'plate': (plate, '#BDE2F5'), 'drink': (drink, '#DFF1FA'), 'sweet': (sweet, '#DCEAF2'), 'soup': (soup, '#FCEFD2'), 'bread': (bread, '#DFF1FA'), 'grill': (grill, '#FCEFD2'), 'fish': (fish, '#DCEAF2')}
for kind, items, size in (('event', events, (640, 360)), ('food', foods, (300, 300))):
    for name, (fn, bg) in items.items():
        pen = Pen(*size, bg); fn(pen)
        pen.im.resize(size, Image.LANCZOS).save(OUT / f'{kind}-{name}.png', optimize=True)
print('done')
