// Elige y ordena los 48 primeros niveles de la aventura a partir de museos sueltos (salida de `genera`) y escribe ../assets/web/niveles.js.
// Uso: node aventura.js carpeta   (con ficheros <banderas>_0.txt y <banderas>_v.txt, los segundos generados con el cuarto argumento)
const fs=require('fs'),path=require('path'),M=require('../assets/web/motor.js'),dir=process.argv[2];
const mide=m=>{const fr=M.simula(m,m.sol.map(mov=>({mov}))),fin=fr.findIndex(f=>M.logradas(m,f).length==m.L.length),n=e=>fr.slice(0,fin+1).reduce((a,x)=>a+x.ev.filter(y=>y.e==e).length,0);
  if(fin<0)throw Error('sin solución');let esc=0;fr.slice(0,fin+1).forEach(x=>{for(const g of x.gs)for(const c of M.ve(m,g.c,g.f,x.ab))if(m.E.includes(c)&&x.ls.some(l=>l.c==c))esc=1});
  const u={cambiazo:n('cambiazo'),sabotea:n('sabotea'),palanca:n('palanca'),esc,doble:m.B.some(b=>m.B.filter(q=>q.k==b.k).length>1)?1:0,gira:m.K.some(k=>k.g!=null)?1:0,pillado:n('pillado'),fuerza:fr.some(x=>x.ev.some(e=>e.e=='fuerza'&&e.v))?1:0,ventana:fr.some(x=>x.ev.some(e=>e.e=='fuerza'&&!e.v))?1:0,rompe:n('rompe')+n('laser')+n('cruje'),cruza:(m.Q||[]).length&&fr.slice(1,fin+1).some((x,t)=>x.ls.some((q,i)=>!fr[t].ls[i].preso&&m.sol[i][t]<4&&M.laser(m,fr[t].ls[i].c,m.sol[i][t])))?1:0};
  const mov=m.sol.reduce((a,s)=>a+s.slice(0,fin).filter(d=>d!=4).length,0);return{m,u,d:mov+10*(m.par-1)+6*u.cambiazo+6*u.sabotea+3*u.palanca+3*esc+2*m.G.length+3*u.doble+5*u.fuerza+4*u.ventana}};
const lee=f=>fs.readFileSync(path.join(dir,f+'.txt'),'utf8').trim().split('\n').map(l=>mide(JSON.parse(l))).filter(x=>!x.u.pillado).sort((a,b)=>a.d-b.d);
const escribe=l=>fs.writeFileSync(path.join(__dirname,'../assets/web/niveles.js'),'// Los museos de la aventura, ocho por capítulo. Lo escribe tools/aventura.js\nconst NIVELES=[\n'+l.map(m=>JSON.stringify(m)).join(',\n')+'];\n');
// con `cambia` se sustituyen los niveles donde un guardia empieza sobre una planta, o los de una lista (`cambia 3,4,6`), por otros de las mismas reglas y dificultad parecida
if(process.argv[3]=='cambia'){const N=new Function(fs.readFileSync(path.join(__dirname,'../assets/web/niveles.js'),'utf8')+';return NIVELES')(),mal=m=>m.G.some(g=>m.E.includes(M.guardia(g,0).c)),lista=(process.argv[4]||'').split(',').map(Number),enRonda=m=>m.G.some(g=>g.p.some(c=>m.E.includes(c))),ya=new Set(N.map(m=>JSON.stringify(m)));
  escribe(N.map((m,i)=>{if(process.argv[4]?!lista.includes(i+1):!mal(m))return m;const x=mide(m),t=['cambiazo','sabotea','palanca','esc','doble','gira','fuerza','ventana','cruza'],l=[...new Set([m.fl+'_v',m.fl+'_0'])].filter(f=>fs.existsSync(path.join(dir,f+'.txt'))).flatMap(lee).map(y=>(m.T==14&&(y.m.T=14),y)).filter(y=>y.m.par==m.par&&y.m.T==m.T&&(x.u.rompe||!y.u.rompe)&&!mal(y.m)&&!ya.has(JSON.stringify(y.m)));
    const dif=y=>Math.abs(y.d-x.d)+(enRonda(y.m)?2:0)+t.reduce((a,k)=>a+(!!y.u[k]!=!!x.u[k]?6:0),0);l.sort((a,b)=>dif(a)-dif(b));if(!l.length)throw Error('sin recambio para '+(i+1));ya.add(JSON.stringify(l[0].m));console.log(i+1,m.fl,'dificultad',x.d,'->',l[0].d,'diferencia',dif(l[0]));return l[0].m}));process.exit()}
const usados=new Set(),capitulo=+process.argv[4]||0;
// n museos repartidos entre dos cuantiles de dificultad de los que cumplen algo
const saca=(f,n,a,b,si=()=>true)=>{const l=lee(f).filter(x=>si(x)&&!usados.has(JSON.stringify(x.m)));if(l.length<n)throw Error(`solo hay ${l.length} de ${n} en ${f}: ${si}`);const r=[];for(let i=0;i<n;i++){const k=Math.round((a+(b-a)*(n>1?i/(n-1):0))*(l.length-1));let j=k;while(r.includes(l[j]))j=(j+1)%l.length;r.push(l[j])}r.sort((x,y)=>x.d-y.d).forEach(x=>usados.add(JSON.stringify(x.m)));return r};
// con `capitulo 7` se escribe solo ese capítulo y los demás se quedan como están
const quieto=x=>!x.u.rompe;
if(process.argv[3]=='capitulo'){const N=new Function(fs.readFileSync(path.join(__dirname,'../assets/web/niveles.js'),'utf8')+';return NIVELES')();
  const c={7:()=>[...saca('131_v',1,.4,.4,x=>x.m.par==2&&quieto(x)&&x.u.fuerza),...saca('135_v',1,.6,.6,x=>x.m.par==2&&quieto(x)&&x.u.fuerza),...saca('267_v',1,.5,.5,x=>x.m.par==2&&x.u.cambiazo),...saca('271_v',1,.7,.7,x=>x.m.par==2&&x.u.cambiazo),
    ...saca('515_v',1,.5,.5,x=>x.m.par==2&&x.u.ventana),...saca('519_v',1,.8,.8,x=>x.m.par==2&&x.u.ventana),...saca('687_v',1,.7,.7,x=>x.m.par==2&&quieto(x)&&x.u.fuerza&&x.u.ventana),...saca('411_v',1,.9,.9,x=>x.m.par==2&&quieto(x)&&x.u.fuerza&&x.u.cambiazo)],
    8:()=>[...saca('1027_v',1,.4,.4,x=>x.m.par==2&&quieto(x)&&x.u.cruza),...saca('1039_v',1,.7,.7,x=>x.m.par==2&&quieto(x)&&x.u.cruza&&x.u.cambiazo),...saca('2051_v',1,.5,.5,x=>x.m.par==2),...saca('2055_v',1,.8,.8,x=>x.m.par==2&&(x.u.palanca||x.u.doble)),
    ...saca('4099_v',1,.5,.5,x=>x.m.par==2&&quieto(x)),...saca('4115_v',1,.8,.8,x=>x.m.par==2&&quieto(x)&&x.u.sabotea),...saca('5143_v',1,.8,.8,x=>x.m.par==2&&quieto(x)&&x.u.cruza),...saca('3087_v',1,.9,.9,x=>x.m.par==2&&quieto(x)&&x.u.cruza)]}[capitulo]();
  c.forEach(x=>console.log(x.m.fl,x.m.par,x.d,JSON.stringify(x.u)));N.splice((capitulo-1)*8,8,...c.map(x=>x.m));escribe(N);process.exit()}
const largo=l=>(l.forEach(x=>x.m.T=14),l),dos=x=>x.m.par==2,tres=x=>x.m.par==3;
const cap=[
 [...largo(saca('0_0',2,0,.5,x=>x.m.par==1&&x.m.G.length==1)),...saca('0_v',2,0,.2,dos),...saca('2_v',1,.3,.3,x=>dos(x)&&x.u.esc),...saca('1_0',1,.3,.3,x=>x.m.par==1),...saca('3_v',2,.2,.5,x=>dos(x)&&x.u.esc)],
 [...saca('7_0',1,.3,.3,x=>x.m.par==1&&x.u.palanca),...saca('7_v',5,.05,.7,x=>dos(x)&&(x.u.palanca||x.u.doble)),...saca('3_v',1,.5,.5,tres),...saca('7_v',1,.95,.95,x=>dos(x)&&x.u.doble)],
 saca('15_v',8,0,.9,x=>dos(x)&&x.u.cambiazo),
 [...saca('47_v',7,.05,1,x=>dos(x)&&x.u.cambiazo+x.u.palanca+x.u.doble),...saca('47_v',1,.4,.4,tres)],
 [...saca('55_v',3,0,.5,x=>dos(x)&&x.u.sabotea),...saca('119_v',4,.1,.8,x=>dos(x)&&x.u.sabotea),...saca('127_v',1,.4,.4,dos)],
 [...saca('119_v',2,.9,1,x=>dos(x)&&x.u.sabotea),...saca('127_v',4,.5,1,x=>dos(x)&&x.u.sabotea+x.u.cambiazo),...saca('127_v',2,.3,1,tres)]];
cap.forEach((c,i)=>{if(c.length!=8||c.some(x=>!x))throw Error('faltan niveles en '+(i+1));console.log(i+1,c.map(x=>`${x.m.fl}/${x.m.par}/${x.d}${x.u.cambiazo?'c':''}${x.u.sabotea?'s':''}${x.u.palanca?'p':''}${x.u.doble?'d':''}${x.u.gira?'g':''}`).join('  '))});
escribe(cap.flat().map(x=>x.m));
