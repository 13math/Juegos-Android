// Códigos de museo y generador (genera.cpp en WebAssembly, en segundo plano). El mismo código da el mismo museo en cualquier móvil.
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',M30=0x3fffffff,MUL=0x1e35a7bd,INV=(()=>{let x=MUL;for(let i=0;i<5;i++)x=Math.imul(x,2-Math.imul(MUL,x));return x})();
const control=v=>ABC[((v^(v>>>7)^(v>>>15)^(v>>>23))*7+3)&31];
function codigo({s,fl,v}){const x=Math.imul(((fl<<23|(v?1:0)<<22|s)^0x2a5c913)&M30,MUL)&M30;let r='';for(let i=5;i>=0;i--)r+=ABC[x>>>(i*5)&31];r+=control(x);return r.slice(0,4)+'-'+r.slice(4)}
// Un código completo trae también el nivel; cualquier otra palabra se convierte en semilla del nivel elegido
function lee(t,fl,v){const p=t.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!p)return null;
  if(p.length==7&&[...p].every(c=>ABC.includes(c))){let x=0;for(let i=0;i<6;i++)x=x<<5|ABC.indexOf(p[i]);if(control(x)==p[6]){x=(Math.imul(x,INV)&M30)^0x2a5c913;return{s:x&0x3fffff,fl:x>>>23&127,v:!!(x>>>22&1)}}}
  let h=2166136261;for(const c of p)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;return{s:h&0x3fffff,fl,v}}
const azar=(fl,v)=>({s:Math.floor(Math.random()*0x400000),fl,v});
function motorW(b64){const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const m=new WebAssembly.Module(u),im={};for(const x of WebAssembly.Module.imports(m))(im[x.module]=im[x.module]||{})[x.name]=()=>0;
  let e=null,n=0;return(s,fl,v)=>{if(!e||n++>20){e=new WebAssembly.Instance(m,im).exports;e._initialize&&e._initialize();n=0}const p=e.museo(s,fl,v?1:0),a=new Uint8Array(e.memory.buffer);let q=p,r='';while(a[q])r+=String.fromCharCode(a[q++]);return r}}
let aqui=null;const obreros=[];
function obrero(i){if(obreros[i]!==undefined)return obreros[i];try{const w=new Worker(URL.createObjectURL(new Blob([motorW.toString()+';let f=null;onmessage=e=>{if(!f)f=motorW(e.data.w);postMessage({n:e.data.n,r:f(e.data.s,e.data.fl,e.data.v)})}'],{type:'text/javascript'})));
    w.esp={};w.onmessage=e=>{const k=w.esp[e.data.n];delete w.esp[e.data.n];k&&k.bien(e.data.r)};w.onerror=()=>{obreros[i]=null;for(const k in w.esp)w.esp[k].mal()};return obreros[i]=w}catch(e){return obreros[i]=null}}
let num=0;
function fabrica(p,i){return new Promise(ok=>{const directo=()=>setTimeout(()=>{aqui=aqui||motorW(WASM);ok(aqui(p.s,p.fl,p.v))},30),w=obrero(i);if(!w)return directo();const n=++num;w.esp[n]={bien:ok,mal:directo};w.postMessage({n,w:WASM,...p})})
  .then(t=>{const m=JSON.parse(t);m.id=codigo(p);m.num=p.s;return m})}
// siempre hay uno preparándose para que el siguiente salga al momento
const listos={},clave1=(fl,v)=>fl+(v?'v':'');
function prepara(fl,v){const k=clave1(fl,v);if(!listos[k])listos[k]=fabrica(azar(fl,v),1);return listos[k]}
function toma(fl,v){const k=clave1(fl,v),q=prepara(fl,v);delete listos[k];q.then(()=>prepara(fl,v));return q}
