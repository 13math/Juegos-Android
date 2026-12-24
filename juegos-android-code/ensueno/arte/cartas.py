"""Las 84 cartas de Ensueño. Cada función dibuja una escena original."""
from el import *

S = []
def carta(f):
    S.append(f)
    return f

NIGHT = ['#1b1640', '#3b2a66', '#7a4a7e']
DUSK = ['#f6c9a8', '#f2a391', '#e98a7c']

@carta
def faro():
    c = Card()
    c.add(sky(c, ['#1b1640', '#4b2f6e', '#c77a8a'], [0, .6, 1]), stars(1, 25, 10, 260), moon(225, 85, 46))
    beam = c.grad(['#ffe9a8', '#ffe9a800'])
    c.add(f'<polygon points="78,250 225,85 245,105" fill="#ffe9a8" opacity=".25"/>', stairs(96, 226, 8, 16, -16.5, '#f3d9a0'))
    c.add(at(163, 151, .9, figure('#2b1d3a')))
    c.add(f'<rect y="330" width="300" height="120" fill="{c.grad(["#2a2a5c", "#0e1230"])}"/>', reflect(225, 345, 80, '#f6e7c1', 4, .45))
    c.add('<path d="M30 340 Q40 300 70 295 Q110 290 125 335 Z" fill="#141028"/>', at(81, 300, 1, lighthouse()))
    return c.svg()

@carta
def ballena_cometa():
    c = Card()
    c.add(sky(c, ['#f6c9a8', '#f2a391', '#e98a7c'], [0, .55, 1]), sun(70, 300, 40, '#fff1d6', False))
    c.add(at(230, 70, .9, flatcloud('#fff3e6', 40)), at(60, 110, .8, flatcloud('#fff3e6', 34)))
    c.add(at(150, 170, 1, whale(c), -8))
    c.add('<path d="M112 226 Q118 290 140 340" stroke="#3b2a3a" stroke-width="1.2" fill="none"/>')
    c.add(dunes([(360, '#d98a5b', 3), (395, '#c26f45', 4), (430, '#a85a3a', 5)]), at(140, 356, 1, figure('#3b2a3a', 'up')))
    return c.svg('#fff3e6', .8)

@carta
def puerta_mar():
    c = Card()
    c.add(sky(c, ['#ffb36b', '#ff7d5c', '#c94f6d'], [0, .55, 1]), sun(150, 268, 70, '#ffd89a', False))
    c.add(f'<rect y="270" width="300" height="180" fill="{c.grad(["#7a3e6e", "#2b1f4a"])}"/>', reflect(150, 280, 110, '#ffd89a', 4, .7))
    nt = c.grad(['#0b1033', '#26307a'])
    inner = f'<rect x="-40" y="-140" width="80" height="140" fill="{nt}"/>' + stars(3, 10, -130, -20, x0=-32, x1=32) + crescent(c, 6, -95, 11, halo=False) + '<path d="M-32 -10 Q0 -20 32 -8 V0 H-32Z" fill="#0b1033"/>'
    c.add(at(150, 290, 1, door(c, inner)))
    c.add('<rect x="118" y="292" width="64" height="70" fill="#26307a" opacity=".35"/>', birds(4, 3, 30, 260, 80, 140, '#2b1f4a'))
    return c.svg('#ffd89a', .8)

@carta
def tormenta_taza():
    c = Card()
    c.add(f'<rect width="300" height="450" fill="{c.rgrad(["#3f6e6a", "#16262e"], cy=.4, r=.8)}"/>', ground(370, '#2a1d1a'))
    c.add(at(150, 382, 1, teacup(c)), at(150, 300, 1, '<path d="M-12 0 L12 0 L8 6 L-8 6 Z" fill="#efe3cc"/><path d="M0 0 V-16 L10 -4 Z" fill="#f6e7c1"/>'))
    c.add(at(150, 150, 1.2, cloud('#8b9bb0')), at(150, 165, 1.4, flatcloud('#6c7d95', 60, 1)))
    c.add(rain(5, 95, 210, 180, 250, '#a9c1d6', 12, -6, .8))
    c.add('<path d="M152 172 L140 205 L155 205 L143 240" stroke="#ffe9a8" stroke-width="3.5" fill="none" stroke-linejoin="round"/>')
    return c.svg('#efe3cc', .7)

@carta
def arbol_llaves():
    c = Card()
    c.add(sky(c, ['#dfe8d3', '#b9cdb0']), sun(220, 90, 28, '#f4f1e2', False))
    c.add(hills([(320, '#9db494', 20, 1), (365, '#7f9a78', 15, 2), (410, '#647d60', 10, 3)]))
    c.add(at(150, 350, 1, bare_tree('#3d3230')))
    for x, y in BARE_TIPS[:8]:
        if (x, y) == (-20, -220): continue
        c.add(f'<path d="M{150+x} {350+y} v14" stroke="#3d3230" stroke-width=".8"/>', at(150 + x, 350 + y + 19, 1, key('#b8862f')))
    c.add(at(130, 200, .7, cage('#3d3230', True)), at(150 + 82, 350 - 170, 1, bird('#b5475a')))
    return c.svg('#647d60', .8)

@carta
def ciudad_frasco():
    c = Card()
    c.add(sky(c, ['#2d2140', '#5a3550']))
    sk = c.grad(['#1b1430', '#3a2550'])
    c.add(at(150, 340, 1, window_frame(c, f'<rect x="-120" y="-300" width="240" height="300" fill="{sk}"/>' + stars(6, 20, -290, -10, x0=-110, x1=110), w=240, h=300)))
    c.add(ground(370, '#3a2433'), '<rect y="365" width="300" height="10" fill="#6b4558"/>')
    jn = c.grad(['#162a52', '#3a5a8a'])
    inner = f'<rect x="-70" y="-220" width="140" height="230" fill="{jn}"/>' + moon(30, -165, 14, halo=False) + city(0, '#0f1a33', 2, x0=-60, x1=60, h=(40, 120))
    c.add(at(150, 370, 1, jar(c, inner)))
    return c.svg('#d8b37a', .7)

@carta
def peces_cielo():
    c = Card()
    c.add(sky(c, ['#9fd0e0', '#d8ecd8', '#f2e6c0'], [0, .6, 1]))
    c.add(at(80, 90, 1, flatcloud('#ffffff', 36, .8)), at(240, 140, 1, flatcloud('#ffffff', 30, .7)))
    c.add(hills([(330, '#a9c98a', 18, 4), (380, '#86ac6a', 12, 5), (420, '#6a8f55', 10, 6)]), at(205, 342, 1, house('#f3ead8', '#b5475a')))
    for x, y, s, col in [(70, 200, 1.4, '#e8823a'), (150, 150, 1.0, '#f2b04a'), (210, 230, 1.2, '#e86a5a'), (110, 270, .8, '#f2b04a'), (240, 300, .7, '#e8823a'), (190, 100, .7, '#e86a5a')]:
        c.add(at(x, y, s, fish(col)))
    c.add(at(130, 395, 1, figure('#3b4a3a', 'up')))
    return c.svg('#ffffff', .8)

@carta
def casa_ballena():
    c = Card()
    c.add(sky(c, ['#203a5a', '#4a6a8a', '#e8b48a'], [0, .65, 1]), stars(7, 18, 10, 180))
    c.add(sea(c, 300, ['#2a4a6a', '#14243a'], seed=2))
    c.add(at(150, 300, .95, whale(c, ('#3a4a6a', '#24304a'), '#a8b8cc'), 0))
    c.add(at(160, 255, .9, house('#efe3cc', '#7a3a3a')), at(120, 262, .8, round_tree('#4a3a2a', ['#3a5a3a', '#5a7a4a'], 14)))
    c.add('<path d="M175 225 q6 -14 0 -26 q-6 -12 2 -22" stroke="#e8e0d0" stroke-width="3" fill="none" opacity=".5"/>')
    return c.svg('#e8b48a', .7)

@carta
def escalera_luna():
    c = Card()
    c.add(sky(c, ['#0c1430', '#1e2f5a', '#3a4a7a']), stars(8, 40, 10, 360, big=True))
    c.add(crescent(c, 190, 110, 55))
    c.add(f'<g transform="translate(150 430) rotate(18)">{ladder("#d8c3a5", 300, 22, 18)}</g>')
    c.add(at(178, 230, 1, figure('#1a1426', 'up')))
    c.add(hills([(420, '#121a33', 10, 9)]))
    return c.svg('#d8c3a5', .6)

@carta
def lluvia_paraguas():
    c = Card()
    c.add(sky(c, ['#ffe6a8', '#f6c98a']), sun(70, 90, 36, '#fff4d6'))
    c.add(hills([(360, '#e8b46a', 12, 10), (400, '#d89a52', 8, 11)]))
    c.add(at(160, 210, 1.0, cloud('#7a8aa0')), rain(12, 125, 190, 220, 300, '#4a6a9a', 16, -2, .9, 1.6))
    c.add(at(160, 370, 1.6, umbrella('#4a6a9a', w=26)), at(160, 370, 1.6, figure('#3b2a3a', 'right')))
    return c.svg('#fff4d6', .8)

@carta
def globo_luna():
    c = Card()
    c.add(sky(c, ['#14183a', '#2a2a5a', '#5a3a6a']), stars(13, 40, 10, 360))
    c.add(glow(150, 160, 70, '#f6e7c1', .3), f'<circle cx="150" cy="160" r="55" fill="#f6e7c1"/>', '<circle cx="130" cy="140" r="10" fill="#e6d3a6"/><circle cx="170" cy="180" r="7" fill="#e6d3a6"/><circle cx="175" cy="135" r="5" fill="#e6d3a6"/>')
    c.add('<path d="M110 195 L140 245 M190 195 L160 245" stroke="#d8c3a5" stroke-width="1.2"/><rect x="136" y="245" width="28" height="20" rx="3" fill="#7a5230"/>')
    c.add(at(150, 247, 1, figure('#1a1426', 'right')))
    c.add(city(450, '#0e1028', 14, h=(30, 70)))
    return c.svg('#d8c3a5', .6)

@carta
def barco_papel():
    c = Card()
    c.add(sky(c, ['#0e1a3a', '#24386a', '#4a5a8a']), stars(15, 30, 10, 200))
    c.add(moon(150, 160, 80))
    c.add(sea(c, 290, ['#1a2a5a', '#0a1028'], seed=3), reflect(150, 290, 140, '#f6e7c1', 6, .55))
    c.add(at(150, 330, 1.3, paper_boat()))
    return c.svg('#f6e7c1', .7)

@carta
def libro_arbol():
    c = Card()
    c.add(room(c, ['#2a3a3a', '#3a5048'], '#2a1d1a', 360))
    c.add(glow(150, 220, 110, '#e8f0c0', .25))
    c.add(at(150, 330, 1, round_tree('#5a4030', ['#6a9a5a', '#a8c87a'], 44)))
    c.add(birds(16, 5, 80, 230, 90, 170, '#f3ead8'))
    c.add(at(150, 372, 1.6, book()))
    return c.svg('#d8c3a5', .7)

@carta
def sol_reloj():
    c = Card()
    c.add(sky(c, ['#f6d8a8', '#f2b48a', '#e8906a'], [0, .6, 1]))
    c.add(glow(150, 300, 100, '#fff1c8', .5), at(150, 300, 2.2, clock('#fff1c8', '#e8b04a', '#7a3a2a', 30, 6, 5)))
    c.add(hills([(310, '#b86a5a', 20, 12), (350, '#9a5050', 14, 13), (395, '#7a3a48', 10, 14), (430, '#5a2a3a', 6, 15)]))
    c.add(birds(17, 4, 40, 260, 60, 140, '#7a3a48'))
    return c.svg('#fff1c8', .8)

@carta
def reloj_arena():
    c = Card()
    c.add(sky(c, ['#2a2040', '#4a3050']), stars(18, 25, 10, 400))
    top = f'<rect x="-50" y="-160" width="100" height="90" fill="#f2c88a"/>' + sun(10, -140, 10, '#fff1c8', False) + '<path d="M-40 -118 Q-10 -128 10 -120 T40 -124 V-70 H-40Z" fill="#d8a060"/>'
    bot = f'<rect x="-50" y="-75" width="100" height="80" fill="#4a8ab0"/>' + '<path d="M-50 -40 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 V10 H-50Z" fill="#2a5a8a"/>' + at(-10, -38, .5, sailboat())
    c.add(at(150, 360, 1.5, hourglass(c, top, bot)))
    c.add(f'<path d="M150 245 L150 300" stroke="#f2c88a" stroke-width="2" stroke-dasharray="2 3"/>')
    c.add(ground(378, '#2a1d2a'))
    return c.svg('#f2c88a', .6)

@carta
def vela_estrella():
    c = Card()
    c.add(f'<rect width="300" height="450" fill="{c.rgrad(["#4a3a5a", "#120e1e"], cy=.45, r=.7)}"/>', ground(350, '#1e1622'))
    c.add(at(150, 350, 1.6, candle(h=50)))
    c.add(at(150, 233, 2.2, star5('#fff4d6', 6)))
    c.add(f'<ellipse cx="150" cy="352" rx="70" ry="8" fill="#000" opacity=".3"/>', stars(19, 12, 60, 200, '#ffe9a8'))
    return c.svg('#d8b37a', .6)

@carta
def farola_nieve():
    c = Card()
    c.add(sky(c, ['#1a2440', '#3a4a6a']), snowfall(20, 50, y1=340))
    c.add(forest(330, '#2a3450', 21, 14, (50, 110)), ground(330, '#dfe6ef'))
    c.add(hills([(380, '#c8d2e0', 6, 22)]), at(190, 368, 1.1, streetlamp()), at(120, 395, 1, fox()))
    c.add(f'<ellipse cx="190" cy="370" rx="40" ry="8" fill="#ffe2a0" opacity=".35"/>')
    return c.svg('#dfe6ef', .6)

@carta
def silla_montana():
    c = Card()
    c.add(sky(c, ['#f2d8d0', '#c8b8d8', '#8a8ab8']))
    c.add(mountains(450, '#7a7aa8', [(30, 150), (90, 210), (150, 330), (210, 230), (280, 160)], snow='#f3ead8'))
    c.add(mountains(450, '#5a5a88', [(-10, 80), (60, 120), (120, 70), (260, 110), (320, 60)]))
    c.add(at(150, 132, 1.0, chair('#b5475a', '#8a3446')), at(156, 98, 1, figure('#3a2a4a', 'sit'), 0, True))
    c.add(at(70, 100, 1, flatcloud('#fff', 30, .7)), at(230, 170, 1, flatcloud('#fff', 40, .6)))
    return c.svg('#f3ead8', .7)

@carta
def jaula_nube():
    c = Card()
    c.add(sky(c, ['#e8d8c0', '#d0b8a0']), ground(380, '#8a6a5a'))
    c.add('<path d="M150 0 V140" stroke="#3a2a2a" stroke-width="1.5"/>')
    c.add(at(150, 330, 2.6, cage('#3a2a2a')))
    c.add(at(150, 290, 1, cloud('#f6f3ec', 1.2)), rain(22, 110, 190, 300, 320, '#7a9ac0', 6, -2))
    c.add(birds(23, 3, 30, 120, 60, 120, '#3a2a2a'))
    return c.svg('#3a2a2a', .5)

@carta
def mascara_agua():
    c = Card()
    c.add(sky(c, ['#1a1a2a', '#3a2a4a', '#6a4a6a']), moon(220, 80, 22))
    c.add(sea(c, 280, ['#3a2a4a', '#0e0a18'], '#e8d8c0', .3, 4))
    c.add(at(150, 210, 1.5, mask()))
    c.add(f'<g transform="translate(150 350) scale(1.5 -.6)" opacity=".35">{mask()}</g>')
    return c.svg('#b8862f', .7)

@carta
def caracol_corona():
    c = Card()
    c.add(sky(c, ['#d8e8c8', '#a8c890']))
    c.add(hills([(330, '#7aa86a', 14, 24), (380, '#5a8a4a', 10, 25)]))
    c.add(f'<path d="M-10 400 Q80 380 150 392 T310 380 V450 H-10Z" fill="#4a6a3a"/>')
    c.add(at(160, 390, 1.6, snail()), at(158, 315, 1.2, crown()))
    c.add(at(70, 400, 1, '<path d="M0 0 Q-4 -20 4 -36" stroke="#3a5a2a" stroke-width="3" fill="none"/><circle cx="4" cy="-40" r="5" fill="#f3ead8"/>'))
    return c.svg('#f3ead8', .7)

@carta
def botella_playa():
    c = Card()
    c.add(sky(c, ['#8ad0e0', '#c8ecf0']), sun(230, 70, 26, '#fff8e0'))
    c.add(sea(c, 250, ['#3aa0b0', '#2a7a9a'], '#fff', .6, 5))
    c.add('<path d="M0 330 Q100 300 200 320 T300 310 V450 H0Z" fill="#f2deb0"/><path d="M0 330 Q100 300 200 320 T300 310" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>')
    paper = '<rect x="-12" y="-70" width="24" height="44" fill="#f3ead8" transform="rotate(8)"/><path d="M-6 -60 h14 M-6 -52 h12 M-6 -44 h14" stroke="#7a5a4a" stroke-width="1.5" transform="rotate(8)"/>'
    c.add(at(150, 380, 1.2, bottle(c, paper), -70))
    c.add(at(60, 400, .7, shell()), footprints(250, 440, 6, '#d8be88', -10, -14))
    return c.svg('#fff', .8)

@carta
def espejo_bosque():
    c = Card()
    c.add(sky(c, ['#0e1a2a', '#1e3040']), stars(26, 25, 10, 200))
    c.add(forest(340, '#0e1e1e', 27, 16, (80, 160)), forest(380, '#0a1414', 28, 10, (60, 120)))
    day = c.grad(['#9ad0e8', '#e0f0e0'])
    inner = f'<rect x="-50" y="-130" width="100" height="140" fill="{day}"/>' + sun(10, -95, 12, '#fff4c0', False) + forest(-10, '#5a9a5a', 29, 6, (30, 60), -50, 50)
    c.add(at(150, 400, 1.3, mirror(c, inner)))
    return c.svg('#b8862f', .6)

@carta
def concha_desierto():
    c = Card()
    c.add(sky(c, ['#f8e0b8', '#f0c090']), sun(70, 110, 24, '#fff4d6'))
    c.add(dunes([(330, '#e8b070', 30), (370, '#d89a5a', 31), (420, '#c08048', 32)]))
    c.add(at(160, 380, 1.8, shell()), at(90, 400, 1, figure('#4a2a2a', 'right')))
    c.add(f'<path d="M168 300 q4 -10 0 -20 q-4 -10 0 -20" stroke="#7ac0d0" stroke-width="2.5" fill="none" opacity=".7"/>')
    return c.svg('#fff4d6', .8)

@carta
def gato_pecera():
    c = Card()
    c.add(room(c, ['#2a2440', '#3a3050'], '#4a3a3a', 360))
    jn = c.grad(['#1a2a5a', '#2a4a7a'])
    inner = f'<rect x="-50" y="-140" width="100" height="150" fill="{jn}"/>' + moon(0, -70, 18) + stars(33, 8, -120, -20, x0=-40, x1=40)
    c.add(at(120, 362, .8, jar(c, inner, w=110, h=150)))
    c.add(at(220, 362, 1.4, cat_back('#151020')))
    return c.svg('#d8b37a', .6)

@carta
def zorro_aurora():
    c = Card()
    c.add(sky(c, ['#0a1428', '#142a40', '#1e3a48']), stars(34, 35, 10, 260))
    au = c.grad(['#5af0b0', '#5af0b000'])
    c.add(f'<path d="M-10 160 Q80 60 160 140 T310 90 L310 200 Q220 250 160 200 T-10 250Z" fill="{au}" opacity=".55" filter="url(#blur4)"/>')
    c.add(f'<path d="M-10 120 Q90 40 170 100 T310 60 L310 120 Q220 170 170 130 T-10 170Z" fill="#b080f0" opacity=".25" filter="url(#blur4)"/>')
    c.add(forest(350, '#0e1a24', 35, 14, (40, 90)), ground(350, '#e0e8f0'), hills([(400, '#c8d4e0', 8, 36)]))
    c.add(at(150, 380, 1.4, fox()))
    return c.svg('#e0e8f0', .6)

@carta
def buho_luna():
    c = Card()
    c.add(sky(c, ['#101a30', '#203050']), stars(37, 30, 10, 400))
    c.add(moon(160, 190, 90))
    c.add('<path d="M-10 300 Q100 280 200 300 T320 280" stroke="#1a1218" stroke-width="12" fill="none"/><path d="M150 292 q20 -30 50 -40" stroke="#1a1218" stroke-width="5" fill="none"/>')
    c.add(at(150, 292, 1.6, owl()))
    c.add(forest(450, '#0a0e18', 38, 10, (60, 120)))
    return c.svg('#f6e7c1', .6)

@carta
def conejo_puerta_arbol():
    c = Card()
    c.add(sky(c, ['#2a3a2a', '#4a5a3a']))
    c.add(forest(300, '#1e2a1e', 39, 14, (90, 180)))
    c.add(ground(380, '#3a4a2a'), '<path d="M100 380 Q110 200 90 0 L210 0 Q190 200 200 380Z" fill="#4a3428"/>')
    c.add('<path d="M130 380 v-60 q20 -26 40 0 v60z" fill="#ffd27a"/>', glow(150, 360, 50, '#ffd27a', .4))
    c.add(at(80, 410, 1.2, rabbit()))
    return c.svg('#d8c3a5', .6)

@carta
def medusas_ciudad():
    c = Card()
    c.add(sky(c, ['#2a1a4a', '#7a3a6a', '#f09a7a'], [0, .6, 1]))
    for x, y, s, col in [(80, 120, 1.2, '#f2a7c3'), (200, 90, .9, '#c0a7f2'), (150, 200, 1.4, '#f2c0a7'), (240, 230, .8, '#f2a7c3'), (60, 260, .7, '#c0a7f2')]:
        c.add(at(x, y, s, jellyfish(c, col)))
    c.add(city(450, '#2a1a3a', 40, h=(60, 150)))
    return c.svg('#f2c0a7', .7)

@carta
def columpio_planeta():
    c = Card()
    c.add(sky(c, ['#0a0e24', '#1a1a3a']), stars(41, 60, 10, 440, big=True))
    c.add(at(150, 120, 1.6, planet(c)))
    c.add('<path d="M134 172 V310 M166 172 V310" stroke="#d8c3a5" stroke-width="1.3"/><rect x="128" y="310" width="44" height="5" rx="2" fill="#b8862f"/>')
    c.add(at(150, 316, 1.2, figure('#f3ead8', 'sit', dress=False)))
    return c.svg('#d8c3a5', .6)

@carta
def cohete_tejado():
    c = Card()
    c.add(sky(c, ['#0e1430', '#2a3060', '#4a4a7a']), stars(42, 40, 10, 300))
    c.add(city(450, '#141428', 43, h=(60, 140)))
    c.add('<path d="M100 330 L150 290 L200 330 V450 H100Z" fill="#1e1a30"/>', at(150, 120, 1.4, rocket(), 15))
    c.add('<path d="M138 186 Q120 240 150 290" stroke="#f3ead8" stroke-width="2" stroke-dasharray="3 5" fill="none" opacity=".5"/>')
    c.add(at(160, 300, 1, figure('#0a0a14', 'up')))
    return c.svg('#d8c3a5', .6)

@carta
def puente_niebla():
    c = Card()
    c.add(sky(c, ['#c8d0d8', '#e8e8e8']))
    c.add(mountains(320, '#a0a8b8', [(40, 80), (120, 40), (250, 90)], .6))
    c.add('<path d="M-10 300 H190" stroke="#4a3a3a" stroke-width="8"/><path d="M-10 300 Q40 340 90 300 Q140 340 190 300" stroke="#4a3a3a" stroke-width="3" fill="none"/>')
    c.add(''.join(f'<path d="M{x} 300 V{316 if x%100 else 330}" stroke="#4a3a3a" stroke-width="2"/>' for x in range(0, 191, 25)))
    c.add(f'<rect y="310" width="300" height="140" fill="{c.grad(["#e8e8e8", "#f6f6f2"])}"/>', at(80, 340, 1, flatcloud('#fff', 80, .8)))
    c.add(at(170, 296, 1, figure('#2a2a3a')))
    c.add(birds(44, 4, 200, 280, 200, 260, '#4a4a5a'))
    return c.svg('#4a3a3a', .5)

@carta
def torre_isla():
    c = Card()
    c.add(sky(c, ['#0e1a3a', '#2a3a6a', '#d88a7a'], [0, .65, 1]), stars(45, 30, 10, 220))
    c.add(at(150, 270, 1.4, island(c, '#4a6a4a')), at(150, 268, 1.2, tower()))
    c.add(at(70, 330, 1, flatcloud('#f0b0a0', 40, .6)), at(230, 380, 1, flatcloud('#f0b0a0', 50, .5)))
    c.add(crescent(c, 70, 90, 20))
    return c.svg('#f6e7c1', .6)

@carta
def isla_cascada():
    c = Card()
    c.add(sky(c, ['#a8d8f0', '#e8f4f0']))
    c.add(at(60, 380, 1, flatcloud('#fff', 60, .9)), at(240, 410, 1, flatcloud('#fff', 70, .9)))
    c.add(at(150, 220, 1.8, island(c, '#7ab86a', ('#a08070', '#6a5060'))))
    c.add(f'<path d="M188 222 v200" stroke="#cfeaf8" stroke-width="8" opacity=".85"/><path d="M188 222 v200" stroke="#fff" stroke-width="2" opacity=".8"/>')
    c.add(at(130, 220, 1, round_tree('#5a4030', ['#4a8a4a', '#8ac06a'], 24)), at(175, 220, .8, house('#f3ead8', '#b5475a', w=24, h=18, chimney=False)))
    c.add(birds(46, 3, 40, 260, 60, 120, '#4a5a6a'))
    return c.svg('#fff', .8)

@carta
def setas_gigantes():
    c = Card()
    c.add(sky(c, ['#3a2a4a', '#6a4a5a']))
    c.add(forest(320, '#2a1e30', 47, 10, (60, 120)), ground(380, '#3a3a2a'))
    c.add(at(80, 390, 2.2, mushroom('#c44a4a')), at(220, 400, 3, mushroom('#e8823a', dots='#f6e7c1')), at(150, 410, 1, mushroom('#b5475a')))
    c.add(at(160, 410, .9, figure('#f3ead8')), snowfall(48, 20, '#f2d45a', 360))
    return c.svg('#f2d45a', .5)

@carta
def flor_ciudad():
    c = Card()
    c.add(sky(c, ['#9aa0a8', '#c8c8c8']))
    c.add(city(400, '#6a6a72', 49, lit=None, h=(80, 220)), city(430, '#4a4a52', 50, lit=None, h=(40, 120)))
    c.add(ground(430, '#3a3a40'), at(150, 430, 1.7, flower('#e8506a', '#f2c14e', '#4a8a4a', 150, 30)))
    c.add(at(110, 432, .9, figure('#1a1a1e', 'up')))
    return c.svg('#e8506a', .7)

@carta
def pluma_lago():
    c = Card()
    c.add(sky(c, ['#e8d8e8', '#c8b8d8']))
    c.add(mountains(300, '#9a8ab0', [(40, 70), (130, 120), (220, 60), (290, 100)]))
    c.add(f'<rect y="300" width="300" height="150" fill="{c.grad(["#a898c0", "#7a6a98"])}"/>')
    c.add(at(160, 260, 1.6, feather(), 30))
    c.add('<ellipse cx="160" cy="330" rx="40" ry="5" fill="none" stroke="#f3ead8" stroke-width="1.5" opacity=".6"/><ellipse cx="160" cy="330" rx="70" ry="9" fill="none" stroke="#f3ead8" stroke-width="1" opacity=".35"/>')
    return c.svg('#f3ead8', .7)

@carta
def ojo_cielo():
    c = Card()
    c.add(sky(c, ['#f2c890', '#e89a7a', '#8a4a6a'], [0, .5, 1]))
    c.add(at(150, 140, 1.3, eye()))
    c.add(dunes([(360, '#7a3a5a', 51), (400, '#5a2a4a', 52)]), at(150, 368, 1, figure('#2a1a2a', 'up')))
    return c.svg('#f3ead8', .7)

@carta
def carta_alas():
    c = Card()
    c.add(sky(c, ['#a8c8e8', '#f0e0d0']))
    c.add(at(70, 300, 1, flatcloud('#fff', 50, .8)), at(230, 360, 1, flatcloud('#fff', 60, .8)))
    c.add(at(150, 180, 1.4, wings() + envelope()))
    c.add(hills([(400, '#9ab88a', 10, 53)]), at(70, 402, 1, house('#f3ead8', '#5a6a8a')))
    return c.svg('#fff', .8)

@carta
def avion_montanas():
    c = Card()
    c.add(sky(c, ['#f8c8a0', '#f0a090', '#a07090']))
    c.add(mountains(450, '#8a6a8a', [(20, 180), (110, 260), (190, 200), (280, 270)], snow='#f6e7d8'))
    c.add(mountains(450, '#6a4a6a', [(-10, 120), (80, 90), (170, 140), (260, 100), (320, 130)]))
    c.add('<path d="M40 210 Q120 120 200 150" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 5" fill="none" opacity=".7"/>', at(210, 148, 1.3, paper_plane(), -12))
    return c.svg('#f6e7d8', .7)

@carta
def telescopio_tejado():
    c = Card()
    c.add(sky(c, ['#060a1e', '#141a3a', '#2a2a5a']), stars(54, 70, 10, 300, big=True))
    
    c.add(at(220, 70, .8, comet(length=90), 160))
    c.add('<path d="M-10 360 L180 300 L310 340 V450 H-10Z" fill="#2a1e30"/>', at(150, 312, 1.1, telescope()))
    c.add(at(124, 308, 1, figure('#0a0810')))
    return c.svg('#d8c3a5', .5)

@carta
def tienda_estrellas():
    c = Card()
    c.add(sky(c, ['#060a1e', '#1a1a40', '#2a2048']), stars(55, 80, 10, 330))
    mw = c.grad(['#c0a0f0', '#c0a0f000'])
    c.add(f'<path d="M-20 300 Q150 120 320 20 L320 80 Q150 180 -20 360Z" fill="{mw}" opacity=".3" filter="url(#blur4)"/>', stars(56, 60, 60, 260, x0=40, x1=260))
    c.add(forest(380, '#0a0e18', 57, 10, (40, 90)), at(150, 400, 1.2, tent()))
    return c.svg('#d8c3a5', .5)

@carta
def ancla_nube():
    c = Card()
    c.add(sky(c, ['#8ab0d0', '#d0e0e8']))
    c.add(sea(c, 330, ['#4a7a9a', '#2a4a6a'], '#fff', .5, 6))
    c.add(at(150, 100, 1.8, cloud('#f6f3ec', 1.3)))
    c.add('<path d="M150 100 V230" stroke="#3a3a4a" stroke-width="3" stroke-dasharray="6 3"/>', at(150, 330, 1.2, anchor()))
    c.add(at(70, 345, .5, sailboat()))
    return c.svg('#fff', .7)

@carta
def bola_nieve():
    c = Card()
    c.add(room(c, ['#3a2a2a', '#4a3a3a'], '#2a1a1a', 350))
    inner = f'<rect x="-70" y="-140" width="140" height="140" fill="#2a3a5a"/>' + snowfall(58, 30) + '<ellipse cx="0" cy="-18" rx="70" ry="16" fill="#e8eef4"/>' + at(0, -24, .8, house('#efe3cc', '#7a3a3a')) + at(-34, -24, .7, pine('#2a4a3a', 40)) + at(34, -24, .6, pine('#2a4a3a', 40))
    c.add(at(150, 340, 1.5, globe_snow(c, inner)))
    c.add(glow(150, 230, 120, '#ffd27a', .12))
    return c.svg('#d8b37a', .6)

@carta
def rey_tablero():
    c = Card()
    c.add(sky(c, ['#1a1a2a', '#3a3a4a']))
    for row in range(8):
        y0 = 260 + row * row * 3 + row * 8
        y1 = 260 + (row + 1) ** 2 * 3 + (row + 1) * 8
        for col in range(-8, 9):
            x0t, x1t = 150 + col * 10 * (1 + row * .9), 150 + (col + 1) * 10 * (1 + row * .9)
            x0b, x1b = 150 + col * 10 * (1 + (row + 1) * .9), 150 + (col + 1) * 10 * (1 + (row + 1) * .9)
            fill = '#d8c8a8' if (row + col) % 2 else '#3a2a2a'
            c.add(f'<path d="M{x0t:.0f} {y0} L{x1t:.0f} {y0} L{x1b:.0f} {y1} L{x0b:.0f} {y1}Z" fill="{fill}"/>')
    c.add(f'<rect y="200" width="300" height="70" fill="{c.grad(["#3a3a4a00", "#3a3a4a"])}"/>'.replace('#3a3a4a00', '#3a3a4a'))
    c.add(f'<rect y="240" width="300" height="40" fill="{c.grad(["#3a3a4a", "#3a3a4a00"])}"/>')
    c.add(at(150, 390, 1.4, chess_king()), at(150, 280, 1.4, crown('#e2b04a', w=20)) if False else '')
    c.add(moon(230, 80, 20))
    return c.svg('#d8c8a8', .6)

@carta
def huevo_estrellas():
    c = Card()
    c.add(sky(c, ['#e8e0d0', '#c8b8a0']))
    c.add(ground(370, '#8a7a6a'))
    inner = '<rect x="-40" y="-100" width="80" height="80" fill="#141a3a"/>' + stars(59, 18, -80, -32, x0=-30, x1=30) + crescent(c, 8, -60, 7, halo=False)
    c.add(at(150, 360, 1.1, nest()), at(150, 350, 1.6, egg(c, inner, cracked=True)))
    c.add(stars(60, 12, 140, 210, '#f6e7c1', x0=110, x1=190))
    return c.svg('#5b4330', .6)

@carta
def laberinto():
    c = Card()
    c.add(f'<rect width="300" height="450" fill="#5a7a4a"/>')
    walls = ['M30 40 H270 V410 H30 V60', 'M50 60 H250 V390 H70 V80', 'M90 80 H230 V370 H90 V120', 'M110 120 H210 V350 H110 V150', 'M130 150 H190 V330 H130 V180', 'M150 180 H170 V310']
    for d in walls:
        c.add(f'<path d="{d}" stroke="#3a5a2a" stroke-width="12" fill="none" stroke-linejoin="round"/><path d="{d}" stroke="#7a9a5a" stroke-width="5" fill="none" stroke-linejoin="round" transform="translate(-1.5 -1.5)"/>')
    c.add('<rect x="155" y="230" width="20" height="20" fill="#5a7a4a"/>', at(160, 250, .7, figure('#b5475a')))
    c.add(glow(160, 240, 30, '#ffd27a', .5), at(140, 200, 1, key('#e2b04a')))
    return c.svg('#d8c3a5', .7)

@carta
def telarana():
    c = Card()
    c.add(sky(c, ['#0e1a2a', '#1e2a3a']))
    c.add(moon(220, 90, 30))
    c.add('<path d="M20 0 Q60 200 10 450" stroke="#1a120e" stroke-width="10" fill="none"/><path d="M280 0 Q250 250 290 450" stroke="#1a120e" stroke-width="10" fill="none"/>')
    c.add(at(150, 230, 1.4, web('#d8d8e8', .7)))
    import random as _r
    r = _r.Random(61)
    for _ in range(26):
        a = r.uniform(0, 6.28); d = r.uniform(15, 120)
        c.add(f'<circle cx="{150 + d*math.cos(a):.0f}" cy="{230 + d*math.sin(a):.0f}" r="{r.uniform(1, 2.4):.1f}" fill="#fff4d6"/>')
    c.add(glow(150, 230, 60, '#fff4d6', .12))
    return c.svg('#d8d8e8', .5)

@carta
def arcoiris_tobogan():
    c = Card()
    c.add(sky(c, ['#a8d8f0', '#f0f0d8']))
    c.add(at(60, 120, 1, flatcloud('#fff', 40, .9)))
    c.add(at(170, 380, 1.4, rainbow()))
    c.add(hills([(380, '#9ac87a', 12, 62), (420, '#7aa85a', 8, 63)]))
    c.add(at(15, 318, 1.6, cloud('#fff', .7)), at(325, 318, 1.6, cloud('#fff', .7)))
    c.add(at(98, 240, 1, figure('#3a3a5a', 'up'), -50))
    return c.svg('#fff', .8)

@carta
def volcan_mariposas():
    c = Card()
    c.add(sky(c, ['#f8d8b0', '#e8a888']))
    c.add(at(150, 400, 1.3, volcano()))
    r = random.Random(64)
    for _ in range(26):
        x, y = 150 + r.gauss(0, 40), r.uniform(40, 260)
        col = r.choice(['#e86a7a', '#f2c14e', '#7ab8e8', '#f2a65a', '#b88ae8'])
        s = r.uniform(.5, 1)
        c.add(at(round(x), round(y), round(s, 2), f'<path d="M0 0 Q-10 -10 -8 0 Q-10 8 0 2 Q10 8 8 0 Q10 -10 0 0Z" fill="{col}"/>', r.uniform(-30, 30)))
    c.add(ground(400, '#4a3038'))
    return c.svg('#f3ead8', .7)

@carta
def cactus_luna():
    c = Card()
    c.add(sky(c, ['#1a1a3a', '#3a2a5a', '#7a4a6a']), stars(65, 40, 10, 300))
    c.add(moon(200, 120, 40))
    c.add(dunes([(360, '#4a2a4a', 66), (400, '#3a1e3a', 67)]), at(130, 380, 1.6, cactus()))
    return c.svg('#f6e7c1', .6)

@carta
def tornado_casa():
    c = Card()
    c.add(sky(c, ['#6a7a6a', '#a8b090']))
    c.add(ground(380, '#8a8a5a'), at(150, 380, 1.4, tornado('#4a5a5a', .55)))
    c.add(at(165, 160, 1.2, house('#efe3cc', '#7a3a3a'), 24), at(110, 220, .8, chair('#7a5230'), -40))
    c.add(at(60, 380, 1, figure('#2a2a2a', 'up')))
    return c.svg('#efe3cc', .6)

@carta
def cometa_pueblo():
    c = Card()
    c.add(sky(c, ['#0a1028', '#1e2a50', '#3a4070']), stars(68, 40, 10, 320))
    c.add(at(220, 110, 1.6, comet(length=160), 160))
    c.add(hills([(360, '#141a30', 16, 69)]))
    for x, y in [(60, 362), (100, 356), (140, 360), (185, 352), (230, 362)]:
        c.add(at(x, y, .8, house('#2a2a40', '#1a1a2a', '#ffd27a')))
    c.add(hills([(410, '#0e1222', 8, 70)]))
    return c.svg('#d8c3a5', .5)

@carta
def farolillos():
    c = Card()
    c.add(sky(c, ['#0e0e2a', '#2a1e4a', '#5a2a4a']))
    r = random.Random(71)
    for _ in range(16):
        y = r.uniform(30, 330); s = .4 + (y / 330) * .8
        c.add(at(round(r.uniform(30, 270)), round(y), round(s, 2), paper_lantern()))
    c.add(sea(c, 370, ['#2a1a3a', '#0e0a1a'], '#f2a65a', .5, 7))
    c.add(at(150, 372, .7, paper_boat('#3a2a3a', '#2a1e2a')), at(150, 350, .8, figure('#0e0a14', 'up')))
    return c.svg('#f2a65a', .6)

@carta
def fantasma_arbol():
    c = Card()
    c.add(sky(c, ['#2a3a4a', '#5a6a7a']), moon(230, 80, 26))
    c.add(hills([(360, '#2a3a3a', 14, 72)]))
    c.add(at(110, 360, 1, bare_tree('#1a1a1e')))
    c.add('<path d="M110 250 L190 236" stroke="#1a1a1e" stroke-width="4"/>', at(180, 360, 1.3, ghost()))
    c.add('<path d="M168 293 q-10 -16 0 -30" stroke="#1a1a1e" stroke-width="1" fill="none"/>', at(168, 262, 1, party_balloon('#b5475a', length=1)))
    return c.svg('#f3ead8', .6)

@carta
def muneco_playa():
    c = Card()
    c.add(sky(c, ['#f8d070', '#f8a860']), sun(80, 100, 40, '#fff4c0'))
    c.add(sea(c, 280, ['#3aa0c0', '#2a7a9a'], '#fff', .6, 8))
    c.add('<path d="M0 340 Q120 310 300 330 V450 H0Z" fill="#f2d6a0"/>')
    c.add(at(160, 400, 1.3, snowman()), f'<ellipse cx="160" cy="402" rx="40" ry="6" fill="#bfe4f2" opacity=".8"/>')
    c.add(at(240, 410, 1.2, umbrella('#e86a5a', '#5a3a2a', 34)))
    return c.svg('#fff', .8)

@carta
def iceberg():
    c = Card()
    c.add(sky(c, ['#c8e0f0', '#e8f4f8']))
    c.add(f'<rect y="200" width="300" height="250" fill="{c.grad(["#4a8ab0", "#0e2a4a"])}"/>')
    c.add('<path d="M110 200 L130 150 L150 160 L170 120 L190 200Z" fill="#f6fafc"/><path d="M150 160 L170 120 L190 200 L160 200Z" fill="#d8e8f0"/>')
    c.add('<path d="M110 200 L40 300 L70 400 L150 440 L240 390 L260 290 L190 200Z" fill="#8ac0d8" opacity=".5"/>')
    c.add('<path d="M110 200 L40 300 L70 400 L150 440 L240 390 L260 290 L190 200Z" fill="none" stroke="#c8e4f0" stroke-width="1.5" opacity=".4"/>')
    c.add(city(420, '#4a7a98', 73, lit='#ffd27a', x0=90, x1=210, h=(40, 150), litp=.3))
    c.add(at(60, 200, .6, sailboat()))
    return c.svg('#fff', .8)

@carta
def tentaculo_barco():
    c = Card()
    c.add(sky(c, ['#3a4a5a', '#6a7a8a']), at(80, 80, 1.3, cloud('#4a5a6a')), at(220, 110, 1.1, cloud('#4a5a6a')))
    c.add(sea(c, 300, ['#2a3a4a', '#0e1a24'], '#c8d8e0', .4, 9))
    c.add(at(80, 340, 1.1, tentacle()), at(210, 300, 1, sailboat('#3a2a2a', '#e8e0d0', '#d8ccb4')))
    c.add(rain(74, 10, 290, 20, 290, '#a8b8c8', 30, -10, .5))
    return c.svg('#c8d8e0', .5)

@carta
def tortuga_isla():
    c = Card()
    c.add(sky(c, ['#a8e0e8', '#f0f0d8']), sun(230, 80, 22, '#fff8e0'))
    c.add(f'<rect y="270" width="300" height="180" fill="{c.grad(["#4ab0c0", "#1a6a8a"])}"/>')
    c.add(at(150, 300, 1.2, turtle()))
    c.add(at(140, 238, 1, round_tree('#6a4a30', ['#4a8a4a', '#8ac06a'], 18)), at(170, 240, .8, house('#f3ead8', '#b5475a', w=22, h=16, chimney=False)))
    c.add('<path d="M60 310 q10 -4 20 0 M210 318 q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>')
    return c.svg('#fff', .8)

@carta
def bombilla_bosque():
    c = Card()
    c.add(sky(c, ['#0e1a14', '#1e2a20']))
    c.add(forest(450, '#0a120e', 75, 14, (200, 400)))
    c.add('<path d="M150 0 V120" stroke="#2a2a2a" stroke-width="2"/>')
    inner = glow(0, -66, 40, '#ffe9a8', .9) + '<path d="M-8 -30 Q-8 -60 0 -70 Q8 -60 8 -30" stroke="#ffd27a" stroke-width="2" fill="none"/>'
    c.add(f'<g transform="translate(150 220) rotate(180)">{bulb(c, inner)}</g>', glow(150, 290, 110, '#ffe9a8', .25))
    c.add(at(150, 430, 1, figure('#0a0a0a', 'up')), at(110, 430, .8, fox('#6a4a30', '#8a7a6a', '#1a1010')))
    c.add(ground(430, '#141e18'))
    return c.svg('#ffe9a8', .5)

@carta
def hilo_rojo():
    c = Card()
    c.add(sky(c, ['#e8e0e8', '#c8c0d8']))
    c.add('<path d="M-10 450 L-10 200 L40 160 L90 230 L90 450Z" fill="#6a6a88"/><path d="M210 450 L210 250 L260 190 L310 240 L310 450Z" fill="#6a6a88"/>')
    c.add(at(45, 162, .9, house('#efe3cc', '#5a4a6a', chimney=False)), at(260, 192, .9, house('#efe3cc', '#5a4a6a', chimney=False)))
    c.add('<path d="M52 150 Q150 260 254 180" stroke="#c43a4a" stroke-width="2" fill="none"/>')
    c.add(f'<rect y="360" width="300" height="90" fill="{c.grad(["#c8c0d8", "#a8a0c0"])}"/>', at(150, 380, 1, flatcloud('#fff', 90, .8)))
    return c.svg('#c43a4a', .6)

@carta
def escalera_mar():
    c = Card()
    c.add(sky(c, ['#8ac0d8', '#d8e8e0']))
    c.add(f'<rect y="250" width="300" height="200" fill="{c.grad(["#2a8aa8", "#0a2a4a"])}"/>')
    for k in range(12):
        y = 230 + k * 18; w = 70 - k * 3; op = 1 - k * .08
        c.add(f'<rect x="{150 - w/2:.0f}" y="{y}" width="{w}" height="10" fill="#e8dcc0" opacity="{op:.2f}"/>')
    c.add('<rect x="105" y="226" width="90" height="10" fill="#e8dcc0"/>', at(150, 228, 1, figure('#2a2a3a')))
    c.add(at(70, 380, .8, fish('#f2b04a')), at(230, 410, .7, fish('#e86a5a'), 0, True))
    return c.svg('#fff', .7)

@carta
def ventana_campo():
    c = Card()
    c.add(sky(c, ['#f0e8c8', '#e0d0a0']))
    c.add(hills([(330, '#c8b070', 14, 76), (380, '#a89050', 10, 77)]))
    c.add('<rect x="70" y="160" width="160" height="200" fill="#d8c8b0"/><rect x="70" y="160" width="160" height="8" fill="#b8a890"/>')
    sea_ = f'<rect x="-50" y="-100" width="100" height="100" fill="#4a8ab0"/><rect x="-50" y="-100" width="100" height="50" fill="#a8d8f0"/>' + at(15, -78, .5, flatcloud('#fff', 30)) + at(-10, -48, .35, sailboat())
    c.add(at(150, 310, 1, window_frame(c, sea_, '#7a5a3a', 100, 100, '#6a4a2a')))
    c.add(at(240, 380, .9, figure('#3a2a2a', 'right')))
    return c.svg('#7a5a3a', .6)

@carta
def lluvia_estrellas():
    c = Card()
    c.add(sky(c, ['#0a0e24', '#1a1e40', '#2a2a5a']))
    r = random.Random(78)
    for _ in range(40):
        x, y = r.uniform(20, 280), r.uniform(20, 380)
        c.add(f'<path d="M{x:.0f} {y:.0f} l-10 18" stroke="#fff4d6" stroke-width="1" opacity=".35"/>', at(round(x), round(y), round(r.uniform(.4, .8), 2), star5('#fff4d6', 6)))
    c.add(ground(400, '#141428'), at(150, 400, 1.6, umbrella('#4a3a6a', '#d8c3a5', 26)), at(150, 400, 1.6, figure('#d8c3a5', 'right')))
    return c.svg('#fff4d6', .5)

@carta
def cerradura_montana():
    c = Card()
    c.add(sky(c, ['#d8e0e8', '#a8b8c8']))
    c.add(mountains(450, '#6a7a8a', [(60, 220), (150, 330), (240, 250)], snow='#f0f4f8'))
    c.add(at(150, 380, 1.4, keyhole('#1a1a2a')), glow(150, 345, 20, '#ffd27a', .4))
    c.add(at(80, 450, .9, bigkey('#e2b04a'), -20), at(60, 445, 1, figure('#2a2a3a', 'up')))
    return c.svg('#f0f4f8', .6)

@carta
def barco_botella_ventana():
    c = Card()
    c.add(room(c, ['#3a2a2a', '#5a3a3a'], '#2a1a1a', 340))
    sk = c.grad(['#f0a080', '#f8d0a0'])
    c.add(at(150, 300, 1, window_frame(c, f'<rect x="-100" y="-220" width="200" height="220" fill="{sk}"/>' + sun(0, -40, 30, '#fff1c8', False) + '<rect x="-100" y="-40" width="200" height="40" fill="#3a6a8a"/>', '#6a4a3a', 200, 220)))
    inner = '<rect x="-40" y="-110" width="80" height="110" fill="#a9d6c8" opacity=".25"/><path d="M-30 -14 q8 -4 16 0 t16 0 t16 0 V0 H-30Z" fill="#3a6a9a"/>' + at(0, -14, .6, sailboat())
    c.add(at(150, 330, 1.2, bottle(c, inner, w=70, h=110), 90))
    return c.svg('#d8b37a', .6)

@carta
def reloj_torre_desierto():
    c = Card()
    c.add(sky(c, ['#f0c890', '#e8a070']))
    c.add(dunes([(350, '#d89058', 79), (390, '#c07848', 80)]))
    c.add('<path d="M120 380 L126 200 L174 200 L180 380Z" fill="#a8705a"/><path d="M116 200 L150 160 L184 200Z" fill="#6a3a3a"/>')
    c.add(at(150, 240, .9, clock('#f6ecd6', '#6a3a3a', '#3a2020', 20, 3, 40)))
    c.add(dunes([(380, '#d89058', 81), (420, '#b06a3a', 82)]))
    c.add(at(240, 410, 1, figure('#3a2020', 'right')), birds(83, 3, 40, 260, 60, 120, '#6a3a3a'))
    return c.svg('#f6ecd6', .7)

@carta
def velero_nubes():
    c = Card()
    c.add(sky(c, ['#8ab8e8', '#c8e0f0', '#f8e8e0'], [0, .6, 1]))
    c.add(at(150, 300, 1.6, sailboat()))
    for x, y, w in [(60, 320, 1.5), (150, 330, 2), (240, 318, 1.6), (100, 360, 2.2), (220, 370, 2.2), (150, 410, 3)]:
        c.add(at(x, y, 1, cloud('#fff', w)))
    c.add(birds(84, 4, 40, 260, 60, 160, '#4a5a7a'))
    return c.svg('#fff', .8)

@carta
def globo_rojo():
    c = Card()
    c.add(sky(c, ['#c8d8e8', '#e8e0d8']))
    c.add(city(450, '#8a8a98', 85, lit=None, h=(80, 200)), city(450, '#6a6a78', 86, lit=None, h=(40, 120)))
    c.add(at(150, 210, 1, figure('#3a3a48', 'up', dress=True)), at(156, 125, 1.6, party_balloon('#d83a3a', length=45)))
    c.add(at(60, 90, 1, flatcloud('#fff', 40, .8)))
    return c.svg('#d83a3a', .6)

@carta
def columpio_nube():
    c = Card()
    c.add(sky(c, ['#f2c8d8', '#f8e8d8']))
    c.add(at(150, 100, 2, cloud('#fff', 1.1)))
    c.add(at(150, 100, 1, swing(h=180)), at(150, 282, 1.3, figure('#5a3a5a', 'sit', dress=True)))
    c.add(hills([(400, '#d8a8b8', 10, 87), (430, '#c890a8', 6, 88)]))
    return c.svg('#fff', .8)

@carta
def caracol_nubes():
    c = Card()
    c.add(sky(c, ['#6a8ac0', '#b8c8e8', '#f0e8e0'], [0, .7, 1]))
    c.add(spiral_stairs('#f3ead8', '#c8b8a0', 150, 440, 60))
    c.add(at(70, 200, 1.4, cloud('#fff', 1)), at(230, 280, 1.4, cloud('#fff', 1)), at(150, 380, 2.2, cloud('#fff', 1.4)), at(150, 55, 1, figure('#2a2a4a', 'up')))
    return c.svg('#fff', .8)

@carta
def faro_desierto():
    c = Card()
    c.add(sky(c, ['#2a2048', '#6a3a5a', '#e8906a'], [0, .6, 1]), stars(89, 20, 10, 160))
    c.add(dunes([(330, '#c87a50', 90), (370, '#a8603e', 91), (420, '#8a4a30', 92)]))
    c.add(f'<polygon points="140,240 300,180 300,220" fill="#ffe9a8" opacity=".3"/>', at(140, 345, 1.1, lighthouse()))
    c.add(at(70, 400, 1, cactus('#4a6a4a')) if False else at(230, 400, .5, cactus('#4a6a4a')))
    return c.svg('#ffe9a8', .6)

@carta
def cama_nubes():
    c = Card()
    c.add(sky(c, ['#1a2a50', '#4a5a8a', '#8a8ab8']), stars(93, 30, 10, 200))
    c.add(crescent(c, 220, 90, 30))
    c.add(at(150, 300, 1.4, bed()))
    for x, y, w in [(80, 320, 1.6), (220, 326, 1.4), (150, 350, 2.4), (60, 400, 2), (240, 410, 2)]:
        c.add(at(x, y, 1, cloud('#d8d8ee', w)))
    return c.svg('#d8d8ee', .6)

@carta
def bombilla_pez():
    c = Card()
    c.add(room(c, ['#e8e0d0', '#d8ccb8'], '#8a6a5a', 380))
    inner = f'<rect x="-40" y="-110" width="80" height="120" fill="#5ab0d0" opacity=".7"/>' + at(4, -66, .8, fish('#e8823a')) + '<circle cx="-12" cy="-90" r="2" fill="#fff" opacity=".7"/><circle cx="-8" cy="-100" r="1.4" fill="#fff" opacity=".7"/>'
    c.add('<path d="M150 0 V130" stroke="#3a3a3a" stroke-width="2"/>', f'<g transform="translate(150 260) rotate(180) scale(1.6)">{bulb(c, inner)}</g>')
    c.add(at(220, 380, 1.2, cat('#2a2a2a')))
    return c.svg('#8a6a5a', .6)

@carta
def tren_cielo():
    c = Card()
    c.add(sky(c, ['#0a0e2a', '#1e2050', '#3a2a5a']), stars(94, 60, 10, 380, big=True))
    c.add('<path d="M-20 300 Q150 220 320 120" stroke="#d8c8e8" stroke-width="2" fill="none" opacity=".5" stroke-dasharray="6 4"/>')
    c.add(at(100, 268, 1.1, train(), -24))
    c.add(moon(230, 80, 26), city(450, '#0e0e20', 95, h=(20, 60)))
    return c.svg('#d8c8e8', .5)

@carta
def sombrero_escalera():
    c = Card()
    c.add(sky(c, ['#2a1a3a', '#5a2a4a']), stars(96, 30, 10, 300))
    c.add(at(150, 330, 1.4, hat()), stairs(130, 240, 10, 8, -18, '#f3ead8', 18, 4))
    c.add(at(200, 80, 1, figure('#f3ead8', 'up')), glow(150, 250, 50, '#ffd27a', .25))
    c.add(ground(400, '#1a1020'))
    return c.svg('#f3ead8', .6)

@carta
def arbol_farolillos():
    c = Card()
    c.add(sky(c, ['#141e3a', '#2a3050']))
    c.add(hills([(380, '#141a24', 10, 97)]))
    c.add(at(150, 400, 1.2, bare_tree('#0e0e14')))
    for x, y in BARE_TIPS:
        c.add(f'<path d="M{150 + x*1.2:.0f} {400 + y*1.2:.0f} v12" stroke="#0e0e14" stroke-width=".8"/>', at(round(150 + x * 1.2), round(400 + y * 1.2 + 46), .8, paper_lantern('#f2a65a')))
    return c.svg('#f2a65a', .6)

@carta
def sillas_mar():
    c = Card()
    c.add(sky(c, ['#f8c890', '#f09a7a', '#b86a8a'], [0, .6, 1]), sun(150, 280, 50, '#fff1c8', False))
    c.add(sea(c, 280, ['#9a5a7a', '#3a2a4a'], '#ffd8a0', .6, 10))
    c.add('<path d="M0 360 Q150 340 300 360 V450 H0Z" fill="#3a2430"/>')
    c.add(at(110, 380, 1, chair('#1a1018'), 0, True), at(190, 380, 1, chair('#1a1018')))
    return c.svg('#fff1c8', .7)

@carta
def huellas_nieve():
    c = Card()
    c.add(sky(c, ['#c8d4e0', '#e8eef4']))
    c.add(hills([(250, '#d8e0e8', 10, 98), (300, '#e8eef4', 8, 99)]), ground(300, '#f4f6f8'))
    c.add(footprints(160, 440, 13, '#7a8aa0', -3, -13, .92), at(126, 270, .9, '<ellipse cx="0" cy="0" rx="14" ry="4" fill="#b5475a"/><path d="M-9 0 Q-8 -12 0 -12 Q8 -12 9 0Z" fill="#b5475a"/>'))
    c.add(birds(100, 6, 120, 200, 200, 280, '#4a5a6a'))
    return c.svg('#4a5a6a', .5)

@carta
def caja_galaxia():
    c = Card()
    c.add(room(c, ['#2a1e30', '#3a2a40'], '#1e141e', 360))
    gx = c.rgrad(['#f0d0ff', '#8a4ad0', '#2a1a4a00'], r=.5)
    c.add(f'<ellipse cx="150" cy="190" rx="110" ry="130" fill="{gx}" opacity=".7"/>', stars(101, 50, 60, 300, '#fff', x0=60, x1=240))
    c.add(at(110, 150, .6, planet(c, ('#7ab8e8', '#4a6ab0'), '#f0e0ff', 20)), at(190, 110, .5, star5('#fff4d6', 10)))
    c.add(at(150, 380, 1.4, gift_box()))
    return c.svg('#e2b04a', .6)

@carta
def dia_noche():
    c = Card()
    c.add(sky(c, ['#9ad0e8', '#e0f0e0']), f'<path d="M150 0 H300 V450 H150Z" fill="{c.grad(["#0e1430", "#2a3060"])}"/>')
    c.add(sun(80, 100, 26, '#fff4c0'), stars(102, 25, 10, 300, x0=160, x1=290), crescent(c, 230, 100, 22))
    c.add('<path d="M0 340 Q75 310 150 330 V450 H0Z" fill="#8ac06a"/><path d="M150 330 Q225 310 300 340 V450 H150Z" fill="#1e2a40"/>')
    c.add(at(150, 330, 1, round_tree('#5a4030', ['#5a9a4a', '#8ac06a'], 34)))
    c.add(f'<path d="M150 230 A34 34 0 0 1 150 298 L150 230Z" fill="#1e3a3a"/>')
    return c.svg('#f3ead8', .7)

@carta
def escalera_nube_sentado():
    c = Card()
    c.add(sky(c, ['#f8d8a8', '#f8f0d8']))
    c.add(hills([(380, '#a8c890', 10, 103), (420, '#88a870', 8, 104)]))
    c.add(f'<g transform="translate(140 400) rotate(-10)">{ladder("#7a5230", 260, 20, 16)}</g>')
    c.add(at(110, 140, 1.8, cloud('#fff', 1.1)), at(120, 128, 1, figure('#3a3a5a', 'sit')))
    return c.svg('#fff', .8)

@carta
def puerta_arbol_luz():
    c = Card()
    c.add(sky(c, ['#e8d8b8', '#c8b088']))
    c.add(ground(360, '#6a8a4a'), '<path d="M60 360 Q80 200 50 0 L250 0 Q220 200 240 360Z" fill="#5a4030"/>')
    c.add('<path d="M50 360 Q20 370 0 380 L300 380 Q270 370 250 360Z" fill="#4a3428"/>')
    c.add('<path d="M135 360 v-28 q15 -20 30 0 v28z" fill="#ffd27a"/>', glow(150, 350, 30, '#ffd27a', .5), at(150, 362, .3, figure('#2a1a10')))
    c.add('<path d="M100 120 q20 30 10 60 M190 80 q-20 40 -5 80" stroke="#3a2820" stroke-width="3" fill="none"/>')
    return c.svg('#5a4030', .6)

@carta
def tetera_nube():
    c = Card()
    c.add(sky(c, ['#c8e0e8', '#f0f0e8']))
    c.add(ground(380, '#8a6a5a'), '<rect x="40" y="360" width="220" height="20" fill="#6a4a3a"/>')
    c.add('<path d="M110 360 Q90 300 120 270 L180 270 Q210 300 190 360Z" fill="#5a8a9a"/><path d="M190 300 Q230 290 240 250" stroke="#5a8a9a" stroke-width="10" fill="none"/><path d="M110 300 Q80 300 84 330 Q88 350 110 345" stroke="#5a8a9a" stroke-width="7" fill="none"/><rect x="120" y="262" width="60" height="10" rx="4" fill="#4a7a8a"/><circle cx="150" cy="256" r="6" fill="#4a7a8a"/>')
    c.add(at(250, 220, 1, cloud('#fff', .8)), at(220, 150, 1.3, cloud('#fff', 1)), at(130, 90, 1.6, cloud('#fff', 1.2)))
    c.add(rain(105, 90, 170, 100, 160, '#7a9ac0', 8, -3))
    return c.svg('#5a8a9a', .6)

@carta
def mapa_tesoro_isla():
    c = Card()
    c.add(sky(c, ['#e8d8b0', '#d8c090']))
    c.add('<path d="M70 120 Q120 80 190 110 Q250 140 230 220 Q240 300 180 330 Q110 360 80 300 Q40 240 70 120Z" fill="#8ab070" stroke="#6a5030" stroke-width="2" stroke-dasharray="5 4"/>')
    c.add('<path d="M90 300 Q120 260 110 220 Q100 180 140 160 Q170 150 170 200" stroke="#8a3a2a" stroke-width="2.4" stroke-dasharray="6 5" fill="none"/>')
    c.add('<path d="M162 192 l16 16 M178 192 l-16 16" stroke="#8a3a2a" stroke-width="4" stroke-linecap="round"/>')
    c.add(at(200, 250, .5, mountains(0, '#6a8a5a', [(-30, 30), (0, 50), (30, 30)])) if False else '')
    c.add(at(130, 260, .7, pine('#4a6a3a', 40)), at(200, 270, .7, pine('#4a6a3a', 40)), at(110, 150, .6, pine('#4a6a3a', 40)))
    c.add(at(240, 380, 1, '<circle r="30" fill="none" stroke="#6a5030" stroke-width="2"/><path d="M0 -26 L6 0 L0 26 L-6 0Z" fill="#8a3a2a"/><path d="M-26 0 L0 6 L26 0 L0 -6Z" fill="#6a5030"/>'))
    c.add(at(60, 400, 1, '<path d="M-14 0 q-6 -10 0 -20 q6 -10 0 -20" stroke="#3a6a8a" stroke-width="2" fill="none"/>'))
    return c.svg('#6a5030', .7)

@carta
def nino_estrella_pesca():
    c = Card()
    c.add(sky(c, ['#0a1430', '#1e2a50', '#3a3a6a']), stars(106, 40, 10, 300))
    c.add(crescent(c, 120, 110, 60))
    c.add('<path d="M102 70 Q200 30 230 120" stroke="#d8c3a5" stroke-width="1.6" fill="none"/><path d="M230 120 V200" stroke="#d8c3a5" stroke-width="1"/>', at(230, 210, 1.6, star5('#fff4d6', 8)))
    c.add(at(90, 82, 1, figure('#d8c3a5', 'sit')))
    c.add(city(450, '#0e1022', 107, h=(30, 90)))
    return c.svg('#d8c3a5', .5)

@carta
def piano_mar():
    c = Card()
    c.add(sky(c, ['#d8c8e8', '#f0d8d8']))
    c.add(sea(c, 280, ['#7a8ab8', '#3a4a7a'], '#fff', .5, 11))
    c.add('<rect x="60" y="280" width="180" height="12" fill="#1a1a1e"/>')
    for k in range(10):
        c.add(f'<rect x="{62 + k*18}" y="292" width="16" height="40" fill="#f6f3ec"/>')
        if k % 7 not in (2, 6):
            c.add(f'<rect x="{74 + k*18}" y="292" width="9" height="24" fill="#1a1a1e"/>' if k < 9 else '')
    c.add(f'<rect x="60" y="330" width="180" height="20" fill="#1a1a1e" opacity=".3"/>')
    for k, (x, y) in enumerate([(100, 220), (150, 180), (200, 230), (170, 120)]):
        c.add(at(x, y, 1, f'<ellipse cx="0" cy="0" rx="6" ry="4.5" fill="#3a3a5a" transform="rotate(-20)"/><path d="M5 -2 V-24" stroke="#3a3a5a" stroke-width="2"/>'))
    return c.svg('#3a3a5a', .5)

@carta
def bosque_ojos():
    c = Card()
    c.add(sky(c, ['#0a100e', '#141e1a']))
    c.add(forest(450, '#060a08', 108, 16, (250, 420)))
    r = random.Random(109)
    for _ in range(9):
        x, y = r.uniform(30, 270), r.uniform(150, 400)
        col = r.choice(['#f2d45a', '#a8f05a', '#f2a65a'])
        c.add(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="3" ry="2" fill="{col}"/><ellipse cx="{x+9:.0f}" cy="{y:.0f}" rx="3" ry="2" fill="{col}"/>')
    c.add(at(150, 440, 1.2, paper_lantern('#f2c14e')), at(132, 440, 1, figure('#c8b8a0')) if False else '')
    c.add(at(150, 445, 1.2, figure('#e8dcc0', 'right')), at(166, 418, .6, paper_lantern('#f2c14e')))
    return c.svg('#f2d45a', .4)

@carta
def ballena_ciudad_noche():
    c = Card()
    c.add(sky(c, ['#0a1030', '#1e2a5a', '#3a3a70']), stars(110, 40, 10, 300))
    c.add(city(450, '#101430', 111, h=(80, 200)))
    c.add(at(140, 140, .8, whale(c, ('#2a3a6a', '#1a2448'), '#8a9ac0'), 10), glow(140, 140, 80, '#8ab0ff', .15))
    return c.svg('#d8c3a5', .5)

@carta
def raices_cielo():
    c = Card()
    c.add(sky(c, ['#f0e0c8', '#d8b890']))
    c.add(f'<rect width="300" height="160" fill="{c.grad(["#5a3a2a", "#8a6a4a"])}"/><path d="M0 160 Q150 175 300 160 V170 H0Z" fill="#4a7a3a"/>')
    c.add(f'<g transform="translate(150 166) scale(1 -1)">{round_tree("#5a4030", ["#5a8a4a", "#8ab06a"], 40)}</g>')
    c.add('<path d="M150 160 Q140 120 110 90 M150 160 Q160 110 190 80 M150 160 Q150 100 150 60 M130 120 Q110 110 90 120 M170 110 Q190 100 210 110" stroke="#3a2a1a" stroke-width="3" fill="none"/>')
    c.add(at(150, 166, 1, figure('#3a2a1a'), 180))
    c.add(birds(112, 4, 40, 260, 340, 420, '#5a3a2a'))
    return c.svg('#5a3a2a', .6)

@carta
def mano_luz_lago():
    """Una barca con un farol en un lago quieto, con su reflejo como un camino."""
    c = Card()
    c.add(sky(c, ['#1a2a3a', '#3a4a5a', '#5a6a7a']))
    c.add(mountains(260, '#2a3a4a', [(40, 60), (120, 100), (220, 70), (290, 90)]))
    c.add(f'<rect y="260" width="300" height="190" fill="{c.grad(["#3a4a5a", "#0e1620"])}"/>')
    c.add('<path d="M130 330 L170 330 L175 400 L125 400Z" fill="#ffd27a" opacity=".2" filter="url(#blur4)"/>')
    c.add('<path d="M110 320 Q150 334 190 320 L182 332 Q150 340 118 332Z" fill="#2a1a14"/>', at(140, 320, 1, figure('#141014', 'right')))
    c.add(at(160, 300, .8, paper_lantern('#f2c14e')), '<path d="M151 300 L154 308" stroke="#141014"/>')
    return c.svg('#ffd27a', .5)

@carta
def nube_llueve_flores():
    c = Card()
    c.add(sky(c, ['#e0ecf0', '#f8f0e0']))
    c.add(ground(380, '#8ab06a'), at(150, 120, 1.8, cloud('#a8b8c8', 1.1)))
    r = random.Random(113)
    for _ in range(30):
        x, y = r.uniform(80, 220), r.uniform(150, 375)
        col = r.choice(['#e86a8a', '#f2c14e', '#f0f0f0', '#b88ae8'])
        c.add(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(2, 4):.1f}" fill="{col}"/>')
    for x in range(85, 225, 14):
        c.add(at(x, 384, .5, flower(r.choice(['#e86a8a', '#f2c14e', '#b88ae8']), '#f6e7c1', '#4a7a3a', r.uniform(20, 40), 10)))
    c.add(at(250, 395, 1, figure('#3a3a4a', 'up')))
    return c.svg('#4a7a3a', .5)

@carta
def mascota_sombra():
    """Un niño con su sombra en la pared, que es la de un dragón... (sombra de un gran pájaro)."""
    c = Card()
    c.add(room(c, ['#e8d8c0', '#d8c0a0'], '#8a6a5a', 370))
    c.add(glow(60, 360, 50, '#ffd27a', .5), at(60, 372, 1, candle(h=30)))
    c.add(f'<g transform="translate(220 250) scale(3)" opacity=".35">{flying_bird("#3a2a2a")}</g>')
    c.add(at(130, 372, 1.6, figure('#3a2a2a', 'up')))
    return c.svg('#8a6a5a', .5)

@carta
def acuario_casa():
    c = Card()
    c.add(f'<rect width="300" height="450" fill="{c.grad(["#4ab0c8", "#1a5a7a", "#0a2a3a"])}"/>')
    c.add('<path d="M100 0 L130 450 M200 0 L170 450" stroke="#fff" stroke-width="30" opacity=".05"/>')
    c.add(ground(400, '#d8c8a0'), at(150, 400, 1.6, house('#efe3cc', '#7a3a3a', '#ffd27a')))
    for x, y, s, col, fl in [(70, 150, 1.2, '#f2b04a', False), (220, 110, 1, '#e86a5a', True), (230, 260, 1.4, '#f2d45a', True), (60, 300, .8, '#e8823a', False)]:
        c.add(at(x, y, s, fish(col), 0, fl))
    r = random.Random(114)
    c.add(''.join(f'<circle cx="{170 + r.uniform(-6, 6):.0f}" cy="{300 - k*22}" r="{2 + k*.6:.1f}" fill="none" stroke="#fff" opacity=".6"/>' for k in range(6)))
    c.add(at(40, 400, 1, '<path d="M0 0 q-10 -30 4 -60 q10 -20 0 -40" stroke="#3a8a5a" stroke-width="5" fill="none"/><path d="M10 0 q10 -30 -2 -60" stroke="#3a8a5a" stroke-width="4" fill="none"/>'))
    return c.svg('#d8c8a0', .5)

@carta
def gigante_dormido():
    c = Card()
    c.add(sky(c, ['#c8d8b8', '#e8e8c8']))
    c.add('<path d="M-10 380 Q20 300 70 310 Q90 270 120 290 Q150 250 200 280 Q240 260 260 300 Q300 300 310 380Z" fill="#6a8a5a"/>')
    c.add('<path d="M60 310 Q70 296 82 300 Q86 306 78 312" fill="#5a7a4a"/>', '<path d="M70 304 q4 3 8 0" stroke="#2a3a2a" stroke-width="1.5" fill="none"/>')
    c.add(hills([(400, '#7a9a6a', 8, 115)]), at(200, 280, .5, house('#efe3cc', '#7a3a3a')), at(150, 262, .6, round_tree('#5a4030', ['#4a7a4a', '#7aa85a'], 14)))
    c.add('<text x="96" y="270" font-family="serif" font-size="16" fill="#4a5a4a" opacity=".6">z</text><text x="108" y="254" font-family="serif" font-size="20" fill="#4a5a4a" opacity=".5">z</text>')
    return c.svg('#4a5a4a', .5)

@carta
def mariposa_reloj():
    c = Card()
    c.add(sky(c, ['#e8d0e0', '#c8a8c8']))
    c.add(at(150, 210, 2, clock('#f6ecd6', '#8a6a8a', '#3a2a3a', 30, 11, 55)))
    c.add(at(150, 210, 1.6, '<path d="M0 0 Q-24 -30 -30 -8 Q-26 6 0 2 Q-20 14 -14 26 Q-4 26 0 4 Q4 26 14 26 Q20 14 0 2 Q26 6 30 -8 Q24 -30 0 0Z" fill="#e8823a" opacity=".9"/><path d="M0 -6 V8" stroke="#3a2a3a" stroke-width="2"/>'))
    c.add(hills([(380, '#9a7a9a', 10, 116), (420, '#7a5a7a', 6, 117)]))
    return c.svg('#3a2a3a', .5)

@carta
def escalera_al_reves():
    c = Card()
    c.add(sky(c, ['#d8e0e8', '#b8c0d0']))
    c.add('<rect x="0" y="0" width="300" height="80" fill="#8a8a9a"/><rect x="0" y="370" width="300" height="80" fill="#8a8a9a"/>')
    c.add(stairs(40, 360, 12, 18, -24, '#5a5a6a', 20, 6, False), stairs(60, 90, 10, 18, 22, '#5a5a6a', 20, 6, False))
    c.add(at(130, 266, 1, figure('#2a2a3a')), at(150, 157, 1, figure('#2a2a3a'), 180))
    return c.svg('#2a2a3a', .5)

@carta
def semilla_planeta():
    c = Card()
    c.add(sky(c, ['#060a1e', '#141a3a']), stars(118, 60, 10, 440, big=True))
    c.add(f'<circle cx="150" cy="330" r="80" fill="{c.grad(["#6a8ab0", "#2a3a6a"])}"/><path d="M90 300 Q120 280 150 300 T210 290" stroke="#5a8a5a" stroke-width="16" fill="none" opacity=".6"/>')
    c.add(at(150, 252, 1, flower('#e86a7a', '#f2c14e', '#5a8a4a', 70, 22)), at(130, 252, .8, figure('#f3ead8', 'right')))
    c.add(f'<g transform="translate(150 252) scale(1 .25)"><circle r="12" fill="#3a5a3a"/></g>')
    return c.svg('#d8c3a5', .5)

@carta
def sirena_roca():
    """Faro apagado y una figura sentada esperando con una lámpara."""
    c = Card()
    c.add(sky(c, ['#3a4a5a', '#7a8a9a']), at(220, 90, 1.4, cloud('#5a6a7a')))
    c.add(sea(c, 300, ['#4a5a6a', '#1e2a3a'], '#c8d8e0', .4, 12))
    c.add('<path d="M80 320 Q100 270 150 268 Q200 270 220 320Z" fill="#2a2a30"/>')
    c.add(at(130, 272, 1.2, figure('#1a1a20', 'sit')), at(170, 268, .9, paper_lantern('#f2c14e')))
    c.add(at(240, 300, .6, lighthouse('#9a9aa0', '#5a5a60', '#2a2a30', '#5a5a60')))
    return c.svg('#c8d8e0', .5)

@carta
def bicicleta_luna():
    c = Card()
    c.add(sky(c, ['#0e1430', '#2a3060']), stars(119, 40, 10, 300))
    c.add(moon(160, 200, 90))
    c.add(at(160, 200, 1, '<circle cx="-24" cy="0" r="14" fill="none" stroke="#1a1426" stroke-width="2.5"/><circle cx="24" cy="0" r="14" fill="none" stroke="#1a1426" stroke-width="2.5"/><path d="M-24 0 L-6 -18 L18 -18 L24 0 M-6 -18 L0 0 L18 -18 M-8 -22 h6 M18 -18 l-2 -8 h6" stroke="#1a1426" stroke-width="2.5" fill="none"/>'))
    c.add(at(158, 182, 1, figure('#1a1426', 'right')))
    c.add(forest(450, '#0a0e1e', 120, 16, (60, 140)))
    return c.svg('#f6e7c1', .5)

@carta
def maleta_mundo():
    c = Card()
    c.add(room(c, ['#c8b8a0', '#a89880'], '#6a5040', 360))
    c.add('<rect x="70" y="270" width="160" height="100" rx="8" fill="#8a4a2a"/><rect x="70" y="270" width="160" height="100" rx="8" fill="none" stroke="#5a3018" stroke-width="3"/><path d="M130 270 v-14 h40 v14" stroke="#5a3018" stroke-width="5" fill="none"/>')
    c.add(f'<path d="M74 270 L80 170 L220 170 L226 270Z" fill="#5a3018"/><path d="M84 262 L88 180 L212 180 L216 262Z" fill="{c.grad(["#8ad0e8", "#e0f0e0"])}"/>')
    c.add(f'<path d="M88 240 Q130 220 150 236 T212 230 V262 H84Z" fill="#7ab06a"/><path d="M84 250 H216 V262 H84Z" fill="#3a8ab0"/>', at(180, 236, .4, house('#f3ead8', '#b5475a')), at(120, 200, .4, flatcloud('#fff', 30)))
    c.add(at(110, 240, .3, pine('#3a6a3a', 60)))
    return c.svg('#5a3018', .6)

assert len(S) >= 84, len(S)
