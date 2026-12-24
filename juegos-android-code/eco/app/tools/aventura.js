// Elige y ordena los 48 niveles de la aventura a partir de museos sueltos (salida de `genera`) y escribe ../assets/web/niveles.js.
// Uso: node aventura.js carpeta   (con ficheros <banderas>_0.txt y <banderas>_v.txt, los segundos generados con el cuarto argumento)
const fs=require('fs'),path=require('path'),M=require('../assets/web/motor.js'),dir=process.argv[2];
const mide=m=>{const fr=M.simula(m,m.sol.map(mov=>({mov}))),fin=fr.findIndex(f=>M.logradas(m,f).length==m.L.length),n=e=>fr.slice(0,fin+1).reduce((a,x)=>a+x.ev.filter(y=>y.e==e).length,0);
  if(fin<0)throw Error('sin solución');let esc=0;fr.slice(0,fin+1).forEach(x=>{for(const g of x.gs)for(const c of M.ve(m,g.c,g.f,x.ab))if(m.E.includes(c)&&x.ls.some(l=>l.c==c))esc=1});
  const u={cambiazo:n('cambiazo'),sabotea:n('sabotea'),palanca:n('palanca'),esc,doble:m.B.some(b=>m.B.filter(q=>q.k==b.k).length>1)?1:0,gira:m.K.some(k=>k.g!=null)?1:0,pillado:n('pillado')};
  const mov=m.sol.reduce((a,s)=>a+s.slice(0,fin).filter(d=>d!=4).length,0);return{m,u,d:mov+10*(m.par-1)+6*u.cambiazo+6*u.sabotea+3*u.palanca+3*esc+2*m.G.length+3*u.doble}};
const lee=f=>fs.readFileSync(path.join(dir,f+'.txt'),'utf8').trim().split('\n').map(l=>mide(JSON.parse(l))).filter(x=>!x.u.pillado).sort((a,b)=>a.d-b.d);
const escribe=l=>fs.writeFileSync(path.join(__dirname,'../assets/web/niveles.js'),'// Los 48 museos de la aventura, ocho por capítulo. Lo escribe tools/aventura.js\nconst NIVELES=[\n'+l.map(m=>JSON.stringify(m)).join(',\n')+'];\n');
// con `cambia` solo se sustituyen los niveles donde un guardia empieza sobre una planta, por otros de las mismas reglas y dificultad parecida
if(process.argv[3]=='cambia'){const N=new Function(fs.readFileSync(path.join(__dirname,'../assets/web/niveles.js'),'utf8')+';return NIVELES')(),mal=m=>m.G.some(g=>m.E.includes(M.guardia(g,0).c)),ya=new Set(N.map(m=>JSON.stringify(m)));
  escribe(N.map((m,i)=>{if(!mal(m))return m;const x=mide(m),t=['cambiazo','sabotea','palanca','esc','doble','gira'],l=[...new Set([m.fl+'_v',m.fl+'_0'])].filter(f=>fs.existsSync(path.join(dir,f+'.txt'))).flatMap(lee).filter(y=>y.m.par==m.par&&y.m.T==m.T&&!mal(y.m)&&!ya.has(JSON.stringify(y.m)));
    const dif=y=>Math.abs(y.d-x.d)+t.reduce((a,k)=>a+(!!y.u[k]!=!!x.u[k]?6:0),0);l.sort((a,b)=>dif(a)-dif(b));if(!l.length)throw Error('sin recambio para '+(i+1));ya.add(JSON.stringify(l[0].m));console.log(i+1,m.fl,'dificultad',x.d,'->',l[0].d,'diferencia',dif(l[0]));return l[0].m}));process.exit()}
const usados=new Set();
// n museos repartidos entre dos cuantiles de dificultad de los que cumplen algo
const saca=(f,n,a,b,si=()=>true)=>{const l=lee(f).filter(x=>si(x)&&!usados.has(JSON.stringify(x.m)));if(l.length<n)throw Error(`solo hay ${l.length} de ${n} en ${f}: ${si}`);const r=[];for(let i=0;i<n;i++){const k=Math.round((a+(b-a)*(n>1?i/(n-1):0))*(l.length-1));let j=k;while(r.includes(l[j]))j=(j+1)%l.length;r.push(l[j])}r.sort((x,y)=>x.d-y.d).forEach(x=>usados.add(JSON.stringify(x.m)));return r};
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
