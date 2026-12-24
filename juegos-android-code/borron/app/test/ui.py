"""Partida real tocando los botones. Uso: ui.py net|local carpeta_capturas (desde app/, con las clases en build/t)"""
import subprocess, sys, os, random
from playwright.sync_api import sync_playwright
mode, shots = sys.argv[1:3]; port = {'net': 8791, 'local': 8792}[mode]; os.makedirs(shots, exist_ok=True); random.seed(4)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
def serve(m):
    s = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.borron.Run', m, str(port)], stdout=subprocess.PIPE, text=True, env=env); print(s.stdout.readline().strip()); return s
srv = serve(mode); U = f'http://127.0.0.1:{port}/'; errs = []; done = set()
def shot(pg, n):
    if n in done: return
    done.add(n); pg.wait_for_timeout(600); pg.screenshot(path=f'{shots}/{n}.png')
    o = pg.evaluate("Array.from(document.querySelectorAll('.c .w')).filter(w=>w.scrollWidth>w.parentNode.clientWidth+1||w.getBoundingClientRect().width>w.parentNode.clientWidth).map(w=>w.textContent)")
    if o: errs.append(('desborda', n, o))
    if pg.evaluate('document.documentElement.scrollWidth>innerWidth'): errs.append(('ancho', n))
def page(b, h=740, w=360):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); return pg
KEYS = "S.board.map((c,i)=>c.open?-1:c.k)"
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    if mode == 'net':
        NM = ['Marta', 'Iván', 'Noelia', 'Yeray', 'Lucía', 'Tablet']; pages = []
        for i, n in enumerate(NM):
            pg = page(b, [740, 640][i % 2]) if i < 5 else page(b, 1000, 720)
            if i == 0: pg.goto(U + '#k=KEY&n=Marta')
            else:
                pg.goto(U)
                if i == 1: shot(pg, '01_entrar')
                pg.fill('#nm', n); pg.click('text=Entrar en la sala')
            pg.wait_for_selector('.qr'); pages.append(pg)
        H, tab = pages[0], pages[5]
        tab.click('text=Usar este móvil como tablero'); H.wait_for_selector('.mesa')
        pages[3].click('text=Añadir palabras'); pages[3].fill('#wt', 'Teide\nAbuela Carmen, Karaoke'); pages[3].click('[data-act=wadd]'); H.wait_for_selector('.own')
        H.click('[data-act=limit][data-n="120"]'); shot(H, '02_sala'); shot(pages[1], '03_sala_invitado')
        H.click('text=Noelia'); shot(H, '04_persona'); H.click('text=Cerrar')
        H.click('text=Empezar la partida')
        for g in range(2):
            end = False
            while not end:
                for x in pages: x.wait_for_function("S.phase!='lobby'")
                H.wait_for_timeout(250)
                if H.evaluate('S.phase') == 'over': break
                t = H.evaluate('S.team'); gv = [x for x in pages if x.evaluate('givesNow()')][0]
                shot(gv, '05_clave'); shot([x for x in pages if x is not gv and x is not tab][0], '06_espera')
                k = gv.evaluate(KEYS); mine = [i for i, v in enumerate(k) if v == t]; n = min(len(mine), random.choice([1, 2, 3]))
                gv.fill('#cw', random.choice(['Navegar', 'Granja', 'Invierno', ''])); gv.click(f'[data-act=num][data-n="{n}"]')
                pages[4].evaluate('0'); shot(gv, '07_pista'); gv.click('[data-act=clue]')
                gs = [x for x in pages if x is not gv and x.evaluate(f'S.me.team==={t}||S.me.team===-1')]
                for j in range(n):
                    w = gs[j % len(gs)]; w.wait_for_function("myTurn()"); turn = w.evaluate('S.turn')
                    i = mine[j] if random.random() < .8 or (g == 0 and len(mine) > 3) else k.index(3 if g else 2) if (3 if g else 2) in k else mine[j]
                    for y in gs[:2]: y.click(f'[data-i="{i if y is w else mine[-1]}"]') if y is w or y.evaluate(f'!S.board[{mine[-1]}].open') else None
                    if w not in gs[:2]: w.click(f'[data-i="{i}"]')
                    w.wait_for_function(f'picked()==={i}'); shot(w, f'08_marcada_{"mesa" if w is tab else "movil"}')
                    w.click('[data-act=open]'); w.wait_for_function(f'S.board[{i}].open')
                    if k[i] == 3: [(w.wait_for_timeout(ms), w.screenshot(path=f'{shots}/12_tinta{q}.png')) for q, ms in enumerate([350, 250, 900, 900])]; w.wait_for_timeout(1500); shot(w, '13_fin_borron')
                    elif j == 0: shot(w, '09_acierto')
                    if w.evaluate('S.phase') == 'over':
                        if k[i] != 3: w.wait_for_timeout(700); w.screenshot(path=f'{shots}/14_victoria.png')
                        end = True; break
                    if w.evaluate('S.turn') != turn: break
                else:
                    gs[0].wait_for_timeout(150)
                    if gs[0].evaluate(f"S.phase==='guess'&&S.team==={t}"): shot(gs[0], '10_avanzada'); gs[0].click('[data-act=pass]'); gs[0].wait_for_function(f'S.team!=={t}')
            H.wait_for_timeout(1700); print('gana', H.evaluate('S.winner'), H.evaluate('S.why'), H.evaluate('S.wins')); shot(H, f'11_fin{g}')
            if g == 0: H.click('text=Otra partida'); H.wait_for_function("S.phase==='clue'")
        pages[1].reload(); pages[1].wait_for_function("S&&S.phase==='over'")   # vuelve a su sitio al recargar
        H.click('text=Cambiar equipos'); H.wait_for_selector('.qr'); H.click('text=Hacer equipos al azar')
    else:
        hm = page(b); hm.add_init_script("window.App={guardada:()=>true,buscar(){setTimeout(()=>found([{host:'Marta',players:3,open:true,url:'http://192.168.1.20:8767'}]),50)}}"); hm.goto(U + 'home.html'); shot(hm, '00_inicio')
        pg = page(b, 640); pg.goto(U + '#k=KEY&l=1'); pg.wait_for_selector('.teams'); shot(pg, '01_sala')
        pg.click('text=20, más rápida'); pg.wait_for_function('S.cfg.size===20'); pg.click('text=Empezar la partida'); n = 0
        while True:
            pg.wait_for_function("S.v>0&&S.phase!=='lobby'"); pg.wait_for_timeout(200)
            if pg.evaluate('S.phase') == 'over': break
            t = pg.evaluate('S.team'); shot(pg, '02_pasar')
            assert pg.evaluate("S.board.every(c=>c.open||c.k===undefined)&&!document.querySelector('.key')")
            pg.click('[data-act=look]'); pg.wait_for_function('S.peek'); shot(pg, '03_clave'); k = pg.evaluate(KEYS)
            mine = [i for i, v in enumerate(k) if v == t]; pg.fill('#cw', 'Pista'); pg.click('[data-act=num][data-n="2"]'); pg.click('[data-act=clue]')
            pg.wait_for_function("S.phase==='guess'&&S.v>0"); assert pg.evaluate("S.board.every(c=>c.open||c.k===undefined)")
            pg.click(f'[data-i="{mine[0]}"]'); shot(pg, '04_elegir'); pg.click('[data-act=open]'); pg.wait_for_function(f'S.board[{mine[0]}].open')
            if pg.evaluate("S.phase==='guess'"): shot(pg, '05_acierto'); pg.click('[data-act=pass]'); pg.wait_for_function("S.phase==='clue'")
            n += 1
            if n == 3:   # se cierra la aplicación y se reanuda
                pg.wait_for_timeout(700); srv.kill(); srv.wait(); srv = serve('resume'); pg.wait_for_timeout(1800)
        pg.wait_for_timeout(300); shot(pg, '06_fin'); print('turnos', n, pg.evaluate('S.why')); pg.click('text=Otra partida'); pg.wait_for_function("S.phase==='clue'"); print(pg.evaluate('S.wins'))
        pg.click('[data-act=menu]'); shot(pg, '07_menu')
    b.close()
finally: srv.kill()
print('errores', errs)
