"""Cuenta animaciones y redibujos de la ventana al teclear el PIN y al cambiar ajustes."""
import subprocess,os
from playwright.sync_api import sync_playwright
env={k:v for k,v in os.environ.items() if k not in('JAVA_TOOL_OPTIONS','_JAVA_OPTIONS')}
s=subprocess.Popen(['java','-Dlocal=1','-cp','build/t:/usr/share/java/com.android.json.jar','app.fan.secrethitler.Run','fast'],stdout=subprocess.PIPE,text=True,env=env); s.stdout.readline()
W="""()=>{window.an=0;window.rd=0;document.addEventListener('animationstart',()=>an++,true);new MutationObserver(m=>m.forEach(x=>{if(x.target.id==='ov'&&x.addedNodes.length)rd++})).observe(document.getElementById('ov'),{childList:true})}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_context(viewport={'width':360,'height':600},has_touch=True,is_mobile=True).new_page()
    g.goto('http://127.0.0.1:8765/#k=KEY&l=1'); g.wait_for_selector('#pn1')
    for n in 'ABCDE': g.fill('#pn1','J'+n); g.click('text=Añadir >> nth=0'); g.wait_for_selector(f'#ls >> text=J{n}')
    g.evaluate(W); R=lambda:g.evaluate('(()=>{var r=[an,rd];an=rd=0;return r})()')
    g.click('text=Ajustes'); g.wait_for_timeout(400); R(); g.evaluate("document.querySelector('#ov .box').scrollTop=60"); g.click('[data-v="300"]'); g.wait_for_timeout(500); r=R(); print('ajustes: animaciones',r[0],'desplazamiento',g.evaluate("document.querySelector('#ov .box').scrollTop")); assert r[0]==0
    g.click('text=Cerrar'); g.click('#br button'); g.click('[data-a=open]'); g.wait_for_selector('.keys'); g.wait_for_timeout(400); R()
    for d in '12345': g.click(f'[data-a=key][data-id="{d}"]'); g.wait_for_timeout(120)
    g.click('[data-id="←"]'); g.click('[data-a=key][data-id="9"]'); g.wait_for_timeout(300); r=R(); t=g.inner_text('.pin').split(); print('teclear PIN: animaciones',r[0],'redibujos',r[1],t); assert r==[0,0] and t==list('1239')
    g.click('[data-a=pinok]'); g.wait_for_selector('.rolecard'); g.wait_for_timeout(600); R(); g.wait_for_timeout(8000); r=R(); print('carta abierta 8 s: animaciones',r[0],'redibujos',r[1]); assert r==[0,0]
finally: s.kill()
