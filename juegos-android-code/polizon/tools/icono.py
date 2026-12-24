"""Dibuja los iconos con la caja y los ojos del polizón. Uso: python3 tools/icono.py (desde la carpeta raíz)"""
import os
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = R + '/app/assets/web'
CAJA = '<g><rect x="2" y="2" width="96" height="96" rx="5" fill="#B8713F"/><path d="M7 7h86v86H7z" fill="none" stroke="#7A4526" stroke-width="9"/><path d="M16 68h68M16 81h68" stroke="#7A4526" stroke-width="4"/><path d="M16 21h68v34H16z" fill="#04101A"/><circle cx="35" cy="38" r="11.5" fill="#fff"/><circle cx="65" cy="38" r="11.5" fill="#fff"/><circle cx="39" cy="38" r="5.5" fill="#0C2438"/><circle cx="69" cy="38" r="5.5" fill="#0C2438"/></g>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def shot(px, out, fg, s):
        os.makedirs(os.path.dirname(out), exist_ok=True); c = b.new_context(viewport={'width': 432, 'height': 432}, device_scale_factor=px/432); q = c.new_page(); o = (432-s)/2
        q.set_content('<style>body{margin:0;background:transparent}svg{display:block}</style><svg width="432" height="432">%s<svg x="%f" y="%f" width="%f" height="%f" viewBox="0 0 100 100">%s</svg></svg>' % ('' if fg else '<rect width="432" height="432" rx="90" fill="#0B7A8C"/>', o, o, s, s, CAJA))
        q.screenshot(path=out, omit_background=True); c.close()
    for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        shot(108*k, f'{R}/app/res/mipmap-{d}/ic_fg.png', True, 205); shot(48*k, f'{R}/app/res/mipmap-{d}/ic.png', False, 270)
    shot(192, W + '/img/icon.png', False, 270); shot(512, '/mnt/project-files/logos/Polizon-icono.png', False, 270)
