"""Modo de un solo móvil: partida completa tocando botones; vigila que en la vista de mesa no haya secretos."""
import subprocess,time,os,sys,random,json,urllib.request,urllib.error
from playwright.sync_api import sync_playwright
N,B,seed=map(int,sys.argv[1:4]); random.seed(seed); U='http://127.0.0.1:8765/'; SH='build/shots3/'; os.makedirs(SH,exist_ok=True)
env={k:v for k,v in os.environ.items() if k not in('JAVA_TOOL_OPTIONS','_JAVA_OPTIONS')}
CMD=['java','-Dlocal=1','-cp','build/t:/usr/share/java/com.android.json.jar','app.fan.secrethitler.Run']
def srv(*a): s=subprocess.Popen(CMD+list(a),stdout=subprocess.PIPE,text=True,env=env); s.stdout.readline(); return s
def code(path,body=None,tok=None):
    r=urllib.request.Request(U+path,data=None if body is None else json.dumps(body).encode(),headers={'X-Token':tok} if tok else {})
    try: return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=20).status
    except urllib.error.HTTPError as e: return e.code
done=set(); errs=[]; s=srv('veto' if seed==99 else 'fast')
def ok(c,m):
    if not c: print('FALLO',m)
    elif m not in done: done.add(m); print('OK   ',m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_context(viewport={'width':360,'height':700},device_scale_factor=2,is_mobile=True,has_touch=True).new_page()
    g.on('pageerror',lambda e:errs.append(str(e)))
    def shot(n):
        if n in done: return
        done.add(n); g.wait_for_timeout(500); g.screenshot(path=SH+n+'.png')
    g.goto(U+'#k=KEY&l=1'); g.wait_for_selector('#pn1'); shot('01_vacia')
    ok(code('api/join',{'name':'x'})==400 and code('api/join',{'name':'x','key':'KEY'})==400,'nadie se une desde fuera'); ok(code('api/poll?v=0',tok='mal')==403,'sin clave no se ve nada')
    for n in ['Marta','Iván','Noelia','Yeray','Acoraida','Juan Ramón','Lucía','Sergio','Pino','Dani'][:N]: g.fill('#pn1',n); g.click('text=Añadir >> nth=0'); g.wait_for_selector(f'#ls >> text={n}')
    for _ in range(B): g.click('text=Añadir un jugador'); g.wait_for_timeout(150)
    g.evaluate('window.RAPIDO=.05'); pins={}; shot('02_nombres'); g.click('#br button'); g.wait_for_selector('#pn h2'); t0=time.time(); last=None; seen=time.time(); viewed=set(); rev=False; res=False; secretgames=0
    while True:
        st=g.evaluate('({h:hidden,p:S.phase,t:S.turn,seat:seat,w:(pass()||{}).id||"",ann:!!ann,r:S.round,bad:!hidden&&!seat&&S.phase!="over"&&(S.players.some(x=>x.role)||"cards" in S||!!S.me.role||S.players.some(x=>"vote" in x))})')
        ok(not st['bad'],'la mesa nunca contiene secretos')
        k=json.dumps(st); 
        if k!=last: last=k; seen=time.time()
        assert time.time()-seen<25,('atascado',st,g.inner_text('body')[:600])
        if st['h']: g.wait_for_timeout(30); continue
        if st['ann']: g.evaluate('document.querySelector(".tap").click()'); continue
        if st['p']=='over': break
        ph=st['p']
        try:
            if st['seat']:
                ok(g.evaluate('S.me.id===seat'),'cada persona ve solo lo suyo'); ok(ph=='roles' or g.evaluate('S.me.role===undefined&&!S.players.some(p=>p.role)'),'al ver leyes o votar no viaja el rol')
                if ph=='roles': viewed.add(st['seat']); ok(g.evaluate('S.me.role!==undefined'),'ve su rol'); shot('11_rol'); g.click('text=Ya lo sé',timeout=2000); g.wait_for_timeout(90); g.evaluate('document.querySelector("#pn [data-a=open]")&&document.querySelector("#pn [data-a=open]").click()'); ok(g.evaluate('seat')=='','un doble toque no abre el rol siguiente')
                elif ph=='vote': shot('31_voto_secreto'); g.click('.ballot.'+random.choice(['ja','ja','nein']),timeout=2000)
                elif ph in('presDiscard','chanEnact'):
                    if g.locator('[data-a=veto]').count() and random.random()<.7: shot('51_veto'); g.click('[data-a=veto]'); continue
                    l=g.locator('button.law'); l.nth(random.randrange(l.count())).click(timeout=2000); shot('41_'+ph)
                    if not rev: rev=True; g.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden"); ok(g.evaluate('seat')=='','al salir de la app se tapa'); continue
                    g.click('#pn .btn.go',timeout=2000)
                else: shot('42_'+ph); g.click('[data-a=done]',timeout=2000)
                g.wait_for_timeout(60); continue
            if st['w']:
                shot('10_pasar_'+ph); g.wait_for_timeout(720); g.click('#pn [data-a=open]',timeout=2000)
                if ph=='roles':
                    if st['w']=='p3': g.click('[data-a=nopin]')
                    else:
                        pins[st['w']]='%04d'%random.randrange(10000)
                        for d in pins[st['w']]: g.click(f'[data-a=key][data-id="{d}"]')
                        shot('12_pin_nuevo'); g.click('[data-a=pinok]')
                    g.wait_for_selector('.rolecard')
                continue
            if ph=='night':
                i=g.evaluate('night.i')
                if i<0: shot('13_noche'); g.click('[data-a=nstart]')
                elif i==1: shot('14_noche_voz')
                elif i==3: g.click('[data-a=nend]')
                g.wait_for_timeout(50); continue
            if ph=='debate':
                shot('35_debate'+g.evaluate('S.next')); g.click('[data-a=skip]',timeout=2000); ok(True,'se salta el debate'); continue
            if ph=='vote':
                if st['r']%3==2: g.click('text=Pasar el móvil y votar',timeout=2000); continue
                c=g.locator('.seat.tog')
                if not c.count(): g.wait_for_timeout(60); continue
                for i in range(c.count()):
                    if random.random()<.35: c.nth(i).click(timeout=2000)
                shot('30_voto_mesa'); g.click('[data-a=votes]',timeout=2000)
            elif ph in('nominate','investigate','special','kill') and g.locator('.seat.can').count():
                if st['r']==2 and not res and ph=='nominate':
                    res=True; g.click('#rb'); shot('60_roles'); g.click('[data-a=see][data-id=p3]'); g.wait_for_timeout(300); ok(g.evaluate('!seat&&!pad'),'sin PIN no se vuelve a ver')
                    g.click('[data-a=see][data-id=p2]'); good=pins['p2']; bad='%04d'%((int(good)+1)%10000)
                    for k in range(3):
                        for d in bad: g.click(f'[data-a=key][data-id="{d}"]')
                        g.wait_for_timeout(250); ok(g.evaluate('!seat'),'un PIN equivocado no abre')
                        if k==1: shot('62_pin_mal')
                    for d in good: g.click(f'[data-a=key][data-id="{d}"]')
                    g.wait_for_timeout(300); ok(g.evaluate('!seat'),'tras tres fallos se bloquea'); ok(g.evaluate('S.events.some(e=>e.t=="pin"&&e.id=="p2")'),'queda en el historial'); ok(code('api/act',{'a':'host.pin','id':'p2','pin':'0000'},'KEY')==400,'no se puede cambiar el PIN a mitad')
                    g.click('[data-id=C]'); g.wait_for_timeout(3500); g.click('#rb'); g.click('[data-a=see][data-id=p1]')
                    for d in pins['p1']: g.click(f'[data-a=key][data-id="{d}"]')
                    g.wait_for_timeout(500); shot('61_ver_rol'); ok(g.evaluate('S.me.views')==2,'cuenta las veces que se abre'); ok(g.locator('.rolecard').count()==1,'volver a ver un rol'); g.click('text=Ocultar'); g.wait_for_timeout(400)
                    s.kill(); s.wait(); s=srv('fast','resume'); g.goto('about:blank'); g.goto(U+'#k=KEY&l=1'); g.wait_for_selector('#pn h2'); ok(g.evaluate('S.local&&S.round===2'),'se reanuda la partida'); continue
                c=g.locator('.seat.can'); c.nth(random.randrange(c.count())).click(timeout=2000); shot('20_'+ph); g.click('#pn .go',timeout=2000)
                if ph=='kill': g.click('#ov >> text=Ejecutar >> nth=-1',timeout=2000)
            elif ph=='veto': shot('52_veto_mesa'); g.click('[data-a=%s]'%random.choice(['vyes','vno']),timeout=2000)
            else: g.wait_for_timeout(50)
        except Exception as e:
            if 'Timeout' not in str(e): raise
        g.wait_for_timeout(50)
    ok(len(viewed)==N,'todos han visto su rol'); shot('90_final'); print('fin',g.evaluate('[S.winner,S.reason,S.lib,S.fas,S.round]'),round(time.time()-t0),'s')
    g.click('text=Jugar otra'); g.wait_for_selector('#pn1'); ok(g.locator('.li').count()==N+B,'revancha con los mismos')
    s.kill(); s.wait(); s=srv('fast'); g.goto('about:blank'); g.goto(U+'#k=KEY&l=1'); g.wait_for_selector('[data-a=last]'); g.click('[data-a=last]'); g.wait_for_timeout(900); ok(g.locator('.li').count()==N,'recuerda los nombres'); print('errores',errs)
finally: s.kill()
