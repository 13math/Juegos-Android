"""Partidas enteras tocando los botones al azar. Uso: ui.py net|dos|grande|local carpeta_capturas (desde app/, con las clases en build/t)"""
import subprocess, sys, os, random, time
from playwright.sync_api import sync_playwright
mode, shots = sys.argv[1:3]; port = {'net': 8791, 'dos': 8794, 'local': 8792, 'grande': 8793}[mode]; os.makedirs(shots, exist_ok=True); random.seed(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
def serve(m):
    s = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.caradura.Run', m, str(port)], stdout=subprocess.PIPE, text=True, env=env); print(s.stdout.readline().strip()); return s
srv = serve('local' if mode == 'local' else 'net'); U = f'http://127.0.0.1:{port}/'; errs = []; done = set()
def shot(pg, n, wait=250):
    if n in done: return
    done.add(n); pg.wait_for_timeout(wait); pg.screenshot(path=f'{shots}/{n}.png')
    if pg.evaluate('document.documentElement.scrollWidth>innerWidth||$("bd")&&$("bd").scrollWidth>$("bd").clientWidth'): errs.append(('ancho', n))
    o = pg.evaluate("Array.from(document.querySelectorAll('.btn,.mv,.seg button,.card b,.card small,.claim div,.ti>div')).filter(w=>w.scrollWidth>w.clientWidth+1||w.scrollHeight>w.clientHeight+3).map(w=>w.className+' '+w.textContent)")
    if o: errs.append(('desborda', n, o))
def page(b, h=640, w=360):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('400', '403', 'REFUSED', 'RESET')) and errs.append(m.text)); return pg
def join(b, names, sizes):
    pages = []
    for i, n in enumerate(names):
        pg = page(b, *sizes[i % len(sizes)])
        if i == 0: pg.goto(U + f'#k=KEY&n={n}')
        else: pg.goto(U); i == 1 and shot(pg, '01_entrar'); pg.fill('#nm', n); pg.click('text=Entrar en la oficina')
        pg.wait_for_selector('.qr'); pages.append(pg)
    return pages
def tap(pg, sel): pg.locator(sel).first.click(timeout=4000)
def flash(pg, first):
    k = pg.evaluate("$('fx').innerHTML?(S.flash.ok?'verdad':'mentira'):''")
    if k:
        if 'duda_' + k not in done: pg.wait_for_timeout(1900); shot(pg, 'duda_' + k)
        if pg.evaluate("!!$('fx').innerHTML"): pg.evaluate("endFlash()")
PIN = {'Marta': '1234', 'Iván': '', 'Noelia': '0907'}
def keys(pg, v):
    for c in v: pg.click(f'.keys [data-w="{c}"]')
def unlock(pg, who, first=False):
    """Escribe el PIN de alguien (o lo crea al repartir). Iván juega sin PIN."""
    v = PIN[who]
    if first and pg.locator('[data-act=nopin]').count():
        shot(pg, 'pin_nuevo'); keys(pg, v); v and shot(pg, 'pin_puesto'); pg.click('[data-act=pinok]' if v else '[data-act=nopin]')
    elif v: pg.wait_for_selector('.keys'); shot(pg, 'pin_pedir'); keys(pg, v)
    pg.wait_for_function('S.hand')
def step(pg, me, local):
    """Hace una jugada desde la pantalla de quien le toca. En local, la única pantalla."""
    ph = pg.evaluate('S.phase'); n = lambda: random.random()
    if ph == 'turn':
        l = pg.locator('.mv:not([disabled])'); k = l.count(); w = [l.nth(i).get_attribute('data-w') for i in range(k)]; shot(pg, 'turno_' + ('10' if k == 1 else '7' if 'chivatazo' in w else 'x'))
        w = 'chivatazo' if 'chivatazo' in w and n() < .5 else 'personal' if 'personal' in w and n() < .4 else random.choice(w); tap(pg, f'.mv[data-w={w}]')
        if w in ('chivatazo', 'personal', 'ventas'): shot(pg, 'a_quien'); q = pg.locator('.ovl [data-act=aim]'); q.nth(random.randrange(q.count())).click()
    elif ph in ('ask', 'shield', 'block'):
        a = pg.evaluate('S.action'); shot(pg, f'{ph}_{a}' + ('' if local or not pg.evaluate('S.mayBlock') else '_blo'))
        bl = pg.locator('[data-act=lblock]' if local else '[data-act=block]'); d = pg.locator('[data-act=ldoubt]' if local else '[data-act=doubt]')
        if d.count() and n() < (.4 if local else .2):
            d.click()
            if local: shot(pg, 'quien_duda'); q = pg.locator('[data-act=ldoubt2]'); q.nth(random.randrange(q.count())).click()
        elif bl.count() and n() < .5:
            bl.nth(random.randrange(bl.count())).click()
            if local and pg.evaluate('ovGame'): shot(pg, 'quien_impide'); pg.locator('[data-act=lblock2]').first.click()
        else: tap(pg, '[data-act=ok]')
    else:
        if local: assert not pg.evaluate('!!S.hand'), 'cartas a la vista'; shot(pg, 'pasar_' + ph); w = pg.evaluate("P(S.phase==='lose'?S.loser:S.cur).name"); tap(pg, '[data-act=look]')
        if local and PIN[w] and n() < .25:
            pg.click('[data-act=forgot]'); shot(pg, 'olvido_' + ph); pg.click('.ovl >> text=Sí'); return
        if local: unlock(pg, w)
        shot(pg, ph + '_1')
        if ph == 'lose': tap(pg, f'[data-act=pick1][data-n="{random.randrange(2)}"]'); shot(pg, 'lose_2'); tap(pg, '[data-act=lose]')
        else:
            pg.wait_for_function('S.drawn'); k = pg.evaluate('S.hand.length')
            for i in random.sample(range(k + 2), k): tap(pg, f'[data-act=pick][data-n="{i}"]')
            shot(pg, 'swap_2'); tap(pg, '[data-act=swap]')
def match(L, local=False):
    end = time.time() + 100
    while time.time() < end:
        for q in L: flash(q, q is L[0])
        s = L[0].evaluate('({p:S.phase,t:S.turn,n:S.players.filter(p=>p.wait).length})')
        if s['p'] == 'over': return
        if local: step(L[0], None, True); L[0].wait_for_function(f"!busy&&S.v>0&&(S.turn!=={s['t']}||S.phase==='over')")
        else:
            c = [q for q in L if q.evaluate("S.phase!=='over'&&S.v>0&&!busy&&myTask()")]
            if not c: L[0].wait_for_timeout(30); continue
            q = random.choice(c); t = q.evaluate('S.turn')
            for z in L:
                if z not in c and z.evaluate("S.me.in&&S.phase!=='over'"): shot(z, 'espera_' + z.evaluate("S.hand?S.phase:'fuera'"))
            try: step(q, None, False)
            except Exception as e:
                if q.evaluate('S.turn') == t and not q.evaluate("$('fx').innerHTML"): raise
                continue
            q.wait_for_function(f"!busy&&(S.turn!=={t}||!myTask())")
    raise SystemExit('la partida no acaba')
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    if mode != 'local':
        names = {'net': ['Marta', 'Iván', 'Noelia', 'Yeray'], 'dos': ['Marta', 'Iván'], 'grande': ['Maximiliano JJ', 'Iván', 'Guacimara Mary', 'Yeray', 'Lucía', 'Airam', 'Candelaria WW', 'Wenceslao']}[mode]
        L = join(b, names, [(640, 320), (640, 360)] if mode == 'grande' else [(740, 360), (640, 360)]); H = L[0]; shot(H, '02_sala'); shot(L[1], '03_sala_otro')
        H.click('[data-act=secs][data-n="0"]'); H.wait_for_function('S.cfg.secs===0')
        for r in range(3 if mode == 'dos' else 2 if mode == 'net' else 1):
            H.click('[data-act=start]'); [q.wait_for_function("S.phase!=='lobby'&&S.phase!=='over'") for q in L]
            assert not L[1].evaluate("$('bd').querySelector('.mio .card:not(.bk)')"), 'cartas sin tapar'
            for q in L: q.click('[data-act=flip]')
            shot(L[1], '04_abiertas'); match(L); H.wait_for_timeout(200); shot(H, '05_fin'); shot(L[1], '06_fin_otro')
        assert sum(H.evaluate('S.players.map(p=>p.wins)')) == r + 1
        H.click('[data-act=menu]'); shot(H, '07_menu'); H.click('.ovl >> text=Cómo se juega'); shot(H, '08_reglas'); H.click('text=Cerrar'); H.click('text=Volver a la sala'); H.wait_for_function("S.phase==='lobby'")
        if mode == 'net':       # tiempo límite, chuleta y alguien que se va
            H.click('[data-act=secs][data-n="30"]'); H.click('[data-act=start]'); [q.wait_for_function("S.phase==='turn'") for q in L]; H.click('[data-act=help]'); shot(H, '09_chuleta'); H.click('text=Cerrar')
            c = [q for q in L if q.evaluate('myTask()')][0]; c.click('.mv[data-w=direccion]'); o = [q for q in L if q is not c]; o[0].wait_for_function("S.can"); shot(o[0], '10_reloj', 1500); open(f'build/tiempo{port}', 'w').close(); H.wait_for_function("S.phase==='turn'")
            L[2].reload(); L[2].wait_for_function('S'); H.click('[data-act=menu]'); H.click('.ovl >> text=Quitar a Yeray'); H.click('.ovl >> text=Sí'); L[3].wait_for_selector('#nm'); H.wait_for_function('S.players.length===3')
    else:
        hm = page(b); hm.add_init_script("window.App={guardada:()=>true,buscar(){setTimeout(()=>found([{host:'Marta',players:3,open:true,url:'http://192.168.1.20:8781'}]),50)}}"); hm.goto(U + 'home.html'); shot(hm, '00_inicio')
        pg = page(b); pg.goto(U + '#k=KEY&l=1'); pg.wait_for_selector('#nn')
        for i, n in enumerate(['Marta', 'Iván', 'Noelia']): pg.fill('#nn', n); pg.click('[data-act=nadd]'); pg.wait_for_function(f'S.players.length==={i+1}')
        shot(pg, '01_sala')
        for r in range(2):
            pg.click('[data-act=start]'); pg.wait_for_function("S.phase==='deal'")
            for i in range(3): pg.wait_for_function(f"S.phase==='deal'&&S.dealN==={i+1}&&S.v>0&&!busy"); assert not pg.evaluate('!!S.hand'); shot(pg, '02_pasar'); w = ['Marta', 'Iván', 'Noelia'][i]; pg.click('[data-act=look]'); unlock(pg, w, True); shot(pg, '03_ver'); pg.click('[data-act=seen]')
            pg.wait_for_function("S.phase==='turn'&&S.v>0&&!busy")
            if r == 0:
                pg.click('[data-act=again]'); pg.click('.ovl >> text=Marta'); keys(pg, '0000'); pg.wait_for_selector('.toast'); assert not pg.evaluate('!!S.hand'); shot(pg, 'pin_mal'); unlock(pg, 'Marta'); shot(pg, '04_mirar')
                assert not pg.evaluate("fetch('/api/poll?v=0&peek=1',{headers:{'X-Token':tok}}).then(r=>r.json()).then(j=>!!j.hand)"), 'cartas sin PIN'; pg.click('[data-act=cover]'); pg.wait_for_function('!S.hand&&S.v>0')
                pg.wait_for_timeout(700); srv.kill(); srv.wait(); srv = serve('resume'); pg.wait_for_function("net&&S.v>0&&S.phase==='turn'"); pg.wait_for_timeout(1500)     # se cierra la aplicación y se reanuda
            match([pg], True); shot(pg, '05_fin')
    b.close()
finally: srv.kill()
print(mode, 'errores', errs)
