"""Partidas enteras tocando la pantalla. Uso: ui.py net|grande|local carpeta_capturas (desde app/, con las clases en build/t)"""
import subprocess, sys, os, random, time
from playwright.sync_api import sync_playwright
mode, shots = sys.argv[1:3]; port = {'net': 8791, 'local': 8792, 'grande': 8793}[mode]; os.makedirs(shots, exist_ok=True); random.seed(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
def serve(m):
    s = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.topera.Run', m, str(port)], stdout=subprocess.PIPE, text=True, env=env); print(s.stdout.readline().strip()); return s
srv = serve('local' if mode == 'local' else 'net'); U = f'http://127.0.0.1:{port}/'; errs = []; done = set()
def shot(pg, n, wait=350):
    if n in done: return
    done.add(n); pg.wait_for_timeout(wait); pg.screenshot(path=f'{shots}/{n}.png')
    if pg.evaluate('document.documentElement.scrollWidth>innerWidth||$("bd")&&$("bd").scrollWidth>$("bd").clientWidth'): errs.append(('ancho', n))
    o = pg.evaluate("Array.from(document.querySelectorAll('.btn,.seg button,.na b,.papel,.res,.pl b')).filter(w=>w.scrollWidth>w.clientWidth+1||w.scrollHeight>w.clientHeight+3).map(w=>w.className+' '+w.textContent)")
    if o: errs.append(('desborda', n, o))
    if n.startswith('turno') and pg.evaluate("$('bd').scrollHeight>$('bd').clientHeight+1"): errs.append(('no cabe', n, pg.evaluate("[$('bd').scrollHeight,$('bd').clientHeight]")))
def page(b, h=640, w=360):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('400', '403', 'REFUSED', 'RESET')) and errs.append(m.text)); return pg
PIN = {'Marta': '1234', 'Iván': '', 'Noelia': '0907'}
def keys(pg, v):
    for c in v: pg.click(f'.keys [data-w="{c}"]')
def unlock(pg, who, first=False):
    v = PIN[who]
    if first and pg.locator('[data-act=nopin]').count():
        shot(pg, 'pin_nuevo'); keys(pg, v); pg.click('[data-act=pinok]' if v else '[data-act=nopin]')
    elif v: pg.wait_for_selector('.keys'); shot(pg, 'pin_pedir'); keys(pg, v)
    pg.wait_for_function('S.hand')
def fx(L):
    for q in L:
        k = q.evaluate("$('fx').innerHTML?($('fx').querySelector('.no')?'bota':'trufas'):''")
        if k: shot(q, 'llega_' + k, 700); q.evaluate("$('fx').innerHTML&&endFx()")
def drop(pg, two=False):
    for i in (range(2) if two else [0]): pg.locator('.na').nth(i).click()
    shot(pg, 'turno_tirar' + ('_dos' if two else '')); pg.click('[data-act=drop]')
def step(pg):
    """Una jugada tocando la pantalla: cava hacia abajo si puede; si no, usa un truco o tira."""
    if pg.evaluate("S.phase==='look'"): shot(pg, 'olfato_ver'); pg.click('[data-act=done]'); return
    hand, busy = pg.evaluate('S.hand'), pg.evaluate('P(S.cur).busy'); shot(pg, 'turno_siesta' if busy else 'turno')
    if busy and 'cafe' not in hand and len(hand) > 1: return drop(pg, True)
    order = list(range(len(hand))); random.shuffle(order)
    order.sort(key=lambda i: 0 if hand[i] == 'cafe' and busy else 1 if hand[i] in ('nana', 'olfato') else 2 if hand[i][0] in 'TX' and '!' not in hand[i] else 3 if '!' not in hand[i] else 4)
    if random.random() < .2: random.shuffle(order)
    for i in order:
        c = hand[i]; pg.locator('.na').nth(i).click()
        if c in ('nana', 'cafe'):
            if pg.locator('[data-act=aim]:not([disabled])').count():
                shot(pg, 'turno_' + c); pg.click('[data-act=aim]'); shot(pg, 'a_quien'); pg.locator('[data-act=aim2]').first.click(); return
        elif c == 'derrumbe':
            if random.random() < .5 and pg.locator('.ce.can').count(): pg.locator('.ce.can').first.click(); shot(pg, 'turno_derrumbe'); pg.click('[data-act=go]'); return
        elif pg.locator('.ce.can').count():
            shot(pg, 'turno_' + c.replace('!', '_ped')); q = pg.locator('.ce.can'); q.nth(q.count() - 1).click()
            if c != 'olfato' and random.random() < .7: pg.locator('.ce.sel').click()
            shot(pg, 'turno_puesto_' + c[0]); pg.click('[data-act=go]'); return
        pg.locator('.na').nth(i).click()
    drop(pg)
def meet(L, local):
    H = L[0]; H.m = 1; n = H.evaluate('S.meet.n'); c = H.evaluate('crew().length'); H.click('[data-act=meetq]'); shot(H, 'asamblea_1'); H.locator('[data-act=meet2]').first.click()
    for i in range(c):
        q = H if local else L[i]; q.wait_for_function("S.phase==='meet'&&!busy" + (f"&&S.players.filter(p=>p.voted).length==={i}" if local else '')); shot(q, 'asamblea_2'); local and q.wait_for_timeout(620)
        q.locator('[data-act=ballot]').nth(0 if n % 2 == 0 else -1).click()
        if i == 0 and not local: q.wait_for_function('S.vote'); shot(q, 'asamblea_3')
    for q in L: q.wait_for_function(f"S.meet.n==={n+1}"); shot(q, 'asamblea_fin' + ('' if q.evaluate('S.meet.who') else '_nadie'), 700); q.evaluate("$('fx').innerHTML&&endFx()")
    shot(L[-1], 'asamblea_luego')
def match(L, local=False):
    end = time.time() + 100
    while time.time() < end:
        fx(L); H = L[0]; ph = H.evaluate('S.phase')
        if ph in ('vote', 'over'): return
        if ph == 'turn' and (not hasattr(H, 'm') or random.random() < .06) and H.evaluate("S.v>0&&!busy&&!S.hand===isLocal&&canMeet()"): meet(L, local); continue
        if local:
            H.wait_for_function("S.v>0&&!busy"); t = H.evaluate('S.turn')
            if not H.evaluate('!!S.hand'): shot(H, 'entre_turnos'); w = H.evaluate('P(S.cur).name'); H.click('[data-act=look]'); unlock(H, w)
            step(H); H.wait_for_function(f"!busy&&S.v>0&&S.turn!=={t}")
        else:
            c = [q for q in L if q.evaluate("S.v>0&&!busy&&/turn|look/.test(S.phase)&&S.cur===S.me.id")]
            if not c: H.wait_for_timeout(20); continue
            t = c[0].evaluate('S.turn'); o = [q for q in L if q is not c[0]][0]; shot(o, 'espera_' + o.evaluate('S.phase')); step(c[0]); c[0].wait_for_function(f"!busy&&S.turn!=={t}")
            for q in L: q.wait_for_function(f"S.turn!=={t}")
    raise SystemExit('la partida no acaba')
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    if mode != 'local':
        names = ['Marta', 'Iván', 'Noelia', 'Yeray'] if mode == 'net' else ['Maximiliano JJ', 'Iván', 'Guacimara Mary', 'Yeray', 'Lucía', 'Airam', 'Candelaria WW', 'Wenceslao']; sizes = [(640, 320), (740, 360)] if mode == 'grande' else [(780, 360), (640, 360)]; L = []
        for i, n in enumerate(names):
            pg = page(b, *sizes[i % 2])
            if i == 0: pg.goto(U + f'#k=KEY&n={n}')
            else: pg.goto(U); i == 1 and shot(pg, '01_entrar'); pg.fill('#nm', n); pg.click('text=Entrar en la madriguera')
            pg.wait_for_selector('.qr'); L.append(pg)
        H = L[0]; z = 1 if mode == 'net' else 2; H.click(f'[data-act=size][data-n="{z}"]'); L[1].wait_for_function(f'S.cfg.size==={z}'); shot(H, '02_sala'); shot(L[1], '03_sala_otro')
        for r in range(2 if mode == 'net' else 1):
            H.click('[data-act=start]'); [q.wait_for_selector('.papel') for q in L]
            for q in L: shot(q, 'papel_' + ('doble' if q.evaluate('S.bad') else 'honrado')); assert not q.evaluate("S.players.some(p=>'bad' in p)"); q.click('.ovl [data-act=oclose]')
            match(L); [q.wait_for_function("S.phase==='vote'") for q in L]; fx(L); shot(L[1], '04_votar')
            for i, q in enumerate(L):
                q.locator('[data-act=vote]').first.click()
                if i == 0: q.wait_for_function('S.vote'); shot(q, '05_votado')
            for q in L: q.wait_for_function("S.phase==='over'")
            shot(H, f'06_fin{r}'); shot(L[1], '07_fin_otro')
        H.click('[data-act=menu]'); shot(H, '08_menu'); H.click('.ovl >> text=Cómo se juega'); shot(H, '09_reglas'); H.click('text=Cerrar'); H.click('text=Volver a la sala'); H.wait_for_function("S.phase==='lobby'")
        if mode == 'net':       # se salta un turno, alguien recarga y alguien se va
            H.click('[data-act=start]'); [q.wait_for_selector('.papel') for q in L]; [q.click('.ovl [data-act=oclose]') for q in L]; t = H.evaluate('S.turn'); H.click('[data-act=help]'); shot(H, '10_chuleta'); H.click('text=Cerrar')
            H.click('[data-act=menu]'); H.click('[data-act=unlock]'); H.wait_for_function(f'S.turn>{t}'); L[2].reload(); L[2].wait_for_function('S&&S.hand')
            H.click('[data-act=menu]'); H.click('.ovl >> text=Quitar a Yeray'); H.click('.ovl >> text=Sí'); L[3].wait_for_selector('#nm'); H.wait_for_function('S.players.length===3')
    else:
        hm = page(b); hm.add_init_script("window.App={guardada:()=>true,buscar(){setTimeout(()=>found([{host:'Marta',players:3,open:true,url:'http://192.168.1.20:8782'}]),50)}}"); hm.goto(U + 'home.html'); shot(hm, '00_inicio')
        pg = page(b); pg.goto(U + '#k=KEY&l=1'); pg.wait_for_selector('#nn')
        for i, n in enumerate(PIN): pg.fill('#nn', n); pg.click('[data-act=nadd]'); pg.wait_for_function(f'S.players.length==={i+1}')
        shot(pg, '01_sala')
        for r in range(2):
            pg.click('[data-act=start]'); pg.wait_for_function("S.phase==='deal'")
            for i, w in enumerate(PIN): pg.wait_for_function(f"S.phase==='deal'&&S.dealN==={i+1}&&S.v>0&&!busy"); assert not pg.evaluate('!!S.hand||"bad" in S'); shot(pg, '02_pasar'); pg.click('[data-act=look]'); unlock(pg, w, True); shot(pg, '03_ver'); pg.click('[data-act=seen]')
            pg.wait_for_function("S.phase==='turn'&&S.v>0&&!busy")
            if r == 0:
                assert not pg.evaluate("fetch('/api/poll?v=0&peek=1',{headers:{'X-Token':tok}}).then(r=>r.json()).then(j=>!!j.hand||'bad' in j)"), 'cartas sin PIN'
                pg.wait_for_timeout(700); srv.kill(); srv.wait(); srv = serve('resume'); pg.wait_for_function("net&&S.v>0&&S.phase==='turn'"); pg.wait_for_timeout(1500)     # se cierra la aplicación y se reanuda
            match([pg], True); fx([pg]); shot(pg, '04_votar')
            for i in range(3): pg.wait_for_timeout(620); pg.wait_for_function(f"S.players.filter(p=>p.voted).length==={i}&&!busy"); pg.locator('[data-act=vote]').first.click()
            pg.wait_for_function("S.phase==='over'"); shot(pg, '05_fin')
    b.close()
finally: srv.kill()
print(mode, 'errores', errs)
