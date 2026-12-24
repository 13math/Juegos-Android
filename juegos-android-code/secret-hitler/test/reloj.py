import subprocess,os,json,urllib.request,time
env={k:v for k,v in os.environ.items() if k not in('JAVA_TOOL_OPTIONS','_JAVA_OPTIONS')}
def srv(*a): s=subprocess.Popen(['java','-Dlocal=1','-cp','build/t:/usr/share/java/com.android.json.jar','app.fan.secrethitler.Run','normal',*a],stdout=subprocess.PIPE,text=True,env=env); s.stdout.readline(); return s
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def R(p,b=None): return json.loads(op.open(urllib.request.Request('http://127.0.0.1:8765/api/'+p,data=b and json.dumps(b).encode(),headers={'X-Token':'KEY'}),timeout=20).read())
A=lambda **k:R('act',k); V=lambda q='':R('poll?v=0'+q)
s=srv()
for n in 'ABCDE': A(a='host.add',name=n)
A(a='host.config',debate=3,ritual=False,pin=False); A(a='host.start')
for p in V()['players']: A(a='ready',**{'as':p['id']})
v=V(); c=[p['id'] for p in v['players'] if p['eligible']][0]; A(a='nominate',id=c,**{'as':v['pres']}); A(a='host.votes',turn=V()['turn'],nein={}); A(a='discard',i=0,**{'as':v['pres']}); A(a='enact',i=0,**{'as':c})
time.sleep(.4); v=V(); t=time.time(); print('debate',v['phase'],v['left']); assert v['phase']=='debate' and 2000<v['left']<=3000
s.kill(); s.wait(); s=srv('resume'); time.sleep(.5); v=V(); print('tras reanudar',v['phase'],v['left']); assert v['phase']=='debate' and v['left']>800
t=time.time()
while V()['phase']=='debate': time.sleep(.1)
print('se cierra solo a los',round(time.time()-t,1),'s; sigue en',V()['phase']); s.kill()
