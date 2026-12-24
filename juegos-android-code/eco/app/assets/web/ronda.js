// Ronda de noche: minijuego escondido en los créditos. El guardia recoge monedas y piezas mientras los ecos lo persiguen; con una linterna los atrapa él.
// Va aparte de las reglas de Eco: no da estrellas ni toca el progreso. Solo guarda el récord en eco_ronda.
(()=>{
const A=7,B=9,DX=[0,1,0,-1],DY=[-1,0,1,0],CASA=3,INI=B*A-4,VALOR={1:100,2:200,3:300,5:500},rnd=n=>Math.floor(Math.random()*n),en=(x,y)=>x>=0&&y>=0&&x<A&&y<B;
// los ecos, por su número: 0 te persigue, 1 repite tus pasos, 2 te corta el paso y 3 va a su aire
const ECOS=[0,1,2,3];
let R=null,ult=0;
const bate=()=>{try{return+mem.eco_ronda||0}catch(e){return 0}};
// ---------- laberinto: a[c] tiene un bit por cada lado abierto. Es simétrico y sin callejones, así que siempre hay por dónde escapar ----------
function laberinto(){const a=Array(A*B).fill(0),esp=c=>c-c%A+A-1-c%A,une1=(c,d)=>{const x=c%A+DX[d],y=(c/A|0)+DY[d];if(!en(x,y))return false;const b=y*A+x;a[c]|=1<<d;a[b]|=1<<(d+2)%4;return true},une=(c,d)=>une1(c,d)&&une1(esp(c),d%2?(d+2)%4:d);
  const v={[CASA]:1},p=[CASA];while(p.length){const c=p[p.length-1],o=[0,1,2,3].filter(d=>{const x=c%A+DX[d],y=(c/A|0)+DY[d];return en(x,y)&&x<=A>>1&&!v[y*A+x]});if(!o.length){p.pop();continue}const d=o[rnd(o.length)],b=c+DX[d]+DY[d]*A;une(c,d);v[b]=1;p.push(b)}
  const grado=c=>[0,1,2,3].filter(d=>a[c]>>d&1).length,abre=c=>{const o=[0,1,2,3].filter(d=>!(a[c]>>d&1)&&en(c%A+DX[d],(c/A|0)+DY[d]));if(o.length)une(c,o[rnd(o.length)])};
  for(let c=0;c<A*B;c++)while(grado(c)<2)abre(c);for(let i=0;i<5;i++)abre(rnd(A*B));return a}
const abierto=(c,d)=>d>=0&&R.a[c]>>d&1,sig=(c,d)=>c+DX[d]+DY[d]*A;
function lejos(c){const r=Array(A*B).fill(99),q=[c];r[c]=0;for(let i=0;i<q.length;i++)for(let d=0;d<4;d++)if(abierto(q[i],d)){const b=sig(q[i],d);if(r[b]>90){r[b]=r[q[i]]+1;q.push(b)}}return r}
const donde=e=>e.d<0?[e.c%A,e.c/A|0]:[e.c%A+DX[e.d]*e.p,(e.c/A|0)+DY[e.d]*e.p];
// ---------- partida ----------
// mo: monedas, por casilla (clave c) o en el paso entre dos (clave 'a-b'); li: linternas; miedo: segundos de linterna; cola: casillas por las que pasó el guardia
const clave=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
function noche(){R.a=laberinto();R.mo={};for(let c=0;c<A*B;c++){R.mo[c]=1;for(const d of[1,2])if(abierto(c,d))R.mo[clave(c,sig(c,d))]=1}
  R.li=[A,2*A-1,(B-2)*A,(B-1)*A-1];R.li.forEach(c=>delete R.mo[c]);delete R.mo[CASA];delete R.mo[INI];R.tot=Object.keys(R.mo).length;R.pz=null;R.pzs=0;coloca()}
function coloca(){R.g={c:INI,d:-1,p:0,q:-1,m:1};R.miedo=0;R.racha=0;R.cola=[INI];R.t=0;R.e=ECOS.map(i=>({i,c:CASA,d:-1,p:0,fuera:1+i*3.5}))}
const vG=()=>3+Math.min(.3,R.n*.05),vE=e=>R.miedo>0&&!e.salvo?1.5:Math.min(3.05,1.85+R.n*.12)-(e.i==3?.15:0);
function empiezaR(){R={n:1,pts:0,vidas:3,f:'listo',esp:1.6,avisos:[]};noche();tapa('');cabeza()}
const suma=(n,x,y,t)=>{R.pts+=n;if(t)R.avisos.push({x,y,t:t+'',s:1})};
function decide(e){const m=R.miedo>0&&!e.salvo,o=[0,1,2,3].filter(d=>abierto(e.c,d)),l=o.filter(d=>e.d<0||d!=(e.d+2)%4),op=l.length?l:o,G=R.g.c;
  if(m){const r=lejos(G);return op.reduce((a,b)=>r[sig(e.c,b)]+Math.random()*.5>r[sig(e.c,a)]?b:a)}
  // cada tanto se despistan todos, para dar un respiro
  if(R.t%21>17||e.i==3&&Math.random()<.55)return op[rnd(op.length)];
  let k=G;if(e.i==1)k=R.cola[Math.max(0,R.cola.length-5)];   // el azul repite tus pasos, como un eco
  if(e.i==2)for(let j=0;j<3&&abierto(k,R.g.d);j++)k=sig(k,R.g.d);   // el verde te corta el paso
  if(k==e.c)k=G;const r=lejos(k);return op.reduce((a,b)=>r[sig(e.c,b)]<r[sig(e.c,a)]?b:a)}
function gira(d){if(!R)return;R.g.q=d;const s=$('rg');if(s)s.textContent=''}
function mueveG(h){const g=R.g;
  if(g.q>=0&&g.d>=0&&g.q==(g.d+2)%4){g.c=sig(g.c,g.d);g.p=1-g.p;g.d=g.q}
  else if(g.q>=0&&g.d>=0&&g.q!=g.d&&g.p<.22&&abierto(g.c,g.q)){g.p=0;g.d=g.q} // si se gira un poco tarde, también vale
  if(g.d<0){if(!abierto(g.c,g.q))return;g.d=g.q;g.p=0}
  if(g.d%2)g.m=g.d==1?1:-1;g.p+=h*vG();if(g.p<1)return;g.c=sig(g.c,g.d);g.p-=1;R.cola.push(g.c);if(R.cola.length>40)R.cola.shift();
  if(abierto(g.c,g.q))g.d=g.q;else if(!abierto(g.c,g.d)){g.d=-1;g.p=0}}
function mueveE(e,h){if(e.fuera>0){e.fuera-=h;return}if(e.d<0){e.d=decide(e);e.p=0}e.p+=h*vE(e);if(e.p>=1){e.c=sig(e.c,e.d);e.p-=1;e.d=decide(e)}}
function come(){const g=R.g,[x,y]=donde(g),k=g.d>=0&&Math.abs(g.p-.5)<.2?clave(g.c,sig(g.c,g.d)):g.d<0||g.p<.25?g.c:g.p>.75?sig(g.c,g.d):null;if(k==null)return;
  if(R.mo[k]){delete R.mo[k];suma(10);R.par=!R.par;nota([[R.par?520:620,0,.05,'sine']]);const q=R.tot-Object.keys(R.mo).length;
    if(!R.pz&&R.pzs<2&&q>R.tot*(R.pzs?.7:.3)){R.pzs++;const l=[];const r=lejos(g.c);r.forEach((d,c)=>{if(d>3&&d<90&&!R.li.includes(c))l.push(c)});R.pz={c:l[rnd(l.length)],v:[1,2,3,5][Math.min(3,rnd(2)+(R.n+R.pzs)/2|0)],s:11}}
    if(q==R.tot){R.f='pasa';R.esp=1.8;nota([[523,0,.12],[659,.12,.12],[784,.24,.12],[1047,.36,.3]])}}
  const i=R.li.indexOf(k);if(i>=0){R.li.splice(i,1);suma(50);R.miedo=Math.max(3,7-R.n*.5);R.racha=0;R.e.forEach(e=>{e.salvo=e.fuera>0;if(!e.salvo&&e.d>=0){e.c=sig(e.c,e.d);e.d=(e.d+2)%4;e.p=1-e.p}});nota([[392,0,.1,'square'],[784,.1,.2,'square']])}
  if(R.pz&&R.pz.c===k){suma(VALOR[R.pz.v],x,y,VALOR[R.pz.v]);R.pz=null;nota([[784,0,.08],[1047,.08,.1],[1319,.17,.2]])}}
function choca(){const[x,y]=donde(R.g);for(const e of R.e){if(e.fuera>0)continue;const[a,b]=donde(e);if(Math.abs(a-x)+Math.abs(b-y)>.48)continue;
    if(R.miedo>0&&!e.salvo){R.racha++;suma(R.racha*100,a,b,R.racha*100);Object.assign(e,{c:CASA,d:-1,p:0,fuera:3,salvo:true});nota([[700,0,.1,'square',300],[900,.1,.15,'triangle']]);continue}
    R.vidas--;R.f='cae';R.esp=1.7;nota([[330,0,.2,'square',160],[196,.2,.4,'square',80]]);if(navigator.vibrate)navigator.vibrate(120);return}}
function pasoR(h){R.avisos=R.avisos.filter(a=>(a.s-=h)>0);
  if(R.f=='listo'||R.f=='cae'||R.f=='pasa'){if((R.esp-=h)>0)return;if(R.f=='listo'){R.f='va';return}
    if(R.f=='pasa'){R.n++;R.vidas=Math.min(3,R.vidas+1);noche()}else if(R.vidas>0)coloca();else return fin();R.f='listo';R.esp=1.3;return}
  if(R.f!='va')return;R.t+=h;if(R.miedo>0)R.miedo-=h;if(R.pz&&(R.pz.s-=h)<=0)R.pz=null;mueveG(h);R.e.forEach(e=>mueveE(e,h));come();if(R.f=='va')choca()}
function fin(){R.f='fin';const b=bate(),n=R.pts>b;if(n)try{mem.eco_ronda=R.pts}catch(e){}
  tapa(`<h2>Fin de la ronda</h2><p>${R.pts} puntos en ${R.n==1?'una noche':R.n+' noches'}. ${n?'¡Es tu nuevo récord!':`Tu récord es ${b}.`}</p><div class="fila"><button class="b s" data-a="rondaS"><span class="t">Salir</span></button><button class="b" data-a="rondaJ"><span class="t">Otra vez</span></button></div>`)}
// ---------- pantalla ----------
const tapa=x=>{const e=$('rp');if(e){e.innerHTML=x?`<div class="p">${x}</div>`:'';e.hidden=!x}};
let cab='';function cabeza(){const x=`<span class="t">${R?R.pts:0}</span><small>${R?'Noche '+R.n:'Récord '+bate()}</small><i>${R?`<img alt="${R.vidas} vidas" src="${cara()}">`.repeat(Math.max(0,R.vidas)):''}</i>`;if(x!=cab){cab=x;$('rc').innerHTML=x}}
function abre(){R=null;cab='';$('capa').className='v ini ronda';$('capa').innerHTML='<div class="rh"><div id="rc"></div><button data-a="rondaX" aria-label="Salir del minijuego">✕</button></div><div id="rb"><canvas id="ro" role="img" aria-label="Laberinto del minijuego"></canvas></div><p id="rg">Desliza el dedo para girar</p><div id="rp"></div>';cabeza();
  const f=(b,i)=>`<img alt="" src="${b}"><p>${i}</p>`;
  tapa(`<h2>Ronda de noche</h2><p>El guardia se despertó y el museo está lleno de ecos. Esta vez, el guardia eres tú.</p><div class="fi">${f(dib(q=>moneda(q,26,26,46)),'Recoge todas las monedas sin que te toquen los ecos.')}${f(dib(q=>linterna(q,26,26,46)),'Con una linterna, durante unos segundos los atrapas tú.')}${f(dib(q=>pieza(q,5,26,26,52)),'Las piezas del museo dan puntos, pero se van pronto.')}</div><button class="b" data-a="rondaJ"><span class="t">Jugar</span></button>`)}
function pausa(){if(!R||R.f=='fin'||R.f=='pausa')return;R.antes=R.f;R.f='pausa';tapa('<h2>En pausa</h2><div class="fila"><button class="b s" data-a="rondaS"><span class="t">Salir</span></button><button class="b" data-a="rondaP"><span class="t">Seguir</span></button></div>')}
const sale=()=>{R=null;licencia()};
window.rondaAtras=()=>{if(R&&R.f!='fin'&&R.f!='pausa')pausa();else sale()};
window.rondaBoton=b=>{const F={ronda:abre,rondaJ:empiezaR,rondaX:rondaAtras,rondaS:sale,rondaP(){tapa('');R.f=R.antes}}[b.dataset.a];if(F)F();return!!F};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('ro'))pausa()});
// dedo: cada tramo de 16 puntos cambia el rumbo, sin tener que levantarlo; un toque va hacia ese lado del guardia
let dedo=null;const enJuego=()=>$('ro')&&R&&(R.f=='va'||R.f=='listo');
addEventListener('pointerdown',e=>{dedo=enJuego()&&!e.target.closest('button')?{x:e.clientX,y:e.clientY,id:e.pointerId}:null});
addEventListener('pointermove',e=>{if(!dedo||e.pointerId!=dedo.id||!enJuego())return;const x=e.clientX-dedo.x,y=e.clientY-dedo.y;if(Math.hypot(x,y)<16)return;gira(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);dedo.x=e.clientX;dedo.y=e.clientY;dedo.m=1});
addEventListener('pointerup',e=>{if(!dedo||dedo.m||!enJuego())return dedo=null;const r=$('ro').getBoundingClientRect(),[a,b]=donde(R.g),x=e.clientX-r.left-X0-(a+.5)*L,y=e.clientY-r.top-Y0-(b+.5)*L;dedo=null;gira(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0)});
addEventListener('pointercancel',()=>dedo=null);
addEventListener('keydown',e=>{const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key];if(d!=null&&enJuego())gira(d)});
// ---------- dibujo ----------
let L=40,X0=0,Y0=0;
function dib(f,z=52){const c=document.createElement('canvas'),s=S;c.width=c.height=z*3;const q=c.getContext('2d');q.scale(3,3);f(q);S=s;return c.toDataURL()}
const moneda=(q,x,y,s)=>{q.fillStyle='#ffc94d';q.strokeStyle='#1a1238';q.lineWidth=s*.05;q.beginPath();q.arc(x,y,s*.24,0,TAU);q.fill();q.stroke();q.fillStyle='#fff3c4';q.beginPath();q.arc(x-s*.07,y-s*.07,s*.06,0,TAU);q.fill()};
function linterna(q,x,y,s){q.save();q.translate(x,y);q.scale(s,s);q.rotate(-.6);q.fillStyle='#ffe89a55';poli(q,[[.12,-.12],[.46,-.3],[.46,.3],[.12,.12]]);q.fill();q.lineWidth=.05;q.lineJoin='round';q.strokeStyle='#1a1238';q.fillStyle='#ff5470';q.beginPath();q.roundRect(-.4,-.09,.4,.18,.05);q.fill();q.stroke();q.fillStyle='#d8d2f0';poli(q,[[0,-.09],[.14,-.17],[.14,.17],[0,.09]]);q.fill();q.stroke();q.restore()}
function dormido(q,x,y,s,cae){S=s;vigila(q,x,y,Math.PI/2,1,true);q.save();q.translate(x,y);q.scale(s,s);q.fillStyle='#f6c9a4';q.fillRect(-.12,-.11,.24,.15);q.strokeStyle='#1a1238';q.lineWidth=.028;q.lineCap='round';for(const a of[-.075,.075]){q.beginPath();q.arc(a,-.085,.035,.2,Math.PI-.2);q.stroke()}q.fillStyle='#7a2f3f';q.beginPath();q.arc(0,.035,cae?.045:.025,0,TAU);q.fill();q.restore()}
let ca='';const cara=()=>ca=ca||dib(q=>{S=74;vigila(q,26,32,0,1,true)});
window.guardiaDormido=()=>`<button class="dor" data-a="ronda" aria-label="Un guardia dormido"><img alt="" src="${dib(q=>dormido(q,26,28,64))}"><i>z</i><i>z</i><i>z</i></button>`;
window.cuadroR=now=>{const c=$('ro'),h=Math.min(.05,(now-ult)/1000);ult=now;if(R){pasoR(h);if(!$('ro'))return;cabeza()}
  const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3),w=r.width,al=r.height;if(c.width!=Math.round(w*d)||c.height!=Math.round(al*d)){c.width=Math.round(w*d);c.height=Math.round(al*d)}
  const q=c.getContext('2d');q.setTransform(d,0,0,d,0,0);q.clearRect(0,0,w,al);if(!R)return;const s0=S;L=Math.min((w-8)/A,(al-10)/B);X0=(w-L*A)/2;Y0=(al-L*B)/2;const x=a=>X0+(a+.5)*L,y=b=>Y0+(b+.5)*L;
  for(let i=0;i<A*B;i++){q.fillStyle=(i%A+(i/A|0))%2?'#3a3270':'#342c66';q.fillRect(X0+i%A*L,Y0+(i/A|0)*L,L+.5,L+.5)}
  // reloj del que salen los ecos
  q.save();q.translate(x(3),y(0));q.fillStyle='#1a1238';q.strokeStyle='#5fe0ff';q.lineWidth=L*.05;q.beginPath();q.arc(0,0,L*.34,0,TAU);q.fill();q.stroke();q.lineCap='round';for(const[l,a]of[[.24,-now/500],[.15,-now/4000]]){q.beginPath();q.moveTo(0,0);q.lineTo(Math.sin(a)*L*l,-Math.cos(a)*L*l);q.stroke()}q.restore();
  const mu=[];for(let i=0;i<A*B;i++){const a=i%A,b=i/A|0;if(!abierto(i,0))mu.push([a,b,a+1,b]);if(!abierto(i,3))mu.push([a,b,a,b+1])}mu.push([A,0,A,B],[0,B,A,B]);q.lineCap='round';
  const claro=R.f=='pasa'&&now%360<180;for(const[co,g,o]of[['#0d0a22',.15,.08],[claro?'#fff3c4':'#7767c9',.13,0]]){q.strokeStyle=co;q.lineWidth=L*g;q.beginPath();for(const m of mu){q.moveTo(X0+m[0]*L,Y0+(m[1]+o)*L);q.lineTo(X0+m[2]*L,Y0+(m[3]+o)*L)}q.stroke()}
  q.fillStyle='#ffc94d';q.beginPath();for(const k in R.mo){const[m,n]=k.split('-').map(Number),z=n==null||isNaN(n)?m:n,a=(m%A+z%A)/2,b=((m/A|0)+(z/A|0))/2;q.moveTo(x(a)+L*.075,y(b));q.arc(x(a),y(b),L*.075,0,TAU)}q.fill();
  for(const l of R.li)linterna(q,x(l%A),y(l/A|0),L*(.86+.08*Math.sin(now/200)));
  if(R.pz&&(R.pz.s>3||now%300<200))pieza(q,R.pz.v,x(R.pz.c%A),y(R.pz.c/A|0),L*.95,now);
  const g=R.g,[a,b]=donde(g),cae=R.f=='cae';S=L*1.05;
  const guardia=()=>{if(cae){dormido(q,x(a),y(b),S,true);for(let i=0;i<3;i++){const t=now/250+i*TAU/3;q.fillStyle='#ffc94d';q.beginPath();q.arc(x(a)+Math.cos(t)*L*.32,y(b)-L*.42+Math.sin(t)*L*.08,L*.05,0,TAU);q.fill()}}
  else{const di=g.d<0?g.m>0?1:3:g.d;vigila(q,x(a),y(b),[-Math.PI/2,0,Math.PI/2,Math.PI][di],.55,!(R.miedo>0&&(R.miedo>1.6||now%260<150)))}};if(!cae)guardia();
  if(R.f!='pasa')for(const e of R.e){if(e.fuera>.6)continue;const[m,n]=donde(e),mi=R.miedo>0&&!e.salvo&&e.fuera<=0;ladron(q,x(m),y(n),mi?R.miedo<1.6&&now%260<130?'#f3ecff':'#5a6fd6':COL.noche[e.i],{a:e.fuera>0?.5:mi?.85:1,mx:e.d==1?1:e.d==3?-1:0,salto:mi?Math.abs(Math.sin(now/60))*.5:0})}
  if(cae)guardia();q.textAlign='center';q.fillStyle='#fff';for(const v of R.avisos){q.globalAlpha=Math.min(1,v.s*2);q.font=`${L*.42}px Righteous`;q.fillText(v.t,x(v.x),y(v.y)-L*(1.2-v.s)*.6)}q.globalAlpha=1;
  if(R.f=='listo'){q.font=`${L*.8}px Righteous`;q.lineWidth=L*.16;q.strokeStyle='#15122e';q.lineJoin='round';q.strokeText('Noche '+R.n,w/2,y(4)+L*.25);q.fillStyle='#ffc94d';q.fillText('Noche '+R.n,w/2,y(4)+L*.25)}
  S=s0};
// para las pruebas
window.rondaP={get R(){return R},pasoR,gira,lejos,abierto,sig,laberinto,A,B};
})();
