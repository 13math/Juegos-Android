// Motor de Eco: reglas puras, sin pantalla. genera.cpp lleva las mismas reglas; coteja.js comprueba que coinciden.
const W=6,H=8,VISTA=2,VCAM=3,SABOTAJE=5;
const DX=[0,1,0,-1],DY=[-1,0,1,0];           // 0 arriba, 1 derecha, 2 abajo, 3 izquierda, 4 esperar, 5 sabotear o liberar, 6 soltar el botín, 7 soltar los cebos, 8 forzar la cerradura (vitrina o ventana), 9 fallar al forzarla, 10 romper la vitrina.
// Objetos de la tienda (genera.cpp no los conoce, ningún museo los necesita): 11 a 13 dejar la radio a volumen 1 a 3, 14 bomba de humo, 16 a 19 pasar con la llave en esa dirección
// Museo m: T pasos; S entrada; R/D paredes a la derecha y debajo (0 libre, 1 pared, 2+k puerta de color k);
// B activadores {c,k,t:0 placa|1 palanca}; L piezas {c,v} y, si toca, {b:1 en vitrina, s:1 con sensor de peso, w:1 pesada, hacen falta dos para levantarla}; G guardias {p ruta,i}; X salidas {c,d,z:1 ventana cerrada}; E escondites; C cebos; K cámaras {c,f} y, si giran, {g: la otra dirección, i: desfase}; H terminales; Q láseres {c,d,i: desfase} en el paso de c hacia d; P suelo que cruje; al: hay alarma; J garita (-1 si no hay)
function borde(m,c,d){const x=c%W,y=(c/W)|0,nx=x+DX[d],ny=y+DY[d];if(nx<0||ny<0||nx>=W||ny>=H)return 1;return d==1?m.R[c]:d==3?m.R[c-1]:d==2?m.D[c]:m.D[c-W]}
const vecino=(c,d)=>c+DX[d]+W*DY[d];
const pasa=(m,c,d,ab)=>{const b=borde(m,c,d);return b==0||(b>1&&(ab>>(b-2)&1)==1)};
function guardia(g,t){const n=g.p.length,L=2*(n-1),k=i=>{i=((i%L)+L)%L;return i<n?i:L-i},a=g.p[k(g.i+t)],b=g.p[k(g.i+t+1)],e=b-a;return{c:a,f:e==1?1:e==-1?3:e==W?2:0}}
function ve(m,c,f,ab,n=VISTA){const r=[c];for(let i=0;i<n;i++){if(!pasa(m,c,f,ab))break;c=vecino(c,f);r.push(c)}return r}
// distancias de los guardias, que llevan llave de todas las puertas
function dist(m,a){m._d=m._d||{};if(m._d[a])return m._d[a];const d=Array(W*H).fill(99),q=[a];d[a]=0;while(q.length){const c=q.shift();for(let k=0;k<4;k++)if(borde(m,c,k)!=1){const n=vecino(c,k);if(d[n]>98){d[n]=d[c]+1;q.push(n)}}}return m._d[a]=d}
const hacia=(m,c,o,f)=>{const d=dist(m,o);if(d[c]==0)return f;for(let k=0;k<4;k++)if(borde(m,c,k)!=1&&d[vecino(c,k)]<d[c])return k;return f};
// al salir de la garita el guardia no recuerda nada: va al punto más cercano de su ronda y la retoma desde ahí
function enronda(m,g,j,k){const L=2*(m.G[j].p.length-1),ph=(((k-m.G[j].i)%L)+L)%L;return{...g,m:0,o:-1,ph,f:guardia(m.G[j],ph).f}}
function ronda(m,g,j){const p=m.G[j].p;let b=0;p.forEach((c,k)=>{if(dist(m,c)[g.c]<dist(m,p[b])[g.c])b=k});return p[b]==g.c?enronda(m,g,j,b):{...g,m:5,o:b,f:hacia(m,g.c,p[b],g.f)}}
// una cámara que gira mira dos pasos hacia cada lado, también mientras está saboteada
const miraCam=(k,t)=>k.g==null?k.f:((t+k.i)>>1)&1?k.g:k.f;
// un láser está dos pasos encendido y dos apagado. Al moverse cuenta cómo estaba antes de dar el paso, que es lo que se ve
const laserOn=(q,t)=>((t+q.i)>>1&1)==1;
const laser=(m,c,d)=>{if(!m.Q)return null;const a=d==3?c-1:d==0?c-W:c,k=d%2?1:2;return m.Q.find(q=>q.c==a&&q.d==k)||null};
const cercaGarita=(m,c,ab)=>m.J>=0&&(c==m.J||[0,1,2,3].some(d=>pasa(m,c,d,ab)&&vecino(c,d)==m.J));
// guardias que se mueven y atienden: de ronda, avisados, de vuelta o yendo a escuchar la radio
const atento=g=>g.m<2||g.m==5||g.m==7;
// lo que cuesta al ruido llegar a cada casilla: una pared resta dos casillas más y una puerta cerrada, una
const ALCANCE=[0,3,5,99]; // en alto la oyen todos
function sonido(m,a,ab){const d=Array(W*H).fill(99),v=Array(W*H).fill(false);d[a]=0;for(;;){let c=-1;for(let i=0;i<W*H;i++)if(!v[i]&&d[i]<99&&(c<0||d[i]<d[c]))c=i;if(c<0)return d;v[c]=true;for(let k=0;k<4;k++){const nx=c%W+DX[k],ny=(c/W|0)+DY[k];if(nx<0||ny<0||nx>=W||ny>=H)continue;const n=vecino(c,k),q=d[c]+(pasa(m,c,k,ab)?1:borde(m,c,k)>1?2:3);if(q<d[n])d[n]=q}}}
// casillas que tapa el humo: las de alrededor a las que se llega sin cruzar paredes
function nube(m,a,ab){const r=[a];for(let i=0;i<r.length;i++)for(let k=0;k<4;k++)if(pasa(m,r[i],k,ab)){const n=vecino(r[i],k);if(!r.includes(n)&&Math.abs(n%W-a%W)<2&&Math.abs((n/W|0)-(a/W|0))<2)r.push(n)}return r}
function abiertas(m,cs,pal){let ab=0;for(let k=0;k<4;k++){const b=m.B.filter(b=>b.k==k);if(b.length&&b.every(b=>b.t?pal>>m.B.indexOf(b)&1:cs.includes(b.c)))ab|=1<<k}return ab}
// jug: [{mov:[...]}]. Cada pieza la coge el primero que llega; si llegan a la vez, el que entró antes.
// q de cada pieza: -1 en el suelo, -2 fuera del museo (d: quién la sacó), i la lleva el ladrón i. Cebo: -3 colocado, -4 retirado por un guardia. de: quién lo soltó, mientras siga encima.
function simula(m,jug){
  let ls=jug.map(()=>({c:m.S,preso:false})),lo=m.L.map(l=>({c:l.c,q:-1,d:-1,s:true,de:-1})),ce=m.C.map(c=>({c,q:-1,de:-1})),pal=0,cam=0,vi=0,vn=0; // vi, vn: vitrina y ventana, 0 cerrada, 1 a medio forzar, 2 abierta, 3 rota
  let ra=null,hu=null; // ra: radio {c,v}; hu: humo {z: casillas, n: pasos que le quedan}
  const iv=m.L.findIndex(l=>l.b),ix=m.X.findIndex(x=>x.z);
  let gs=m.G.map(g=>({...guardia(g,0),m:0,o:-1,oc:-1,ph:0,k:0,al:0})),ab=abiertas(m,ls.map(l=>l.c),0);
  const foto=(ev,off)=>({ls:ls.map(l=>({...l})),lo:lo.map(l=>({...l})),ce:ce.map(l=>({...l})),gs:gs.map(g=>({...g})),ab,pal,cam,vi,vn,ra,hu:hu&&{...hu},off,ev}),fr=[foto([],false)];
  for(let t=1;t<=m.T;t++){
    const ev=[],antes=ls.map(l=>l.preso),libre=()=>ls.filter(l=>!l.preso).map(l=>l.c);
    const abren=[],ruido=[];let musica=null;const pisa=(c,i,q)=>{const z=q&&laserOn(q,t-1),p=m.P&&m.P.includes(c);if(z)ev.push({e:'laser',i});if(p)ev.push({e:'cruje',i,c});if(z||p)ruido.push([c,false]);return c};ls=ls.map((l,i)=>{const d=jug[i].mov[t-1];if(antes[i]||d==null||d==4)return l;
      if(d==5){if(m.H.includes(l.c)){cam=SABOTAJE;ev.push({e:'sabotea',i})}
        if(cercaGarita(m,l.c,ab))abren.push(i);return l}
      if(d>15){if(borde(m,l.c,d-16)==1)return l;ev.push({e:'llave',i});return{...l,c:pisa(vecino(l.c,d-16),i,null)}}
      if(d==14){hu={z:nube(m,l.c,ab),n:3};ev.push({e:'humo',i});return l}
      if(d>10){musica=ra={c:l.c,v:d-10};ev.push({e:'radio',i});return l}
      if(d>7){const v=iv>=0&&vi<2&&l.c==m.L[iv].c,x=ix>=0&&vn<2&&l.c==m.X[ix].c;if(!v&&!x)return l;
        if(d==8){const n=v?++vi:++vn;ev.push({e:'fuerza',i,n,v})}else if(d==9){ruido.push([l.c,false]);ev.push({e:'falla',i})}else if(v){vi=3;ruido.push([l.c,true]);ev.push({e:'rompe',i})}return l}
      if(d>5){(d==6?lo:ce).forEach((x,k)=>{if(x.q==i){x.q=-1;x.c=l.c;x.de=i;ev.push({e:'suelta',i,k,que:d})}});return l}
      if(pasa(m,l.c,d,ab))return{...l,c:pisa(vecino(l.c,d),i,laser(m,l.c,d))};ev.push({e:'choca',i,d});return l});
    if(abren.length){const j=[];ls=ls.map((l,i)=>{if(antes[i]&&l.c==m.J&&!gs.some(g=>g.m==3&&g.oc==i)){j.push(i);return{...l,preso:false}}return l});
      if(j.length){const s=gs.some(g=>g.m==4);gs=gs.map(g=>g.m==4?{...g,m:6,k:3}:g);ev.push({e:'libera',i:abren[0],j,s})}}
    gs=gs.map((g,j)=>{if(g.m==0)return{...g,...guardia(m.G[j],g.ph+1),ph:g.ph+1,al:Math.max(0,g.al-1)};if(g.m==2)return g;
      if(g.m==3){const c=g.c==m.J?g.c:vecino(g.c,hacia(m,g.c,m.J,0));ls[g.oc]={...ls[g.oc],c};return c==m.J?{...g,c,m:4,oc:-1}:{...g,c,f:hacia(m,c,m.J,g.f)}}
      if(g.m==4)return ronda(m,{...g,al:2*(m.G[j].p.length-1)+1},j); // tras encerrarlo, una ronda entera de alerta
      if(g.m==6)return g.k>1?{...g,k:g.k-1}:ronda(m,g,j);
      if(g.m==5){const c=vecino(g.c,g.f),z=m.G[j].p[g.o];return c==z?enronda(m,{...g,c},j,g.o):{...g,c,f:hacia(m,c,z,g.f)}}
      if(g.m==7&&g.c==g.o){if(g.k>3)return ronda(m,{...g,k:0},j);return{...g,k:g.k+1,f:(g.f+1)%4}} // oye la radio, mira a los cuatro lados y vuelve a lo suyo
      if(g.c==g.o)return{...g,f:(g.f+1)%4};const c=vecino(g.c,g.f);return{...g,c,f:hacia(m,c,g.o,g.f)}});
    m.B.forEach((b,i)=>{if(b.t&&!(pal>>i&1)&&libre().includes(b.c)){pal|=1<<i;ev.push({e:'palanca',i})}});
    ab=abiertas(m,libre(),pal);
    const avisa=c=>{let b=-1,bd=99;gs.forEach((g,j)=>{const d=dist(m,c)[g.c];if(atento(g)&&d<bd){bd=d;b=j}});if(b>=0){gs[b]={...gs[b],m:1,o:c,al:0,f:hacia(m,gs[b].c,c,gs[b].f)};ev.push({e:'alarma',c,j:b})}};
    // fallar con la cerradura avisa al más cercano; romper la vitrina, a todos, que además vienen en alerta
    ruido.forEach(([c,todos])=>{if(todos)gs=gs.map(g=>atento(g)?{...g,m:1,o:c,al:1,f:hacia(m,g.c,c,g.f)}:g);else avisa(c)});
    if(musica){const d=sonido(m,musica.c,ab);gs=gs.map((g,j)=>{if(!atento(g)||d[g.c]>ALCANCE[musica.v])return g;ev.push({e:'oye',j});return{...g,m:7,o:musica.c,k:0,al:0,f:hacia(m,g.c,musica.c,g.f)}})}
    const tapa=c=>m.E.includes(c)||!!hu&&hu.z.includes(c);
    const quien=c=>ls.findIndex(l=>!l.preso&&l.c==c);
    // lo que un guardia encuentra por el suelo vuelve a su sitio, y quien suelta algo no lo recoge hasta que se aparte
    const halla=c=>gs.some(g=>atento(g)&&g.c==c),coge=x=>{if(x.de>=0&&(ls[x.de].preso||ls[x.de].c!=x.c))x.de=-1;const i=ls.findIndex((l,i)=>!l.preso&&l.c==x.c&&i!=x.de);if(i>=0)x.de=-1;return i};
    ce.forEach((x,k)=>{if(x.q==-1&&x.c!=m.C[k]&&halla(x.c)){x.c=m.C[k];x.de=-1;ev.push({e:'devuelve',k,que:7})}});
    lo.forEach((l,k)=>{const c=m.L[k].c;if(l.q==-1&&l.c!=c&&halla(l.c)){l.c=c;l.de=-1;l.s=true;ce.forEach(x=>{if(x.q==-3&&x.c==c)x.q=-4});ev.push({e:'devuelve',k,que:6})}});
    ce.forEach((x,k)=>{if(x.q==-1){const i=coge(x);if(i>=0){x.q=i;ev.push({e:'cebo',i,k})}}});
    lo.forEach((l,k)=>{if(l.q!=-1||k==iv&&vi<2)return;if(m.L[k].w){const n=ls.findIndex(x=>!x.preso&&x.c==l.c);if(n<0)return;if(ls.filter(x=>!x.preso&&x.c==l.c).length<2){ev.push({e:'pesa',i:n});return}}const i=coge(l);if(i<0)return;l.q=i;ev.push({e:'coge',i,k});
      if(l.s){l.s=false;if(m.al&&(!(m.fl&256)||m.L[k].s)){const x=ce.find(x=>x.q>=0&&ls[x.q].c==l.c);if(x){x.q=-3;x.c=l.c;ev.push({e:'cambiazo',i,k})}else avisa(l.c)}}});
    if(m.X.length)lo.forEach((l,k)=>{if(l.q>=0&&m.X.some(x=>x.c==ls[l.q].c&&(!x.z||vn>1))){l.d=l.q;l.c=ls[l.q].c;l.q=-2;ev.push({e:'saca',i:l.d,k})}});
    const off=cam>0;
    if(!off)m.K.forEach((k,n)=>{for(const c of ve(m,k.c,miraCam(k,t),ab,VCAM))if(quien(c)>=0&&!tapa(c)){avisa(c);ev.push({e:'camara',n,c});break}});
    if(cam)cam--;
    const pilla=(i,c,j)=>{ls[i]={...ls[i],preso:true};ev.push({e:'pillado',i,j});lo.forEach(l=>{if(l.q==i){l.q=-1;l.c=c}});ce.forEach(x=>{if(x.q==i){x.q=-1;x.c=c}})};
    gs.forEach((g,j)=>{
      if(!atento(g))return;for(const c of ve(m,g.c,g.f,ab,VISTA+(g.al>0))){if(tapa(c))continue;const i=quien(c);if(i<0)continue;
        pilla(i,c,j);g.oc=i;g.al=0;if(m.J<0)g.m=2;else if(g.c==m.J){g.m=4;g.oc=-1;ls[i].c=m.J}else g.m=3;break}});
    ab=abiertas(m,libre(),pal);
    lo.forEach(l=>{if(l.q>=0)l.c=ls[l.q].c});ce.forEach(l=>{if(l.q>=0)l.c=ls[l.q].c});
    fr.push(foto(ev,off));if(hu&&!--hu.n)hu=null;
  }
  return fr;
}
// piezas conseguidas en un momento dado: [índice de pieza, ladrón]. Con salida, las que ya están fuera; sin ella, las que alguien lleva encima
const logradas=(m,f)=>f.lo.map((l,k)=>m.X.length?(l.q==-2?[k,l.d]:null):(l.q>=0?[k,l.q]:null)).filter(Boolean);
if(typeof module!='undefined')module.exports={W,H,borde,vecino,pasa,guardia,ve,abiertas,simula,logradas,dist,cercaGarita,miraCam,sonido,nube,ALCANCE,laser,laserOn};
