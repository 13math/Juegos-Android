// Partida por wifi: el móvil anfitrión guarda los pasos de cada ladrón y cada móvil los reproduce con el mismo motor
const A=window.App,Q=new URLSearchParams(location.hash.slice(1)),TK='eco_tok@'+location.host;
let Z=null,tok=null,ocupado=false,vuelta=0,ctl=null,clave=Q.get('k')||'',errU='',cola2=null,enviando=false,avisado='';
const guarda=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}return null};
function pide(ruta,cuerpo,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||8000),o={method:cuerpo?'POST':'GET',headers:tok?{'X-Token':tok}:{},cache:'no-store',signal:c.signal};if(cuerpo)o.body=JSON.stringify(cuerpo);else ctl=c;
  return fetch('/api/'+ruta,o).then(r=>r.json().then(j=>{clearTimeout(t);if(!r.ok){const e=new Error(j.error||'Error');e.code=r.status;throw e}return j}))}
const corte=t=>{$('red').hidden=!t;$('red').textContent=t||''};
let tA=0;const aviso2=t=>{corte(t);clearTimeout(tA);tA=setTimeout(()=>corte(''),3500)};
const orden=o=>pide('act',{turn:Z?Z.turn:0,...o}).catch(e=>aviso2(e.code?e.message:'No hay conexión con el móvil principal.'));
// los pasos se mandan de uno en uno; si la red falla, se insiste con lo último
function manda(){cola2={a:'mov',turn:g.turno,mov:g.jug[uno()].mov.join('')};suelta()}
function suelta(){if(enviando||!cola2)return;const o=cola2;cola2=null;enviando=true;pide('act',o).then(()=>{enviando=false;suelta()},e=>{enviando=false;if(!e.code){cola2=cola2||o;setTimeout(suelta,900)}else if(e.code==400&&o.a=='fin')aviso2(e.message)})}
function escucha(id){if(!tok||id!=vuelta)return;pide('poll?v='+(Z?Z.v:0),null,16000).then(s=>{if(id!=vuelta)return;if($('red').textContent.startsWith('Sin con'))corte('');Z=s;aplica();escucha(id)},e=>{if(id!=vuelta)return;
  if(e.code==403){tok=null;Z=null;g=null;guarda(TK,null);errU=e.message;entrada();return}corte('Sin conexión con el móvil principal. Reintentando…');setTimeout(()=>escucha(id),1200)})}
function conecta(){vuelta++;if(ctl)ctl.abort();escucha(vuelta)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tok){if(Z)Z.v=0;conecta()}});
function une(n){pide('join',{name:n,key:clave}).then(r=>{tok=r.token;guarda(TK,tok);guarda('eco_nombre',n);errU='';conecta()},e=>{errU=e.code?e.message:'No hay conexión con el móvil principal.';entrada()})}
function entrada(){$('capa').className='v ini';$('capa').innerHTML=`<div id="logo"><canvas id="lg"></canvas></div><div style="display:flex;flex-direction:column;gap:12px">${errU?`<div class="err">${esc(errU)}</div>`:''}<label for="nm">Tu nombre</label><input class="campo" id="nm" maxlength="14" autocomplete="off" value="${esc(guarda('eco_nombre')||'')}"><button class="b" data-a="unir"><span class="t">Entrar</span></button></div>`}
const P=id=>Z.players.find(p=>p.id==id)||{name:'?'},soy=()=>Z.me==Z.host,actual=()=>Z.thieves[Z.act],reto=()=>Z.mode=='reto';modo='solo';
// ---------- sala ----------
let salaH='',qrC={};
function qr(u){if(!qrC[u]){const q=qrcode(0,'M');q.addData(u);q.make();qrC[u]=q.createSvgTag({cellSize:4,margin:0,scalable:true})}return qrC[u]}
function sala(){const h=soy(),u=(Z.urls||[])[0],n=Z.players.length,b=(k,v,on,t)=>`<button data-c="${k}" data-v="${v}" class="${on?'on':''}" ${h?'':'disabled'}>${t}</button>`;
  const x=`<div class="p" style="flex:1;min-height:0"><h2>Sala de ${esc(P(Z.host).name)}</h2><div class="rol lleno">
    ${u?`<div class="fila" style="align-items:center;gap:14px"><div class="qr">${qr(u)}</div><p>Los demás, en la misma wifi, abren Eco o escanean este código.</p></div><p class="dir"><span class="sub" style="display:block">O escriben esta dirección en el navegador</span>${esc(u.replace('http://',''))}</p>`:'<div class="err">Conecta este móvil a una wifi, o activa su punto de acceso, para que entren los demás.</div>'}
    <div>${Z.players.map((p,i)=>`<div class="jug${p.on?'':' off'}"><i class="dot" style="background:${COL[est][i%5]}"></i><span>${esc(p.name)}${p.id==Z.me?' (tú)':''}</span>${h&&p.id!=Z.me?`<button data-x="${p.id}" aria-label="Sacar a ${esc(p.name)}">✕</button>`:''}</div>`).join('')}</div>
    <h3>Cómo juegan</h3><div class="seg">${[['equipo','Colaborar'],['reto','Duelo']].map(k=>b('mode',k[0],Z.mode==k[0],k[1])).join('')}</div><p class="sub">${{equipo:'Cada persona es un ladrón y entran por turnos en el mismo atraco. Al terminar, tu ladrón se queda como eco y repite tus pasos mientras juegan los demás.',reto:'Cada persona juega el mismo museo entero en su móvil, a la vez y sin ver a las demás. Gana quien lo vacíe con menos ladrones. Si empatan, cuentan los movimientos y después las veces que los pillaron.'}[Z.mode]}</p>
    <h3>Nivel</h3><div class="seg">${Object.keys(NN).map(k=>b('level',k,Z.level==k,NN[k])).join('')}</div>
    ${Z.level=='propia'?AJ.filter(a=>a[0]>1).map(a=>`<button class="aj" role="switch" aria-checked="${!!(Z.custom&a[0])}" data-c="custom" data-v="${cambia(Z.custom,a[0])}" ${h?'':'disabled style="opacity:1"'}><span>${a[1]}<small>${a[2]}</small></span><i></i></button>`).join(''):''}${ajSalir(Z.exit,`data-c="exit" data-v="${Z.exit?0:1}" ${h?'':'disabled style="opacity:1"'}`)}${h?`<label for="sem">Código o palabra para repetir un museo</label><input class="campo" id="sem" maxlength="24" autocomplete="off" placeholder="Vacío, al azar">`:''}</div>
    ${h?`<button class="b" data-a="empezar" ${n<2?'disabled':''}><span class="t">${n<2?'Falta gente':'Empezar'}</span></button>`:`<p style="text-align:center">Esperando a que ${esc(P(Z.host).name)} empiece…</p>`}</div>`;
  if(x==salaH&&$('capa').className=='v ini')return;salaH=x;const r=document.querySelector('.rol'),y=r?r.scrollTop:0,sm=$('sem')?$('sem').value:'';$('capa').className='v ini';$('capa').innerHTML=x;document.querySelector('.rol').scrollTop=y;if($('sem'))$('sem').value=sm;if(h)prepara(flDe(Z.level,Z.custom,Z.exit),true)}
let creando=false;
async function arranca(){if(creando)return;creando=true;const tx=$('sem')?$('sem').value:'';try{const m=await elige(Z.level,Z.custom,Z.mode,tx,Z.exit);const{_d,...q}=m;salaH='';await orden({a:'host.start',museum:q,max:m.par+2});if(Z.phase=='lobby')sala()}finally{creando=false}}
// ---------- partida ----------
const textoRed=n=>`<span class="mu">Ladrón ${n+1} de ${Z.max}</span><span>, se puede con ${g.m.par}</span>`;
function carga(){const m=Z.museum,ac=actual(),yo=ac.who==Z.me,vivo=yo&&Z.phase=='play';
  g={red:true,m,nom:Z.players.map(p=>p.name),jug:Z.thieves.map(t=>({mov:t.mov.split('').map(Number),de:Z.players.findIndex(p=>p.id==t.who)})),ronda:Z.round,turno:Z.turn,act:Z.act,t0:ac.from,mio:yo,max:Z.max,t:ac.from,fase:vivo?'juega':'mira',visto:false};
  const mov=g.jug[uno()].mov;if(!vivo)mov.length=Math.min(mov.length,ac.from);g.fr=simula(m,g.jug);if(vivo)g.t=mov.length;cola=null;cierra();pinta();
  if(!novedades(vivo?'teToca':'mirar')&&vivo)teToca();
  if(vivo&&(g.t==m.T||fuera()||g.fr[g.t].ls[uno()].preso)){cierra();g.fase='sigue';sigue()}}
function teToca(){g.fase='pausa';if(navigator.vibrate)navigator.vibrate(60);nota([[1568,0,.4],[3136,0,.25]]);const n=uno();panel(`<h2>Te toca, ${esc(P(Z.me).name)}</h2><p>${g.t0?`Te liberaron de la garita y te quedan ${g.m.T-g.t0} pasos.`:n?'Los ladrones anteriores repiten lo que hicieron.':'Eres el primer ladrón.'}</p><button class="b" data-a="ya"><span class="t">Entrar al museo</span></button>`)}
function aplica(){if(!Z)return;if(Z.phase=='lobby'){if(pz){clearInterval(pz.r);pz=null}g=null;anim=null;ocupado=false;sala();return}
  if(reto())return aplicaReto();
  if(ocupado)return;if(!g||g.ronda!=Z.round){if(g&&g.fase=='rebobina')return;anim=null;carga()}
  else if(g.turno!=Z.turn){if(pz){clearInterval(pz.r);pz=null}ocupado=true;anim=null;rebobina(()=>{ocupado=false;carga();aplica()},actual().from);return}
  if(g.fase=='mira')persigue();
  if(g.acabado&&Z.phase!='play'){if(g.visto!=Z.phase){g.visto=Z.phase;if(Z.phase=='res')resumen();else{ocupado=true;g.fin=g.t;const f=()=>{ocupado=false;resumen();aplica()};Z.sol?solucion(f):peli(f)}}else if(g.fase=='pausa')resumen()}
  const c=P(actual().who),k=Z.turn+c.id;if(soy()&&c.on===false&&Z.phase=='play'&&c.id!=Z.me&&avisado!=k){avisado=k;dudas(`<h2>${esc(c.name)} se desconectó</h2><p>Puedes esperar a que vuelva o pasar su turno.</p><div class="fila"><button class="b s" data-b="no"><span class="t">Esperar</span></button><button class="b" data-b="skip"><span class="t">Pasar turno</span></button></div>`)}else if(c.on!==false&&avisado==k){avisado='';cierra2()}}
// quien mira sigue los pasos de quien juega
function persigue(){if(!g||ocupado||anim||g.fase!='mira'||g.turno!=Z.turn)return;const nu=actual().mov.split('').map(Number),mv=g.jug[uno()].mov;let c=0;while(c<nu.length&&c<mv.length&&nu[c]==mv[c])c++;
  if(g.t>c)return anda(g.t,g.t-1,110,()=>{pinta();persigue()});
  if(mv.length!=nu.length||c<nu.length){mv.splice(0,mv.length,...nu);g.fr=simula(g.m,g.jug)}
  if(g.t<nu.length)return anda(g.t,g.t+1,190,()=>{pinta();persigue()});
  if(Z.phase!='play'){g.fase='sigue';sigue()}}
function finRed(){g.fase='pausa';g.acabado=true;pinta();const f=g.fr[g.t];if(g.mio&&Z.phase=='play'&&Z.turn==g.turno){const pe=pendiente();cola2={a:'fin',turn:g.turno,mov:g.jug[uno()].mov.join(''),all:botin(f).length==g.m.L.length,...(pe?{free:pe.i,from:pe.t}:{})};suelta()}aplica()}
let resH='';
function resumen(){g.fase='pausa';const f=g.fr[g.t],b=botin(f),yo=g.mio||soy(),q=esc(P(actual().who).name),h=esc(P(Z.host).name),bt=(a,t,s)=>`<button class="b${s?' s':''}" data-a="${a}"><span class="t">${t}</span></button>`,fila=(...x)=>`<div class="fila">${x.join('')}</div>`;let x;
  if(Z.phase=='res'&&Z.pend>=0)x=`<h2>¡Rescate!</h2><p>${esc(P(Z.thieves[Z.pend].who).name)} recupera a su ladrón y juega los ${g.m.T-Z.pendFrom} pasos que le quedan.</p>${yo?fila(bt('rep2','Repetir',1),bt('sig2','Seguir')):`<p>Decide ${q}.</p>`}`;
  else if(Z.phase=='res'){const mas=Z.thieves.length<Z.max;x=`<h2>${b.length?`${g.m.X.length?'Fuera':'Llevan'} ${b.length} de ${g.m.L.length} piezas`:'Todavía nada'}</h2><p>${mas?'Entra otro ladrón o se repite este.':'No quedan más ladrones.'}</p>${yo?fila(bt('rep2','Repetir',1),mas?bt('sig2','Otro ladrón'):bt('mis2','De nuevo'))+(mas?'':bt('sol2','Ver solución',1)):`<p>Decide ${q}.</p>`}`}
  else{const n=Z.thieves.length,fin=soy()?fila(bt('sala2','Sala',1),bt('empezar','Otro museo')):`<p>Espera a que ${h} elija otro museo.</p>`;
    x=Z.sol?`<h2>Así se podía</h2><p>Con ${cuantos(g.m.par)}. Este museo ya no da estrellas.</p>${fin}`:`<h2>¡Museo vacío!</h2>${estrellas(n,g.m,Z.seen)}<p>${elogio(n,g.m)}</p>${verCodigo(g.m)}${fin}`}
  if(x!=resH||!$('capa').innerHTML){resH=x;panel(x)}}
// ---------- duelo (en la sala, modo reto): cada quien juega aquí y solo manda su resultado ----------
const mio=()=>P(Z.me);
function aplicaReto(){if(!g||g.ronda!=Z.round){if(pz){clearInterval(pz.r);pz=null}anim=null;ocupado=false;g={m:Z.museum,niv:Z.level,reto:true,ronda:Z.round,jug:[],act:0,t0:0,max:Z.max,fase:'pausa',t:0};cierra();entra();if(Z.phase=='race'&&!mio().done)novedades('ya')}
  if(Z.phase=='over'){if(!g.visto){g.visto=true;if(pz){clearInterval(pz.r);pz=null}anim=null;cierra2();g.fase='pausa';pinta()}if(!ocupado)finReto()}else if(mio().done){g.fase='pausa';espera()}}
const entrega=ok=>{const b=balance();g.fase='pausa';orden({a:'race',round:Z.round,ok,...b,mov:g.jug.map(j=>j.mov.join(''))})};
function repasa(i){const p=Z.players[i];if(!p||!p.mov)return;ocupado=true;repite({...p,mov:p.mov.map(m=>m.split('').map(Number))},()=>{ocupado=false;resH='';aplica()})}
function espera(){const x=`<h2>Resultado entregado</h2><div>${Z.players.map((p,i)=>`<div class="jug${p.on?'':' off'}"><i class="dot" style="background:${COL[est][i%5]}"></i><span>${esc(p.name)}</span><small>${p.done?'Listo':p.on?'Jugando…':'Sin conexión'}</small></div>`).join('')}</div>${soy()?'<button class="b s" data-a="cerrar"><span class="t">Cerrar el duelo</span></button>':'<p>El resultado sale cuando acaben todos.</p>'}`;if(x!=resH||!$('capa').innerHTML){resH=x;panel(x)}}
function finReto(){const x=podio(Z.players)+`<button class="b s" data-a="solR"><span class="t">Ver solución</span></button>${soy()?'<div class="fila"><button class="b s" data-a="sala2"><span class="t">Sala</span></button><button class="b" data-a="empezar"><span class="t">Otro museo</span></button></div>':`<p>Espera a que ${esc(P(Z.host).name)} elija otro museo.</p>`}`;if(x!=resH||!$('capa').innerHTML){resH=x;panel(x)}}
function dudas(x){$('capa2').className='v';$('capa2').innerHTML=`<div class="p">${x}</div>`}
function cierra2(){$('capa2').className='';$('capa2').innerHTML=''}
const fueraDeAqui=()=>{vuelta++;tok=null;guarda(TK,null);if(A)A.salir();else{Z=null;g=null;clave='';errU='Saliste de la partida.';cierra2();entrada()}};
$('capa2').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.b;cierra2();if(k=='skip')orden({a:'skip'});if(k=='rinde')entrega(false);if(k=='si'){if(tok&&Z&&!soy())pide('act',{a:'leave'},1500).then(fueraDeAqui,fueraDeAqui);else fueraDeAqui()}};
window.atras=()=>{if($('capa2').className)return cierra2();if(!Z)return fueraDeAqui();dudas(`<h2>¿Salir de la partida?</h2><p>${soy()?'Se acabará para todos.':'Los demás pueden seguir.'}</p><div class="fila"><button class="b s" data-b="no"><span class="t">Seguir</span></button><button class="b" data-b="si"><span class="t">Salir</span></button></div>${Z.phase=='race'&&!mio().done?'<button class="b s" data-b="rinde"><span class="t">Rendirse en este museo</span></button>':''}`)};
window.boton2=b=>{const d=b.dataset;if(d.c){const v=d.c=='custom'?+d.v:d.v;orden({a:'host.config',[d.c]:v});return}if(d.x){orden({a:'host.remove',id:d.x});return}
  const F={unir(){const n=$('nm').value.trim();if(n)une(n);else{errU='Escribe tu nombre.';entrada()}},empezar:arranca,teToca,mirar(){cierra();g.fase='mira';pinta();aplica()},sig2:()=>orden({a:'next'}),rep2:()=>orden({a:'redo'}),mis2:()=>orden({a:'again'}),sala2:()=>orden({a:'host.lobby'}),sol2:()=>orden({a:'sol'}),entrega:()=>entrega(true),rinde:()=>entrega(false),cerrar:()=>orden({a:'close'}),solR(){ocupado=true;solucion(()=>{ocupado=false;resH='';aplica()})}};if(F[d.a])F[d.a]()};
tok=guarda(TK);const n0=Q.get('n');entrada();
if(clave)une(n0||guarda('eco_nombre')||'Anfitrión');else if(tok)conecta();else if(n0)une(n0);
