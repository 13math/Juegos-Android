"""Partida real: varios navegadores con tamaño de móvil contra el mismo servidor, tocando los botones."""
import subprocess,time,random,sys,os,glob
from playwright.sync_api import sync_playwright
mode,N,BOTS,seed=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); random.seed(seed)
env={k:v for k,v in os.environ.items() if k not in('JAVA_TOOL_OPTIONS','_JAVA_OPTIONS')}
srv=subprocess.Popen(['java','-cp','build/t:/usr/share/java/com.android.json.jar','app.fan.secrethitler.Run',mode],stdout=subprocess.PIPE,text=True,env=env); print(srv.stdout.readline().strip())
U='http://127.0.0.1:8765/'; shots=sys.argv[5]; os.makedirs(shots,exist_ok=True); done=set(); errs=[]
def shot(pg,n):
    if n in done: return
    done.add(n); pg.wait_for_timeout(600); pg.screenshot(path=f'{shots}/{n}.png')
NM=['Marta','Iván','Noelia','Yeray','Acoraida','Juan Ramón','Lucía','Sergio','Pino','Dani']
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pages=[]
    for i in range(N):
        c=b.new_context(viewport={'width':360,'height':[740,640][i%2]},device_scale_factor=2,has_touch=True,is_mobile=True); pg=c.new_page()
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'favicon' not in m.text and errs.append(m.text+str(m.location)))
        if i==0: pg.goto(U+'#k=KEY&n='+NM[0])
        else:
            pg.goto(U)
            if i==1: shot(pg,'01_entrar')
            pg.fill('#nm',NM[i]); pg.click('text=Entrar en la sala')
        pg.wait_for_selector('#ls .li'); pages.append(pg)
    H=pages[0]
    for _ in range(BOTS): H.click('text=Añadir un jugador'); H.wait_for_timeout(120)
    H.click('text=Ajustes'); shot(H,'02_ajustes'); H.click('[data-v="60"]'); H.wait_for_timeout(200); assert H.evaluate('S.cfg.debate')==60; H.click('text=Cerrar'); H.evaluate('window.RAPIDO=.06'); nseen=0; auto=0
    shot(H,'02_sala'); shot(pages[1],'03_sala_invitado'); H.click('text=Empezar la partida')
    for i,pg in enumerate(pages):
        pg.click('text=Ver mi rol'); 
        if i==0: shot(pg,'04_dorso')
        pg.click('.roleback'); r=pg.evaluate('S.me.role'); shot(pg,'05_rol_'+r); pg.click('text=Ya lo sé'); 
    t0=time.time(); last=None; stuck=0
    while True:
        st=H.evaluate('({p:S.phase,t:S.turn,l:S.lib,f:S.fas,k:S.tracker})')
        if st['p']=='over': break
        if st!=last: last=st; stuck=time.time()
        assert time.time()-stuck<40,('atascado',st,[pg.evaluate('document.getElementById("pn").innerText') for pg in pages])
        for pg in pages:
            e=pg.evaluate('ann?ann.t+(ann.t=="vote"?ann.ok:ann.t=="policy"?ann.p:""):""')
            if e: shot(pg,'10_aviso_'+e); pg.evaluate('document.querySelector(".tap")&&document.querySelector(".tap").click()'); continue
            ph=pg.evaluate('S.phase')
            if ph=='night':
                if pg is H and pg.evaluate('night.i')<0: assert not BOTS; print('antes de reconocerse, compañeros a la vista:',sum(x.evaluate('S.players.filter(p=>p.role&&p.id!==S.me.id).length') for x in pages)); shot(pages[1],'06_noche_otros'); shot(pg,'06_noche_inicio'); pg.click('[data-a=nstart]')
                elif pg is H and pg.evaluate('night.i')==1: shot(pg,'07_noche_voz')
                elif pg is H and pg.evaluate('night.i')==3: pg.click('text=Continuar'); pg.wait_for_timeout(400); print('después, fascistas que ven a los suyos:',[x.evaluate('S.players.filter(p=>p.role&&p.id!==S.me.id).length') for x in pages],[x.evaluate('S.me.role') for x in pages])
                continue
            if ph=='debate':
                shot(pg,'33_debate'+('_anfitrion' if pg is H else ''))
                if pg is H and auto==0: auto=1; l=pg.evaluate('left()'); pg.click('[data-a=more]'); pg.wait_for_timeout(400); assert pg.evaluate('left()')>l+50,'+1'; continue
                if not pg.evaluate('S.me.ready||S.me.dead'): pg.locator('[data-a=rdy]').click(timeout=1500)
                continue
            if not pg.evaluate('need()'): 
                ph=pg.evaluate('S.phase'); dead=pg.evaluate('S.me.dead'); shot(pg,'30_espera_'+('muerto' if dead else ph)); continue
            ph=pg.evaluate('S.phase'); Q=lambda s:pg.locator('#pn '+s)
            try:
                if ph=='vote': shot(pg,'20_voto'); Q('.ballot.ja' if random.random()<.62 else '.ballot.nein').click(timeout=1500); shot(pg,'21_votado')
                elif ph in('nominate','investigate','special','kill'):
                    shot(pg,'22_'+ph); c=pg.locator('.seat.can'); c.nth(random.randrange(c.count())).click(timeout=1500); shot(pg,'23_'+ph+'_sel'); Q('.go').click(timeout=1500)
                    if ph=='kill': shot(pg,'24_confirmar'); pg.click('#ov >> text=Ejecutar >> nth=-1',timeout=1500)
                elif ph in('presDiscard','chanEnact','peek','investigated'):
                    if not pg.evaluate('shown'): shot(pg,'25_'+ph+'_tapado'); Q('[data-a=show]').click(timeout=1500)
                    if pg.locator('#pn [data-a=veto]').count() and random.random()<.6: shot(pg,'27_puede_veto'); Q('[data-a=veto]').click(timeout=1500); continue
                    if ph in('presDiscard','chanEnact'): l=Q('button.law'); l.nth(random.randrange(l.count())).click(timeout=1500)
                    shot(pg,'26_'+ph); Q('.btn.go').last.click(timeout=1500)
                elif ph=='veto': shot(pg,'28_veto'); Q('[data-a=%s]'%random.choice(['vyes','vno'])).click(timeout=1500)
            except Exception as ex:
                if 'Timeout' not in str(ex): raise
        H.wait_for_timeout(60)
        if st['t']>12 and 'm' not in done:
            done.add('m'); 
            if not pages[1].evaluate('!!ann'): pages[1].click('text=Más'); shot(pages[1],'40_menu'); pages[1].click('text=Historial de'); shot(pages[1],'41_historial'); pages[1].evaluate('win="rules",draw()'); shot(pages[1],'42_reglas'); pages[1].evaluate('win=null,draw()')
        if st['t']>16 and 'r' not in done: done.add('r'); pages[2].reload(); pages[2].wait_for_selector('#pn h2')
    time.sleep(.5)
    for pg in pages[:2]: pg.evaluate('queue=[];ann=null;draw()')
    shot(H,'50_final'); print('fin',H.evaluate('[S.winner,S.reason,S.lib,S.fas,S.round]'),round(time.time()-t0),'s')
    H.click('text=Jugar otra partida'); pages[1].wait_for_selector('#ls .li'); print('sala de nuevo',pages[1].locator('.li').count()); print('errores',errs)
finally: srv.kill()
