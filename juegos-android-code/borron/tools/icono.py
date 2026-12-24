"""Dibuja los iconos con la misma mancha del juego. Uso: python3 tools/icono.py (desde la carpeta raíz)"""
import os
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = R + '/app/assets/web'
CSS = '<style>@font-face{font-family:Bagel;src:url(file://%s/font/bagel.woff2)}body{margin:0;background:transparent}#i{position:relative;width:432px;height:432px;overflow:hidden}#i>*{position:absolute}svg{overflow:visible}b{font:400 200px/432px Bagel;color:#EEF0EA;left:0;right:0;text-align:center;top:-6px}</style>' % W
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page()
    def shot(px, out, fg, s):
        open('/tmp/icono.html', 'w').write(CSS + '<div id=i style="%s"></div><script>%s;document.getElementById("i").innerHTML=blob(4,"#17181C").replace("<svg","<svg style=\\"left:%dpx;top:%dpx;width:%dpx;height:%dpx\\"")+"<b style=\\"font-size:%dpx\\">B</b>"</script>' % ('' if fg else 'background:#FF6B1A;border-radius:%dpx' % 90, open(W + '/blob.js').read(), (432-s)/2, (432-s)/2, s, s, s*.72))
        c = b.new_context(viewport={'width': 432, 'height': 432}, device_scale_factor=px/432); q = c.new_page(); q.goto('file:///tmp/icono.html'); q.wait_for_timeout(300)
        os.makedirs(os.path.dirname(out), exist_ok=True); q.screenshot(path=out, omit_background=True); c.close()
    for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        shot(108*k, f'{R}/app/res/mipmap-{d}/ic_fg.png', True, 270); shot(48*k, f'{R}/app/res/mipmap-{d}/ic.png', False, 350)
    shot(192, W + '/img/icon.png', False, 350); shot(512, '/mnt/project-files/logos/Borron-icono.png', False, 350)
