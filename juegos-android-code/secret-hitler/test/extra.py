import subprocess,time,os,json,urllib.request,urllib.error,socket
from playwright.sync_api import sync_playwright
U='http://127.0.0.1:8765/'; SH='build/shots2/'
env={k:v for k,v in os.environ.items() if k not in('JAVA_TOOL_OPTIONS','_JAVA_OPTIONS')}
def srv(*a):
    s=subprocess.Popen(['java','-cp','build/t:/usr/share/java/com.android.json.jar','app.fan.secrethitler.Run',*a],stdout=subprocess.PIPE,text=True,env=env); print('  servidor:',s.stdout.readline().strip()[:60]); return s
def call(path,body=None,tok=None):
    r=urllib.request.Request(U+path,data=None if body is None else json.dumps(body).encode(),headers={'X-Token':tok} if tok else {})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=25) as f: return f.status,f.read()
    except urllib.error.HTTPError as e: return e.code,e.read()
def ok(c,m): print(('OK    ' if c else 'FALLO ')+m)
def ctx(b): c=b.new_context(viewport={'width':360,'height':700},device_scale_factor=2,is_mobile=True,has_touch=True); return c.new_page()
s=srv('fast')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok(call('api/join',{'name':'Pronto'})[0]==400,'nadie entra antes que el anfitrión')
    H=ctx(b); H.goto(U+'#k=KEY&n=Marta'); H.wait_for_selector('#ls .li'); ok(H.url==U,'la clave desaparece de la dirección')
    ok(call('api/join',{'name':'marta'})[0]==400,'nombre repetido'); ok(call('api/poll?v=0',tok='x')[0]==403,'token falso'); ok(call('api/act',{'a':'host.start'},'x')[0]==403,'orden sin permiso')
    c,r=call('api/join',{'name':'<img src=x onerror=window.hack=1>'}); t=json.loads(r); ok(c==200,'nombre con código entra como texto')
    ok(call('api/act',{'a':'host.start'},t['token'])[0]==400,'un invitado no puede empezar'); H.wait_for_timeout(400); ok(not H.evaluate('!!window.hack') and H.locator('#ls img').count()==0,'el nombre no se ejecuta')
    ok(call('..%2f..%2fetc/passwd')[0]==404 and call('img/../../AndroidManifest.xml')[0]==404,'no sirve otros archivos')
    k=socket.create_connection(('127.0.0.1',8765)); k.send(b'\x00\xff garbage\r\n\r\n'); k.close(); ok(call('api/info')[0]==200,'aguanta basura')
    H.locator('[data-a=remove]').first.click(); H.wait_for_timeout(300); ok(call('api/poll?v=0',tok=t['token'])[0]==403,'expulsar')
    G=[]
    for n in('Iván','Noelia','Yeray'):
        g=ctx(b); g.goto(U+'#n='+n); g.wait_for_selector('#ls .li'); G.append(g)
    H.click('text=Añadir un jugador'); H.wait_for_timeout(200); H.click('text=Empezar la partida')
    ok(call('api/join',{'name':'Tarde'})[0]==400,'no se entra con la partida empezada')
    for g in [H]+G[:2]: g.click('text=Ver mi rol'); g.click('.roleback'); g.click('text=Ya lo sé')
    gone=G[2]; ntok=gone.evaluate('tok'); gone.context.close(); H.wait_for_timeout(12500)
    H.click('text=Más'); H.wait_for_timeout(300); H.screenshot(path=SH+'60_desconectado.png'); ok(H.locator('#ov >> text=Yeray se ha desconectado').count()==1,'se avisa de la desconexión')
    H.click('text=Que la máquina juegue'); H.wait_for_timeout(600); f=H.evaluate('[S.phase,S.players.find(x=>x.id===S.pres)?.name]'); print('  fase y presidente:',f); ok(f[0] in('nominate','vote') and (f[0]=='nominate' or f[1] in('Yeray','Greta')),'la máquina sigue por Yeray')
    H.click('text=Volver a entrar con otro'); H.wait_for_timeout(400); H.screenshot(path=SH+'61_enlace.png'); link=H.evaluate('win.link'); ok(call('api/poll?v=0',tok=ntok)[0]==403,'el acceso antiguo deja de valer')
    g=ctx(b); g.goto(U+'#'+link.split('#')[1]); g.wait_for_selector('#pn h2'); ok(g.evaluate('S.me.name')=='Yeray' and bool(g.evaluate('S.me.role')),'vuelve con otro móvil'); G[2]=g; H.evaluate('win=null;draw()')
    before=H.evaluate('[S.me.role,S.round,S.players.map(p=>p.name).join()]'); time.sleep(.5); s.kill(); s.wait(); H.wait_for_timeout(2500); ok(H.locator('.net').count()==1,'aviso de sin conexión'); H.screenshot(path=SH+'62_sinred.png')
    s=srv('fast','resume'); H.wait_for_timeout(4000); ok(H.locator('.net').count()==0 and H.evaluate('[S.me.role,S.round,S.players.map(p=>p.name).join()]')==before,'se reanuda la partida guardada'); ok(G[0].locator('.net').count()==0,'los demás se reconectan solos')
    s.kill(); s.wait()
    # veto
    s=srv('veto'); P=[ctx(b)]; P[0].goto(U+'#k=KEY&n=Marta'); P[0].wait_for_selector('#ls .li')
    for n in('Iván','Noelia','Yeray','Juan Ramón'): g=ctx(b); g.goto(U+'#n='+n); g.wait_for_selector('#ls .li'); P.append(g)
    P[0].evaluate("act({a:'host.config',debate:0,ritual:false})"); P[0].wait_for_timeout(300); P[0].click('text=Empezar la partida')
    for g in P: g.click('text=Ver mi rol'); g.click('.roleback'); g.click('text=Ya lo sé')
    P[0].wait_for_timeout(500)
    who=lambda k:next(g for g in P if g.evaluate(f'S.{k}===S.me.id'))
    def clear():
        for g in P: g.evaluate('queue=[];ann=null;clearTimeout(annT);draw()')
    for ans in('vyes','vno'):
        pr=who('pres'); el=[x['id'] for x in pr.evaluate('S.players') if x['eligible']]; hit=[g.evaluate('S.me.id') for g in P if g.evaluate('S.me.role')=='hitler'][0]; c=[x for x in el if x!=hit][0]
        pr.click(f'.seat[data-id={c}]'); pr.click('#pn .go'); P[0].wait_for_timeout(300)
        for g in P: g.click('.ballot.ja')
        P[0].wait_for_timeout(400); clear(); pr=who('pres'); pr.click('[data-a=show]'); pr.click('button.law'); pr.click('#pn .btn.go'); P[0].wait_for_timeout(300); clear(); ch=who('chan'); ch.click('[data-a=show]'); ch.screenshot(path=SH+'63_pedir_veto.png'); ch.click('[data-a=veto]'); P[0].wait_for_timeout(300); pr.screenshot(path=SH+'64_responder_veto.png'); pr.click(f'[data-a={ans}]'); P[0].wait_for_timeout(400)
        if ans=='vno': ch.evaluate('queue=[];ann=null;draw()'); ok(ch.locator('[data-a=show]').count()==1 and not ch.evaluate('S.canVeto'),'veto rechazado: debe aprobar'); 
        if ans=='vno':
            clear(); ch.click('[data-a=show]'); ls=ch.evaluate('S.cards'); i=ls.find('L'); 
            if i<0: print('  (dos fascistas: fin)'); break
            ch.locator('button.law').nth(i).click(); ch.click('#pn .btn.go'); P[0].wait_for_timeout(400); clear()
        else: ok(P[0].evaluate('S.tracker')==1 and P[0].evaluate('S.phase')=='nominate','veto aceptado: cuenta como rechazo')
    s.kill()
    # pantalla de inicio con el puente simulado
    g=ctx(b); g.add_init_script('window.log=[];window.App={unMovil:()=>log.push("unMovil"),guardada:()=>true,buscar:()=>setTimeout(()=>found([{host:"Marta",players:4,open:true,url:"http://192.168.1.23:8765"},{host:"Otto",players:7,open:false,url:"http://192.168.1.30:8765"}]),50),crear:n=>log.push("crear "+n),unir:(u,n)=>log.push("unir "+u+" "+n),reanudar:()=>log.push("reanudar"),cerrar:()=>0}')
    s=subprocess.Popen(['python3','-m','http.server','8899','-d','assets/web'],stderr=subprocess.DEVNULL); time.sleep(1)
    g.goto('http://127.0.0.1:8899/home.html'); g.wait_for_timeout(500); g.click('#wi'); g.click('#cr'); ok(g.evaluate('log.length')==0,'pide el nombre'); g.fill('#nm','Iván'); g.click('#cr'); g.click('.found >> nth=0'); g.fill('#ip','192.168.1.40'); g.click('#mf button'); g.click('#vo'); g.click('#rs'); g.click('#un'); print('  ',g.evaluate('log')); g.screenshot(path=SH+'00_inicio.png'); s.kill()
