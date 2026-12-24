// Tienda: objetos que se compran con las estrellas ganadas, retos y rachas. Solo en la app, no por wifi.
// Los que se usan durante el turno son movimientos (motor.js); el paso extra y el reloj de arena se ofrecen al acabar un ladrón.
// l: nombre con artículo; e: precio; u: de un solo uso, se compran por unidades
const OBJ={
  paso:{n:'Paso extra',l:'el paso extra',e:10,t:'Al acabar los pasos, un ladrón puede dar uno más.'},
  radio:{n:'Radio',l:'la radio',e:25,t:'Atrae a los guardias cercanos o, en alto, a todos. Luego vuelven a su ronda.'},
  llave:{n:'Llave copiada',l:'la llave copiada',e:3,u:1,t:'Un ladrón cruza una puerta de color cerrada, sin pisar su placa.'},
  humo:{n:'Bomba de humo',l:'la bomba de humo',e:4,u:1,t:'Nadie ve lo que pasa en las casillas de alrededor. Dura tres pasos, contando el de lanzarla.'},
  arena:{n:'Reloj de arena',l:'el reloj de arena',e:6,u:1,t:'Al acabar un ladrón, vuelves atrás y cambias lo que hizo uno de los anteriores.'}};
const META={facil:10,normal:5,dificil:3},PREMIO=5;
// encargos: tres a la vez, y al cumplir uno sale otro. Cada uno: texto, banderas que pide (fl) y qué se mira en el golpe (f: fotos, m: museo)
const hubo=(f,e,si=()=>true)=>f.some(x=>x.ev.some(y=>y.e==e&&si(y))),PAGA=2;
const ENC={
  vista:['Vacía un museo sin que te vea nadie, ni guardias ni cámaras',0,f=>!hubo(f,'pillado')&&!hubo(f,'camara')],
  prisa:['Vacía un museo y que sobren al menos dos pasos',0,(f,m)=>m.T-(f.length-1)>1],
  dos:['Saca dos piezas o más con el mismo ladrón',1,f=>{const d=f.at(-1).lo.map(l=>l.d);return d.some((x,i)=>d.indexOf(x)!=i)}],
  cada:['Vacía un museo en el que cada pieza la saque un ladrón distinto',1,f=>new Set(f.at(-1).lo.map(l=>l.d)).size==f.at(-1).lo.length],
  ventana:['Saca una pieza por una ventana',1,(f,m)=>hubo(f,'saca',e=>f.at(-1).lo[e.k].c!=m.S)],
  planta:['Vacía un museo sin pasar por ninguna planta',2,(f,m)=>!f.some(x=>x.ls.some(l=>m.E.includes(l.c)))],
  cebo:['Da el cambiazo con un cebo y vacía el museo',8,f=>hubo(f,'cambiazo')],
  silencio:['Vacía un museo con alarma sin que salte ni una vez',8,f=>!hubo(f,'alarma')&&!hubo(f,'rompe')],
  rescate:['Libera a alguien de la garita y vacía el museo',32,f=>hubo(f,'libera')],
  relevo:['Suelta una pieza y que otro ladrón la saque',1,f=>hubo(f,'suelta',e=>e.que==6&&f.at(-1).lo[e.k].d>=0&&f.at(-1).lo[e.k].d!=e.i)],
  camaras:['Vacía un museo con cámaras sin sabotearlas',16,f=>!hubo(f,'sabotea')],
  cristal:['Vacía un museo con vitrina sin romperla',128,f=>!hubo(f,'rompe')],
  laser:['Vacía un museo con láseres sin cruzar ninguno encendido',1024,f=>!hubo(f,'laser')],
  suelo:['Vacía un museo con suelo que cruje sin que suene',4096,f=>!hubo(f,'cruje')]};
let rac={r:{},p:0,e:0,l:[],a:0,z:0,ga:0,gz:0,o:{},pa:{},pz:{},np:{},v:1},lleva='',llevaD='';
try{const x=JSON.parse(mem.eco_racha||'null');if(x&&x.r)rac={r:x.r,p:x.p||0,e:x.e||0,a:x.a||0,z:x.z||0,ga:x.ga||0,gz:x.gz||0,o:x.o||{},pa:x.pa||{},pz:x.pz||{},np:x.np||{},v:1,l:(x.l||[]).filter(k=>ENC[k])};lleva=mem.eco_objeto||'';
  // hasta la 2.0 los objetos se desbloqueaban al llegar a unas estrellas: quien los tenía conserva los fijos y recibe tres unidades de los demás
  if(!x||!x.v){const n=total()+rac.p*5+rac.e*2;[['paso',10,2],['radio',25,2],['llave',45,3],['humo',70,3],['arena',100,3]].forEach(([k,e,c])=>{if(n>=e)rac.o[k]=c});mem.eco_racha=JSON.stringify(rac)}}catch(e){}
const guardaR=()=>{try{mem.eco_racha=JSON.stringify(rac)}catch(e){}};
const otroEnc=()=>{const l=Object.keys(ENC).filter(k=>!rac.l.includes(k)&&k!=rac.u);return l[Math.floor(Math.random()*l.length)]};if(!rac.l.length)rac.l=['vista','cebo','dos'];while(rac.l.length<3)rac.l.push(otroEnc());

// ---------- monedero ----------
// Amarillas: por ganar con tres estrellas (menos no da nada), encargos y rachas. Azules: por ganar además sin objetos. En la tienda valen lo mismo.
// Lo ganado se calcula siempre desde el progreso; de lo gastado se guarda la suma (ga amarillas, gz azules)
// Al reiniciar la aventura se apunta qué niveles ya pagaron (pa amarillas, pz azules) y cuáles no pagarán porque se vio su solución (np)
const VALE={facil:1,normal:2,dificil:3,propia:1},valeNivel=i=>i<8?1:i<32?2:3;
const pagados=(ya,gana)=>Object.keys({...ya,...av.e}).filter(i=>ya[i]||gana(i)&&!rac.np[i]);
const amarillas=()=>pagados(rac.pa,i=>av.e[i]==3).reduce((s,i)=>s+valeNivel(+i),0)+rac.p*PREMIO+rac.e*PAGA+rac.a-rac.ga,azules=()=>pagados(rac.pz,i=>av.p[i]).length+rac.z-rac.gz,saldo=()=>amarillas()+azules();
const pinta2=(a,z)=>[a||!z?`${a} <b>★</b>`:'',z?`${z} <u>★</u>`:''].filter(Boolean).join(' '),monedero=()=>`<span class="mon">${amarillas()} <b>★</b> ${azules()} <u>★</u></span>`;
const paga=n=>{const a=Math.min(n,amarillas());rac.ga+=a;rac.gz+=n-a};
// comprado, rac.o[k]: de los de un solo uso, cuántos quedan; de los fijos, 1 sin estrenar y 2 ya usado, que no se puede devolver
const tiene=k=>!!OBJ[k]&&!!rac.o[k],algo=()=>Object.keys(OBJ).some(tiene),mitad=k=>OBJ[k].e>>1;
// se gasta al acabar el turno en que se usó, una vez por intento. En el duelo, una unidad vale para los dos
function gastado(){if(!g||!g.ob||g.pres)return;if(quitado()&&!g.qui){g.qui=1;if(OBJ[g.ob].u&&!g.gasto){g.gasto=true;rac.o[g.ob]=Math.max(0,(rac.o[g.ob]||0)-1);guardaR()}}
  if(g.gasto||!usado())return;g.gasto=true;if(OBJ[g.ob].u)rac.o[g.ob]=Math.max(0,(rac.o[g.ob]||0)-1);else rac.o[g.ob]=2;guardaR()}
// ---------- museos con normas ----------
// Uno de cada seis no deja entrar con dos de los objetos (no) y en otro de cada seis los guardias se quedan el objeto sin usar si pillan a alguien (quita).
// Sale del código, así que un museo tiene siempre la misma norma. En la aventura, desde el capítulo 2 y nunca en un nivel que explica algo nuevo
function norma(m,i){if(i!=null&&(i<8||LECCION[i]))return null;let h=2166136261;for(const c of m.id)h=Math.imul(h^c.charCodeAt(0),16777619);h=(h^h>>>15)>>>0;const q=h%6;h=h/6>>>0;if(q==1)return m.G.length?{quita:true}:null;if(q)return null;
  const l=Object.keys(OBJ).filter(k=>k!='llave'||m.B.length),a=h%l.length,b=(a+1+(h/l.length>>>0)%(l.length-1))%l.length;return{no:l.filter((_,j)=>j==a||j==b)}}
const vetado=k=>!!(g.nor&&g.nor.no&&g.nor.no.includes(k));
// g.qui: ya se lo quitaron; 1 si falta decirlo y 2 si ya se dijo. Lo que ya se usó no se puede quitar
const quitado=()=>!!g.ob&&(!!g.qui||!!(g.nor&&g.nor.quita)&&!usado()&&g.fr.slice(0,g.t+1).some(f=>f.ev.some(e=>e.e=='pillado')));
const diceQuita=()=>{if(g.qui!=1)return'';g.qui=2;const o=OBJ[g.ob];return` Un guardia se quedó con ${o.l}.${o.u?'':' Lo recuperas al salir de este museo.'.replace('Lo',o.l.startsWith('la')?'La':'Lo')}`};
// se avisa al entrar, a quien tenga algún objeto, y ahí mismo se puede cambiar; lo elegido vale solo para este museo
let sigueA=null;
function avisa(sigue){if(!g.nor||!algo())return false;sigueA=sigue;g.fase='pausa';pinta();pintaAviso();return true}
function pintaAviso(){const no=g.nor.no,l=Object.keys(OBJ).filter(tiene),du=g.duelo;
  panel(`<h2>${no?'Control en la entrada':'Guardias que registran'}</h2><div class="rol lleno"><p>${no?`Aquí no se puede entrar con ${OBJ[no[0]].l} ni con ${OBJ[no[1]].l}.`:`Si un guardia pilla a un ladrón antes de que uses el objeto, se lo queda. Los de un solo uso se pierden y los demás se recuperan al salir del museo.`}</p>
  <h3>${du?'Objeto para los dos':'¿Qué llevas?'}</h3><div class="lle">${['',...l].map(k=>`<button data-lo="${k}" aria-pressed="${g.ob==k}" ${vetado(k)?'disabled':''}>${k?`<img alt="" src="${icono('o_'+k)}">`:'<i></i>'}<span>${k?OBJ[k].n+(OBJ[k].u?` ×${rac.o[k]}`:''):'Nada'}${vetado(k)?'<small>No se permite</small>':''}</span></button>`).join('')}</div></div><button class="b" data-a="entraN"><span class="t">Entrar</span></button>`)}
// el objeto con el que se entra a un museo; en el duelo es el mismo para los dos
const objeto=duelo=>{const k=duelo?llevaD:lleva;return tiene(k)?k:''};
const conRol=f=>{const y=document.querySelector('.rol').scrollTop;f();document.querySelector('.rol').scrollTop=y};
let vuelveA=()=>inicio(),seguro='';
function tienda(duelo,volver,sigue){if(!sigue)seguro='';vuelveA=volver||(()=>inicio());const n=saldo(),k0=objeto(duelo),du=duelo?1:'',bo=(x,k,t,c='')=>`<button class="${c}" data-t="${x}" ${x=='co'&&(OBJ[k].u||seguro=='co'+k)?'data-ya':''} data-o="${k}" data-du="${du}">${t}</button>`;$('capa').className='v ini';
  $('capa').innerHTML=`<div class="p" style="flex:1;min-height:0"><div class="mc"><h2>${duelo?'Para los dos':'Tienda'}</h2>${monedero()}</div><div class="rol lleno"><p>${duelo?'En el duelo, cada uno puede usar el mismo objeto una vez.':'Puedes llevar un objeto a cada museo y usarlo una vez.'} Algunos museos prohíben ciertos objetos, y en otros los guardias te lo quitan si te pillan. Se avisa al entrar.</p>
  ${Object.entries(OBJ).map(([k,o])=>{const s=tiene(k),on=k==k0,q=rac.o[k]||0,fal=`<i>Te faltan ${o.e-n} ★</i>`;return`${k=='paso'?'<h3>Para siempre</h3>':k=='llave'?'<h3>De un solo uso</h3><p>Se gastan al usarlos, no al entrar. Puedes acumular varios.</p>':''}<div class="ob${on?' on':''}${s||n>=o.e?'':' no'}"><img alt="" src="${icono('o_'+k)}"><span><b>${o.n}${o.u&&q?` ×${q}`:''}</b><small>${o.t}</small></span><em>${o.e} <b>★</b></em><div>${s?bo('ll',k,on?'Lo llevas':'Llevar',on?'si':'')+(du?'':o.u||q==1?bo('de',k,seguro=='de'+k?'¿Seguro?':`Devolver +${mitad(k)}\u00a0★`,'z'):'<i>Ya usado, no se devuelve</i>'):''}${s&&!o.u?'':n>=o.e?bo('co',k,seguro=='co'+k?'¿Seguro?':s?'Otro':'Comprar',s?'':'si'):s?'':fal}</div></div>`}).join('')}
  <h3>Cómo ganar estrellas</h3><p>Vacía un museo con tres estrellas. Con una o dos no ganas nada para la tienda.</p><div class="pag">${[['Fácil y Personalizada','Aventura, capítulo 1',1],['Normal','Aventura, capítulos 2 a 4',2],['Difícil','Aventura, capítulos 5 a 8',3]].map(x=>`<span>${x[0]}<small>${x[1]}</small></span><em>+${x[2]} <b>★</b></em>`).join('')}<span>Sin usar objetos<small>Se suma a lo anterior</small></span><em>+1 <u>★</u></em><span>Cumplir un reto</span><em>+${PAGA} <b>★</b></em><span>Completar una racha</span><em>+${PREMIO} <b>★</b></em></div><p>Cada museo paga una sola vez, y los que abres con un código no pagan.</p><p>Las estrellas azules valen lo mismo que las amarillas al comprar, y se gastan las últimas. También sirven para cambiar retos.</p></div><button class="b" data-a="cierraT"><span class="t">Volver</span></button></div>`}
function mercado(x,k,duelo){if((x=='de'||x=='co'&&!OBJ[k].u)&&seguro!=x+k){seguro=x+k;return conRol(()=>tienda(duelo,vuelveA,true))}
  seguro='';if(x=='ll'){if(duelo)llevaD=llevaD==k?'':k;else{lleva=objeto()==k?'':k}}
  else if(x=='co'&&(OBJ[k].u||!tiene(k))&&saldo()>=OBJ[k].e){paga(OBJ[k].e);rac.o[k]=(rac.o[k]||0)+1;if(!duelo&&!objeto())lleva=k}
  else if(x=='de'&&(OBJ[k].u?tiene(k):rac.o[k]==1)){rac.o[k]--;rac.ga-=mitad(k);if(!tiene(k)){if(lleva==k)lleva='';if(llevaD==k)llevaD=''}}
  guardaR();try{mem.eco_objeto=lleva}catch(e){}conRol(()=>tienda(duelo,vuelveA))}
// fila para elegir el objeto antes de entrar; no sale hasta que hay alguno
const filaObj=duelo=>{if(!algo())return'';const k=objeto(duelo);return`<button class="aj" data-a="${duelo?'tiendaD':'tiendaN'}"><span>${duelo?'Objeto para los dos':'Objeto'}<small>${k?OBJ[k].n+(OBJ[k].u?` ×${rac.o[k]}`:''):'Ninguno'}</small></span><u>Cambiar</u></button>`};
// ---------- encargos y rachas ----------
function retos(sigue){if(!sigue)seguro='';$('capa').className='v';panel(`<div class="mc"><h2>Retos</h2>${monedero()}</div><div class="rol lleno"><p>Se cumplen vaciando museos nuevos al azar. Al cumplir uno, sale otro.</p>
  ${rac.l.map((k,i)=>`<div class="en"><span>${ENC[k][0]}</span><em>+${PAGA} <b>★</b></em><button data-q="${i}" ${azules()<1?'disabled':''}>${seguro=='q'+i?'¿Seguro?':'Cambiar por 1 <u>★</u>'}</button></div>`).join('')}
  ${azules()<1?'<p class="sub">Para cambiar un reto hace falta una estrella azul. Se consigue ganando con tres estrellas y sin objetos.</p>':''}</div><button class="b" data-a="ini"><span class="t">Volver</span></button>`)}
function rachas(){panel(`<div class="mc"><h2>Racha</h2>${monedero()}</div><div class="rol lleno"><p>Vacía museos al azar seguidos con tres estrellas y sin ver la solución.</p>
  ${Object.keys(META).map(k=>`<div class="ra"><span>${NN[k]}</span><i><b style="width:${(rac.r[k]||0)/META[k]*100}%"></b></i><small>${rac.r[k]||0} de ${META[k]}</small><em>+${PREMIO} <b>★</b></em></div>`).join('')}
  <p class="sub">Salir a medias o ganar con menos estrellas corta la racha. Los museos con código o palabra no cuentan.${rac.p?` Llevas ${rac.p==1?'una racha completa':rac.p+' rachas completas'}.`:''}</p></div><button class="b" data-a="ini"><span class="t">Volver</span></button>`)}
const enRacha=()=>g&&g.cuenta&&rac.r[g.niv]||0;
function corta(){if(!g||!g.cuenta)return;g.cuenta=false;if(rac.r[g.niv]){rac.r[g.niv]=0;guardaR()}}
// lo que se acaba de ganar para la tienda, comparado con lo que había
const ganado=(a0,z0)=>{const a=amarillas()-a0,z=azules()-z0;if(!a&&!z)return'';const l=Object.keys(OBJ).filter(k=>!OBJ[k].u&&!tiene(k)&&OBJ[k].e>a0+z0&&OBJ[k].e<=saldo()).map(k=>OBJ[k].n);return`<span class="gan">Para la tienda: +${pinta2(a,z)}</span>${l.length?`<span class="gan">Ya puedes comprar: ${l.join(' y ')}</span>`:''}`};
// al ganar un museo suelto: estrellas, encargos y racha. tres: se ganó con tres estrellas; vista: ya se había visto la solución
function apuntaRacha(tres,vista){const a0=amarillas(),z0=azules();let t=vista?'':cumple();if(g.pago&&tres){if(!g.pago.a){g.pago.a=1;rac.a+=VALE[g.niv]}if(!g.pago.z&&!usado()){g.pago.z=1;rac.z++}guardaR()}t+=racha(tres);return t+ganado(a0,z0)}
function cumple(){if(!g.nuevo||!g.golpe)return'';g.nuevo=false;const h=rac.l.filter(k=>(!ENC[k][1]||g.m0.fl&ENC[k][1])&&ENC[k][2](g.golpe,g.m0));if(!h.length)return'';h.forEach(k=>{rac.u=k;rac.l[rac.l.indexOf(k)]=otroEnc();rac.e++});guardaR();return` ${h.length>1?h.length+' retos cumplidos':'Reto cumplido'}.`}
function racha(perfecto){if(!g.cuenta)return'';const n=rac.r[g.niv]||0;if(!perfecto){corta();return n?` Se corta tu racha de ${n}.`:''}g.cuenta=false;rac.r[g.niv]=n+1;if(n+1<META[g.niv]){guardaR();return` Racha: ${n+1} de ${META[g.niv]}.`}
  rac.r[g.niv]=0;rac.p++;guardaR();return' ¡Racha completa!'}
// ---------- en la partida ----------
function botonObj(){if(!g||g.fase!='juega'||anim)return;const k=g.ob,f=g.fr[g.t],c=f.ls[uno()].c;if(!k||usado()||quitado()||f.ls[uno()].preso)return;
  const pregunta=x=>{g.fase='pausa';panel(x+'<button class="b s" data-s="0"><span class="t">Ahora no</span></button>')};
  if(k=='paso'||k=='arena'){$('pista').textContent=k=='paso'?'El paso extra se ofrece al acabar los pasos':'El reloj de arena se ofrece al acabar un ladrón';return}
  if(k=='humo')return pregunta('<h2>Bomba de humo</h2><p>Tapa las casillas de alrededor en este paso y en los dos siguientes. Lanzarla cuesta un paso.</p><button class="b" data-s="14"><span class="t">Lanzar</span></button>');
  if(k=='radio'){const d=sonido(g.m,c,f.ab),q=v=>{const n=f.gs.filter(x=>atento(x)&&d[x.c]<=ALCANCE[v]).length;return v==3?'Llama a todos los guardias':n?n==1?'Ahora la oye un guardia':`Ahora la oyen ${n} guardias`:'Ahora no la oye nadie'};
    return pregunta(`<h2>¿A qué volumen?</h2><p>Dejarla cuesta un paso. Las paredes tapan el sonido, menos en alto.</p>${[['Bajo',1],['Medio',2],['Alto',3]].map(([t,v])=>`<button class="b n" data-s="${10+v}"><span class="t">${t}</span><small>${q(v)}</small></button>`).join('')}`)}
  const l=[0,1,2,3].filter(d=>borde(g.m,c,d)>1&&!pasa(g.m,c,d,f.ab));if(!l.length){$('pista').textContent='Ponte junto a una puerta cerrada para usar la llave';return}
  if(l.length==1)return mueve(16+l[0]);
  pregunta(`<h2>¿Qué puerta?</h2><div class="fila">${l.map(d=>`<button class="b" data-s="${16+d}"><span class="t">${['Arriba','Derecha','Abajo','Izquierda'][d]}</span></button>`).join('')}</div>`)}
// lo que se puede ofrecer al acabar un ladrón
function ofrece(){if(!g.ob||usado()||quitado())return'';const b=(a,t)=>`<button class="b s" data-a="${a}"><span class="t">${t}</span></button>`;
  if(g.ob=='paso'&&!g.fr[g.t].ls[uno()].preso)return b('masPaso','Usar el paso extra');if(g.ob=='arena'&&g.jug.length>1)return b('ecos','Cambiar un eco');return''}
function masPaso(){cierra();g.obU='paso';gastado();g.dueno=uno();g.m={...g.m,T:g.T0+1};g.fr=simula(g.m,g.jug);g.fase='juega';pinta()}
function ecos(){panel(`<h2>¿Qué eco cambias?</h2><p>Vuelves al principio y repites su turno. Los demás harán lo mismo que antes, pase lo que pase.</p>${g.jug.map((_,i)=>i==uno()?'':`<button class="b" data-e="${i}"><span class="t">Ladrón ${i+1}</span></button>`).join('')}<button class="b s" data-a="ecosNo"><span class="t">Mejor no</span></button>`)}
function cambiaEco(i){g.obU='arena';gastado();rebobina(()=>{g.jug[i].mov=[];retoma(i,0)})}
window.tiendaBoton=b=>{const d=b.dataset;if(d.q){const i=+d.q;if(azules()<1)return true;if(seguro!='q'+i)seguro='q'+i;else{seguro='';rac.u=rac.l[i];rac.l[i]=otroEnc();rac.gz++;guardaR()}conRol(()=>retos(true));return true}if(d.t){mercado(d.t,d.o,!!d.du);return true}if(d.e){cambiaEco(+d.e);return true}if(d.lo!=null){g.ob=d.lo;conRol(pintaAviso);return true}
  const F={entraN(){cierra();g.fase='juega';pinta();const f=sigueA;sigueA=null;if(f)f()},tienda:()=>tienda(),tiendaM:()=>tienda(false,()=>mapa()),tiendaN:()=>{texto0=$('sem').value.trim();tienda(false,niveles)},tiendaD:()=>{texto0=$('sem').value.trim();tienda(true,niveles)},cierraT:()=>vuelveA(),retos:()=>retos(),rachas,masPaso,ecos,ecosNo:()=>finPanel()};if(F[d.a]){F[d.a]();return true}return false};
