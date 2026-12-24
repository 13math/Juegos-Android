"""Piezas de dibujo para las cartas de Ensueño. Todas devuelven trozos de SVG.
Lienzo 300x450. Los objetos se dibujan alrededor de su base (0,0) y se colocan con at()."""
import random, math

W, H = 300, 450
_uid = [0]
def uid(p='i'):
    _uid[0] += 1
    return f'{p}{_uid[0]}'

def at(x, y, s, body, r=0, fx=False):
    sx = -s if fx else s
    return f'<g transform="translate({x} {y}) rotate({r}) scale({sx} {s})">{body}</g>'

def grad(c, vertical=True, stops=None):
    """c: lista de colores. Devuelve (defs, url)."""
    i = uid('g')
    n = len(c)
    st = ''.join(f'<stop offset="{(stops[k] if stops else k/(n-1)):.3f}" stop-color="{col}"/>' for k, col in enumerate(c))
    x2, y2 = (0, 1) if vertical else (1, 0)
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">{st}</linearGradient>', f'url(#{i})'

def rgrad(c, cx=.5, cy=.5, r=.7):
    i = uid('r')
    n = len(c)
    st = ''.join(f'<stop offset="{k/(n-1):.3f}" stop-color="{col}"/>' for k, col in enumerate(c))
    return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>', f'url(#{i})'

class Card:
    def __init__(s):
        s.defs = []
        s.parts = []
    def add(s, *p):
        for x in p:
            if isinstance(x, tuple):
                s.defs.append(x[0]); s.parts.append(x[1])
            else:
                s.parts.append(x)
    def grad(s, c, **k):
        d, u = grad(c, **k); s.defs.append(d); return u
    def rgrad(s, c, **k):
        d, u = rgrad(c, **k); s.defs.append(d); return u
    def clip(s, shape):
        i = uid('c'); s.defs.append(f'<clipPath id="{i}">{shape}</clipPath>'); return f'url(#{i})'
    def svg(s, frame='#f3d9a0', fo=.7):
        g = ('<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/>'
             '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
             '<filter id="blur"><feGaussianBlur stdDeviation="7"/></filter><filter id="blur2"><feGaussianBlur stdDeviation="2.2"/></filter>'
             '<filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>')
        return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 300 450" width="300" height="450"><defs>{g}{"".join(s.defs)}</defs>'
                + ''.join(s.parts)
                + f'<rect width="300" height="450" filter="url(#grain)"/>'
                f'<rect x="9" y="9" width="282" height="432" rx="12" fill="none" stroke="{frame}" stroke-opacity="{fo}" stroke-width="2"/></svg>')

# ------------------------------------------------------------------ fondos
def sky(c, cols, stops=None):
    return f'<rect width="300" height="450" fill="{c.grad(cols, stops=stops)}"/>'

def stars(seed, n=30, y0=10, y1=300, col='#fff', big=False, x0=10, x1=290):
    r = random.Random(seed)
    o = []
    for _ in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1)
        rad = r.choice([.7, .9, 1.1, 1.4]) * (1.3 if big else 1)
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rad}" fill="{col}" opacity="{r.uniform(.5, 1):.2f}"/>')
    if big:
        for _ in range(4):
            x, y = r.uniform(x0 + 20, x1 - 20), r.uniform(y0, y1)
            o.append(at(round(x, 1), round(y, 1), r.uniform(.6, 1), star4(col)))
    return ''.join(o)

def star4(col='#fff'):
    return f'<path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6Z" fill="{col}"/>'

def star5(col, r=10):
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else r * .45
        pts.append(f'{rr*math.cos(a):.1f},{rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{col}"/>'

def glow(x, y, r, col, op=.35):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}" opacity="{op}" filter="url(#blur)"/>'

def moon(x, y, r, col='#f6e7c1', crater='#e6d3a6', halo=True):
    o = glow(x, y, r * 1.35, col, .28) if halo else ''
    o += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>'
    o += f'<circle cx="{x - r*.35:.1f}" cy="{y - r*.25:.1f}" r="{r*.2:.1f}" fill="{crater}"/><circle cx="{x + r*.3:.1f}" cy="{y + r*.33:.1f}" r="{r*.13:.1f}" fill="{crater}"/><circle cx="{x + r*.4:.1f}" cy="{y - r*.35:.1f}" r="{r*.08:.1f}" fill="{crater}"/>'
    return o

def crescent(c, x, y, r, col='#f6e7c1', bg=None, halo=True):
    """Luna creciente recortada (máscara), no depende del color de fondo."""
    i = uid('m')
    c.defs.append(f'<mask id="{i}"><rect x="{x-r-2}" y="{y-r-2}" width="{2*r+4}" height="{2*r+4}" fill="#fff"/><circle cx="{x + r*.45:.1f}" cy="{y - r*.25:.1f}" r="{r*.85:.1f}" fill="#000"/></mask>')
    o = glow(x, y, r * 1.3, col, .22) if halo else ''
    return o + f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}" mask="url(#{i})"/>'

def sun(x, y, r, col, halo=True):
    return (glow(x, y, r * 1.5, col, .35) if halo else '') + f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>'

def cloud(col, w=1.0, op=1):
    return (f'<g fill="{col}" opacity="{op}"><ellipse cx="0" cy="0" rx="{42*w:.0f}" ry="12"/><ellipse cx="{-14*w:.0f}" cy="-8" rx="{20*w:.0f}" ry="13"/>'
            f'<ellipse cx="{10*w:.0f}" cy="-12" rx="{22*w:.0f}" ry="16"/></g>')

def flatcloud(col, w=40, op=.8):
    return f'<g fill="{col}" opacity="{op}"><ellipse cx="0" cy="0" rx="{w}" ry="{w/4:.0f}"/><ellipse cx="{-w*.35:.0f}" cy="{w*.12:.0f}" rx="{w*.7:.0f}" ry="{w/5:.0f}"/></g>'

def sea(c, y, cols, lines='#f6e7c1', lop=.45, seed=1):
    o = f'<rect y="{y}" width="300" height="{450-y}" fill="{c.grad(cols)}"/>'
    r = random.Random(seed)
    for k in range(6):
        yy = y + 14 + k * (450 - y - 20) / 6 + r.uniform(-4, 4)
        x = r.uniform(20, 220); w = r.uniform(20, 60)
        o += f'<path d="M{x:.0f} {yy:.0f} h{w:.0f}" stroke="{lines}" stroke-width="1.4" stroke-linecap="round" opacity="{lop}"/>'
    return o

def waves(y, col, amp=6, per=40, op=1, h=None):
    d = f'M0 {y} '
    x = 0
    while x < 300:
        d += f'q{per/4} {-amp} {per/2} 0 t{per/2} 0 '
        x += per
    d += f'V450 H0 Z'
    return f'<path d="{d}" fill="{col}" opacity="{op}"/>'

def hills(layers):
    """layers: [(y, color, amp, seed)] de atrás hacia delante."""
    o = ''
    for y, col, amp, seed in layers:
        r = random.Random(seed)
        a, b = r.uniform(-1, 1) * amp, r.uniform(-1, 1) * amp
        o += f'<path d="M0 {y + a:.0f} Q75 {y - amp:.0f} 150 {y + b:.0f} T300 {y + a*.5:.0f} V450 H0 Z" fill="{col}"/>'
    return o

def mountains(y, col, peaks, op=1, snow=None):
    """peaks: [(x, altura)]"""
    d = f'M-10 {y} '
    for x, h in peaks:
        d += f'L{x} {y - h} '
    d += f'L310 {y} V450 H-10 Z'
    o = f'<path d="{d}" fill="{col}" opacity="{op}"/>'
    if snow:
        for x, h in peaks:
            if h > 60:
                o += f'<path d="M{x} {y-h} l{-h*.18:.0f} {h*.22:.0f} l{h*.08:.0f} -4 l{h*.07:.0f} 6 l{h*.07:.0f} -6 l{h*.07:.0f} 4 Z" fill="{snow}"/>'
    return o

def dunes(layers):
    o = ''
    for y, col, seed in layers:
        r = random.Random(seed)
        o += f'<path d="M0 {y} C{r.uniform(40,90):.0f} {y-r.uniform(20,40):.0f} {r.uniform(120,170):.0f} {y+r.uniform(-10,10):.0f} {r.uniform(190,220):.0f} {y-r.uniform(5,20):.0f} S280 {y-r.uniform(10,25):.0f} 300 {y-5} V450 H0Z" fill="{col}"/>'
    return o

def ground(y, col):
    return f'<rect y="{y}" width="300" height="{450-y}" fill="{col}"/>'

def forest(y, col, seed=1, n=14, h=(40, 80), x0=-10, x1=310):
    r = random.Random(seed)
    o = f'<g fill="{col}">'
    xs = sorted(r.uniform(x0, x1) for _ in range(n))
    for x in xs:
        hh = r.uniform(*h); w = hh * .32
        o += f'<path d="M{x:.0f} {y-hh:.0f} L{x+w:.0f} {y:.0f} L{x-w:.0f} {y:.0f}Z"/>'
    o += f'<rect x="-5" y="{y-1}" width="310" height="{450-y+1}"/></g>'
    return o

def city(y, col, seed=1, lit='#ffd27a', n=12, h=(40, 110), x0=0, x1=300, litp=.35):
    r = random.Random(seed)
    o = ''
    x = x0
    while x < x1:
        w = r.uniform(16, 30); hh = r.uniform(*h)
        o += f'<rect x="{x:.0f}" y="{y-hh:.0f}" width="{w:.0f}" height="{hh+2:.0f}" fill="{col}"/>'
        if r.random() < .25:
            o += f'<path d="M{x:.0f} {y-hh:.0f} L{x+w/2:.0f} {y-hh-14:.0f} L{x+w:.0f} {y-hh:.0f}Z" fill="{col}"/>'
        if lit:
            for wy in range(int(y - hh + 8), int(y - 8), 11):
                for wx in range(int(x + 4), int(x + w - 5), 7):
                    if r.random() < litp:
                        o += f'<rect x="{wx}" y="{wy}" width="3" height="4" fill="{lit}"/>'
        x += w - 1
    return o

def room(c, wall, floor, y=340):
    return f'<rect width="300" height="450" fill="{c.grad(wall)}"/><rect y="{y}" width="300" height="{450-y}" fill="{floor}"/><rect y="{y}" width="300" height="5" fill="#000" opacity=".15"/>'

def reflect(x, y, w, col, n=4, op=.6):
    o = ''
    for k in range(n):
        ww = w * (1 - k / n * .8)
        o += f'<path d="M{x-ww/2:.0f} {y + 6 + k*9} h{ww:.0f}" stroke="{col}" stroke-width="{3 - k*.5:.1f}" stroke-linecap="round" opacity="{op}"/>'
    return o

def birds(seed, n, x0, x1, y0, y1, col, s=1):
    r = random.Random(seed)
    o = ''
    for _ in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1); k = r.uniform(.7, 1.2) * s
        o += f'<path d="M{x:.0f} {y:.0f} q{5*k:.1f} {-5*k:.1f} {10*k:.1f} 0 q{5*k:.1f} {-5*k:.1f} {10*k:.1f} 0" stroke="{col}" stroke-width="{1.8*s:.1f}" fill="none" stroke-linecap="round"/>'
    return o

def rain(seed, x0, x1, y0, y1, col, n=20, ang=-6, op=.7, w=1.4):
    r = random.Random(seed)
    o = f'<g stroke="{col}" stroke-width="{w}" stroke-linecap="round" opacity="{op}">'
    for _ in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1)
        o += f'<path d="M{x:.0f} {y:.0f} l{ang} 16"/>'
    return o + '</g>'

def snowfall(seed, n, col='#fff', y1=440):
    r = random.Random(seed)
    return ''.join(f'<circle cx="{r.uniform(10,290):.0f}" cy="{r.uniform(10,y1):.0f}" r="{r.uniform(.8,2.2):.1f}" fill="{col}" opacity="{r.uniform(.5,.95):.2f}"/>' for _ in range(n))

# ------------------------------------------------------------------ figuras y objetos (base en 0,0)
def figure(col, arms=None, hair=None, dress=False):
    o = f'<g fill="{col}">'
    if dress:
        o += '<path d="M-5 -16 L5 -16 L7 -3 L-7 -3Z"/><rect x="-4" y="-4" width="2.5" height="4"/><rect x="1.5" y="-4" width="2.5" height="4"/>'
    else:
        o += '<rect x="-4" y="-17" width="8" height="12" rx="3"/><rect x="-3.6" y="-7" width="3" height="7" rx="1"/><rect x=".6" y="-7" width="3" height="7" rx="1"/>'
    o += '<circle cx="0" cy="-21" r="4.2"/>'
    if arms == 'up':
        o += f'<path d="M-3 -15 L-8 -25 M3 -15 L8 -25" stroke="{col}" stroke-width="2.2" stroke-linecap="round"/>'
    elif arms == 'right':
        o += f'<path d="M3 -14 L11 -19" stroke="{col}" stroke-width="2.2" stroke-linecap="round"/>'
    elif arms == 'sit':
        o = f'<g fill="{col}"><rect x="-4" y="-17" width="8" height="12" rx="3"/><path d="M-3 -6 h9 v3 h-9z M4 -6 h3 v9 h-3z"/><circle cx="0" cy="-21" r="4.2"/>'
    if hair:
        o += f'<path d="M-4.5 -22 Q0 -29 4.5 -22 Q2 -25 -4.5 -22Z" fill="{hair}"/>'
    return o + '</g>'

def umbrella(col, handle='#2b1d3a', w=30):
    return (f'<path d="M0 0 V-34" stroke="{handle}" stroke-width="1.6"/><path d="M0 0 q0 4 -4 4" stroke="{handle}" stroke-width="1.6" fill="none"/>'
            f'<path d="M{-w} -34 Q{-w} -{34+w*.9:.0f} 0 -{34+w*.95:.0f} Q{w} -{34+w*.9:.0f} {w} -34 Q{w*.75:.0f} -38 {w/2:.0f} -34 Q{w/4:.0f} -38 0 -34 Q{-w/4:.0f} -38 {-w/2:.0f} -34 Q{-w*.75:.0f} -38 {-w} -34Z" fill="{col}"/>'
            f'<path d="M0 -{34+w*.95:.0f} Q{-w*.4:.0f} -50 {-w/2:.0f} -34 M0 -{34+w*.95:.0f} Q{w*.4:.0f} -50 {w/2:.0f} -34" stroke="#000" stroke-opacity=".15" fill="none"/>')

def lighthouse(body='#efe3cc', stripe='#b5475a', top='#2b1d3a', light='#ffe9a8'):
    return (f'<path d="M-15 0 L-9 -64 L9 -64 L15 0Z" fill="{body}"/><path d="M-13 -20 h26 l1 8 h-28z M-11 -44 h22 l.6 7 h-23.2z" fill="{stripe}"/>'
            f'<rect x="-13" y="-78" width="26" height="14" fill="{light}"/><path d="M-13 -71 h26" stroke="{top}" stroke-width="1.5"/><path d="M-17 -78 L0 -94 L17 -78Z" fill="{top}"/><rect x="-17" y="-65" width="34" height="3" fill="{top}"/>')

def whale(c, body=('#4c5d8a', '#2f3b63'), belly='#c8d3e6', eye='#f6e7c1', spots=True):
    u = c.grad(list(body))
    o = (f'<path d="M-105 0 C-95 -45 -20 -60 45 -40 C80 -30 95 -10 100 -5 L135 -35 L128 2 L140 35 L102 10 C80 35 20 50 -40 42 C-80 36 -108 20 -105 0 Z" fill="{u}"/>'
         f'<path d="M-100 10 C-60 40 10 45 60 25 C30 38 -40 40 -100 10 Z" fill="{belly}"/>'
         f'<g stroke="{belly}" stroke-width="1.5" opacity=".6"><path d="M-90 18 L-30 30"/><path d="M-85 24 L-20 34"/></g>'
         f'<circle cx="-70" cy="-2" r="4" fill="{eye}"/><path d="M-10 10 Q5 30 25 15" stroke="#000" stroke-opacity=".25" stroke-width="3" fill="none"/>')
    if spots:
        o += f'<g fill="{eye}"><circle cx="-30" cy="-25" r="2"/><circle cx="10" cy="-30" r="1.5"/><circle cx="40" cy="-20" r="2"/></g>'
    return o

def fish(col, fin=None, eye='#fff'):
    fin = fin or col
    return (f'<path d="M14 0 L28 -10 L25 0 L28 10Z" fill="{fin}"/><ellipse cx="0" cy="0" rx="17" ry="9" fill="{col}"/>'
            f'<path d="M-2 -8 Q4 -15 10 -7Z" fill="{fin}"/><circle cx="-9" cy="-2" r="2" fill="{eye}"/><circle cx="-9" cy="-2" r=".9" fill="#222"/>'
            f'<path d="M-3 -6 Q1 0 -3 6" stroke="#000" stroke-opacity=".2" fill="none"/>')

def door(c, inner, frame='#3a2440', leaf='#5b3a5e', knob='#ffd89a', w=64, h=130, open_=True):
    cl = c.clip(f'<rect x="{-w/2}" y="{-h}" width="{w}" height="{h}"/>')
    o = f'<rect x="{-w/2-8}" y="{-h-8}" width="{w+16}" height="{h+8}" fill="{frame}"/>'
    o += f'<g clip-path="{cl}">{inner}</g>'
    if open_:
        o += f'<path d="M{w/2} {-h} L{w/2+34} {-h-10} L{w/2+34} {10} L{w/2} 0Z" fill="{leaf}"/><circle cx="{w/2+27}" cy="{-h/2}" r="3" fill="{knob}"/>'
    return o

def teacup(c, col=('#f3e9d6', '#e2d3b6', '#b9a78a'), band='#b5475a', tea='#7a4a2a'):
    u = c.grad(list(col), vertical=False, stops=[0, .7, 1])
    return (f'<ellipse cx="0" cy="3" rx="120" ry="16" fill="#d9c9aa"/><ellipse cx="0" cy="0" rx="100" ry="11" fill="#efe3cc"/>'
            f'<path d="M78 -64 Q118 -64 112 -37 Q106 -14 68 -22" stroke="#d6c6a6" stroke-width="10" fill="none"/>'
            f'<path d="M-80 -82 Q-78 -2 0 0 Q78 -2 80 -82 Z" fill="{u}"/><path d="M-68 -47 Q0 -32 68 -47" stroke="{band}" stroke-width="3" fill="none" opacity=".8"/>'
            f'<ellipse cx="0" cy="-82" rx="80" ry="18" fill="#c9a26a"/><ellipse cx="0" cy="-79" rx="74" ry="14" fill="{tea}"/>')

def bare_tree(col, s=1, seed=1):
    return (f'<g stroke="{col}" stroke-linecap="round" fill="none">'
            '<path d="M0 0 C-2 -50 2 -90 0 -130" stroke-width="12"/>'
            '<path d="M0 -90 C-20 -110 -50 -120 -75 -150" stroke-width="6"/><path d="M0 -105 C25 -125 55 -135 80 -165" stroke-width="6"/>'
            '<path d="M0 -125 C-5 -160 -10 -190 -20 -220" stroke-width="5"/><path d="M1 -125 C15 -160 25 -185 40 -210" stroke-width="4"/>'
            '<path d="M-50 -125 C-60 -145 -65 -160 -60 -185" stroke-width="3"/><path d="M55 -140 C70 -145 95 -150 110 -145" stroke-width="3"/>'
            '<path d="M-15 -200 C-30 -210 -40 -220 -50 -240" stroke-width="2.5"/><path d="M30 -195 C45 -200 60 -210 65 -225" stroke-width="2.5"/></g>')
BARE_TIPS = [(-75, -150), (80, -165), (-20, -220), (40, -210), (-60, -185), (110, -145), (-50, -240), (65, -225), (-40, -130), (30, -150)]

def round_tree(trunk, leaves, r=40):
    return (f'<path d="M-5 0 L-4 -{r*1.4:.0f} L4 -{r*1.4:.0f} L5 0Z" fill="{trunk}"/>'
            f'<circle cx="0" cy="-{r*2:.0f}" r="{r}" fill="{leaves[0]}"/><circle cx="-{r*.4:.0f}" cy="-{r*2.15:.0f}" r="{r*.6:.0f}" fill="{leaves[1]}" opacity=".6"/>')

def pine(col, h=60):
    w = h * .3
    return f'<path d="M0 {-h} L{w*.7:.0f} {-h*.55:.0f} L{w*.45:.0f} {-h*.55:.0f} L{w} 0 L{-w} 0 L{-w*.45:.0f} {-h*.55:.0f} L{-w*.7:.0f} {-h*.55:.0f}Z" fill="{col}"/>'

def jar(c, inner, glass='#d8e4f0', lid='#b8862f', w=130, h=210):
    path = f'M{-w/2+10} {-h} Q{-w/2} {-h+15} {-w/2} {-h+40} V-20 Q{-w/2} 0 {-w/2+20} 0 H{w/2-20} Q{w/2} 0 {w/2} -20 V{-h+40} Q{w/2} {-h+15} {w/2-10} {-h}Z'
    cl = c.clip(f'<path d="{path}"/>')
    return (f'<g clip-path="{cl}">{inner}</g><path d="{path}" fill="none" stroke="{glass}" stroke-opacity=".7" stroke-width="3"/>'
            f'<path d="M{-w/2+12} {-h+45} V-30" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>'
            f'<rect x="{-w/2+7}" y="{-h-20}" width="{w-14}" height="22" rx="4" fill="{lid}"/><path d="M{-w/2+7} {-h-10} h{w-14}" stroke="#000" stroke-opacity=".25" stroke-width="2"/>')

def stairs(x, y, n, dx, dy, col, w=16, th=4, fade=True):
    o = ''
    for k in range(n):
        op = 1 - (k / n * .6 if fade else 0)
        o += f'<rect x="{x + k*dx:.1f}" y="{y + k*dy:.1f}" width="{w}" height="{th}" fill="{col}" opacity="{op:.2f}"/>'
    return o

def ladder(col, h=120, w=18, rungs=None):
    rungs = rungs or int(h / 14)
    o = f'<g stroke="{col}" stroke-width="2.4" stroke-linecap="round"><path d="M{-w/2} 0 V{-h} M{w/2} 0 V{-h}"/>'
    for k in range(1, rungs + 1):
        o += f'<path d="M{-w/2} {-k*h/(rungs+1):.0f} H{w/2}"/>'
    return o + '</g>'

def house(wall, roof, win='#ffd27a', w=40, h=30, door_='#3a2a2a', chimney=True):
    o = ''
    if chimney:
        o += f'<rect x="{w*.18:.0f}" y="{-h-h*.75:.0f}" width="6" height="14" fill="{roof}"/>'
    o += (f'<rect x="{-w/2}" y="{-h}" width="{w}" height="{h}" fill="{wall}"/><path d="M{-w/2-5} {-h} L0 {-h-h*.8:.0f} L{w/2+5} {-h}Z" fill="{roof}"/>'
          f'<rect x="{-w/2+6}" y="{-h+8}" width="9" height="9" fill="{win}"/><rect x="{w/2-15}" y="{-h+8}" width="9" height="9" fill="{win}"/><rect x="-4" y="-13" width="8" height="13" fill="{door_}"/>')
    return o

def paper_boat(col='#f3ead8', shade='#d6c9ae'):
    return (f'<path d="M-30 -14 L30 -14 L20 0 L-20 0Z" fill="{shade}"/><path d="M-30 -14 L0 -14 L-6 -40Z" fill="{col}"/>'
            f'<path d="M0 -14 L30 -14 L-6 -40Z" fill="{shade}"/><path d="M-6 -40 L-2 -14" stroke="#000" stroke-opacity=".12"/>')

def sailboat(hull='#5b3a2e', sail='#f3ead8', sail2='#e8d9bd'):
    return (f'<path d="M-34 -10 L34 -10 L24 4 L-24 4Z" fill="{hull}"/><path d="M0 -10 V-80" stroke="{hull}" stroke-width="2"/>'
            f'<path d="M2 -78 Q32 -45 30 -14 L2 -14Z" fill="{sail}"/><path d="M-2 -70 Q-26 -40 -24 -14 L-2 -14Z" fill="{sail2}"/><path d="M0 -80 l10 3 -10 3z" fill="#b5475a"/>')

def hot_balloon(c, cols=('#e07a5f', '#f2cc8f'), basket='#7a5230', r=34):
    u = c.grad(list(cols), vertical=False)
    return (f'<path d="M{-r} 0 C{-r} {-r*1.4:.0f} {r} {-r*1.4:.0f} {r} 0 C{r} {r*.6:.0f} {r*.25:.0f} {r*1.05:.0f} {r*.18:.0f} {r*1.25:.0f} L{-r*.18:.0f} {r*1.25:.0f} C{-r*.25:.0f} {r*1.05:.0f} {-r} {r*.6:.0f} {-r} 0Z" fill="{u}"/>'
            f'<path d="M0 {-r*1.05:.0f} C{-r*.45:.0f} {-r*.6:.0f} {-r*.45:.0f} {r*.6:.0f} {-r*.18:.0f} {r*1.25:.0f} M0 {-r*1.05:.0f} C{r*.45:.0f} {-r*.6:.0f} {r*.45:.0f} {r*.6:.0f} {r*.18:.0f} {r*1.25:.0f}" stroke="#000" stroke-opacity=".15" fill="none" stroke-width="1.5"/>'
            f'<path d="M{-r*.18:.0f} {r*1.25:.0f} L-6 {r*1.6:.0f} M{r*.18:.0f} {r*1.25:.0f} L6 {r*1.6:.0f}" stroke="{basket}" stroke-width="1"/><rect x="-7" y="{r*1.6:.0f}" width="14" height="10" rx="2" fill="{basket}"/>')

def party_balloon(col, string='#3b2a3a', length=60):
    return (f'<path d="M0 0 Q-6 {length*.4:.0f} 2 {length*.7:.0f} T0 {length}" stroke="{string}" stroke-width="1" fill="none"/>'
            f'<ellipse cx="0" cy="-14" rx="11" ry="14" fill="{col}"/><path d="M-2 0 L2 0 L0 -3Z" fill="{col}"/><ellipse cx="-4" cy="-19" rx="2.5" ry="4" fill="#fff" opacity=".35"/>')

def kite(col, col2, tail='#3b2a3a'):
    return (f'<path d="M0 -30 L18 0 L0 34 L-18 0Z" fill="{col}"/><path d="M0 -30 L18 0 L0 0Z M0 0 L-18 0 L0 34Z" fill="{col2}"/>'
            f'<path d="M0 34 q8 12 0 24 t0 24 t0 24" stroke="{tail}" fill="none" stroke-width="1.2"/>'
            f'<path d="M-4 52 l8 4 M-4 76 l8 4 M-4 100 l8 4" stroke="{col}" stroke-width="3"/>')

def key(col, s=1):
    return f'<circle r="5" fill="none" stroke="{col}" stroke-width="2.4"/><path d="M0 5 V18 M0 13 h4 M0 17 h4" stroke="{col}" stroke-width="2.4"/>'

def bigkey(col):
    return (f'<circle cx="0" cy="-60" r="22" fill="none" stroke="{col}" stroke-width="9"/><path d="M0 -38 V40 M0 15 h18 M0 30 h14" stroke="{col}" stroke-width="9"/>'
            f'<circle cx="-8" cy="-68" r="4" fill="{col}"/>')

def clock(face='#f6ecd6', rim='#b8862f', hand='#2b1d3a', r=30, h=10, m=10):
    o = f'<circle r="{r+4}" fill="{rim}"/><circle r="{r}" fill="{face}"/>'
    for k in range(12):
        a = k * math.pi / 6
        o += f'<path d="M{(r-3)*math.sin(a):.1f} {-(r-3)*math.cos(a):.1f} L{(r-7)*math.sin(a):.1f} {-(r-7)*math.cos(a):.1f}" stroke="{hand}" stroke-width="{2 if k%3==0 else 1}"/>'
    ah, am = (h % 12 + m / 60) * math.pi / 6, m * math.pi / 30
    o += f'<path d="M0 0 L{r*.5*math.sin(ah):.1f} {-r*.5*math.cos(ah):.1f}" stroke="{hand}" stroke-width="3" stroke-linecap="round"/>'
    o += f'<path d="M0 0 L{r*.78*math.sin(am):.1f} {-r*.78*math.cos(am):.1f}" stroke="{hand}" stroke-width="2" stroke-linecap="round"/><circle r="2.5" fill="{hand}"/>'
    return o

def hourglass(c, top_inner, bot_inner, frame='#7a5230', glass='#e8f0f5'):
    tp = 'M-40 -150 L40 -150 Q40 -100 4 -78 L-4 -78 Q-40 -100 -40 -150Z'
    bp = 'M-4 -72 L4 -72 Q40 -50 40 0 L-40 0 Q-40 -50 -4 -72Z'
    ct, cb = c.clip(f'<path d="{tp}"/>'), c.clip(f'<path d="{bp}"/>')
    return (f'<g clip-path="{ct}">{top_inner}</g><g clip-path="{cb}">{bot_inner}</g>'
            f'<path d="{tp} {bp}" fill="{glass}" fill-opacity=".12" stroke="{glass}" stroke-opacity=".7" stroke-width="2"/>'
            f'<rect x="-50" y="-162" width="100" height="12" rx="3" fill="{frame}"/><rect x="-50" y="0" width="100" height="12" rx="3" fill="{frame}"/>'
            f'<rect x="-46" y="-150" width="5" height="150" fill="{frame}"/><rect x="41" y="-150" width="5" height="150" fill="{frame}"/>')

def book(cover='#7a2e3a', page='#f3ead8', shade='#ddd0b6'):
    return (f'<path d="M-72 0 L0 8 L72 0 L72 -6 L0 2 L-72 -6Z" fill="{cover}"/>'
            f'<path d="M-68 -6 Q-34 -18 0 -2 L0 2 Q-34 -12 -68 -2Z" fill="{shade}"/><path d="M68 -6 Q34 -18 0 -2 L0 2 Q34 -12 68 -2Z" fill="{shade}"/>'
            f'<path d="M-66 -8 Q-34 -24 0 -4 Q34 -24 66 -8 L60 -42 Q30 -56 0 -36 Q-30 -56 -60 -42Z" fill="{page}"/>'
            f'<path d="M0 -36 V-4" stroke="{shade}" stroke-width="1.5"/>'
            f'<g stroke="{shade}" stroke-width="1"><path d="M-52 -34 Q-30 -42 -10 -30"/><path d="M-52 -26 Q-30 -34 -10 -22"/><path d="M10 -30 Q30 -42 52 -34"/><path d="M10 -22 Q30 -34 52 -26"/></g>')

def candle(body='#efe3cc', flame='#ffd27a', h=60):
    return (f'<ellipse cx="0" cy="0" rx="22" ry="5" fill="#b8862f"/><rect x="-9" y="{-h}" width="18" height="{h}" fill="{body}"/>'
            f'<path d="M-9 {-h} q4 8 8 0 q3 10 10 2" fill="{body}"/><path d="M0 {-h} v-6" stroke="#2b1d3a" stroke-width="1.2"/>'
            + glow(0, -h - 14, 26, flame, .5) + f'<path d="M0 {-h-26} Q8 {-h-14} 0 {-h-6} Q-8 {-h-14} 0 {-h-26}Z" fill="{flame}"/>')

def streetlamp(col='#2b2b3a', light='#ffe2a0', h=120):
    return (glow(0, -h + 8, 40, light, .45) + f'<rect x="-2.5" y="{-h}" width="5" height="{h}" fill="{col}"/><rect x="-7" y="-6" width="14" height="6" fill="{col}"/>'
            f'<path d="M-10 {-h} h20 l-4 -18 h-12z" fill="{light}"/><path d="M-12 {-h-18} h24 l-12 -8z" fill="{col}"/><rect x="-11" y="{-h}" width="22" height="3" fill="{col}"/>')

def chair(col, shade=None):
    shade = shade or col
    return (f'<rect x="-18" y="-34" width="36" height="5" fill="{col}"/><rect x="-18" y="-29" width="4" height="29" fill="{shade}"/><rect x="14" y="-29" width="4" height="29" fill="{shade}"/>'
            f'<rect x="12" y="-80" width="5" height="50" fill="{col}"/><rect x="12" y="-80" width="5" height="4" fill="{col}"/><path d="M14 -76 v40" stroke="#000" stroke-opacity=".15"/>'
            f'<rect x="-15" y="-29" width="3" height="29" fill="{shade}" opacity=".7"/>')

def cage(col, open_=False):
    o = (f'<g stroke="{col}" stroke-width="1.8" fill="none"><path d="M-28 0 Q-28 -60 0 -60 Q28 -60 28 0"/>'
         '<path d="M-14 0 Q-14 -58 0 -60 Q14 -58 14 0 M0 -60 V0"/><path d="M-28 -20 H28"/></g>'
         f'<rect x="-32" y="0" width="64" height="6" fill="{col}"/><path d="M0 -60 V-72" stroke="{col}" stroke-width="2"/><circle cx="0" cy="-76" r="4" fill="none" stroke="{col}" stroke-width="2"/>')
    if open_:
        o += f'<path d="M28 -20 L50 -30 L50 -2 L28 0" fill="none" stroke="{col}" stroke-width="1.8"/>'
    return o

def bird(col, beak='#e0a23a', wing=None):
    wing = wing or col
    return (f'<ellipse rx="10" ry="7" fill="{col}"/><circle cx="9" cy="-5" r="5" fill="{col}"/><path d="M13 -5 l6 1.5 -6 2z" fill="{beak}"/>'
            f'<path d="M-6 -3 q-12 -14 6 -7z" fill="{wing}"/><path d="M-9 2 l-9 3 9 1z" fill="{col}"/><circle cx="10" cy="-6" r="1" fill="#111"/>')

def flying_bird(col, s=1):
    return f'<path d="M-14 0 Q-7 -9 0 0 Q7 -9 14 0 Q7 -4 0 3 Q-7 -4 -14 0Z" fill="{col}"/>'

def mask(face='#f3ead8', deco='#b8862f'):
    return (f'<path d="M-40 -10 Q-42 -40 0 -38 Q42 -40 40 -10 Q36 14 12 12 Q4 6 0 6 Q-4 6 -12 12 Q-36 14 -40 -10Z" fill="{face}"/>'
            f'<ellipse cx="-17" cy="-14" rx="10" ry="6" fill="#1a1426"/><ellipse cx="17" cy="-14" rx="10" ry="6" fill="#1a1426"/>'
            f'<path d="M-34 -28 Q-17 -36 -4 -26 M34 -28 Q17 -36 4 -26" stroke="{deco}" stroke-width="2.5" fill="none"/>'
            f'<path d="M-40 -18 q-20 -20 -12 -40 M-40 -18 q-26 -6 -32 -26" stroke="{deco}" stroke-width="2" fill="none"/><circle cx="0" cy="-30" r="3" fill="{deco}"/>')

def crown(col='#e2b04a', gem='#b5475a', w=30):
    return (f'<path d="M{-w/2} 0 L{-w/2} -14 L{-w/4} -6 L0 -18 L{w/4} -6 L{w/2} -14 L{w/2} 0Z" fill="{col}"/>'
            f'<circle cx="0" cy="-18" r="2.2" fill="{gem}"/><circle cx="{-w/2}" cy="-14" r="1.8" fill="{gem}"/><circle cx="{w/2}" cy="-14" r="1.8" fill="{gem}"/><rect x="{-w/2}" y="-4" width="{w}" height="4" fill="#000" opacity=".12"/>')

def bottle(c, inner='', glass='#a9d6c8', cork='#a0743a', w=60, h=110):
    path = f'M{-w/2} -14 Q{-w/2} 0 {-w/2+14} 0 H{w/2-14} Q{w/2} 0 {w/2} -14 V{-h+40} Q{w/2} {-h+24} {w/5:.0f} {-h+14} V{-h} H{-w/5:.0f} V{-h+14} Q{-w/2} {-h+24} {-w/2} {-h+40}Z'
    cl = c.clip(f'<path d="{path}"/>')
    return (f'<path d="{path}" fill="{glass}" fill-opacity=".35"/><g clip-path="{cl}">{inner}</g><path d="{path}" fill="none" stroke="{glass}" stroke-width="2.4"/>'
            f'<rect x="{-w/5+1:.0f}" y="{-h-10}" width="{2*w/5-2:.0f}" height="14" rx="2" fill="{cork}"/><path d="M{-w/2+7} {-h+44} V-14" stroke="#fff" stroke-opacity=".4" stroke-width="4" stroke-linecap="round"/>')

def mirror(c, inner, frame='#b8862f', w=70, h=110):
    cl = c.clip(f'<ellipse cx="0" cy="{-h/2}" rx="{w/2}" ry="{h/2}"/>')
    return (f'<path d="M-22 0 L-12 -14 M22 0 L12 -14" stroke="{frame}" stroke-width="4"/><ellipse cx="0" cy="{-h/2-4}" rx="{w/2+7}" ry="{h/2+7}" fill="{frame}"/>'
            f'<g transform="translate(0 -4)"><g clip-path="{cl}">{inner}</g></g><ellipse cx="0" cy="{-h/2-4}" rx="{w/2}" ry="{h/2}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/>'
            f'<path d="M{-w/4:.0f} {-h*.8:.0f} q-8 20 -4 40" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>')

def shell(col='#f2c6b4', line='#c98a78'):
    o = f'<path d="M0 0 L-46 -40 Q-40 -80 0 -84 Q40 -80 46 -40Z" fill="{col}"/>'
    for a in (-34, -18, 0, 18, 34):
        o += f'<path d="M0 0 L{a} -80" stroke="{line}" stroke-width="2"/>'
    return o + f'<path d="M-12 0 h24 l-4 8 h-16z" fill="{line}"/>'

def snail(shellc='#c98a5b', body='#d8c3a5', spiral='#8a5a3a'):
    return (f'<path d="M-30 0 Q-34 -10 -20 -10 L28 -10 Q40 -10 40 -24 L44 -32 M40 -24 L36 -34" stroke="{body}" stroke-width="3" fill="none"/>'
            f'<path d="M-32 0 Q-34 -12 -18 -12 H30 Q38 -12 38 0Z" fill="{body}"/>'
            f'<circle cx="2" cy="-32" r="24" fill="{shellc}"/><path d="M2 -32 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1 -17 0 a14 14 0 1 1 27 0 a19 19 0 1 1 -36 2" stroke="{spiral}" stroke-width="2" fill="none"/>'
            f'<circle cx="44" cy="-33" r="2" fill="{body}"/><circle cx="36" cy="-35" r="2" fill="{body}"/>')

def cat(col, eye='#e0c04a', tail=True):
    o = f'<ellipse cx="0" cy="-18" rx="18" ry="20" fill="{col}"/><circle cx="0" cy="-46" r="13" fill="{col}"/>'
    o += f'<path d="M-12 -52 L-10 -66 L-3 -56Z M12 -52 L10 -66 L3 -56Z" fill="{col}"/>'
    if tail:
        o += f'<path d="M14 -4 Q40 -2 34 -26 Q32 -36 40 -40" stroke="{col}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    o += f'<ellipse cx="-5" cy="-47" rx="2" ry="2.6" fill="{eye}"/><ellipse cx="5" cy="-47" rx="2" ry="2.6" fill="{eye}"/>'
    return o

def cat_back(col):
    """Gato de espaldas, mirando hacia arriba."""
    return (f'<ellipse cx="0" cy="-18" rx="18" ry="20" fill="{col}"/><circle cx="0" cy="-45" r="13" fill="{col}"/>'
            f'<path d="M-12 -50 L-10 -64 L-3 -55Z M12 -50 L10 -64 L3 -55Z" fill="{col}"/>'
            f'<path d="M-10 -2 Q-36 0 -30 -22" stroke="{col}" stroke-width="5" fill="none" stroke-linecap="round"/>')

def fox(col='#d9733f', light='#f3e2c7', dark='#2b1d1a'):
    return (f'<path d="M18 -6 Q46 -4 50 -24 Q44 -10 26 -14Z" fill="{col}"/><path d="M44 -20 q4 -2 6 -4 q-1 5 -6 6z" fill="{light}"/>'
            f'<ellipse cx="0" cy="-16" rx="20" ry="17" fill="{col}"/><path d="M-10 -26 L-26 -40 L-22 -28 L-36 -30 L-14 -14Z" fill="{col}"/>'
            f'<path d="M-24 -38 L-20 -54 L-14 -40Z M-14 -38 L-8 -52 L-6 -38Z" fill="{col}"/><path d="M-36 -30 l-2 2 3 1z" fill="{dark}"/>'
            f'<path d="M-30 -29 L-16 -18 L-24 -26Z" fill="{light}"/><rect x="-14" y="-6" width="4" height="6" fill="{dark}"/><rect x="8" y="-6" width="4" height="6" fill="{dark}"/>')

def owl(body='#8a6a4a', belly='#d8c3a5', eye='#f6e7c1'):
    return (f'<path d="M-20 0 Q-26 -30 -16 -46 L-14 -56 L-6 -48 Q0 -50 6 -48 L14 -56 L16 -46 Q26 -30 20 0Z" fill="{body}"/>'
            f'<ellipse cx="0" cy="-16" rx="13" ry="15" fill="{belly}"/><circle cx="-8" cy="-38" r="7" fill="{eye}"/><circle cx="8" cy="-38" r="7" fill="{eye}"/>'
            f'<circle cx="-8" cy="-38" r="3" fill="#1a1426"/><circle cx="8" cy="-38" r="3" fill="#1a1426"/><path d="M-2 -32 L2 -32 L0 -27Z" fill="#e0a23a"/>'
            f'<g stroke="{body}" stroke-width="1.2" fill="none"><path d="M-6 -20 q2 2 4 0 M2 -20 q2 2 4 0 M-4 -12 q2 2 4 0 M4 -12 q2 2 4 0"/></g>')

def rabbit(col='#efe6d8', inner='#e8b4b4'):
    return (f'<ellipse cx="0" cy="-14" rx="16" ry="14" fill="{col}"/><circle cx="-14" cy="-28" r="10" fill="{col}"/>'
            f'<ellipse cx="-18" cy="-50" rx="4" ry="14" fill="{col}" transform="rotate(-10 -18 -50)"/><ellipse cx="-10" cy="-50" rx="4" ry="14" fill="{col}" transform="rotate(8 -10 -50)"/>'
            f'<ellipse cx="-10" cy="-50" rx="1.8" ry="10" fill="{inner}" transform="rotate(8 -10 -50)"/><circle cx="15" cy="-14" r="5" fill="{col}"/><circle cx="-18" cy="-30" r="1.4" fill="#222"/>')

def jellyfish(c, col='#f2a7c3', op=.85):
    u = c.grad([col, col + '00'])
    o = f'<path d="M-24 0 Q-24 -28 0 -28 Q24 -28 24 0 Q18 4 12 0 Q6 4 0 0 Q-6 4 -12 0 Q-18 4 -24 0Z" fill="{col}" opacity="{op}"/>'
    for x in (-16, -8, 0, 8, 16):
        o += f'<path d="M{x} 2 q4 12 0 24 t0 24" stroke="{col}" stroke-width="1.6" fill="none" opacity=".7"/>'
    return o + '<ellipse cx="-8" cy="-18" rx="5" ry="3" fill="#fff" opacity=".35"/>'

def planet(c, col=('#e9b872', '#c9784a'), ring='#f3e2c7', r=34):
    u = c.grad(list(col))
    return (f'<path d="M{-r*1.9:.0f} 0 A{r*1.9:.0f} {r*.45:.0f} 0 0 1 {r*1.9:.0f} 0" stroke="{ring}" stroke-width="5" fill="none" transform="rotate(-14)"/>'
            f'<circle r="{r}" fill="{u}"/><path d="M{-r} -6 Q0 2 {r} -10 M{-r+4} 10 Q0 18 {r-3} 6" stroke="#000" stroke-opacity=".12" stroke-width="4" fill="none"/>'
            f'<path d="M{r*1.9:.0f} 0 A{r*1.9:.0f} {r*.45:.0f} 0 0 1 {-r*1.9:.0f} 0" stroke="{ring}" stroke-width="5" fill="none" transform="rotate(-14)"/>')

def rocket(body='#efe3cc', fin='#b5475a', win='#4c6a9a'):
    return (f'<path d="M0 -70 Q16 -50 14 -10 L-14 -10 Q-16 -50 0 -70Z" fill="{body}"/><path d="M-14 -24 L-26 -2 L-13 -8Z M14 -24 L26 -2 L13 -8Z" fill="{fin}"/>'
            f'<circle cy="-40" r="6" fill="{win}" stroke="{fin}" stroke-width="2"/><path d="M-8 -10 Q0 18 8 -10Z" fill="#ffb24a"/><path d="M-4 -10 Q0 6 4 -10Z" fill="#ffe9a8"/>')

def tower(stone='#8c7f8a', roof='#3a2a44', win='#ffd27a', h=110):
    return (f'<path d="M-18 0 L-14 {-h} L14 {-h} L18 0Z" fill="{stone}"/><rect x="-18" y="{-h-8}" width="36" height="8" fill="{stone}"/>'
            f'<path d="M-18 {-h-8} h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v14 h-36z" fill="{stone}"/><path d="M-20 {-h-14} L0 {-h-50} L20 {-h-14}Z" fill="{roof}"/>'
            f'<path d="M-5 {-h+30} v-10 q5 -7 10 0 v10z" fill="{win}"/><rect x="-6" y="-18" width="12" height="18" rx="6" fill="#2b1d2a"/>'
            f'<g stroke="#000" stroke-opacity=".12"><path d="M-16 {-h*.3:.0f} h32 M-15 {-h*.6:.0f} h30"/></g>')

def island(c, top='#7f9a78', rock=('#8a6a5a', '#4a3540'), w=90, depth=70):
    u = c.grad(list(rock))
    return (f'<path d="M{-w/2} 0 Q{-w/2+8} {depth*.4:.0f} {-w/6:.0f} {depth*.75:.0f} L0 {depth} L{w/6:.0f} {depth*.7:.0f} Q{w/2-6} {depth*.4:.0f} {w/2} 0Z" fill="{u}"/>'
            f'<path d="M{-w/2-2} 2 Q0 -10 {w/2+2} 2 Q0 8 {-w/2-2} 2Z" fill="{top}"/>')

def mushroom(cap='#c44a4a', stem='#efe3cc', dots='#f6ecd6', s=1):
    return (f'<path d="M-8 0 Q-10 -30 -6 -40 L6 -40 Q10 -30 8 0Z" fill="{stem}"/><path d="M-36 -36 Q-34 -72 0 -74 Q34 -72 36 -36 Q0 -44 -36 -36Z" fill="{cap}"/>'
            f'<circle cx="-16" cy="-56" r="5" fill="{dots}"/><circle cx="8" cy="-64" r="4" fill="{dots}"/><circle cx="20" cy="-48" r="3.5" fill="{dots}"/><circle cx="-4" cy="-48" r="3" fill="{dots}"/>')

def flower(petal='#e86a7a', center='#f2c14e', stem='#5a7a4a', h=120, r=26):
    o = f'<path d="M0 0 Q-8 {-h*.5:.0f} 0 {-h}" stroke="{stem}" stroke-width="5" fill="none"/><path d="M-2 {-h*.35:.0f} q-26 -10 -32 -28 q22 2 32 24z" fill="{stem}"/>'
    for k in range(8):
        a = k * 45
        o += f'<ellipse cx="0" cy="{-r*.75:.0f}" rx="{r*.33:.0f}" ry="{r*.6:.0f}" fill="{petal}" transform="translate(0 {-h}) rotate({a})"/>'
    return o + f'<circle cx="0" cy="{-h}" r="{r*.42:.0f}" fill="{center}"/>'

def feather(col='#f3ead8', vane='#d8cbb0'):
    return (f'<path d="M0 0 Q-4 -60 6 -120 Q30 -80 18 -30 Q12 -10 0 0Z" fill="{col}"/><path d="M0 0 Q-24 -60 6 -120 Q0 -60 0 0Z" fill="{vane}"/>'
            f'<path d="M0 6 Q2 -60 6 -120" stroke="#8a7a60" stroke-width="1.5" fill="none"/>'
            f'<g stroke="#8a7a60" stroke-opacity=".4"><path d="M2 -30 l12 -10 M3 -50 l14 -12 M4 -70 l12 -12 M2 -40 l-10 -12 M3 -62 l-8 -12"/></g>')

def eye(white='#f3ead8', iris='#4c7a8a', lid='#2b1d3a', w=70):
    return (f'<path d="M{-w} 0 Q0 {-w*.75:.0f} {w} 0 Q0 {w*.75:.0f} {-w} 0Z" fill="{white}"/><circle r="{w*.38:.0f}" fill="{iris}"/><circle r="{w*.18:.0f}" fill="#111"/>'
            f'<circle cx="{-w*.12:.0f}" cy="{-w*.12:.0f}" r="{w*.06:.0f}" fill="#fff"/>'
            f'<path d="M{-w} 0 Q0 {-w*.75:.0f} {w} 0" stroke="{lid}" stroke-width="4" fill="none"/>'
            + ''.join(f'<path d="M{x} {-w*.36 - abs(x)*-.0:.0f} l{x*.12:.0f} -12" stroke="{lid}" stroke-width="3" stroke-linecap="round" transform="translate(0 {abs(x)*.18:.0f})"/>' for x in (-w*.6, -w*.3, 0, w*.3, w*.6)))

def envelope(col='#f3ead8', flap='#ddd0b6', seal='#b5475a'):
    return (f'<rect x="-30" y="-20" width="60" height="40" fill="{col}"/><path d="M-30 -20 L0 4 L30 -20Z" fill="{flap}"/><circle cx="0" cy="2" r="5" fill="{seal}"/>')

def wings(col='#f3ead8', s=1):
    return (f'<path d="M-30 -10 Q-60 -40 -70 -20 Q-62 -18 -66 -10 Q-56 -10 -60 0 Q-44 0 -30 0Z" fill="{col}"/>'
            f'<path d="M30 -10 Q60 -40 70 -20 Q62 -18 66 -10 Q56 -10 60 0 Q44 0 30 0Z" fill="{col}"/>')

def paper_plane(col='#f3ead8', shade='#cfc2a8'):
    return f'<path d="M-30 6 L34 -16 L-8 10Z" fill="{col}"/><path d="M-8 10 L34 -16 L-2 20Z" fill="{shade}"/><path d="M-30 6 L-8 10 L-14 16Z" fill="{shade}"/>'

def telescope(col='#b8862f', tube='#5b3a5e'):
    return (f'<path d="M0 0 L-14 -40 M0 0 L0 -40 M0 0 L14 -40" stroke="{col}" stroke-width="2.4"/>'
            f'<g transform="translate(0 -44) rotate(-35)"><rect x="-34" y="-8" width="60" height="16" rx="3" fill="{tube}"/><rect x="26" y="-10" width="14" height="20" rx="2" fill="{col}"/><rect x="-44" y="-5" width="10" height="10" fill="{col}"/></g>')

def tent(col='#d98a5b', shade='#a85a3a', light='#ffd27a'):
    return (f'<path d="M-50 0 L0 -60 L50 0Z" fill="{col}"/><path d="M0 -60 L50 0 L30 0Z" fill="{shade}"/><path d="M-14 0 L0 -40 L14 0Z" fill="{light}"/>'
            f'<path d="M0 -60 l-4 -8 M0 -60 l4 -8" stroke="{shade}" stroke-width="2"/>' + glow(0, -14, 26, light, .4))

def anchor(col='#2b2b3a'):
    return (f'<circle cx="0" cy="-90" r="9" fill="none" stroke="{col}" stroke-width="5"/><path d="M0 -81 V0 M-20 -66 H20" stroke="{col}" stroke-width="6"/>'
            f'<path d="M-40 -26 Q-34 4 0 4 Q34 4 40 -26" stroke="{col}" stroke-width="6" fill="none"/><path d="M-46 -20 L-40 -34 L-32 -22Z M46 -20 L40 -34 L32 -22Z" fill="{col}"/>')

def chess_king(col='#efe3cc', shade='#cbbd9f'):
    return (f'<rect x="-26" y="-10" width="52" height="10" rx="2" fill="{shade}"/><path d="M-20 -10 Q-14 -40 -12 -70 L12 -70 Q14 -40 20 -10Z" fill="{col}"/>'
            f'<rect x="-18" y="-76" width="36" height="8" rx="2" fill="{shade}"/><path d="M-14 -76 Q-18 -96 0 -100 Q18 -96 14 -76Z" fill="{col}"/>'
            f'<path d="M0 -100 V-118 M-7 -110 H7" stroke="{col}" stroke-width="4"/>')

def egg(c, inner=None, col='#f3ead8', cracked=False):
    path = 'M0 -70 C26 -70 34 -30 34 -18 C34 0 18 8 0 8 C-18 8 -34 0 -34 -18 C-34 -30 -26 -70 0 -70Z'
    if cracked and inner:
        cl = c.clip(f'<path d="{path}"/>')
        return (f'<path d="{path}" fill="{col}"/><g clip-path="{cl}"><path d="M-40 -40 L-24 -30 L-14 -42 L0 -30 L12 -44 L24 -32 L40 -42 V-100 H-40Z" fill="#000"/>'
                f'<g clip-path="{c.clip("<path d=\"M-40 -40 L-24 -30 L-14 -42 L0 -30 L12 -44 L24 -32 L40 -42 V-100 H-40Z\"/>")}">{inner}</g></g>'
                f'<path d="M-34 -40 L-24 -30 L-14 -42 L0 -30 L12 -44 L24 -32 L34 -40" stroke="#c8b89a" stroke-width="1.5" fill="none"/>')
    return f'<path d="{path}" fill="{col}"/><ellipse cx="-12" cy="-40" rx="6" ry="12" fill="#fff" opacity=".3"/>'

def nest(col='#8a6a4a', dark='#5b4330'):
    o = f'<path d="M-44 -14 Q0 26 44 -14 Q40 6 0 10 Q-40 6 -44 -14Z" fill="{col}"/>'
    for k in range(7):
        o += f'<path d="M{-42 + k*12} {-10 + (k%2)*4} q{8} 10 {16} {-2}" stroke="{dark}" stroke-width="1.5" fill="none"/>'
    return o

def rainbow(cols=('#e86a6a', '#f2a65a', '#f2d45a', '#7ab87a', '#5a8ac8', '#8a6ac8'), r=110, w=8, op=.9):
    o = ''
    for k, col in enumerate(cols):
        rr = r - k * w
        o += f'<path d="M{-rr} 0 A{rr} {rr} 0 0 1 {rr} 0" stroke="{col}" stroke-width="{w+.5}" fill="none" opacity="{op}"/>'
    return o

def volcano(rock='#5a4048', top='#3a2a30'):
    return f'<path d="M-110 0 L-26 -100 Q0 -92 26 -100 L110 0Z" fill="{rock}"/><path d="M-26 -100 Q0 -92 26 -100 L18 -84 Q0 -78 -18 -84Z" fill="{top}"/>'

def cactus(col='#5a8a6a', flower='#e86a8a'):
    return (f'<rect x="-9" y="-90" width="18" height="90" rx="9" fill="{col}"/><path d="M-9 -40 H-24 Q-30 -40 -30 -48 V-66" stroke="{col}" stroke-width="12" fill="none" stroke-linecap="round"/>'
            f'<path d="M9 -54 H22 Q28 -54 28 -62 V-74" stroke="{col}" stroke-width="12" fill="none" stroke-linecap="round"/>'
            f'<g stroke="#000" stroke-opacity=".15"><path d="M-3 -84 V-6 M3 -84 V-6"/></g>' + at(0, -92, 1, f'<circle r="7" fill="{flower}"/><circle r="2.5" fill="#f2d45a"/>'))

def tornado(col='#8a8aa0', op=.85):
    o = ''
    for k in range(9):
        y = -k * 22
        w = 12 + k * k * 1.6
        o += f'<ellipse cx="{math.sin(k*.8)*10:.0f}" cy="{y}" rx="{w:.0f}" ry="{6 + k:.0f}" fill="{col}" opacity="{op}"/>'
    return o

def comet(col='#fff4d6', length=140):
    i = uid('ct')
    return (f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{col}" stop-opacity="0"/><stop offset="1" stop-color="{col}" stop-opacity=".9"/></linearGradient></defs>'
            f'<path d="M{-length} -10 L0 -5 L0 5 L{-length} 10 Z" fill="url(#{i})"/><path d="M{-length*.8:.0f} -3 L0 -2 L0 2 L{-length*.8:.0f} 3Z" fill="#fff" opacity=".6"/>'
            + glow(0, 0, 14, col, .7) + f'<circle r="6" fill="#fff"/>')

def paper_lantern(col='#f2a65a', light='#ffe9a8'):
    return (glow(0, -16, 22, col, .45) + f'<path d="M-12 0 Q-16 -16 -12 -32 L12 -32 Q16 -16 12 0Z" fill="{col}"/><path d="M-12 0 Q-16 -16 -12 -32 L-4 -32 Q-6 -16 -4 0Z" fill="{light}" opacity=".45"/>'
            f'<rect x="-8" y="-36" width="16" height="4" fill="#7a3a2a"/><rect x="-8" y="0" width="16" height="3" fill="#7a3a2a"/>')

def ghost(col='#f3ead8'):
    return (f'<path d="M-22 0 Q-24 -50 0 -54 Q24 -50 22 0 Q16 -6 11 0 Q6 -6 0 0 Q-6 -6 -11 0 Q-16 -6 -22 0Z" fill="{col}"/>'
            f'<ellipse cx="-7" cy="-34" rx="3" ry="4.5" fill="#1a1426"/><ellipse cx="7" cy="-34" rx="3" ry="4.5" fill="#1a1426"/>')

def snowman(col='#f6f3ec', scarf='#b5475a', hat='#2b2b3a'):
    return (f'<circle cy="-24" r="24" fill="{col}"/><circle cy="-62" r="17" fill="{col}"/><circle cy="-90" r="12" fill="{col}"/>'
            f'<path d="M-12 -79 h24 v4 h-24z M10 -77 l4 18 h-6z" fill="{scarf}"/><rect x="-10" y="-114" width="20" height="16" fill="{hat}"/><rect x="-14" y="-100" width="28" height="4" fill="{hat}"/>'
            f'<path d="M0 -89 l10 2 -10 2z" fill="#e8823a"/><circle cx="-4" cy="-93" r="1.5" fill="#222"/><circle cx="4" cy="-93" r="1.5" fill="#222"/>'
            f'<circle cy="-64" r="1.8" fill="#222"/><circle cy="-56" r="1.8" fill="#222"/><path d="M-16 -64 L-36 -76 M16 -64 L36 -78" stroke="#6b4a2a" stroke-width="2"/>')

def tentacle(col='#8a4a6a', sucker='#d8a0b4'):
    o = f'<path d="M-18 0 C-22 -60 20 -80 16 -130 C14 -150 -6 -160 -14 -146 C-6 -146 0 -138 -2 -128 C-6 -80 -40 -60 -2 0Z" fill="{col}"/>'
    for k, (x, y) in enumerate([(-6, -20), (-8, -44), (-4, -68), (2, -92), (4, -112)]):
        o += f'<circle cx="{x}" cy="{y}" r="{3.5 - k*.4:.1f}" fill="{sucker}"/>'
    return o

def turtle(shellc='#6a8a5a', skin='#a8b88a', line='#4a6a3a'):
    return (f'<ellipse cx="-50" cy="6" rx="14" ry="6" fill="{skin}"/><ellipse cx="50" cy="6" rx="14" ry="6" fill="{skin}"/>'
            f'<path d="M70 -10 Q92 -16 96 -2 Q90 8 70 4Z" fill="{skin}"/><circle cx="88" cy="-6" r="1.8" fill="#222"/>'
            f'<path d="M-76 4 Q-70 -50 0 -54 Q70 -50 76 4Z" fill="{shellc}"/><path d="M-76 4 H76" stroke="{line}" stroke-width="4"/>'
            f'<g stroke="{line}" stroke-width="2" fill="none"><path d="M-30 4 L-24 -26 L24 -26 L30 4 M-24 -26 L-14 -48 M24 -26 L14 -48 M-50 -2 L-24 -26 M50 -2 L24 -26"/></g>')

def bulb(c, inner='', glass='#f6efd8', base='#8a8a96', w=60):
    path = f'M-12 0 L-12 -14 Q-12 -24 -22 -34 Q{-w/2} -46 {-w/2} -66 A{w/2} {w/2} 0 1 1 {w/2} -66 Q{w/2} -46 22 -34 Q12 -24 12 -14 L12 0Z'
    cl = c.clip(f'<path d="{path}"/>')
    return (f'<path d="{path}" fill="{glass}" fill-opacity=".25"/><g clip-path="{cl}">{inner}</g><path d="{path}" fill="none" stroke="{glass}" stroke-width="2.4" stroke-opacity=".8"/>'
            f'<rect x="-13" y="0" width="26" height="18" rx="3" fill="{base}"/><path d="M-13 6 h26 M-13 12 h26" stroke="#000" stroke-opacity=".2" stroke-width="2"/>'
            f'<path d="M{-w/2+8} -70 q0 -16 10 -24" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>')

def train(col='#5b3a5e', win='#ffd27a', cars=3):
    o = ''
    for k in range(cars):
        x = 50 * k
        o += f'<rect x="{x}" y="-26" width="46" height="22" rx="3" fill="{col}"/><rect x="{x+6}" y="-21" width="9" height="8" fill="{win}"/><rect x="{x+19}" y="-21" width="9" height="8" fill="{win}"/><rect x="{x+32}" y="-21" width="9" height="8" fill="{win}"/>'
        o += f'<circle cx="{x+10}" cy="-3" r="4" fill="#2b1d2a"/><circle cx="{x+36}" cy="-3" r="4" fill="#2b1d2a"/>'
    o += f'<path d="M-30 -4 L-30 -26 L-6 -26 L-2 -36 L-14 -36 L-14 -44 L-4 -44" fill="none"/><path d="M-34 -4 Q-36 -30 -16 -30 L-4 -30 L-4 -4Z" fill="{col}"/><rect x="-24" y="-44" width="8" height="14" fill="{col}"/>'
    o += f'<circle cx="-18" cy="-3" r="5" fill="#2b1d2a"/><circle cx="-30" cy="-22" r="3" fill="{win}"/>'
    return o

def hat(col='#2b2b3a', band='#b5475a'):
    return f'<ellipse cx="0" cy="0" rx="46" ry="10" fill="{col}"/><path d="M-28 0 L-26 -56 Q0 -62 26 -56 L28 0Z" fill="{col}"/><rect x="-27" y="-16" width="54" height="9" fill="{band}"/><ellipse cx="0" cy="-56" rx="26" ry="6" fill="#000" opacity=".25"/>'

def bed(frame='#7a5230', sheet='#f3ead8', pillow='#fff', blanket='#b5475a'):
    return (f'<rect x="-60" y="-40" width="6" height="40" fill="{frame}"/><rect x="54" y="-26" width="6" height="26" fill="{frame}"/>'
            f'<rect x="-54" y="-22" width="108" height="10" fill="{sheet}"/><ellipse cx="-38" cy="-26" rx="14" ry="6" fill="{pillow}"/>'
            f'<path d="M-22 -24 Q20 -34 56 -24 L56 -10 L-22 -10Z" fill="{blanket}"/><rect x="-54" y="-12" width="108" height="4" fill="{frame}"/>')

def swing(rope='#3b2a3a', seat='#7a5230', h=120):
    return f'<path d="M-16 0 V{h} M16 0 V{h}" stroke="{rope}" stroke-width="1.4"/><rect x="-20" y="{h}" width="40" height="5" rx="2" fill="{seat}"/>'

def spiral_stairs(col, shade, x, y0, y1, w=36):
    o = ''
    n = int((y0 - y1) / 9)
    for k in range(n):
        y = y0 - k * 9
        t = k * .7
        dx = math.sin(t) * w
        front = math.cos(t) > 0
        o += f'<rect x="{x + dx - 10:.1f}" y="{y}" width="20" height="4" rx="1" fill="{col if front else shade}" opacity="{1 if front else .7}"/>'
    o += f'<rect x="{x-2}" y="{y1}" width="4" height="{y0-y1+4}" fill="{shade}"/>'
    return o

def gift_box(col='#b5475a', ribbon='#e2b04a'):
    return (f'<rect x="-40" y="-56" width="80" height="56" fill="{col}"/><rect x="-6" y="-56" width="12" height="56" fill="{ribbon}"/>'
            f'<path d="M-44 -60 L44 -60 L40 -56 L-40 -56Z" fill="#000" opacity=".2"/>'
            f'<g transform="translate(-30 -66) rotate(-35)"><rect x="-48" y="-8" width="96" height="16" fill="{col}"/><rect x="-6" y="-8" width="12" height="16" fill="{ribbon}"/></g>')

def keyhole(col='#1a1426'):
    return f'<circle cx="0" cy="-30" r="14" fill="{col}"/><path d="M-8 -22 L-14 10 L14 10 L8 -22Z" fill="{col}"/>'

def footprints(x0, y0, n, col, dx=6, dy=-14, scale_step=.94):
    o = ''
    s = 1
    for k in range(n):
        side = -1 if k % 2 else 1
        o += f'<ellipse cx="{x0 + k*dx + side*5:.0f}" cy="{y0 + k*dy:.0f}" rx="{3*s:.1f}" ry="{5*s:.1f}" fill="{col}"/>'
        s *= scale_step
    return o

def bench(col='#5b3a2e'):
    return f'<rect x="-34" y="-20" width="68" height="5" fill="{col}"/><rect x="-34" y="-34" width="68" height="4" fill="{col}"/><rect x="-30" y="-15" width="4" height="15" fill="{col}"/><rect x="26" y="-15" width="4" height="15" fill="{col}"/><rect x="-30" y="-34" width="3" height="20" fill="{col}"/><rect x="27" y="-34" width="3" height="20" fill="{col}"/>'

def piano_key_bridge():
    return ''

def window_frame(c, inner, frame='#7b5a6e', w=100, h=130, sill='#6b4558'):
    cl = c.clip(f'<rect x="{-w/2}" y="{-h}" width="{w}" height="{h}"/>')
    return (f'<rect x="{-w/2-8}" y="{-h-8}" width="{w+16}" height="{h+16}" fill="{frame}"/><g clip-path="{cl}">{inner}</g>'
            f'<path d="M0 {-h} V0 M{-w/2} {-h/2} H{w/2}" stroke="{frame}" stroke-width="6"/><rect x="{-w/2-14}" y="6" width="{w+28}" height="8" fill="{sill}"/>')

def globe_snow(c, inner, glass='#d8e4f0', base='#7a5230', r=60):
    cl = c.clip(f'<circle cx="0" cy="{-r-12}" r="{r}"/>')
    return (f'<g clip-path="{cl}">{inner}</g><circle cx="0" cy="{-r-12}" r="{r}" fill="none" stroke="{glass}" stroke-width="3" stroke-opacity=".7"/>'
            f'<path d="M{-r*.55:.0f} {-r*1.5:.0f} q-10 18 -8 40" stroke="#fff" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/>'
            f'<path d="M{-r*.8:.0f} -16 L{r*.8:.0f} -16 L{r*.9:.0f} 10 L{-r*.9:.0f} 10Z" fill="{base}"/><rect x="{-r*.95:.0f}" y="8" width="{r*1.9:.0f}" height="6" rx="2" fill="#000" opacity=".25"/>')

def web(col='#e8e0f0', op=.7, r=90):
    o = f'<g stroke="{col}" stroke-width=".9" fill="none" opacity="{op}">'
    for k in range(10):
        a = k * math.pi / 5
        o += f'<path d="M0 0 L{r*math.cos(a):.0f} {r*math.sin(a):.0f}"/>'
    for rr in range(14, r, 13):
        pts = ' '.join(f'{rr*math.cos(k*math.pi/5):.0f},{rr*math.sin(k*math.pi/5):.0f}' for k in range(11))
        o += f'<polyline points="{pts}"/>'
    return o + '</g>'

def wave_big(col, foam='#f3ead8'):
    return (f'<path d="M-150 0 Q-60 -10 -10 -80 Q20 -130 70 -110 Q30 -100 30 -70 Q34 -50 60 -60 Q50 -30 20 -20 Q80 -6 150 0Z" fill="{col}"/>'
            f'<path d="M70 -110 Q30 -100 30 -70 Q34 -50 60 -60 Q40 -56 40 -72 Q40 -96 70 -110Z" fill="{foam}"/>')
