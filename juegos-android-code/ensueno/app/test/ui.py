"""Partida real: varios navegadores con tamaño de móvil contra el mismo servidor, tocando los botones."""
import subprocess, sys, os, random
from playwright.sync_api import sync_playwright
N = int(sys.argv[1]); ROUNDS = int(sys.argv[2]); shots = sys.argv[3]; os.makedirs(shots, exist_ok=True); random.seed(N)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
srv = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.ensueno.Run', 'net'], stdout=subprocess.PIPE, text=True, env=env); print(srv.stdout.readline().strip())
U = 'http://127.0.0.1:8766/'; errs = []; done = set()
def shot(pg, n):
    if n in done: return
    done.add(n); pg.wait_for_timeout(500); pg.screenshot(path=f'{shots}/{n}.png')
NM = ['Marta', 'Iván', 'Noelia', 'Yeray', 'Lucía', 'Sergio', 'Pino', 'Dani']
def st(pg): return pg.evaluate('S && S.phase')
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pages = []
    for i in range(N):
        c = b.new_context(viewport={'width': 360, 'height': [740, 640][i % 2]}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and errs.append(m.text + str(m.location)))
        if i == 0: pg.goto(U + '#k=KEY&n=' + NM[0])
        else:
            pg.goto(U)
            if i == 1: shot(pg, '01_entrar')
            pg.fill('#nm', NM[i]); pg.click('text=Entrar en la sala')
        pg.wait_for_selector('.pl'); pages.append(pg)
    H = pages[0]
    # una foto desde el invitado
    pages[1].set_input_files('#pf', 'test/foto.jpg'); pages[1].wait_for_selector('.photos img')
    H.wait_for_selector('.photos img'); H.click('[data-g="15"]'); H.wait_for_timeout(300)
    shot(H, '02_sala'); shot(pages[1], '03_sala_invitado')
    H.click('text=Empezar la partida')
    for r in range(ROUNDS):
        for pg in pages: pg.wait_for_function('S && S.phase=="clue"')
        T = [pg for pg in pages if pg.evaluate('S.st===S.me.id')][0]
        others = [pg for pg in pages if pg is not T]
        if r == 0: shot(T, '04_narrador'); shot(others[0], '05_espera')
        T.click('.grid .card >> nth=%d' % random.randrange(6)); T.wait_for_selector('#cl')
        T.fill('#cl', random.choice(['Volver a casa', 'Silencio', 'Lo que no se ve', '']))
        if r == 0: shot(T, '06_pista')
        T.click('text=Narrar con esta carta')
        for pg in others:
            pg.wait_for_function('S.phase=="play"')
            per = pg.evaluate('S.per')
            if r == 0 and pg is others[0]: shot(pg, '07_poner')
            for k in range(per):
                pg.click('.grid .card >> nth=%d' % k)
                pg.click('text=Poner esta carta' if per == 1 else 'text=Elegir esta carta')
            if per == 2: pg.click('text=Poner estas dos cartas')
        for pg in others:
            pg.wait_for_function('S.phase=="vote"')
            if r == 0 and pg is others[0]: shot(pg, '08_votar')
            n = pg.evaluate('S.table.length'); mine = pg.evaluate('S.table.map(function(t){return t.owner===S.me.id})')
            opts = [i for i in range(n) if not mine[i]]
            pg.click('.grid .card >> nth=%d' % random.choice(opts))
            if r == 0 and pg is others[0]: shot(pg, '09_votar_grande')
            pg.click('text=Votar esta carta')
            if r == 0 and pg is others[0]: shot(pg, '10_votado')
        for pg in pages: pg.wait_for_function('S.phase=="reveal"')
        if r == 0: shot(T, '11_resultado'); shot(others[1], '12_resultado_otro')
        if pages[0].evaluate('S.players.some(function(p){return p.score>=15})') or r == ROUNDS - 1:
            T.click('text=Siguiente ronda')
            if pages[0].evaluate('S.phase') == 'over' or True:
                pass
        else: T.click('text=Siguiente ronda')
        pg = pages[0]; pg.wait_for_timeout(300)
        if pg.evaluate('S.phase') == 'over': break
    print('fase final', pages[0].evaluate('S.phase'), 'ronda', pages[0].evaluate('S.round'), [p['score'] for p in pages[0].evaluate('S.players')])
    H.click('text=Marcador'); shot(H, '13_marcador'); H.click('text=Cerrar')
    H.click('[data-act=menu]'); shot(H, '14_menu')
    if pages[0].evaluate('S.phase') != 'over':
        H.click('text=Terminar la partida ahora'); H.click('text=Sí')
    H.wait_for_function('S.phase=="over"'); shot(H, '15_fin')
    b.close()
finally:
    srv.kill()
print('errores', errs)
