// Perfiles: cada persona que juega en este móvil tiene su aventura, estrellas, objetos, retos, rachas, récord y preferencias. El volumen es de todos.
// Con un solo perfil no se ve nada en el inicio. `mem` (juego.js) guarda lo del primero con las claves de siempre y lo de los demás con p2_, p3_… delante.
const PER_MAX=5,DE_PERFIL=['eco_aventura','eco_racha','eco_objeto','eco_ronda','eco_vistas','eco_visto','eco_niv25','eco_propia2','eco_salir','eco_sensor','eco_nombre'];
let pers={a:1,l:[]},perV=()=>inicio();
try{const x=JSON.parse(localStorage.eco_perfiles||'null');if(x&&x.l&&x.l.length)pers=x}catch(e){}
if(!pers.l.length)pers.l=[{i:1,n:mem.eco_nombre||'Jugador 1',c:0}];
const varios=()=>pers.l.length>1,perfil=()=>pers.l.find(p=>p.i==pers.a)||pers.l[0],guardaP=()=>{try{localStorage.eco_perfiles=JSON.stringify(pers);return true}catch(e){return false}};
const cabeza=c=>{const e=document.createElement('canvas'),s=S;e.width=e.height=132;const q=e.getContext('2d');q.scale(3,3);S=58;ladron(q,22,24,COL.noche[c%5],{mx:0});S=s;return e.toDataURL()};
// cambiar de perfil vuelve a cargar la página, así nada de la persona anterior se queda en memoria
const recarga=()=>{try{history.replaceState(null,'',location.pathname)}catch(e){}location.reload()};
function entraP(i){if(i==pers.a)return perV();pers.a=i;if(guardaP())recarga()}
// lo que se enseña de cada uno, leído de su propia memoria
function resumen(p){let e={};try{const x=JSON.parse(memoria(p.i).eco_aventura||'null');if(x&&x.e)e=x.e}catch(_){}const n=Object.keys(e).length;return n?`Aventura: ${n} de ${NIVELES.length} niveles`:'Aventura sin empezar'}
function perfiles(volver){if(volver)perV=volver;panel(`<h2>Perfiles</h2><div class="rol lleno"><p>Cada perfil tiene su aventura, sus estrellas y sus objetos. El volumen es el mismo para todos.</p>
  ${pers.l.map(p=>`<div class="pe${p.i==pers.a?' on':''}"><button data-pf="${p.i}" aria-pressed="${p.i==pers.a}"><img alt="" src="${cabeza(p.c)}"><span><b>${esc(p.n)}</b><small>${p.i==pers.a?'Juega ahora. ':''}${resumen(p)}</small></span></button><button data-pe="${p.i}" aria-label="Editar a ${esc(p.n)}">Editar</button></div>`).join('')}
  ${pers.l.length<PER_MAX?'<button class="b s" data-a="perN"><span class="t">Añadir perfil</span></button>':'<p class="sub">Caben cinco perfiles.</p>'}</div><button class="b" data-a="perV"><span class="t">Volver</span></button>`)}
// i: el que se edita; sin él, uno nuevo
let edita=0;
function ficha(i,mal){edita=i||0;const p=pers.l.find(x=>x.i==i);panel(`<h2>${p?'Editar perfil':'Perfil nuevo'}</h2>${mal?`<div class="err">${mal}</div>`:''}<label for="pn">Nombre</label><input class="campo" id="pn" maxlength="14" autocomplete="off" value="${p?esc(p.n):''}">
  ${p?'':'<p class="sub">Empieza desde cero y pasa a ser quien juega.</p>'}<div class="fila"><button class="b s" data-a="perfiles"><span class="t">Cancelar</span></button><button class="b" data-a="perG"><span class="t">${p?'Guardar':'Crear'}</span></button></div>${p&&varios()?'<button class="b s" data-a="perB"><span class="t">Borrar perfil</span></button>':''}`)}
function guardaF(){const n=$('pn').value.trim().replace(/\s+/g,' ');if(!n)return ficha(edita,'Escribe un nombre.');if(pers.l.some(p=>p.i!=edita&&p.n.toLowerCase()==n.toLowerCase()))return ficha(edita,'Ya hay un perfil con ese nombre.');
  if(edita){pers.l.find(p=>p.i==edita).n=n;guardaP();return perfiles()}
  if(pers.l.length>=PER_MAX)return perfiles();let i=1;while(pers.l.some(p=>p.i==i))i++;let c=0;while(pers.l.some(p=>p.c==c))c++;limpia(i);pers.l.push({i,n,c});entraP(i)}
const limpia=i=>{const m=memoria(i);DE_PERFIL.forEach(k=>{try{delete m[k]}catch(e){}})};
function borraP(si){const p=pers.l.find(x=>x.i==edita);if(!p||!varios())return perfiles();
  if(!si)return panel(`<h2>¿Borrar a ${esc(p.n)}?</h2><p>Se pierden su aventura, sus estrellas, sus objetos y su récord. No se puede deshacer.</p><div class="fila"><button class="b s" data-a="perfiles"><span class="t">Cancelar</span></button><button class="b" data-a="perBS"><span class="t">Borrar</span></button></div>`);
  const era=p.i==pers.a;pers.l=pers.l.filter(x=>x!=p);if(era)pers.a=pers.l[0].i;if(!guardaP())return;limpia(p.i);era?recarga():perfiles()}
// ---------- reiniciar la aventura: lo ganado para la tienda se queda, y un nivel que ya pagó no vuelve a pagar ----------
function reinicia(si){const n=Object.keys(av.e).length;
  if(!si)return panel(`<h2>¿Reiniciar la aventura?</h2><p>${varios()?`<b>${esc(perfil().n)}</b> volverá`:'Volverás'} al nivel 1. Se borran los ${n==1?'avances del nivel superado':`avances de ${n} niveles`}, sus estrellas y la historia. No se puede deshacer.</p><p>Se conservan los objetos y las estrellas de la tienda. Los niveles que ya dieron estrellas para la tienda no las dan otra vez.</p><div class="fila"><button class="b s" data-a="aju"><span class="t">Cancelar</span></button><button class="b" data-a="reiS"><span class="t">Reiniciar</span></button></div>`);
  let l=[];try{l=JSON.parse(mem.eco_vistas||'[]')}catch(e){}
  NIVELES.forEach((_,i)=>{if(av.e[i]==3)rac.pa[i]=1;if(av.p[i])rac.pz[i]=1;if(l.includes('aventura-'+(i+1)))rac.np[i]=1});guardaR();
  try{mem.eco_vistas=JSON.stringify(l.filter(x=>!/^aventura-/.test(x)))}catch(e){}av={e:{},h:[],p:{},c:0};guardaAv();for(const k in lecciones)delete lecciones[k];
  panel('<h2>Aventura reiniciada</h2><p>Te espera el nivel 1.</p><div class="fila"><button class="b s" data-a="ini"><span class="t">Inicio</span></button><button class="b" data-a="av"><span class="t">Empezar</span></button></div>')}
// filas para la pantalla de ajustes, y el botón del inicio
const filasP=()=>`<button class="aj" data-a="perfilesA"><span>Perfiles<small>${varios()?'Juega '+esc(perfil().n):'Para que jueguen varias personas en este móvil'}</small></span><u>${varios()?'Cambiar':'Añadir'}</u></button><button class="aj" data-a="rei" ${Object.keys(av.e).length||av.h.length?'':'disabled'}><span>Reiniciar la aventura<small>${Object.keys(av.e).length?'Volver al nivel 1':'Todavía no has empezado'}</small></span><u>Reiniciar</u></button>`;
window.chipP=()=>varios()?`<button id="per" data-a="perfilesI" aria-label="Juega ${esc(perfil().n)}. Cambiar de perfil"><img alt="" src="${cabeza(perfil().c)}"><span>${esc(perfil().n)}</span></button>`:'';
window.perfilBoton=b=>{const d=b.dataset;if(d.pf){entraP(+d.pf);return true}if(d.pe){ficha(+d.pe);return true}
  const F={perfiles:()=>perfiles(),perfilesA:()=>perfiles(ajustesSonido),perfilesI:()=>perfiles(inicio),perV:()=>perV(),perN:()=>ficha(),perG:guardaF,perB:()=>borraP(),perBS:()=>borraP(true),rei:()=>reinicia(),reiS:()=>reinicia(true)}[d.a];if(F)F();return!!F};
