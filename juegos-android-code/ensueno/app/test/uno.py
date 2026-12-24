"""Un solo móvil con 3 jugadores (cada uno pone dos cartas)."""
import subprocess, sys, os, random
from playwright.sync_api import sync_playwright
shots = sys.argv[1]; os.makedirs(shots, exist_ok=True); random.seed(3)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
srv = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.ensueno.Run', 'local'], stdout=subprocess.PIPE, text=True, env=env); print(srv.stdout.readline().strip())
errs = []; n = [0]
def shot(pg, name):
    n[0] += 1; pg.wait_for_timeout(400); pg.screenshot(path=f'{shots}/{n[0]:02d}_{name}.png')
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_context(viewport={'width': 360, 'height': 700}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'icon' not in m.text and errs.append(m.text))
    pg.goto('http://127.0.0.1:8766/#k=KEY&l=1')
    for nm in ['Ana', 'Bea', 'Carlos']:
        pg.wait_for_selector('#an'); pg.fill('#an', nm); pg.click('text=Añadir'); pg.wait_for_timeout(250)
    shot(pg, 'sala'); pg.click('text=Empezar la partida')
    for r in range(4):
        pg.wait_for_function('S && S.phase=="clue"')
        if r == 0: shot(pg, 'pasar')
        pg.click('.pass .btn'); pg.wait_for_function('S.me.id===seat')
        if r == 0: shot(pg, 'mano_narrador')
        pg.click('.grid .card >> nth=0'); pg.fill('#cl', 'Un viaje'); pg.click('text=Narrar con esta carta')
        while pg.evaluate('S.phase') != 'vote':
            pg.wait_for_function('!seat && S.v>0'); pg.wait_for_timeout(150)
            if pg.evaluate('S.phase') != 'play': break
            if r == 0: shot(pg, 'pasar_poner')
            pg.click('.pass .btn'); pg.wait_for_function('S.me.id===seat')
            pg.click('.grid .card >> nth=0'); pg.click('text=Elegir esta carta')
            pg.click('.grid .card >> nth=2'); pg.click('text=Elegir esta carta')
            if r == 0: shot(pg, 'dos_elegidas')
            pg.click('text=Poner estas dos cartas'); pg.wait_for_timeout(300)
        pg.wait_for_function('S.phase=="vote" && !seat')
        if r == 0: shot(pg, 'mesa_votar')
        while pg.evaluate('S.phase') == 'vote':
            pg.wait_for_function('!seat && S.v>0'); pg.wait_for_timeout(150)
            if pg.evaluate('S.phase') != 'vote': break
            pg.click('.pass .btn'); pg.wait_for_function('S.me.id===seat')
            mine = pg.evaluate('S.table.map(function(t){return t.owner===S.me.id})')
            pg.click('.grid .card >> nth=%d' % random.choice([i for i, m in enumerate(mine) if not m]))
            pg.click('text=Votar esta carta'); pg.wait_for_timeout(300)
        pg.wait_for_function('S.phase=="reveal"')
        if r == 0: shot(pg, 'resultado')
        pg.click('text=Siguiente ronda')
    print('ronda', pg.evaluate('S.round'), [x['score'] for x in pg.evaluate('S.players')])
    b.close()
finally: srv.kill()
print('errores', errs)
