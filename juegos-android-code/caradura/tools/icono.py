"""Dibuja los iconos con el retrato de Dirección. Uso: python3 tools/icono.py [png de 512] (desde la carpeta raíz)"""
import os, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = R + '/app/assets/web'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def shot(px, out, fg, s):
        os.makedirs(os.path.dirname(out), exist_ok=True); c = b.new_context(viewport={'width': 432, 'height': 432}, device_scale_factor=px/432); q = c.new_page()
        q.set_content('<style>body{margin:0;background:transparent}#i{width:432px;height:432px;overflow:hidden;position:relative;%s}svg{position:absolute;left:%fpx;bottom:%dpx;width:%dpx!important;overflow:visible}</style><div id="i"></div>' % ('' if fg else 'background:#C6F24E;border-radius:90px', (432-s)/2, 0 if not fg else 40, s))
        q.add_script_tag(path=W + '/arte.js'); q.evaluate("document.getElementById('i').innerHTML=CARA('direccion').replace('M18 150','M18 200V150').replace('38 62 38z','38 62 38v50z')"); q.screenshot(path=out, omit_background=True); c.close()
    for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        shot(108*k, f'{R}/app/res/mipmap-{d}/ic_fg.png', True, 300); shot(48*k, f'{R}/app/res/mipmap-{d}/ic.png', False, 410)
    shot(192, W + '/img/icon.png', False, 410)
    if len(sys.argv) > 1: shot(512, sys.argv[1], False, 410)
