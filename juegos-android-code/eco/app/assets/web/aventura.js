// Modo aventura: capítulos de ocho museos fijos (niveles.js), un mapa con el camino y la historia entre capítulos.
// Progreso en mem.eco_aventura: e, estrellas de cada nivel superado; h, escenas ya vistas
const CAP=[['Museo de la Siesta','la aguja corta','#5b4bb0'],['Palacio de las Puertas','la aguja larga','#2f6f9f'],['Casa de los Cebos','el péndulo','#a0527e'],['Museo de la Garita','la campana','#3f63b8'],['Galería de los Mil Ojos','el engranaje','#8a4b9e'],['Museo del Tiempo','la llave','#b0733a'],['Sala de Cristal','la hora azul','#2a7f92'],['Cámara Dorada','la hora dorada','#a8842c']];
// cada escena: [dibujo, texto]. La 0 abre la historia; la k sale al terminar el capítulo k
const CUENTO=[
  [['torre0','En esta ciudad siempre es de noche. El reloj de la torre se paró un minuto antes de las doce, y ya nadie recuerda cuándo fue.'],
   ['bolsillo','Hoy encontraste un reloj de bolsillo. Al darle cuerda, el tiempo volvió atrás unos pasos. A tu lado apareció un eco tuyo, repitiendo lo que acababas de hacer.'],
   ['nota','Dentro de la tapa había una nota: «Al reloj de la torre le faltan seis piezas. Están repartidas por los museos. Reúnelas y volverá a amanecer». Firma E.']],
  [['pieza1','Escondida detrás de un cuadro estaba la aguja corta. Es la primera de las seis piezas.'],
   ['guardia','El guardia bosteza. Dice que su turno acaba cuando amanezca, y que lleva más noches aquí de las que sabe contar.']],
  [['pieza2','La aguja larga abría la última puerta del palacio. Alguien la usaba de palanca.'],
   ['nota','Venía con otra nota: «Vas bien. Los ecos no pesan, no hablan y no preguntan. Pero no olvides que también son tú». Firma E.']],
  [['pieza3','El péndulo colgaba entre los cebos, como si fuera uno más. Casi lo dejas allí.'],
   ['directora','En el despacho hay un retrato de Doña Perpetua, la dueña de todos los museos. Debajo dice: «Aquí nada se rompe, nada se pierde y nada envejece».']],
  [['pieza4','La campana estaba en la garita, tapada con una manta para que no sonara.'],
   ['nota','Dentro había una nota: «Aquí me encerraron la primera noche. El tiempo volvió atrás y nadie vino a buscarme». Firma E.']],
  [['pieza5','El engranaje movía todas las cámaras a la vez. Ahora miran al suelo.'],
   ['pantallas','Doña Perpetua te habla desde las pantallas: «Yo paré el reloj. Si nunca amanece, nada se estropea. La última pieza la tengo yo».']],
  [['pieza6','Doña Perpetua no llamó a nadie. Miró sus vitrinas vacías, dijo que ella también echaba de menos las mañanas y te dio la llave.'],
   ['torre6','Pusiste las seis piezas y diste cuerda al reloj. Marcó las doce, después la una, y siguió andando.'],
   ['encuentro','Arriba esperaba E. Era tu primer eco, el que se quedó en la garita una noche que ya no recuerdas. Esta vez sí fuiste a buscarlo.'],
   ['amanecer','Amanece. Los guardias se van a casa y tus ecos se despiden con la mano, todos a la vez. En tu bolsillo, el reloj sigue andando.']],
  [['pieza7','La hora azul estaba en un frasco, dentro de la última vitrina. Huele a lluvia y a pan recién hecho.'],
   ['directora','Doña Perpetua jura que no fue ella: «Yo paraba el tiempo, no lo robaba. Los frascos los trajo alguien con mucha prisa».']],
  [['pieza8','La hora dorada brillaba en su frasco. Pesaba tanto que hizo falta un eco para levantarla.'],
   ['guardia','El ladrón de horas era el guardia de los bostezos. Solo quería que su turno acabara antes. Prometió no hacerlo más y se quedó dormido.'],
   ['amanecer','Las dos horas volvieron a la torre. Desde entonces, en esta ciudad la noche dura lo justo, y el desayuno también.']]];
// escenas que salen antes de empezar un nivel (contando desde 0)
const PREVIA={48:'p7',56:'p8'};
CUENTO.p8=[['torre6','Con la hora azul en su sitio, las noches duran un poco más. Pero el reloj todavía salta de las cinco a las siete.'],
  ['nota','Otra nota: «Falta la hora dorada, la de justo antes del desayuno. Está en la Cámara Dorada, entre láseres y suelos que crujen. Pisa con cuidado». Firma E.']];
CUENTO.p7=[['torre6','El reloj de la torre vuelve a andar, pero cada noche se salta una hora. Nadie sabe adónde va.'],
  ['nota','E. dejó otra nota: «Las horas que faltan están en frascos. La primera, en una sala que no sale en los planos, detrás de un cristal». Firma E.']];
// qué se explica antes de algunos niveles (contando desde 0): un texto y fichas de las reglas
FI.o=[['o_paso','Con el paso extra, cuando a un ladrón se le acaban los pasos puede dar uno más. Se ofrece al terminar su turno y sirve una vez.'],['o_radio','La radio suena donde la dejas y los guardias van a mirar. En alto los llama a todos. Tócala abajo a la derecha, y sirve una vez.']];
const LECCION={0:['Toca una casilla vecina para moverte. Llévate todas las piezas antes de que se acaben los pasos.',[[0,1]]],
  2:['Aquí no basta con un ladrón. Cuando se acaben los pasos, el tiempo vuelve atrás y entra otro. El primero se queda como eco y repite lo que hizo.',[[0,0],[0,2]]],
  4:['',[[2,0]]],12:['Una de las piezas está tan lejos que nadie puede sacarla en 14 pasos. Para este nivel te prestamos un objeto de la tienda.',[['o',0]]],
  22:['Aquí solo pueden entrar dos ladrones, y con el guardia de ronda no les da tiempo. Para este nivel te prestamos un objeto de la tienda.',[['o',1]]],
  5:['Ahora también hay que salir. A cambio, hay más pasos.',[[1,0]]],8:['',[[4,0],[4,1]]],16:['',[[8,0],[8,1]]],24:['',[[32,0],[32,1]]],32:['',[[16,0],[16,1]]],35:['',[[64,0]]],48:['',[[128,0],[128,1]]],50:['',[[256,0]]],52:['',[[512,0]]],56:['',[[1024,0]]],58:['',[[2048,0]]],60:['',[[4096,0]]]};
// Cada capítulo pide PIDE estrellas normales por cada capítulo anterior, sumadas entre todos. c: el último capítulo ya abierto, que no se vuelve a cerrar
const PIDE=14;
let av={e:{},h:[],p:{},c:0}; // p: niveles con la cuarta estrella, tres estrellas sin usar objetos
try{const x=JSON.parse(mem.eco_aventura||'null');if(x&&x.e)av={e:x.e,h:x.h||[],p:x.p||Object.fromEntries(Object.keys(x.e).filter(i=>x.e[i]==3).map(i=>[i,1])),c:x.c??-1}}catch(e){}
const guardaAv=()=>{try{mem.eco_aventura=JSON.stringify(av)}catch(e){}};
const hecho=i=>av.e[i]!=null,siguiente=()=>{let i=0;while(i<NIVELES.length&&hecho(i))i++;return i},total=()=>Object.values(av.e).reduce((a,b)=>a+b,0)+Object.keys(av.p).length;
const normales=()=>Object.values(av.e).reduce((a,b)=>a+b,0),faltan=k=>k<=av.c?0:Math.max(0,PIDE*k-normales());
if(av.c<0)av.c=Math.min(CAP.length-1,siguiente()>>3); // quien ya jugaba conserva lo que tenía abierto
// la 2.5 cambió estos niveles: si se había visto la solución del anterior, no cuenta para el nuevo
try{if(!mem.eco_niv25){mem.eco_niv25=1;const c=[3,4,6,7,9,10,11,12,13,14,15,23,28,49,51,53,58,59,60,63].map(n=>'aventura-'+n);mem.eco_vistas=JSON.stringify(JSON.parse(mem.eco_vistas||'[]').filter(x=>!c.includes(x)))}}catch(e){}
const lecciones={};
function para(){pedido++;if(pz){clearInterval(pz.r);pz=null}g=null;anim=null}
// ---------- mapa ----------
const PASO=88,CAB=96,posX=i=>50+30*Math.sin(i*.95+.4);
function aventura(){modo='solo';if(!av.h.includes(0))return cuento(0,()=>mapa());mapa()}
function mapa(foco){para();const s=siguiente(),ks=Math.min(CAP.length-1,s>>3),fa=faltan(ks);if(!fa&&ks>av.c){av.c=ks;guardaAv();Sonido.boton('cerrojo','entra',.25)}const alto=8*PASO+CAB;
  const caps=CAP.map((c,k)=>{const y=j=>alto-CAB-(j+.5)*PASO+CAB,abierto=s>=k*8&&!(fa&&k==ks),fin=hecho(k*8+7);let d='';for(let j=-.5;j<=7.5;j+=.125)d+=(d?'L':'M')+posX(k*8+j).toFixed(2)+' '+y(j).toFixed(1);
    return`<section style="height:${alto}px;--z:${c[2]}"><svg viewBox="0 0 100 ${alto}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>
      <button class="cap" ${fin?`data-h="${k+1}"`:'disabled'}><img alt="" src="${imgParte(k+1,fin)}"><span><b>${c[0]}</b><small>${fin?'Tienes '+c[1]+'. Ver la escena':abierto?'Aquí está '+c[1]:s>=k*8?`Cerrado. Te ${fa==1?'falta 1 estrella':`faltan ${fa} estrellas`}`:`Capítulo ${k+1}${faltan(k)?`, pide ${PIDE*k} ★`:''}`}</small></span></button>
      ${[0,1,2,3,4,5,6,7].map(j=>{const i=k*8+j,e=av.e[i];return`<button class="nv${e!=null?' ok':i==s?fa?' cie':' ya':''}" data-l="${i}" ${i>s?'disabled':''} style="left:${posX(i).toFixed(2)}%;top:${y(j)}px" aria-label="Nivel ${i+1}${e!=null?', '+(e+(av.p[i]?1:0))+' de 4 estrellas':i>s?', bloqueado':''}">${i==s&&!fa?`<img alt="" src="${icono('ladron')}">`:''}<span>${i+1}</span>${e!=null?`<em>${'<b>★</b>'.repeat(e)}${'<i>★</i>'.repeat(3-e)}${av.p[i]?'<u>★</u>':''}</em>`:i==s&&fa?`<em>${fa==1?'Falta':'Faltan'} ${fa} <b>★</b></em>`:''}</button>`}).join('')}</section>`}).reverse().join('');
  $('capa').className='v ini mapa';$('capa').innerHTML=`<div class="mc"><h2>Aventura</h2><button data-a="tiendaM" aria-label="Tienda"><span>${normales()} <b>★</b> ${Object.keys(av.p).length} <u>★</u></span><img alt="" src="${icono('o_'+(objeto()||'tienda'))}"></button></div><div class="rol" id="ruta">${caps}<button class="cap pro" data-h="0"><span><b>Así empezó</b><small>Ver el principio de la historia</small></span></button></div><button class="b s" data-a="ini"><span class="t">Volver</span></button>`;
  const e=document.querySelector(`[data-l="${Math.min(foco??s,NIVELES.length-1)}"]`),r=$('ruta');r.scrollTop=e.parentNode.offsetTop+e.offsetTop-r.clientHeight*.6}
// ---------- nivel ----------
function nivel(i){const pr=PREVIA[i];if(pr&&!av.h.includes(pr))return cuento(pr,()=>nivel(i));para();modo='solo';const m={...NIVELES[i],id:'aventura-'+(i+1),num:i};g={av:i,m,m0:m,T0:m.T,ob:m.o||cosa(),pres:!!m.o,nor:norma(m,i),qui:0,niv:'aventura',jug:[],act:0,t0:0,max:m.mx||m.par+2,fase:'pausa',t:0};if(vetado(g.ob))g.ob='';cierra();entra();avisa();
  const l=LECCION[i];if(l&&(m.o||!hecho(i))&&!lecciones[i]){lecciones[i]=1;g.fase='pausa';pinta();panel(`<h2>Nivel ${i+1}</h2><div class="rol">${l[0]?`<p style="margin-bottom:12px">${l[0]}</p>`:''}<div class="fi">${l[1].map(([a,b])=>FI[a][b]).map(f=>`<img alt="" src="${icono(f[0])}"><p>${f[1].replace(/ (Al elegir nivel|En Difícil) .*/,'')}</p>`).join('')}</div></div><button class="b" data-a="ya"><span class="t">Empezar</span></button>`)}}
function ganaAv(){const i=g.av,v=yaVista(g.m.id),n=g.jug.length,e=cuantas(n,g.m,v),ult=i%8==7,a0=amarillas(),z0=azules();av.e[i]=Math.max(e,av.e[i]||0);if(e==3&&sinObj())av.p[i]=1;guardaAv();
  panel(`<h2>¡Museo vacío!</h2>${estrellas(n,g.m,v,sinObj())}<p>${elogio(n,g.m)}${v?' Ya habías visto la solución, así que da dos estrellas como mucho.':''}${ult?` Y además encontraste ${CAP[i>>3][1]}.`:''}${pistaSin(e)}${ganado(a0,z0)}</p><div class="fila"><button class="b s" data-a="mis"><span class="t">Repetir</span></button><button class="b" data-a="avsig"><span class="t">${ult?'Seguir':'Siguiente'}</span></button></div><button class="b s" data-a="mapa"><span class="t">Mapa</span></button>`)}
function sigueAv(){const i=g.av,k=(i>>3)+1;if(i%8==7)return av.h.includes(k)?mapa(i+1):cuento(k,()=>mapa(i+1));nivel(i+1)}
function cerrado2(k){const f=faltan(k);panel(`<h2>${CAP[k][0]}</h2><p>Este capítulo pide ${PIDE*k} estrellas de la aventura y tienes ${normales()}. Te ${f==1?'falta una':'faltan '+f}.</p><p>Repite niveles anteriores con menos ladrones para ganar más. Las azules y lo que gastes en la tienda no cuentan aquí.</p><button class="b" data-a="mapa"><span class="t">Volver al mapa</span></button>`)}
function avBoton(b){const d=b.dataset;if(d.l&&faltan(+d.l>>3)){$('capa').className='v';cerrado2(+d.l>>3);return true}if(d.l){nivel(+d.l);return true}if(d.h){const k=+d.h;cuento(k,()=>mapa(k?k*8-1:0));return true}
  const F={av:aventura,avsig:sigueAv,mapa:()=>mapa(g?g.av:null),sigC:()=>cu.pasa(),finC:()=>cu.fin()};if(F[d.a]){F[d.a]();return true}return false}
// ---------- historia ----------
let cu=null;
function cuento(k,fin){para();const l=CUENTO[k];let i=0;const acaba=()=>{cu=null;if(!av.h.includes(k)){av.h.push(k);guardaAv()}fin()},pon=()=>{cu.d=l[i][0];cu.t=performance.now();$('capa').className='v ini cuento';$('capa').innerHTML=`<canvas id="vi" role="img" aria-label="Ilustración de la historia"></canvas><p>${l[i][1]}</p><div class="fila">${i<l.length-1?'<button class="b s" data-a="finC"><span class="t">Saltar</span></button>':''}<button class="b" data-a="sigC"><span class="t">Seguir</span></button></div>`};
  cu={d:'',t:0,pasa(){if(++i<l.length)pon();else acaba()},fin:acaba};pon()}
// piezas del reloj, centradas en 0,0 y con lado 1
function parte(q,k,on){q.lineWidth=.06;q.lineCap=q.lineJoin='round';q.strokeStyle=on?'#7a4a00':'#ffffff55';q.fillStyle=on?'#ffc94d':'#ffffff14';q.setLineDash(on?[]:[.07,.1]);const f=()=>{q.fill();q.stroke()};
  if(k<3){const L=k==1?.3:.44,a=k==1?.13:.09;poli(q,[[0,-L-.04],[a,-L*.45],[a*.55,L],[-a*.55,L],[-a,-L*.45]]);f();q.beginPath();q.arc(0,L*.7,.09,0,TAU);f()}
  if(k==3){q.beginPath();q.rect(-.035,-.46,.07,.6);f();q.beginPath();q.arc(0,.24,.2,0,TAU);f()}
  if(k==4){q.beginPath();q.arc(0,.33,.08,0,TAU);f();q.beginPath();q.moveTo(-.36,.28);q.quadraticCurveTo(-.24,.16,-.24,-.08);q.quadraticCurveTo(-.22,-.36,0,-.38);q.quadraticCurveTo(.22,-.36,.24,-.08);q.quadraticCurveTo(.24,.16,.36,.28);q.closePath();f()}
  if(k==5){q.beginPath();for(let i=0;i<32;i++){const r=i%4<2?.42:.31,a=i/32*TAU;q.lineTo(Math.cos(a)*r,Math.sin(a)*r)}q.closePath();f();q.beginPath();q.arc(0,0,.13,0,TAU);q.fillStyle=on?'#28224f':'#0000';f()}
  if(k==6){q.beginPath();q.arc(0,-.24,.19,0,TAU);f();q.beginPath();q.rect(-.045,-.05,.09,.5);f();q.beginPath();q.rect(.045,.2,.15,.07);q.rect(.045,.34,.15,.07);f()}
  if(k>6){q.beginPath();q.moveTo(-.12,-.34);q.lineTo(-.12,-.14);q.quadraticCurveTo(-.32,-.02,-.32,.18);q.quadraticCurveTo(-.32,.42,0,.42);q.quadraticCurveTo(.32,.42,.32,.18);q.quadraticCurveTo(.32,-.02,.12,-.14);q.lineTo(.12,-.34);q.closePath();if(on)q.fillStyle=k==7?'#5fb8ff':'#ffd84d';f();q.beginPath();q.rect(-.17,-.45,.34,.12);if(on)q.fillStyle='#c98b4a';f();if(on){q.strokeStyle='#fff';q.lineWidth=.045;q.beginPath();q.arc(0,.14,.15,0,TAU);q.moveTo(0,.05);q.lineTo(0,.14);q.lineTo(.07,.18);q.stroke()}}q.setLineDash([])}
const imgs={};function imgParte(k,on){const c=k+(on?'s':'n');if(imgs[c])return imgs[c];const e=document.createElement('canvas');e.width=e.height=132;const q=e.getContext('2d');q.translate(66,66);q.scale(120,120);parte(q,k,on);return imgs[c]=e.toDataURL()}
function torre(q,x,y,u,n,t){q.save();q.translate(x,y);q.scale(u,u);q.fillStyle='#4a3f86';q.fillRect(-1.5,-7,3,7);q.fillStyle='#5b4fa0';q.fillRect(-1.5,-7,.5,7);q.fillStyle='#362d68';q.fillRect(-1.75,-7.15,3.5,.3);q.fillRect(-1.15,-8.5,.25,1.4);q.fillRect(.9,-8.5,.25,1.4);q.fillStyle='#ff6b8b';poli(q,[[-1.7,-8.4],[1.7,-8.4],[0,-10.2]]);q.fill();
  const p=(k,X,Y,s,a=0)=>{q.save();q.translate(X,Y);q.rotate(a);q.scale(s,s);parte(q,k,n>=k);q.restore()},vivo=n>=6;
  p(4,0,-7.75,1.15,vivo?Math.sin(t*3)*.25:0);q.fillStyle='#f3ecff';q.beginPath();q.arc(0,-5.5,1.2,0,TAU);q.fill();q.strokeStyle='#28224f';q.lineWidth=.12;q.stroke();q.fillStyle='#28224f';for(let i=0;i<12;i++){const a=i/12*TAU;q.beginPath();q.arc(Math.cos(a)*.98,-5.5+Math.sin(a)*.98,i%3?.05:.09,0,TAU);q.fill()}
  // agujas: paradas a las doce menos un minuto, o andando
  const m=vivo?t*.9:-.105,h=vivo?t*.075:-.009;for(const[k,L,w,a]of[[1,.6,.15,h],[2,.9,.1,m]]){q.save();q.translate(0,-5.5);q.rotate(a);if(n>=k){q.fillStyle='#28224f';poli(q,[[-w/2,.12],[w/2,.12],[w/3,-L],[-w/3,-L]]);q.fill()}else{q.strokeStyle='#28224f66';q.lineWidth=.05;q.setLineDash([.08,.1]);q.beginPath();q.moveTo(0,0);q.lineTo(0,-L);q.stroke()}q.restore()}
  q.fillStyle='#28224f';q.beginPath();q.arc(0,-5.5,.1,0,TAU);q.fill();q.beginPath();q.roundRect(-.8,-3.95,1.6,2.35,.3);q.fill();q.save();q.translate(0,-3.75);q.rotate(vivo?Math.sin(t*3)*.3:0);q.translate(0,.95);q.scale(1.7,1.7);parte(q,3,n>=3);q.restore();p(5,-.62,-1,.75,vivo?t:0);p(6,.62,-1,.75);q.restore()}
function vineta(){const c=$('vi');if(!c||!cu)return;const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3),w=r.width,h=r.height;if(c.width!=Math.round(w*d)||c.height!=Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const q=c.getContext('2d');q.setTransform(d,0,0,d,0,0);
  const t=matchMedia('(prefers-reduced-motion:reduce)').matches?1:(performance.now()-cu.t)/1000,k=cu.d,dia=k=='amanecer',num=+k.slice(-1)||0,suelo=h*.86,u=Math.min(w/9,h/11.5),S0=S;q.clearRect(0,0,w,h);q.save();q.beginPath();q.roundRect(0,0,w,h,16);q.clip();
  const G2=q.createLinearGradient(0,0,0,h);(dia?[[0,'#4f6fc4'],[.55,'#ffb0a0'],[.9,'#ffd98a']]:[[0,'#0f0c26'],[1,'#3a2f74']]).forEach(x=>G2.addColorStop(...x));q.fillStyle=G2;q.fillRect(0,0,w,h);
  const dentro=/^(pieza|guardia|directora|pantallas|nota|bolsillo)/.test(k);
  const lad=(x,y,s,i,o={})=>{S=s;ladron(q,x,y,COL.noche[i],o)};
  if(!dentro){if(dia){q.fillStyle='#fff3c4';q.beginPath();q.arc(w*.24,suelo-h*.06-Math.min(1,t/2.5)*h*.2,u*1.1,0,TAU);q.fill()}else{for(let i=0;i<46;i++){q.globalAlpha=.35+.5*Math.abs(Math.sin(t*.8+i));q.fillStyle='#fff';const z=1+az(i+50)*1.6;q.fillRect(az(i)*w,az(i+99)*h*.7,z,z)}q.globalAlpha=1;q.fillStyle='#fff3c4';q.beginPath();q.arc(w*.17,h*.16,u*.75,0,TAU);q.fill();q.fillStyle='#14102f';q.beginPath();q.arc(w*.17+u*.3,h*.16-u*.12,u*.65,0,TAU);q.fill()}
    for(let i=0;i<9;i++){const x=i/9*w,H1=u*(1.4+az(i+7)*2.6);q.fillStyle=dia?'#8a5f94':'#241d4d';q.fillRect(x,suelo-H1,w/9+1,H1);for(let a=0;a<H1/u-.6;a++)for(let b=0;b<2;b++){if(az(i*31+a*7+b)>.45){q.fillStyle=dia?'#ffe6b0':'#ffc94d99';q.fillRect(x+w/9*(.2+b*.4),suelo-H1+u*(.35+a*.8),w/9*.2,u*.32)}}}
    q.fillStyle=dia?'#5c4a80':'#19143a';q.fillRect(0,suelo,w,h-suelo)}
  else{for(let y=0;y*u<suelo;y++)for(let x=0;x*u<w;x++){q.fillStyle=(x+y)%2?'#2e2760':'#2a2358';q.fillRect(x*u,y*u,u+1,u+1)}q.fillStyle='#19143a';q.fillRect(0,suelo,w,h-suelo);q.fillStyle='#4a3f86';q.fillRect(0,suelo-u*.25,w,u*.25)}
  const rayos=(x,y,R)=>{q.save();q.translate(x,y);q.rotate(t*.15);q.fillStyle='#ffc94d1f';for(let i=0;i<12;i++){q.rotate(TAU/12);poli(q,[[0,0],[R,-R*.13],[R,R*.13]]);q.fill()}q.restore()};
  const cara=(x,y,s)=>{q.save();q.translate(x,y);q.scale(s,s);q.fillStyle='#8f86b8';q.beginPath();q.ellipse(0,-.12,.36,.4,0,0,TAU);q.fill();q.beginPath();q.arc(0,-.52,.17,0,TAU);q.fill();q.fillStyle='#6b2d5c';poli(q,[[-.5,.62],[-.3,.24],[.3,.24],[.5,.62]]);q.fill();q.fillStyle='#f0c8a8';q.beginPath();q.ellipse(0,-.02,.25,.31,0,0,TAU);q.fill();q.strokeStyle='#28224f';q.lineWidth=.03;for(const a of[-.11,.11]){q.beginPath();q.arc(a,-.05,.075,0,TAU);q.stroke();q.fillStyle='#28224f';q.beginPath();q.arc(a,-.05,.025,0,TAU);q.fill()}q.beginPath();q.moveTo(-.035,-.05);q.lineTo(.035,-.05);q.moveTo(-.08,.16);q.lineTo(.08,.16);q.stroke();q.fillStyle='#fff3c4';for(let i=-3;i<4;i++){q.beginPath();q.arc(i*.075,.3-Math.abs(i)*.012,.035,0,TAU);q.fill()}q.restore()};
  if(k.startsWith('torre')){torre(q,w*.6,suelo,u,num,t);lad(w*.22,suelo-u*.35,u*2.2,0,{mx:1,salto:num==6?Math.abs(Math.sin(t*4)):0})}
  if(k=='bolsillo'){const x=w/2,y=h*.33,R=u*2;rayos(x,y,w);q.strokeStyle='#ffc94d';q.lineWidth=u*.13;q.beginPath();q.arc(x,y-R*1.25,R*.2,0,TAU);q.stroke();q.fillStyle='#ffc94d';q.beginPath();q.arc(x,y,R*1.08,0,TAU);q.fill();q.fillStyle='#f3ecff';q.beginPath();q.arc(x,y,R*.88,0,TAU);q.fill();q.strokeStyle='#28224f';q.lineCap='round';for(let i=0;i<12;i++){const a=i/12*TAU;q.lineWidth=u*.08;q.beginPath();q.moveTo(x+Math.cos(a)*R*.7,y+Math.sin(a)*R*.7);q.lineTo(x+Math.cos(a)*R*.79,y+Math.sin(a)*R*.79);q.stroke()}for(const[L,a,z]of[[.38,-t*.12,.2],[.6,-t*1.4,.13]]){q.lineWidth=u*z;q.beginPath();q.moveTo(x,y);q.lineTo(x+Math.sin(a)*R*L,y-Math.cos(a)*R*L);q.stroke()}
    const z=(Math.sin(t*1.3)+1)/2;lad(w*.5+z*w*.16,suelo-u*.7,u*2.5,0,{mx:1});lad(w*.24+z*w*.16,suelo-u*.7,u*2.5,1,{a:.6,mx:1})}
  if(k=='nota'){const x=w/2,y=h*.42;q.save();q.translate(x,y);q.rotate(-.05+Math.sin(t)*.012);const a=u*2.9,b=u*3.4;q.fillStyle='#0004';q.fillRect(-a+6,-b+8,a*2,b*2);q.fillStyle='#fbeecb';q.fillRect(-a,-b,a*2,b*2);q.strokeStyle='#8a7ab0';q.lineWidth=u*.09;q.lineCap='round';for(let i=0;i<6;i++){const f=Math.max(0,Math.min(1,t*1.6-i*.45));if(!f)continue;q.beginPath();for(let s=0;s<=f*(i==5?.6:1);s+=.02)q.lineTo(-a*.75+s*a*1.5,-b*.68+i*b*.22+Math.sin(s*38+i)*u*.11);q.stroke()}q.fillStyle='#d8456a';q.globalAlpha=Math.max(0,Math.min(1,t*1.6-2.4));q.font=`${u*1.5}px Righteous`;q.textAlign='right';q.fillText('E.',a*.78,b*.84);q.restore();lad(w*.86,suelo-u*.55,u*2,0,{mx:-1})}
  if(k.startsWith('pieza')){const x=w/2,y=h*.36,s=u*4.4*(t<.5?.6+.8*t:1);rayos(x,y,w);q.save();q.translate(x,y+Math.sin(t*2)*u*.12);q.scale(s,s);parte(q,num,true);q.restore();for(let i=2;i>=0;i--)lad(w/2+(1-i)*u*2,suelo-u*.65,u*2.3,i,{a:1-i*.25,salto:Math.abs(Math.sin(t*3.2-i*.5))})}
  if(k=='guardia'){S=u*5;vigila(q,w*.58,suelo-u*1.5,0,1,true);const b=(Math.sin(t*1.4)+1)/2;q.fillStyle='#7a2f3f';q.beginPath();q.ellipse(w*.58,suelo-u*1.5-u*.1,u*(.22+.1*b),u*(.12+.32*b),0,0,TAU);q.fill();q.fillStyle='#ffe89a';q.textAlign='center';for(let i=0;i<3;i++){const f=(t*.35+i/3)%1;q.globalAlpha=1-f;q.font=`${u*(.6+f*.7)}px Righteous`;q.fillText('z',w*.7+f*u*1.4,suelo-u*3.4-f*u*2.6)}q.globalAlpha=1;lad(w*.17,suelo-u*.6,u*2.1,0,{mx:1});S=u*2.2;OX=w*.17-S/2;OY=suelo-u*.6-S/2;planta(q,0,1)}
  if(k=='directora'){const x=w/2,y=h*.4,a=u*2.5,b=u*3;q.fillStyle='#c98b4a';q.fillRect(x-a-u*.4,y-b-u*.4,a*2+u*.8,b*2+u*.8);q.fillStyle='#7a4a1e';q.fillRect(x-a-u*.12,y-b-u*.12,a*2+u*.24,b*2+u*.24);q.fillStyle='#3f7f6d';q.fillRect(x-a,y-b,a*2,b*2);q.save();q.beginPath();q.rect(x-a,y-b,a*2,b*2);q.clip();cara(x,y+u*.4,u*4.3);q.restore();q.fillStyle='#ffc94d';q.fillRect(x-u,y+b+u*.7,u*2,u*.45);lad(w*.15,suelo-u*.5,u*2,0,{mx:1})}
  if(k=='pantallas'){for(let i=0;i<9;i++){const a=w*.29,b=h*.2,x=w*.05+(i%3)*(a+w*.015),y=h*.05+(i/3|0)*(b+h*.02);q.fillStyle='#0d0a22';q.fillRect(x,y,a,b);q.save();q.beginPath();q.rect(x+3,y+3,a-6,b-6);q.clip();q.fillStyle='#5b3f8f';q.fillRect(x,y,a,b);cara(x+a/2,y+b*.55,Math.min(a,b)*.85);q.fillStyle='#ffffff14';for(let j=(t*20+i*3)%6;j<b;j+=6)q.fillRect(x,y+j,a,2);q.restore()}lad(w*.5,suelo-u*.1,u*2.1,0,{})}
  if(k=='encuentro'){S=u;torre(q,w*.5,suelo+u*2.2,u*1.25,6,t);const z=Math.min(1,t/1.6);lad(w*.5-u*(3.2-z*1.6),suelo-u*.35,u*2.5,0,{mx:1});lad(w*.5+u*1.6,suelo-u*.35,u*2.5,4,{a:.75,mx:-1,salto:Math.abs(Math.sin(t*3))*z})}
  if(dia){torre(q,w*.66,suelo,u,6,t);lad(w*.2,suelo+u*.25,u*2.3,0,{mx:1});for(let i=1;i<5;i++)lad(w*(.2+i*.165),suelo+u*.25,u*2,i,{a:Math.max(.12,.8-t*.07),salto:Math.abs(Math.sin(t*3))})}
  q.restore();S=S0}
