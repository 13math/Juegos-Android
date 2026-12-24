"""Partida real tocando los botones. Uso: ui.py net|local|grande carpeta_capturas (desde app/, con las clases en build/t)"""
import subprocess, sys, os
from playwright.sync_api import sync_playwright
mode, shots = sys.argv[1:3]; port = {'net': 8791, 'local': 8792, 'grande': 8793}[mode]; os.makedirs(shots, exist_ok=True)
env = {k: v for k, v in os.environ.items() if k not in ('JAVA_TOOL_OPTIONS', '_JAVA_OPTIONS')}
def serve(m):
    s = subprocess.Popen(['java', '-cp', 'build/t:/usr/share/java/com.android.json.jar', 'app.fan.polizon.Run', m, str(port)], stdout=subprocess.PIPE, text=True, env=env); print(s.stdout.readline().strip()); return s
srv = serve('local' if mode == 'local' else 'net'); U = f'http://127.0.0.1:{port}/'; errs = []; done = set()
def shot(pg, n, wait=350):
    if n in done: return
    done.add(n); pg.wait_for_timeout(wait); pg.screenshot(path=f'{shots}/{n}.png')
    if pg.evaluate('document.documentElement.scrollWidth>innerWidth||$("bd")&&$("bd").scrollWidth>$("bd").clientWidth'): errs.append(('ancho', n))
    o = pg.evaluate("Array.from(document.querySelectorAll('.places button,.btn,.tk .tx,.seg button')).filter(w=>w.scrollWidth>w.clientWidth+1||w.scrollHeight>w.clientHeight+1).map(w=>w.textContent)")
    if o: errs.append(('desborda', n, o))
def page(b, h=640, w=360):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); return pg
def join(b, names, h=(740, 640)):
    pages = []
    for i, n in enumerate(names):
        pg = page(b, h[i % 2])
        if i == 0: pg.goto(U + f'#k=KEY&n={n}')
        else:
            pg.goto(U); i == 1 and shot(pg, '01_entrar'); pg.fill('#nm', n); pg.click('text=Subir al barco')
        pg.wait_for_selector('.qr'); pages.append(pg)
    return pages
def ph(l, x):
    for q in l: q.wait_for_function(f"S.phase==='{x}'&&!holdOver")
def spy(l): return [q for q in l if q.evaluate('S.ticket.spy')][0]
def timeup(): open(f'build/tiempo{port}', 'w').close()
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    if mode == 'net':
        L = join(b, ['Marta', 'Iván', 'Noelia', 'Yeray', 'Lucía']); H = L[0]
        L[3].click('text=Añadir escalas'); L[3].fill('#wt', 'La casa de Ana\nEl bar de Pepe'); L[3].click('[data-act=wadd]'); H.wait_for_selector('.own'); shot(H, '02_puerto'); shot(L[3], '03_puerto_invitado')
        # ronda 1: una votación sin acuerdo y otra que pilla al polizón
        H.click('text=Repartir los pasajes'); ph(L, 'play'); s = spy(L); c = [q for q in L if q is not s]
        shot(c[0], '04_tapado'); c[0].click('[data-act=flip]'); shot(c[0], '05_pasaje'); s.click('[data-act=flip]'); s.click('.places button >> nth=2'); s.click('.places button >> nth=5'); shot(s, '06_polizon')
        c[1].click('text=Voy de polizón'); c[1].click('.ovl .places button >> nth=0'); c[1].wait_for_selector('.toast'); assert c[1].evaluate("S.phase") == 'play'
        def accuse(q, z): q.click('[data-act=accuse]'); shot(q, '07_senalar'); q.click(f'.ovl [data-id="{z.evaluate("S.me.id")}"]'); ph(L, 'vote')
        accuse(c[0], c[1]); shot(c[2], '08_votar'); shot(c[1], '09_senalado'); t = H.evaluate("$('tm').textContent"); H.wait_for_timeout(1200); assert t == H.evaluate("$('tm').textContent"), 'reloj parado'
        c[2].click('[data-act=yes]'); shot(c[2], '10_votado'); s.click('[data-act=no]'); ph(L, 'play')
        assert c[0].evaluate("document.querySelector('[data-act=accuse]').disabled")
        accuse(c[1], s); [q.click('[data-act=yes]') for q in c if q is not c[1]]
        for k, ms in enumerate([500, 700, 900]): H.wait_for_timeout(ms); H.screenshot(path=f'{shots}/11_marea{k}.png')
        ph(L, 'over'); H.wait_for_timeout(2200); shot(H, '12_pillado'); assert H.evaluate('S.why') == 'caught' and c[1].evaluate("P(S.me.id).gained") == 2
        # ronda 2: el polizón acierta. ronda 3: se acaba el tiempo y todos señalan
        H.click('text=Otra ronda'); ph(L, 'play'); s = spy(L); c = [q for q in L if q is not s]; w = c[0].evaluate('S.ticket.place')
        s.click('text=Voy de polizón'); shot(s, '13_adivinar'); s.click(f'.ovl .places [data-w="{w}"]'); s.click('.ovl >> text=Sí'); ph(L, 'over'); assert H.evaluate('S.why') == 'guessed'; H.wait_for_timeout(3200); shot(H, '14_adivinado')
        L[1].reload(); ph([L[1]], 'over')
        H.click('text=Otra ronda'); ph(L, 'play'); s = spy(L); timeup(); ph(L, 'final'); shot(H, '15_tiempo'); x = [q for q in L if q is not s][0]
        for q in L:
            if q is not s: q.click(f'[data-act=final][data-id="{s.evaluate("S.me.id")}"]'); q.wait_for_function('S.mine||S.phase==="over"')
        shot(x, '16_tiempo_votado'); s.click(f'[data-act=final][data-id="{x.evaluate("S.me.id")}"]'); ph(L, 'over'); assert H.evaluate('S.why') == 'caught'; H.wait_for_timeout(3200); shot(H, '17_final')
        H.click('[data-act=menu]'); shot(H, '18_menu'); H.click('text=Cerrar'); H.click('text=Volver al puerto'); ph(L, 'lobby'); H.click('text=Reglas'); shot(H, '19_reglas')
    elif mode == 'grande':
        L = join(b, ['Maximiliano JJ', 'Iván', 'Guacimara Mary', 'Yeray', 'Lucía', 'Airam', 'Candelaria', 'Wenceslao', 'Ana', 'Pedro'], (640, 568)); H = L[0]; shot(H, '20_diez')
        H.click('[data-act=clues]'); H.wait_for_function('S.cfg.clues')
        H.click('text=30, difícil'); H.wait_for_function('S.cfg.size===30')
        for w in (360, 320):
            H.set_viewport_size({'width': w, 'height': 640})
            bad = H.evaluate('''l=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:14px;right:14px;top:0';document.body.append(d);const o=[];for(const x of l){d.innerHTML=ticket('polizon','Viajas de','Polizón','Pista: <em>'+esc(x.split('|')[0])+'</em>');const t=d.querySelector('.tx');if(t.scrollHeight>t.clientHeight||t.scrollWidth>t.clientWidth)o.push(x)}d.remove();return o}''', open('assets/web/pistas.txt', encoding='utf8').read().strip().split('\n'))
            if bad: errs.append(('pistas', w, bad))
            bad = H.evaluate('''async l=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:14px;right:14px;top:0';document.body.append(d);const o=[];for(const x of l){const c=x.split('|');for(const r of c.slice(2)){d.innerHTML=ticket(c[0],'Estamos en',c[1],'<em>'+esc(r)+'</em>');const t=d.querySelector('.tx');if(t.scrollHeight>t.clientHeight||t.scrollWidth>t.clientWidth)o.push(c[1]+'/'+r)}}d.remove();return o}''', open('assets/web/lugares.txt', encoding='utf8').read().strip().split('\n'))
            if bad: errs.append(('pasajes', w, bad))
        H.set_viewport_size({'width': 360, 'height': 640})
        for r in range(6):
            H.click('[data-act=start]'); ph(L, 'play'); s = spy(L); assert s.evaluate('!!S.ticket.clue'); s.click('[data-act=flip]'); shot(s, f'21_pista{r}'); s.click('[data-act=flip]')
            for i, q in enumerate(L): q.click('[data-act=flip]'); shot(q, f'21_pasaje{r}_{i}', 60)
            if r == 0: L[1].click('[data-act=accuse]'); shot(L[1], '22_diez_senalar'); L[1].click('.ovl >> text=Volver')
            s.click('text=Voy de polizón'); s.click('.ovl .places button >> nth=4'); s.click('.ovl >> text=Sí'); ph(L, 'over')
        H.wait_for_timeout(3200); shot(H, '23_diez_final')
    else:
        hm = page(b); hm.add_init_script("window.App={guardada:()=>true,buscar(){setTimeout(()=>found([{host:'Marta',players:3,open:true,url:'http://192.168.1.20:8771'}]),50)}}"); hm.goto(U + 'home.html'); hm.wait_for_timeout(400); hm.screenshot(path=f'{shots}/00_inicio.png')
        pg = page(b); pg.goto(U + '#k=KEY&l=1'); pg.wait_for_selector('#nn')
        for i, n in enumerate(['Marta', 'Iván', 'Noelia', 'Yeray']): pg.fill('#nn', n); pg.click('[data-act=nadd]'); pg.wait_for_function(f'S.players.length==={i+1}')
        shot(pg, '01_sala')
        def deal(again=False):
            pg.click('[data-act=start]'); pg.wait_for_function("S.phase==='deal'"); sp = None; pl = None
            for i in range(4):
                pg.wait_for_function(f"S.phase==='deal'&&S.dealN==={i+1}&&S.v>0"); shot(pg, '02_pasar'); assert not pg.evaluate("!!S.ticket")
                pg.click('[data-act=look]'); pg.wait_for_function('S.ticket'); t = pg.evaluate('S.ticket'); sp = t['of'] if t['spy'] else sp; pl = t.get('place', pl); shot(pg, '03_polizon' if t['spy'] else '04_pasaje'); pg.click('[data-act=seen]')
            pg.wait_for_function("S.phase==='play'"); pg.wait_for_timeout(200); assert not pg.evaluate("!!S.ticket") and pl not in pg.evaluate("$('bd').querySelector('.tk')?'x'+$('bd').textContent:''"); return sp, pl
        sp, pl = deal(); ids = pg.evaluate('S.players.map(p=>p.id)'); o = [i for i in ids if i != sp]; shot(pg, '05_mesa')
        pg.click('[data-act=menu]'); pg.click('text=Volver a ver'); pg.click(f'[data-act=again2][data-id="{sp}"]'); pg.wait_for_selector('.ovl .tk'); shot(pg, '06_otravez'); pg.click('text=Tapar'); assert not pg.evaluate("!!S.ticket")
        def acc(a, z): pg.click('[data-act=accuse]'); shot(pg, '07_quien'); pg.click(f'[data-act=by][data-id="{a}"]'); pg.click(f'[data-act=acc][data-id="{z}"]'); pg.wait_for_function("S.phase==='vote'")
        acc(o[0], o[1]); shot(pg, '08_mano'); pg.click('[data-act=no]'); pg.wait_for_function("S.phase==='play'")
        pg.wait_for_timeout(900); srv.kill(); srv.wait(); srv = serve('resume'); pg.wait_for_function("net&&S.v>0&&S.phase==='play'"); pg.wait_for_timeout(1500)   # se cierra la aplicación y se reanuda
        acc(o[1], sp); pg.click('[data-act=yes]'); pg.wait_for_function("S.phase==='over'"); assert pg.evaluate('S.why') == 'caught'; pg.wait_for_timeout(4200); shot(pg, '09_fin')
        sp, pl = deal(); timeup(); pg.wait_for_function("S.phase==='final'"); shot(pg, '10_tiempo'); pg.click('[data-act=tie]'); pg.wait_for_function("S.phase==='over'"); assert pg.evaluate('S.why') == 'escaped'; pg.wait_for_timeout(4200); shot(pg, '11_escapa')
        sp, pl = deal(); pg.click('text=Voy de polizón'); pg.click(f'.ovl .places [data-w="{pl}"]'); pg.click('.ovl >> text=Sí'); pg.wait_for_function("S.phase==='over'"); assert pg.evaluate('S.why') == 'guessed'
        q = pg.context.new_page(); q.goto(U + '#k=KEY&l=1'); q.wait_for_function('S'); print('nombres guardados', q.evaluate("store('po_names')"))
    b.close()
finally: srv.kill()
print(mode, 'errores', errs)
