const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=i=>document.getElementById(i),cv=$('cv');
const NOMBRES=['Museo de la Siesta','Museo del Botón Perdido','Galería del Bostezo','Museo de lo Ajeno','Palacio del Jarrón','Museo del Paraguas','Casa de la Cuchara','Museo del Lunes','Galería Torcida','Museo del Calcetín'];
const PZ={5:'diamante',3:'corona',2:'cuadro',1:'jarrón'},JN=['Jugador 1','Jugador 2'];
// qué trae cada nivel: 1 salir con el botín, 2 escondites, 4 más activadores, 8 alarma y cebos, 16 cámaras, 32 garita y rescates, 64 cámaras que giran
const NIVEL={facil:3,normal:47,dificil:127},NN={facil:'Fácil',normal:'Normal',dificil:'Difícil',propia:'Personalizada'};
const AJ=[[1,'Salir con el botín','Hay 14 pasos en vez de 10'],[2,'Escondites','Plantas donde nadie te ve'],[4,'Más activadores','Palancas y placas dobles'],[8,'Alarma y cebos','El guardia nota que falta algo'],[16,'Cámaras','Se sabotean con un puzle'],[64,'Cámaras que giran','Cambian de lado cada dos pasos'],[32,'Garita y rescates','Puedes liberar a quien pillen']];
let modo='solo',propia=127,salir=true,vistos={},mudo=false;
let g=null,cola=null,anim=null;
try{mudo=!!localStorage.eco_mudo;propia=+(localStorage.eco_propia2??127);salir=localStorage.eco_salir!='0'}catch(e){}
const col=()=>g.jug.map((_,i)=>COL[est][i%5]);
const uno=()=>g.act;   // ladrón que se mueve: el último en entrar o uno recién liberado
const botin=f=>logradas(g.m,f).map(([k])=>g.m.L[k].v);
const lista=a=>{const p=a.map(v=>(v==3?'la ':'el ')+PZ[v]);return p.length>1?p.slice(0,-1).join(', ')+' y '+p.at(-1):p[0]};
const flDe=(niv,pr,sal=salir)=>(NIVEL[niv]??pr)&~1|(sal?1:0); // la regla de salir va aparte y vale para cualquier nivel
// no hay cámaras que giren si no hay cámaras
const cambia=(v,b)=>{v^=b;return b==64&&v&64?v|16:b==16&&!(v&16)?v&~64:v};
// sin texto, un museo al azar; con texto, el de ese código o palabra
async function elige(niv,pr,md,texto,sal){const fl=flDe(niv,pr,sal),v=md!='solo',p=lee(texto||'',fl,v);
  const q=p?fabrica(p,0):toma(fl,v);const t=setTimeout(()=>panel('<h2>Preparando el museo…</h2><p>Se comprueba que se pueda vaciar.</p>'),180);const m=await q;clearTimeout(t);return m}
let pedido=0;
async function empieza(niv,mismo,texto){const n=++pedido,m=mismo?g.m:await elige(niv,propia,modo,texto);if(n!=pedido)return;
  g={...(mismo?{reto:g.reto,ronda:g.ronda,duelo:g.duelo,av:g.av}:{duelo:modo=='duelo'?{j:0,res:[]}:null}),m,niv,jug:[],act:0,t0:0,max:m.par+2,fase:'pausa',t:0};cierra();entra();if(!mismo&&!novedades(g.duelo?'turno':'ya')&&g.duelo)turno()}
// explica lo que todavía no había salido
function novedades(sigue){const nue=AJ.filter(a=>g.m.fl&a[0]&&!vistos[a[0]]);if(!nue.length)return false;nue.forEach(a=>vistos[a[0]]=1);g.fase='pausa';pinta();
  panel(`<h2>Qué hay en este museo</h2><div class="rol">${fichas(nue.map(a=>a[0]))}</div><button class="b" data-a="${sigue}"><span class="t">Entendido</span></button>`);return true}
const FI={0:[['placa','Una placa abre las puertas de su color mientras alguien la pisa.'],['guardia','Los guardias ven dos casillas. Si pillan a un ladrón, suelta lo que lleva, y ese guardia se lo lleva.'],['soltar','Puedes soltar el botín o un cebo, y otro ladrón que pase después lo recogerá. Cuesta un paso. Si un guardia lo encuentra, lo devuelve a su sitio.']],
  1:[['salida','El botín solo cuenta si lo sacas por la entrada o por la ventana. Al elegir nivel puedes quitar esta regla, y entonces basta con coger todas las piezas.']],2:[['escondite','Detrás de una planta no te ven ni guardias ni cámaras.']],
  4:[['palanca','Una palanca deja la puerta abierta hasta el final.'],['doble','Las placas con dos puntos hay que pisarlas a la vez.']],
  8:[['alarma','Si quitas una pieza, el guardia más cercano va hacia allí y ya no vuelve a su ronda.'],['cebo','Si llevas un cebo, se queda en su lugar y nadie se entera. En Difícil alguno está demasiado lejos y es una trampa.']],
  16:[['camara','Las cámaras no atrapan, pero avisan al guardia más cercano.'],['terminal','Sabotéalas aquí con un puzle. Se apagan cinco pasos.']],
  64:[['gira','Algunas cámaras giran cada dos pasos. El contorno muestra hacia dónde mirarán y parpadea justo antes.']],
  32:[['garita','A quien pillan lo encierran aquí. Llega hasta la puerta y libéralo con un puzle: jugará los pasos que le queden.'],['ronda','Tras encerrar a alguien, el guardia hace una ronda de alerta y ve una casilla más. Si lo sorprendes cerrando, se queda sin sentido y lo olvida todo.']]};
const fichas=l=>`<div class="fi">${l.flatMap(k=>FI[k]).map(f=>`<img alt="" src="${icono(f[0])}"><p>${f[1]}</p>`).join('')}</div>`;
function entra(){const n=g.jug.length;g.jug.push({mov:[]});g.act=n;g.t=g.t0=0;g.fr=simula(g.m,g.jug);g.fase='juega';cola=null;pinta()}
// a quién acaban de liberar y todavía no ha jugado los pasos que le quedan
function pendiente(){for(let t=1;t<g.t;t++)for(const e of g.fr[t].ev)if(e.e=='libera')for(const i of e.j)if(g.jug[i].mov.length<=t&&!g.fr[t].ls[i].preso)return{i,t}; // si lo pillan en el mismo paso, sigue preso
  return null}
function retoma(i,t){const v=g.jug[i].mov;while(v.length<t)v.push(4);g.act=i;g.t=g.t0=t;g.fr=simula(g.m,g.jug);g.fase='juega';cola=null;pinta()}
// ---------- duelo: cada quien vacía el mismo museo por su cuenta y se comparan los resultados. Aquí por turnos; por wifi, a la vez ----------
function turno(){const j=g.duelo.j;g.fase='pausa';panel(`<h2>${j?'Pásale el móvil a Jugador 2':'Empieza Jugador 1'}</h2><p>${j?'Es el mismo museo y empieza de cero. El resultado de Jugador 1 sale al final.':'Vacía el museo entero con los menos ladrones que puedas. Después lo intenta Jugador 2, que no debe mirar.'}</p><button class="b" data-a="ya"><span class="t">Entrar al museo</span></button>`)}
const balance=()=>{const f=g.fr[g.t];return{n:g.jug.length,steps:g.jug.reduce((a,j)=>a+j.mov.filter(d=>d!=4).length,0),caught:g.fr.slice(0,g.t+1).reduce((a,x)=>a+x.ev.filter(e=>e.e=='pillado').length,0),pieces:logradas(g.m,f).length}};
const cuenta=b=>`${cuantos(b.n)}, ${b.steps} movimientos y ${b.caught==1?'una captura':b.caught?b.caught+' capturas':'ninguna captura'}`;
const queda=p=>p.ok?[0,p.n,p.steps,p.caught]:[1,-p.pieces,0,0],compara=(a,b)=>{const x=queda(a),y=queda(b);for(let i=0;i<4;i++)if(x[i]!=y[i])return x[i]-y[i];return 0};
// l: resultados con nombre
function podio(l){const o=l.map((p,i)=>({p,i})).sort((a,b)=>compara(a.p,b.p)),w=o.filter(x=>!compara(x.p,o[0].p));
  return`<h2>${!o[0].p.ok?'Nadie lo vació':w.length>1?'Empate':'Gana '+esc(o[0].p.name)}</h2><div class="rol">${o.map(x=>`<div class="jug"><i class="dot" style="background:${COL[est][x.i%5]}"></i><span>${esc(x.p.name)}<small class="sub" style="display:block">${x.p.ok?cuenta(x.p):x.p.done?`Se rindió con ${x.p.pieces} de ${g.m.L.length} piezas`:'No acabó'}</small></span>${x.p.ok&&x.p.mov&&x.p.mov.length?`<button class="ver" data-r="${x.i}" aria-label="Ver la repetición de ${esc(x.p.name)}">▶ Ver</button>`:''}</div>`).join('')}</div>${verCodigo(g.m)}`}
function ganaDuelo(){panel(`<h2>¡Museo vacío!</h2><p>Lo hiciste con ${cuenta(balance())}.</p><div class="fila"><button class="b s" data-a="mis"><span class="t">Mejorarlo</span></button><button class="b" data-a="entrega"><span class="t">Entregar</span></button></div>`)}
function apunta(ok){const d=g.duelo;d.res[d.j]={name:JN[d.j],done:true,ok,...balance(),mov:g.jug.map(j=>j.mov.slice())};if(d.j)return finDuelo();d.j=1;rebobina(()=>{g.jug=[];entra();turno()})}
// repetición de cómo vació el museo una persona, desde el resultado del duelo. p: su resultado, con los pasos de cada ladrón
function repite(p,fin){const G=g;G.salta=false;
  const vive=f=>()=>{if(g===G)f()},acaba=()=>{G.rep=null;G.fase='pausa';pinta();fin()};
  G.jug=p.mov.map(m=>({mov:m.slice()}));G.act=G.t0=G.t=0;G.fr=simula(G.m,G.jug);G.fin=G.fr.findIndex(f=>logradas(G.m,f).length==G.m.L.length);if(G.fin<0)G.fin=G.m.T;G.rep=p;G.fase='final';pinta();setTimeout(vive(()=>paso()),900);
  const paso=()=>{if(G.salta)return acaba();if(G.t==G.fin)return setTimeout(vive(acaba),1300);anda(G.t,G.t+1,330,vive(()=>{pinta();paso()}))};
  cierra()}
function finDuelo(){g.hecho=true;g.fase='pausa';panel(podio(g.duelo.res)+'<button class="b s" data-a="solD"><span class="t">Ver solución</span></button><div class="fila"><button class="b s" data-a="ini"><span class="t">Inicio</span></button><button class="b" data-a="otro"><span class="t">Otro museo</span></button></div>')}
const presos=f=>f.ls.some((l,i)=>l.preso&&l.c==g.m.J&&!f.gs.some(x=>x.m==3&&x.oc==i));
// lo que lleva encima un ladrón: 6 botín, 7 cebos (los mismos números que el movimiento de soltarlo)
const mano=(f,n)=>[...(f.lo.some(l=>l.q==n)?[6]:[]),...(f.ce.some(l=>l.q==n)?[7]:[])];
function suelta1(){if(!g||g.fase!='juega'||anim)return;const l=mano(g.fr[g.t],uno());if(l.length<2){if(l.length)mueve(l[0]);return}
  g.fase='pausa';panel('<h2>¿Qué sueltas?</h2><p>Cuesta un paso.</p><div class="fila"><button class="b" data-s="6"><span class="t">El botín</span></button><button class="b" data-s="7"><span class="t">El cebo</span></button></div><button class="b s" data-s="0"><span class="t">Nada</span></button>')}
function pinta(){const n=uno(),m=g.m;$('nom').innerHTML=`<span class="t">${g.rep?esc(g.rep.name):g.red?(g.mio?'Te toca':esc(g.nom[g.jug[n].de])):(g.duelo?JN[g.duelo.j]+', ladrón ':g.av!=null?`Nivel ${g.av+1}, ladrón `:'Ladrón ')+(n+1)+(g.t0?', liberado':'')}</span><small>${g.rep?`<span class="mu">Con ${cuantos(g.rep.n)} y ${g.rep.steps} movimientos</span>`:g.red?textoRed(n):`<span class="mu">${g.av!=null?CAP[g.av>>3][0]:NOMBRES[m.num%NOMBRES.length]}</span><span>, se puede con ${m.par}</span>`}</small>`;const T=m.T,f=g.fr[g.t];
  $('van').textContent=`${logradas(m,f).length}/${m.L.length}`;$('van').title='Piezas';
  if($('reloj').children.length!=T)$('reloj').innerHTML='<i></i>'.repeat(T);
  [...$('reloj').children].forEach((e,i)=>e.className=i<g.t?'h':'');
  $('des').disabled=!(g.fase=='juega'&&g.t>g.t0);$('esp').disabled=g.fase!='juega';const puede=!f.ls[n].preso&&g.fase=='juega'&&g.t<T,enT=puede&&m.H.includes(f.ls[n].c)&&!f.cam,enG=puede&&presos(f)&&cercaGarita(m,f.ls[n].c,f.ab);$('sab').hidden=!enT&&!enG;$('sab').firstChild.textContent=enG?'Liberar':'Sabotear';const lleva=puede?mano(f,n):[];$('dej').hidden=!lleva.length;$('bot').className=g.rep?'rep':['','tres','cuatro'][(enT||enG?1:0)+(lleva.length?1:0)];
  let s=`Te quedan ${T-g.t} pasos`;const L=f.ls[n],hay=e=>f.ev.some(x=>x.e==e&&(x.i==null||x.i==n));
  if(T-g.t==1)s='Último paso';
  if(g.t0&&g.t==g.t0)s=`Te liberaron. Te quedan ${T-g.t} pasos`;
  else if(g.t==0)s=n==0?m.X.length?'Toca una casilla vecina para moverte':'Aquí basta con coger todas las piezas':'Tus ecos repiten lo que hiciste. Aprovéchalos';
  else if(L.preso)s=m.J<0?'¡Te vieron! Ese guardia ya no vigila':'¡Te pillaron! Te llevan a la garita';
  else if(hay('libera'))s='¡Liberado! Al acabar jugará los pasos que le quedan';
  else if(enG)s='Aquí está preso un compañero. Puedes liberarlo';
  else if(hay('camara'))s='Una cámara te vio. El guardia va hacia allí';
  else if(hay('suelta'))s='Queda en el suelo. Otro ladrón podrá recogerlo después';
  else if(f.ev.some(e=>e.e=='devuelve'))s='Un guardia encontró algo y lo devolvió a su sitio';
  else if(hay('cambiazo'))s='El cebo quedó en su lugar. Nadie se enteró';
  else if(hay('alarma'))s='Notaron que falta. El guardia viene hacia aquí';
  else if(hay('saca'))s='¡Botín fuera del museo!';
  else if(hay('cebo'))s='Llevas un cebo para dar el cambiazo';
  else if(hay('coge')&&T-g.t>1)s='Ya lo llevas. También puedes soltarlo para otro ladrón';
  else if(enT)s='Desde aquí puedes sabotear las cámaras';
  else if(m.E.includes(L.c))s='Aquí detrás no te ven';
  else{const b=m.B.find(b=>b.c==L.c);if(b)s=b.t?'La puerta queda abierta hasta el final':m.B.filter(z=>z.k==b.k).length>1?'Hace falta alguien en la otra placa a la vez':'Mientras alguien pise esta placa, la puerta sigue abierta';
    else if(m.X.length&&T-g.t<=5&&f.lo.some(l=>l.q==n))s=`Te quedan ${T-g.t} pasos para salir`}
  if(g.red&&!g.mio&&g.fase!='rebobina'&&g.fase!='final')s=f.ls[n].preso?`¡Vieron a ${g.nom[g.jug[n].de]}!`:g.t==0?`Le toca a ${g.nom[g.jug[n].de]}`:`Mueve ${g.nom[g.jug[n].de]}. Quedan ${T-g.t} pasos`;
  $('pista').textContent=g.fase=='rebobina'?'El tiempo vuelve atrás…':g.rep?'Así lo hizo '+g.rep.name:g.fase=='final'?'El golpe completo':s}
function mueve(d){if(!g||g.fase!='juega')return;if(anim){cola=d;return}
  const n=uno(),T=g.m.T,L=g.fr[g.t].ls[n];if(g.t>=T||L.preso)return;if(d<4&&borde(g.m,L.c,d)==1)return;
  g.jug[n].mov[g.t]=d;g.fr=simula(g.m,g.jug);if(g.red)manda();anda(g.t,g.t+1,190,()=>{pinta();
    if(g.fr[g.t].ls[n].preso&&g.t<T){g.fase='sigue';pinta();sigue()}
    else if(g.t==T||fuera()){g.fase='sigue';pinta();setTimeout(finTurno,450)}else if(cola!=null){const c=cola;cola=null;mueve(c)}})}
const fuera=()=>logradas(g.m,g.fr[g.t]).length==g.m.L.length;
function sigue(){if(!g)return;if(g.t==g.m.T||fuera())return setTimeout(finTurno,350);anda(g.t,g.t+1,130,sigue)}
function anda(a,b,ms,fin){anim={a,b,t0:performance.now(),ms,fin};if(b>a)suena(g.fr[b].ev);else if(a>b)nota([[300+a*30,0,.05,'sine']])}
let ac=null;const nota=l=>{if(mudo||!ac)return;try{l.forEach(x=>{const t=ac.currentTime+x[1],o=ac.createOscillator(),v=ac.createGain();o.type=x[3]||'triangle';o.frequency.setValueAtTime(x[0],t);if(x[4])o.frequency.linearRampToValueAtTime(x[4],t+x[2]);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.16,t+.008);v.gain.exponentialRampToValueAtTime(.001,t+x[2]);o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+x[2]+.02)})}catch(e){}};
addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state=='suspended')ac.resume()}catch(e){}});
function suena(ev){const h=e=>ev.some(x=>x.e==e);if(h('libera'))nota([[523,0,.1],[659,.09,.1],[784,.18,.1],[1047,.27,.25]]);else if(h('pillado')){nota([[330,0,.18,'square',160],[196,.18,.3,'square',90]]);if(navigator.vibrate)navigator.vibrate(120)}
  else if(h('alarma'))nota([[880,0,.09,'square'],[660,.1,.09,'square'],[880,.2,.09,'square']]);
  else if(h('saca'))nota([[659,0,.12],[880,.1,.12],[1175,.2,.25]]);else if(h('sabotea'))nota([[700,0,.3,'sawtooth',120]]);else if(h('coge')||h('cebo')||h('suelta'))nota([[784,0,.08],[1047,.07,.14]]);
  else if(h('palanca')||h('puerta'))nota([[240,0,.08,'square'],[320,.08,.1,'square']]);else nota([[180,0,.05,'sine']])}
function deshace(){if(g.fase!='juega'||anim||g.t<=g.t0)return;g.jug[uno()].mov.length=g.t-1;if(g.red)manda();const f=simula(g.m,g.jug);anda(g.t,g.t-1,110,()=>{g.fr=f;pinta()})}
function finTurno(){if(!g||g.fase!='sigue')return;if(g.red)return finRed();const n=uno(),f=g.fr[g.t],b=botin(f),tot=g.m.L.length;g.fase='pausa';pinta();
  g.fin=g.t;
  if(b.length==tot)return peli(gana);
  const q=g.jug.length<g.max,pe=pendiente();if(pe)return panel(`<h2>¡Rescate!</h2><p>El ladrón ${pe.i+1} salió de la garita y le quedan ${g.m.T-pe.t} pasos. ${modo=='equipo'?'Los juega quien lo llevaba.':'Juégalos antes de que entre otro.'}</p><div class="fila"><button class="b s" data-a="rep"><span class="t">Repetir</span></button><button class="b" data-a="ext"><span class="t">Seguir con él</span></button></div>`);
  panel(`<h2>${b.length?`${g.m.X.length?'Fuera':'Llevan'} ${b.length} de ${tot} piezas`:g.m.X.length?'Nada fuera todavía':'Todavía no llevan nada'}</h2><p>${b.length?'Ya tienen '+lista(b)+'. ':''}${q?modo=='equipo'?'Pasa el móvil: le toca a otra persona. También pueden repetir este ladrón.':'Rebobina y entra otro ladrón, o repite este.':'No quedan más ladrones. Repite este o empieza de nuevo.'}</p><div class="fila"><button class="b s" data-a="rep"><span class="t">Repetir</span></button>${q?'<button class="b" data-a="sig"><span class="t">Otro ladrón</span></button>':'<button class="b" data-a="mis"><span class="t">De nuevo</span></button>'}</div>${g.duelo||!q&&g.reto?'<button class="b s" data-a="rinde"><span class="t">Rendirse</span></button>':q?'':'<button class="b s" data-a="sol"><span class="t">Ver solución</span></button>'+(g.av!=null?'':verCodigo(g.m))}`)}
function rebobina(fin,hasta=0){cierra();g.fase='rebobina';pinta();(function r(){if(!g)return;if(g.t<=hasta){fin();return}anda(g.t,g.t-1,75,()=>{pinta();r()})})()}
function peli(fin){rebobina(()=>{g.fase='final';pinta();(function r(){if(!g)return;if(g.t==g.fin)return setTimeout(fin,500);anda(g.t,g.t+1,300,()=>{pinta();r()})})()})}
// ---------- solución: solo si se pide, y ese museo deja de dar estrellas ----------
const yaVista=(id,pon)=>{try{const l=JSON.parse(localStorage.eco_vistas||'[]');if(pon&&!l.includes(id)){l.push(id);localStorage.eco_vistas=JSON.stringify(l.slice(-400))}return l.includes(id)}catch(e){return!!pon}};
function solucion(fin){yaVista(g.m.id,true);rebobina(()=>{g.jug=g.m.sol.map(mov=>({mov:mov.slice(),de:0}));g.act=0;g.t0=0;g.fr=simula(g.m,g.jug);g.fin=g.fr.findIndex(f=>logradas(g.m,f).length==g.m.L.length);g.t=0;peli(()=>{g.fase='pausa';fin()})})}
const pideSol=()=>{g.hecho=true;solucion(()=>panel(`<h2>Así se podía</h2><p>Con ${g.m.par==1?'un ladrón':g.m.par+' ladrones'}. Este museo ya no da estrellas.</p><div class="fila"><button class="b s" data-a="sol"><span class="t">Verla otra vez</span></button>${g.av!=null?'<button class="b" data-a="mis"><span class="t">Hacerlo yo</span></button>':'<button class="b" data-a="otro"><span class="t">Otro museo</span></button>'}</div>`))};
const verCodigo=m=>`<div class="cod"><span>Código <b>${m.id}</b></span><button data-k="${m.id}">Copiar</button></div>`;
const estrellas=(n,m,vista)=>{const e=vista?0:Math.max(1,3-Math.max(0,n-m.par));return`<div class="es" role="img" aria-label="${e} de 3 estrellas">${'<b>★</b>'.repeat(e)}${'<i>★</i>'.repeat(3-e)}</div>`};
const cuantos=k=>k==1?'un ladrón':k+' ladrones',elogio=(n,m)=>n>m.par?`Usaron ${cuantos(n)}, y se puede con ${cuantos(m.par)}.`:n<m.par?`¡Bastó con ${cuantos(n)} gracias ${g.fr.some(f=>f.ev.some(e=>e.e=='libera'))?'al rescate':'al relevo'}!`:`Bastó con ${cuantos(n)}. ${m.par>2?'Sin rescates ni relevos no se puede con menos.':'No se puede con menos.'}`;
function gana(){const v=yaVista(g.m.id);g.fase='pausa';if(g.reto||g.duelo)return ganaDuelo();g.hecho=true;if(g.av!=null)return ganaAv();panel(`<h2>¡Museo vacío!</h2>${estrellas(g.jug.length,g.m,v)}<p>${elogio(g.jug.length,g.m)}${v?' Ya habías visto la solución, así que no da estrellas.':''}</p>${verCodigo(g.m)}<div class="fila"><button class="b s" data-a="mis"><span class="t">Repetir</span></button><button class="b" data-a="otro"><span class="t">Otro museo</span></button></div>`)}
function panel(x){$('capa').className='v';$('capa').innerHTML=`<div class="p">${x}</div>`}
// ---------- confirmación al salir: va en su propia capa, encima de la partida ----------
function dudas(x){$('capa2').className='v';$('capa2').innerHTML=`<div class="p">${x}</div>`}
function cierra2(){$('capa2').className='';$('capa2').innerHTML=''}
const botonesSalir='<div class="fila"><button class="b s" data-b="no"><span class="t">Seguir</span></button><button class="b" data-b="si"><span class="t">Salir</span></button></div>';
// ver la solución a media partida; no hace nada si mientras tanto el museo ya quedó vacío
function solYa(){if(!g||g.hecho||g.fase=='final')return;if(pz){clearInterval(pz.r);clearTimeout(pz.r2);pz=null}anim=null;cola=null;pideSol()}
function cierra(){$('capa').className='';$('capa').innerHTML=''}
const copia=t=>{const e=document.createElement('textarea');e.value=t;e.style.cssText='position:fixed;opacity:0';document.body.append(e);e.select();try{document.execCommand('copy')}catch(_){}e.remove()};
function inicio(){pedido++;texto0='';if(pz){clearInterval(pz.r);pz=null}g=null;anim=null;$('capa').className='v ini';$('capa').innerHTML=`<div id="logo"><canvas id="lg"></canvas></div><div style="display:flex;flex-direction:column;gap:12px">
  <p style="font-size:18px;text-align:center">Roba el museo en pocos pasos. Después el tiempo vuelve atrás y entra otro ladrón contigo.</p>
  <div class="fila"><button class="b" data-a="av"><span class="t">Aventura</span></button><button class="b" data-m="solo"><span class="t">A solas</span></button></div>
  <div class="fila"><button class="b" data-m="equipo"><span class="t">En equipo</span></button><button class="b" data-m="duelo"><span class="t">Duelo</span></button></div>
  <div class="fila"><button class="b s" data-a="wifi"><span class="t">Por wifi</span></button><button class="b s" data-a="q"><span class="t">Reglas</span></button></div>
  <div class="fila"><button class="b s" data-a="son"><span class="t">${mudo?'Sin sonido':'Con sonido'}</span></button><button class="b s" data-a="lic"><span class="t">Créditos</span></button></div></div>`}
function niveles(){prepara(flDe('facil'),modo!='solo');panel(`<div class="rol lleno"><h2>${{solo:'A solas',equipo:'En equipo',duelo:'Duelo de dos'}[modo]}</h2><p>${{solo:'Haces de todos los ladrones. Cuantos menos uses, más estrellas.',equipo:'Cada persona es un ladrón y se pasan el móvil. Al terminar, tu ladrón se queda como eco y repite tus pasos mientras juega la siguiente.',duelo:'Primero una persona vacía el museo entero y luego la otra, desde cero. Gana quien use menos ladrones.'}[modo]}</p>
  ${[['facil','Guardias y escondites'],['normal','Activadores, alarma, cebos y rescates'],['dificil','Todo eso y cámaras, algunas giran'],['propia','Tú eliges qué hay']].map(n=>`<button class="b n" data-n="${n[0]}"><span class="t">${NN[n[0]]}</span><small>${n[1]}</small></button>`).join('')}${ajSalir(salir,'data-a="salida"')}<label for="sem">Código o palabra para repetir un museo</label><input class="campo" id="sem" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="Vacío, al azar" value="${esc(texto0)}"></div><button class="b s" data-a="ini"><span class="t">Volver</span></button>`)}
// interruptor de la regla de salir
const ajSalir=(on,x)=>`<button class="aj" role="switch" aria-checked="${!!on}" ${x}><span>Hay que salir con el botín<small>${on?'Por la entrada o por una ventana, en 14 pasos':'Basta con coger todas las piezas, en 10 pasos'}</small></span><i></i></button>`;
let texto0='';
function ajustes(){panel(`<h2>Personalizada</h2><div class="rol lleno">${AJ.filter(a=>a[0]>1).map(a=>`<button class="aj" role="switch" aria-checked="${!!(propia&a[0])}" data-j="${a[0]}"><span>${a[1]}<small>${a[2]}</small></span><i></i></button>`).join('')}</div><div class="fila"><button class="b s" data-a="niv"><span class="t">Volver</span></button><button class="b" data-a="pro"><span class="t">Jugar</span></button></div>`)}
function ayuda(){panel(`<h2>Reglas</h2><div class="rol"><p>Toca una casilla vecina, desliza el dedo o espera. Al acabarse los pasos, el tiempo vuelve atrás y entra otro ladrón. Los anteriores, tus ecos, repiten lo que hicieron.</p><p style="margin:10px 0 12px">Hay que llevarse todas las piezas con los menos ladrones posibles.</p>${fichas([0,1,2,4,8,16,64,32])}<p style="margin-top:12px">En equipo, cada persona es un ladrón. En el duelo, cada persona juega el mismo museo entero por su cuenta. Gana quien lo vacíe con menos ladrones. Si empatan, cuentan los movimientos y después las capturas.</p></div><button class="b" data-a="ini"><span class="t">Entendido</span></button>`)}
// ---------- puzles de sabotaje: sale uno al azar ----------
let pz=null;
function sabotea(){if(!g||g.fase!='juega'||anim)return;g.fase='puzle';const gar=presos(g.fr[g.t])&&cercaGarita(g.m,g.fr[g.t].ls[uno()].c,g.fr[g.t].ab),id=Math.floor(Math.random()*3);const fin=ok=>{if(!pz)return;clearInterval(pz.r);clearTimeout(pz.r2);pz=null;const e=$('pzt');if(e)e.textContent=ok?gar?'¡Puerta abierta!':'Cámaras apagadas':'No funcionó. Pierdes un paso';setTimeout(()=>{if(!g||g.fase!='puzle')return;cierra();g.fase='juega';mueve(ok?5:4)},700)};
  pz={id,fin};panel(`<h2 id="pzt">${['Repite el orden','Enciende todas','Para en la zona marcada'][id]}</h2><div class="tb"><i id="pzb"></i></div><div id="pz" class="k${id}"></div><button class="b s" data-a="nop"><span class="t">Dejarlo</span></button>`);
  const D=$('pz'),dur=[16,25,14][id]*1000;let t0=performance.now(),ult=t0;pz.r=setInterval(()=>{const ah=performance.now();if($('capa2').className)t0+=ah-ult;ult=ah;const q=1-(performance.now()-t0)/dur;if(!$('pzb'))return clearInterval(pz&&pz.r);$('pzb').style.width=Math.max(0,q*100)+'%';if(q<=0)fin(false)},100);
  if(id==0){const sec=[];while(sec.length<4){const x=Math.floor(Math.random()*4);if(x!=sec.at(-1))sec.push(x)}pz.sol=sec;let i=0,listo=false;D.innerHTML=[0,1,2,3].map(k=>`<button aria-label="Tecla ${k+1}" style="--c:${PU[est][k]}"></button>`).join('');const B=[...D.children],luz=(k,ms)=>{B[k].classList.add('l');setTimeout(()=>B[k].classList.remove('l'),ms)};
    let n=0;(function m(){if(!pz)return;if($('capa2').className){pz.r2=setTimeout(m,200);return}if(n<4){luz(sec[n++],380);pz.r2=setTimeout(m,560)}else{listo=true;pz.listo=true}})();
    B.forEach((b,k)=>b.onclick=()=>{if(!listo||!pz)return;luz(k,160);if(k!=sec[i])return fin(false);if(++i==4)fin(true)})}
  if(id==1){const e=Array(9).fill(1),toca=k=>[k,k-3,k+3,k%3?k-1:-1,k%3<2?k+1:-1].forEach(j=>{if(j>=0&&j<9)e[j]^=1});const s=new Set();while(s.size<2)s.add(Math.floor(Math.random()*9));s.forEach(toca);pz.sol=[...s];
    D.innerHTML=e.map((_,k)=>`<button aria-label="Luz ${k+1}"></button>`).join('');const v=()=>[...D.children].forEach((b,k)=>b.className=e[k]?'l':'');v();[...D.children].forEach((b,k)=>b.onclick=()=>{if(!pz)return;toca(k);v();if(e.every(x=>x))fin(true)})}
  if(id==2){let n=0,z=.6,t=performance.now();D.innerHTML='<div class="ba"><b></b><i></i></div><button class="b"><span class="t">Parar</span></button>';const b=D.querySelector('b'),i=D.querySelector('i');pz.pos=()=>{const q=((performance.now()-t)/1100)%2;return q<1?q:2-q};pz.zona=()=>z;const pon=()=>{b.style.left=z*100+'%'};pon();
    (function f(){if(!pz||!i.isConnected)return;i.style.left=pz.pos()*100+'%';requestAnimationFrame(f)})();
    D.querySelector('button').onclick=()=>{if(!pz)return;const p=pz.pos();if(p<z-.02||p>z+.22)return fin(false);if(++n==2)return fin(true);z=z>.4?.12+Math.random()*.15:.6;pon()}}}
// Al abrir la app (casa.js pone abre0) el título aparece en el centro, suelta sus ecos y sube a su sitio; después entran los ladrones
let abre0=0;const ABRE=2.1;const tramo=(t,a,d)=>{const x=Math.min(1,Math.max(0,(t-a)/d));return 1-(1-x)**3};
function logo(){const c=$('lg');if(!c)return;const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3),w=r.width,H2=r.height;if(c.width!=Math.round(w*d)||c.height!=Math.round(H2*d)){c.width=Math.round(w*d);c.height=Math.round(H2*d)}const q=c.getContext('2d');q.setTransform(d,0,0,d,0,0);q.clearRect(0,0,w,H2);
  const fs=Math.min(w*.42,H2*.42),f={noche:'400 ',cartel:'900 ',plano:'400 '}[est]+fs+'px '+{noche:'Righteous',cartel:'Londrina',plano:'Arqui'}[est];q.font=f;q.textAlign='center';q.textBaseline='alphabetic';const ab=abre0?(performance.now()-abre0)/1000:99,sube=ab>=ABRE?1:tramo(ab,ABRE-.9,.8),y=H2*.44+(1-sube)*Math.max(0,Math.min(innerHeight/2-r.top+fs*.35,H2-fs*.4)-H2*.44),w2=w/2-fs*.11,tc={noche:'#ffc94d',cartel:'#f4e6c8',plano:'#eef6ff'}[est];
  for(let i=3;i>=0;i--){const e=i?tramo(ab,.45+i*.16,.5):tramo(ab,.1,.4);if(!e)continue;q.globalAlpha=(i?.5-.12*i:1)*e;q.fillStyle=q.strokeStyle=i?COL[est][est=='cartel'?1:i-1]:tc;q.lineWidth=2;const o=i*fs*.075*(i?e*(1+.9*Math.sin(Math.PI*e)):1);if(i&&est=='plano')q.strokeText('ECO',w2+o,y+o);else q.fillText('ECO',w2+o,y+o)}
  q.globalAlpha=1;const S0=S;S=Math.min(w*.3,H2*.36);const t=performance.now()/1000;for(let i=2;i>=0;i--){const p=(t*1.6-i*.35),e=tramo(ab,ABRE-.35+(2-i)*.14,.45);if(!e)continue;ladron(q,w/2+(1-i)*S*.72-(1-e)*w*.7,H2-S*.42,COL[est][i],{a:1-i*.28,salto:Math.abs(Math.sin(p*2)),mx:1,n:i+1})}S=S0}
$('capa').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.s){cierra();g.fase='juega';pinta();if(+d.s)mueve(+d.s);return}
  if(d.r){g.duelo?repite(g.duelo.res[+d.r],finDuelo):repasa(+d.r);return}
  if(d.m){modo=d.m;niveles();return}if(d.k){copia(d.k);b.textContent='Copiado';return}
  if(d.n){const e=$('sem');texto0=e?e.value.trim():'';const p=texto0&&lee(texto0,0,false);d.n=='propia'&&!(p&&p.fl)?ajustes():empieza(d.n,false,texto0);return}
  if(d.j){propia=cambia(propia,+d.j);try{localStorage.eco_propia2=propia}catch(_){}document.querySelectorAll('[data-j]').forEach(x=>x.setAttribute('aria-checked',!!(propia&+x.dataset.j)));return}
  const F={q:ayuda,wifi:()=>wifi(),son(){mudo=!mudo;try{mudo?localStorage.eco_mudo=1:localStorage.removeItem('eco_mudo')}catch(_){}inicio()},ini:inicio,niv:niveles,pro:()=>empieza('propia',false,texto0),ext(){const p=pendiente();rebobina(()=>retoma(p.i,p.t),p.t)},salida(){salir=!salir;try{localStorage.eco_salir=salir?1:0}catch(_){}texto0=$('sem').value.trim();const y=document.querySelector('.rol').scrollTop;niveles();document.querySelector('.rol').scrollTop=y},sol:pideSol,solD:()=>solucion(finDuelo),turno,ya:()=>{cierra();g.fase='juega';pinta()},...(g&&g.duelo?{entrega:()=>apunta(true),rinde:()=>apunta(false)}:{}),nop:()=>pz&&pz.fin(false),sig:()=>rebobina(entra),rep:()=>rebobina(()=>{g.jug[g.act].mov.length=g.t0;retoma(g.act,g.t0)},g.t0),mis:()=>empieza(g.niv,true),otro:()=>empieza(g.niv)};if(F[d.a])F[d.a]();else if(window.boton2)boton2(b)};
$('salir').onclick=()=>atras();$('des').onclick=deshace;$('esp').onclick=()=>mueve(4);$('sab').onclick=sabotea;$('dej').onclick=suelta1;$('salta').onclick=()=>{if(g)g.salta=true};
let tq=null;$('tab').onpointerdown=e=>{tq=[e.clientX,e.clientY]};
addEventListener('pointerup',e=>{if(!tq||!g||g.fase!='juega')return tq=null;const dx=e.clientX-tq[0],dy=e.clientY-tq[1];tq=null;
  if(Math.hypot(dx,dy)>24)return mueve(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));
  const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left-OX)/S),y=Math.floor((e.clientY-r.top-OY)/S),c=g.fr[anim&&anim.b>anim.a?anim.b:g.t].ls[uno()].c;
  const ex=x-c%W,ey=y-((c/W)|0);if(!ex&&!ey)mueve(4);else if(Math.abs(ex)+Math.abs(ey)==1)mueve(ex==1?1:ex==-1?3:ey==1?2:0)});
addEventListener('pointercancel',()=>tq=null);
addEventListener('keydown',e=>{const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key];if(d!=null){e.preventDefault();mueve(d)}else if(e.key==' '&&e.target.tagName!='BUTTON'){e.preventDefault();mueve(4)}else if(e.key=='Backspace')g&&deshace()});
function bucle(now){requestAnimationFrame(bucle);$('app').classList.toggle('vacia',!g);if(!g){if($('vi'))vineta();else logo();return}if(!g.jug.length)return;
  let a=g.t,b=g.t,p=1;if(anim){a=anim.a;b=anim.b;p=Math.min(1,(now-anim.t0)/anim.ms);if(p<0)p=0}
  const e=p<.5?2*p*p:1-2*(1-p)*(1-p),n=uno(),j=g.fase=='juega'&&!anim,c=g.fr[g.t].ls[n].c;
  const rastro=g.fase=='juega'||g.fase=='mira'||g.fase=='pausa'&&g.t==0?g.jug.map((_,i)=>i==n?null:g.fr.slice(g.t).map(f=>f.ls[i].c)):null;
  const opc=j?[0,1,2,3].filter(d=>pasa(g.m,c,d,g.fr[g.t].ab)).map(d=>vecino(c,d)):null;
  escena(cv,{m:g.m,a:g.fr[a],b:g.fr[b],na:a,nb:b,p:anim?e:1,col:col(),vivo:g.fase=='final'?null:n,rastro,opc,t:now});
  if(g.fase=='rebobina'){G.fillStyle=est=='cartel'?'#f4e6c822':'#ffffff14';for(let y=(now/6)%14;y<CH;y+=14)G.fillRect(0,y,CW,5)}
  if(anim&&p>=1){const f=anim.fin;g.t=anim.b;anim=null;f()}}
document.fonts.ready.then(()=>{fijoK=''});['20px Righteous','20px Nunito'].forEach(f=>document.fonts.load(f));requestAnimationFrame(bucle);
