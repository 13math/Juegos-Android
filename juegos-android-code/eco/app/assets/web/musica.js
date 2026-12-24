// Música del inicio y sonidos de los botones. Todo se sintetiza con Web Audio: no hay grabaciones ni material ajeno.
// Fuera solo se ve Sonido, al final del archivo.
const Sonido=(()=>{
// Una canción es una lista de sucesos [pulso, nota midi, duración en pulsos, instrumento, fuerza, lado].
const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=n=>{const m=/^([A-G])([#b]?)(\d)$/.exec(n);return 12*(+m[3]+1)+N[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0)};
const hz=m=>440*2**((m-69)/12);
// "A4:1 r:.5 C5:.5" -> sucesos a partir del pulso b; avisa si un compás no cuadra
function frase(txt,b,ins,v,o={}){const l=[];for(const c of txt.split('|')){const b0=b;for(const x of c.trim().split(/\s+/)){const[n,d]=x.split(':');if(n!='r')l.push([b,midi(n)+(o.oct||0)*12,+d*(o.corta||.92),ins,v,o.lado||0]);b+=+d}if(o.comp&&Math.abs(b-b0-o.comp)>1e-6)throw Error('compás de '+(b-b0)+': '+c)}return l}
const cada=(ini,fin,paso,ins,v,m=60)=>{const l=[];for(let b=ini;b<fin-1e-6;b+=paso)l.push([b,m,.2,ins,v,0]);return l};

function dePuntillas(){const e=[],C=4;
  const ac=[['D','F','A','B'],['D','F','A','B'],['G','Bb','D','F'],['A','C#','E','G'],['D','F','A','B'],['Bb','D','F','Ab'],['E','G','Bb','D'],['D','F','A','B'],['G','Bb','D','F'],['G','Bb','D','F'],['D','F','A','B'],['D','F','A','B'],['Bb','D','F','Ab'],['Bb','D','F','Ab'],['A','C#','E','G'],['A','C#','E','G']];
  // acordes por medio compás: el séptimo cambia a mitad
  const ac2=ac.flatMap((a,i)=>[a,i==6?ac[3]:a]);
  e.push(...frase('D2:1 F2:1 G2:1 G#2:1|A2:1 G2:1 F2:1 D2:1|G2:1 Bb2:1 D3:1 Bb2:1|A2:1 C#3:1 E3:1 C#3:1|D3:1 C3:1 A2:1 F2:1|Bb2:1 D3:1 F3:1 D3:1|E2:1 G2:1 A2:1 C#3:1|D3:1 A2:1 D2:1 r:1|G2:1 A2:1 Bb2:1 D3:1|G3:1 F3:1 D3:1 Bb2:1|D3:1 C3:1 B2:1 A2:1|D2:1 F2:1 A2:1 D3:1|Bb2:1 F2:1 Bb2:1 D3:1|Bb2:1 A2:1 Ab2:1 F2:1|A2:1 C#3:1 E3:1 G3:1|A2:1 r:3',0,'bajo',.8,{comp:C}));
  e.push(...frase('A4:.5 r:.5 D5:.5 F5:.5 r:.5 E5:.5 r:1|r:1 D5:.5 r:.5 B4:.5 A4:.5 r:1|G4:.5 r:.5 Bb4:.5 D5:.5 r:.5 F5:.5 r:1|E5:1.5 C#5:.5 A4:1 r:1|A4:.5 r:.5 D5:.5 F5:.5 r:.5 A5:.5 r:1|r:.5 Ab5:.5 r:.5 F5:.5 D5:.5 r:.5 Bb4:1|G4:.5 Bb4:.5 D5:.5 E5:.5 C#5:1 A4:1|D5:1 r:3',0,'clarinete',.5,{comp:C,corta:.7,lado:-.15}));
  e.push(...frase('Bb4:1.5 D5:.5 G5:2|F5:.5 r:.5 D5:.5 r:.5 Bb4:1 r:1|A4:1.5 D5:.5 F5:2|E5:.5 r:.5 D5:.5 r:.5 B4:1 r:1|Ab4:1 Bb4:1 D5:1 F5:1|Ab5:1.5 F5:.5 D5:2|C#5:.5 r:.5 E5:.5 r:.5 G5:.5 r:.5 Bb5:.5 r:.5|A5:1 r:3',32,'vibra',.6,{comp:C,lado:.15}));
  // respuesta en eco de la última nota y toques de acorde a contratiempo
  e.push(...frase('r:1.5 D5:.5 r:.5 D5:.5 r:1',28,'vibra',.3,{comp:C,lado:.3}));
  for(let c=0;c<7;c++)for(const p of [1.5,3.5])ac2[c*2+(p>2?1:0)].slice(1).forEach(n=>e.push([c*4+p,midi(n+4),.3,'vibra',.13,.35]));
  for(let c=0;c<16;c++){for(const p of [1,3])e.push([c*4+p,60,.2,'chasquido',.5,.1]);if(c<15)for(const p of [0,1,1.5,2,3,3.5])e.push([c*4+p,60,.2,'plato',p%1?.09:.14,-.3])}
  return{bpm:112,pulsos:64,swing:true,sala:.16,eco:.2,comp:2,ac:ac2,e}}

function tresLadrones(){const e=[],C=4;
  const A='A4:1 C5:1 E5:1 C5:1|A4:1 C5:1 F5:2|E5:1 G5:1 E5:1 C5:1|B4:1 E5:1 G#4:2',
  B='r:.5 E5:.5 A5:.5 E5:.5 r:.5 C6:.5 B5:.5 A5:.5|r:.5 C5:.5 F5:.5 C5:.5 r:.5 A5:.5 G5:.5 F5:.5|r:.5 G5:.5 C6:.5 G5:.5 r:.5 E6:.5 D6:.5 C6:.5|r:.5 E5:.5 G#5:.5 E5:.5 r:.5 B5:.5 E5:.5 G#5:.5',
  D='A5:3 B5:1|C6:3 A5:1|G5:3 E5:1|G#5:2 B5:2';
  const pon=(s,f,i,v,l)=>e.push(...frase(f,s*16,i,v,{comp:C,lado:l}));
  // canon: cada ladrón repite lo que hizo el anterior mientras entra una frase nueva
  pon(0,A,'pulsada',.6,0);
  pon(1,B,'pulsada',.55,0);pon(1,A,'marimba',.6,-.4);
  pon(2,D,'pulsada',.5,0);pon(2,B,'marimba',.5,-.4);pon(2,A,'caja',.42,.4);
  pon(3,D,'marimba',.6,-.4);pon(3,B,'caja',.38,.4);pon(3,A,'pulsada',.5,0);
  // y el tiempo vuelve atrás
  pon(4,D,'caja',.42,.4);
  e.push(...frase('A5:.5 E5:.5 C5:.5 A4:.5 E5:.5 C5:.5 A4:.5 E4:.5|A5:.5 F5:.5 C5:.5 A4:.5 F5:.5 C5:.5 A4:.5 F4:.5|G5:.5 E5:.5 C5:.5 G4:.5 E5:.5 C5:.5 G4:.5 E4:.5|G#5:.5 E5:.5 B4:.5 G#4:.5 E4:1 r:1',64,'marimba',.33,{comp:C,lado:-.3}));
  const bj='A2:1.5 A2:.5 E3:1 A2:1|F2:1.5 F2:.5 C3:1 F2:1|C3:1.5 C3:.5 G2:1 C3:1|E2:1.5 E2:.5 B2:1 E3:1';
  for(const s of [1,2,3])e.push(...frase(bj,s*16,'bajo',.7,{comp:C}));
  e.push(...frase('A2:4|F2:4|C3:4|E2:4',64,'bajo',.6,{comp:C}));
  for(let b=0;b<78;b++)e.push([b,b%2?84:89,.1,'tic',.2,b%2?.25:-.25]);
  for(let b=32;b<64;b+=2)e.push([b,60,.2,'bombo',.45,0]);
  e.push(...cada(16.5,64,1,'plato',.12));
  const ac=[];for(let s=0;s<5;s++)ac.push(['A','C','E'],['F','A','C'],['C','E','G'],['E','G#','B']);
  return{bpm:108,pulsos:80,sala:.18,eco:.16,comp:4,ac,e}}

function relojParado(){const e=[],C=3;
  const nom=['Em','C','Am','B7','Em','G','Fd','B7','C','G','Am','Em','Am','Em','B7','Em'];
  const V={Em:['E','G','B'],C:['C','E','G'],Am:['A','C','E'],B7:['B','D#','A'],G:['G','B','D'],Fd:['F#','A','C']};
  const M={Em:['E2','G4','B4'],C:['C3','G4','E4'],Am:['A2','C4','E4'],B7:['B2','D#4','A4'],G:['G2','B3','D4'],Fd:['F#2','A3','C4']};
  e.push(...frase('B4:1 E5:1 G5:1|G5:2 E5:1|A5:1 G5:1 E5:1|F#5:3|B4:1 E5:1 G5:1|B5:2 G5:1|A5:1 F#5:1 E5:1|D#5:3|E5:1 G5:1 C6:1|B5:2 G5:1|A5:1 C6:1 A5:1|G5:3|C6:1 B5:1 A5:1|G5:2 E5:1|F#5:1 G5:1 D#5:1|E5:3',0,'caja',.62,{comp:C}));
  nom.forEach((n,i)=>{const b=i*3,m=M[n];e.push([b,midi(m[0]),2.6,'bajo',.55,0]);
    if(i!=15)for(const p of [1,2])e.push([b+p,midi(m[1]),.9,'electrico',.22,-.25],[b+p,midi(m[2]),.9,'electrico',.22,.25]);
    m.slice(1).forEach((x,k)=>e.push([b,midi(x),3,'colchon',.15,k?.4:-.4]));
    // el reloj se para al final de cada mitad
    if(i!=7&&i!=15)for(let p=0;p<3;p++)e.push([b+p,(b+p)%2?83:88,.1,'tic',.24,(b+p)%2?.3:-.3])});
  return{bpm:96,pulsos:48,sala:.34,eco:.14,comp:3,ac:nom.map(n=>V[n]),e}}

function guanteBlanco(){const e=[],C=4;
  const vuelta=[['C2','Eb','G','Bb'],['F2','A','C','Eb'],['C2','Eb','G','Bb'],['F2','A','C','Eb'],['Ab2','C','Eb','G'],['G2','B','D','F'],['C2','Eb','G','Bb'],['C2','Eb','G','Bb']];
  const mel='r:.5 G5:.5 r:.25 Bb5:.25 G5:.5 F5:.25 Eb5:.25 r:.5 C5:1|r:.5 A4:.5 C5:.5 Eb5:.5 D5:1 r:1|r:.5 G5:.5 r:.25 Bb5:.25 C6:.5 Bb5:.25 G5:.25 r:.5 F5:1|G5:.25 F5:.25 Eb5:.5 C5:1 r:2',
  fin='Eb5:1 G5:.5 C6:1 Bb5:.5 G5:1|F5:1 D5:.5 B4:1.5 r:1|C5:.25 r:.25 Eb5:.25 r:.25 G5:.25 r:.25 Bb5:.25 r:.25 G5:1 r:1|C5:.5 r:3.5';
  e.push(...frase(mel+'|'+fin,0,'flauta',.46,{comp:C,corta:1}));
  e.push(...frase('r:2 C6:.25 r:.25 Bb5:.25 G5:.25 r:1|r:2 A5:.25 r:.25 G5:.25 Eb5:.25 r:1|r:2 C6:.25 r:.25 Bb5:.25 G5:.25 r:1|r:1 A4:.5 C5:.5 Eb5:.5 F5:.5 r:1',32,'vibra',.42,{comp:C,lado:.25}));
  e.push(...frase(fin,48,'flauta',.46,{comp:C,corta:1}),...frase(fin,48,'vibra',.25,{comp:C,oct:-1,lado:.3}));
  const ac=[];
  for(let c=0;c<16;c++){const v=vuelta[c%8],r=midi(v[0]),b=c*4,ult=c==15;ac.push([v[0].replace(/\d/,''),...v.slice(1)]);
    const mayor=v[0]!='C2',g=[[0,0,1.2],[1.5,mayor?4:3,.4],[2.5,7,.8],[3.5,v[0]=='Ab2'?11:10,.4]];
    (ult?g.slice(0,1):g).forEach(([p,i,d])=>e.push([b+p,r+i,d,'bajo',.62,0]));
    if(!ult)for(const [p,d] of [[.75,.5],[2.75,1]])v.slice(1).forEach((n,k)=>e.push([b+p,midi(n+4),d,'electrico',.18,(k-1)*.4]));
    v.slice(1).forEach((n,k)=>e.push([b,midi(n+4),4,'colchon',.13,(k-1)*.5]));
    if(!ult){for(const p of [0,2.5])e.push([b+p,60,.2,'bombo',p?.25:.4,0]);for(const p of [1,3])e.push([b+p,60,.2,'chasquido',.3,0]);for(let p=0;p<4;p+=.5)e.push([b+p,60,.1,'plato',p%1?.12:.05,.3])}}
  return{bpm:80,pulsos:64,sala:.24,eco:.2,comp:4,ac,e}}

const CANCIONES={puntillas:dePuntillas(),ladrones:tresLadrones(),reloj:relojParado(),guante:guanteBlanco()};
for(const k in CANCIONES)CANCIONES[k].e.sort((a,b)=>a[0]-b[0]);

// ---------- instrumentos ----------
function taller(ac,destino){
  const sal=ac.createGain(),comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.attack.value=.004;sal.connect(comp);comp.connect(destino);
  const ruido=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=ruido.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}}
  const imp=ac.createBuffer(2,ac.sampleRate*1.8,ac.sampleRate);for(let c=0;c<2;c++){const d=imp.getChannelData(c);let s=11+c*97;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=(s/1073741823.5-1)*(1-i/d.length)**3.2}}
  // cada mesa es un canal con su volumen, su sala y su eco
  function mesa(sala,eco,tiempo,mando){const ent=ac.createGain(),vol=ac.createGain(),fil=ac.createBiquadFilter(),rv=ac.createConvolver(),gr=ac.createGain(),dl=ac.createDelay(2),re=ac.createGain(),ge=ac.createGain(),lp=ac.createBiquadFilter();
    fil.type='lowpass';fil.frequency.value=18000;rv.buffer=imp;gr.gain.value=sala;ge.gain.value=eco;re.gain.value=.38;dl.delayTime.value=tiempo;lp.type='lowpass';lp.frequency.value=2200;
    ent.connect(fil);ent.connect(rv);rv.connect(gr);gr.connect(fil);ent.connect(ge);ge.connect(dl);dl.connect(lp);lp.connect(fil);lp.connect(re);re.connect(dl);fil.connect(vol);vol.connect(mando||sal);
    return{ent,vol,fil,fuera(){for(const x of [ent,fil,rv,gr,dl,re,ge,lp,vol])x.disconnect()}}}
  const env=(t,v,at,caida,dest)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+at+caida);g.connect(dest);return g};
  // sostiene y suelta, para los que soplan
  const sost=(t,v,at,d,su,dest)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.setValueAtTime(v,t+Math.max(at,d));g.gain.linearRampToValueAtTime(0,t+Math.max(at,d)+su);g.connect(dest);return g};
  const osc=(tipo,f,t,fin,dest,des=0)=>{const o=ac.createOscillator();o.type=tipo;o.frequency.setValueAtTime(f,t);o.detune.value=des;o.connect(dest);o.start(t);o.stop(fin);return o};
  const filtro=(tipo,f,q,dest)=>{const b=ac.createBiquadFilter();b.type=tipo;b.frequency.value=f;b.Q.value=q;b.connect(dest);return b};
  const sopla=(t,d,dest)=>{const s=ac.createBufferSource();s.buffer=ruido;s.connect(dest);s.start(t,(t*7.3)%.6,d);return s};
  const I={
    bajo(t,f,d,v,o){const c=Math.min(1.1,d+.25),g=env(t,v*.5,.006,c,o),l=filtro('lowpass',f*7,1,g);l.frequency.setValueAtTime(f*9,t);l.frequency.exponentialRampToValueAtTime(f*2.5,t+.25);osc('triangle',f,t,t+c+.05,l);const s=ac.createGain();s.gain.value=.35;s.connect(l);osc('sawtooth',f,t,t+c+.05,s)},
    clarinete(t,f,d,v,o){const g=sost(t,v*.26,.022,d,.05,o),l=filtro('lowpass',Math.min(5200,f*3.4),.6,g),a=osc('square',f,t,t+d+.1,l),lfo=ac.createGain();lfo.gain.setValueAtTime(0,t);lfo.gain.linearRampToValueAtTime(f*.007,t+.35);lfo.connect(a.frequency);osc('sine',5.2,t,t+d+.1,lfo)},
    flauta(t,f,d,v,o){const g=sost(t,v*.34,.03,d,.07,o),a=osc('triangle',f,t,t+d+.12,g),lfo=ac.createGain();lfo.gain.setValueAtTime(0,t);lfo.gain.linearRampToValueAtTime(f*.008,t+.3);lfo.connect(a.frequency);osc('sine',5.6,t,t+d+.12,lfo);const h=ac.createGain();h.gain.value=.25;h.connect(g);osc('sine',f*2,t,t+d+.12,h);sopla(t,.06,filtro('bandpass',f*2,2,env(t,v*.12,.005,.05,o)))},
    vibra(t,f,d,v,o){const c=Math.max(.7,d*1.1);osc('sine',f,t,t+c+.05,env(t,v*.36,.003,c,o));osc('sine',f*4,t,t+.3,env(t,v*.09,.002,.22,o))},
    marimba(t,f,d,v,o){osc('sine',f,t,t+.5,env(t,v*.5,.002,.42,o));osc('sine',f*3.93,t,t+.12,env(t,v*.16,.001,.08,o))},
    caja(t,f,d,v,o){osc('sine',f,t,t+1.5,env(t,v*.36,.002,1.4,o));osc('sine',f*3,t,t+.5,env(t,v*.09,.001,.4,o));osc('sine',f*5.42,t,t+.18,env(t,v*.05,.001,.13,o))},
    pulsada(t,f,d,v,o){const g=env(t,v*.3,.004,.42,o),l=filtro('lowpass',2000,4,g);l.frequency.setValueAtTime(Math.min(7000,f*8),t);l.frequency.exponentialRampToValueAtTime(f*1.4,t+.22);osc('sawtooth',f,t,t+.5,l,-5);osc('square',f,t,t+.5,l,5)},
    electrico(t,f,d,v,o){const c=Math.max(.35,d*1.3),g=env(t,v*.42,.004,c,o),a=osc('sine',f,t,t+c+.05,g),m=ac.createGain();m.gain.setValueAtTime(f*1.6,t);m.gain.exponentialRampToValueAtTime(f*.15,t+c*.7);m.connect(a.frequency);osc('sine',f*2,t,t+c+.05,m)},
    colchon(t,f,d,v,o){const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.3,t+d*.35);g.gain.linearRampToValueAtTime(0,t+d*1.25);g.connect(o);const l=filtro('lowpass',1100,.5,g);osc('sawtooth',f,t,t+d*1.3,l,-8);osc('sawtooth',f,t,t+d*1.3,l,8)},
    tic(t,f,d,v,o){osc('sine',f,t,t+.06,env(t,v*.5,.001,.04,o));sopla(t,.02,filtro('bandpass',3800,3,env(t,v*.6,.001,.014,o)))},
    chasquido(t,f,d,v,o){for(const [q,k] of [[0,.5],[.011,1]])sopla(t+q,.1,filtro('bandpass',1900,2.2,env(t+q,v*k*.8,.001,.07,o)))},
    plato(t,f,d,v,o){sopla(t,.08,filtro('highpass',7000,.7,env(t,v*.7,.001,.05,o)))},
    bombo(t,f,d,v,o){const a=osc('sine',150,t,t+.25,env(t,v*.8,.002,.2,o));a.frequency.exponentialRampToValueAtTime(52,t+.09)},
    cerrojo(t,f,d,v,o){sopla(t,.05,filtro('bandpass',f*3,5,env(t,v*1.5,.001,.03,o)));osc('square',f,t,t+.05,filtro('lowpass',f*3,1,env(t,v*.22,.001,.035,o)))}};
  const toca=(ins,t,m,d,v,mz,lado=0)=>{let o=mz.ent;if(lado&&ac.createStereoPanner){o=ac.createStereoPanner();o.pan.value=lado;o.connect(mz.ent)}I[ins](t,hz(m),d,v,o)};
  return{mesa,toca,sal}}

// pulso con swing: la segunda corchea cae a dos tercios
const real=(c,b)=>{if(!c.swing)return b;const e=Math.floor(b),r=b-e;return e+(r<=.5?r*4/3:2/3+(r-.5)*2/3)};
const NIVEL={puntillas:.79,ladrones:.83,reloj:1,guante:.75};

// ---------- la música aparece y se va ----------
// Capas en orden de entrada: [pulso en que entra, nombre, instrumentos]. Se van en orden inverso.
const CAPAS={
  puntillas:[[0,'Contrabajo',['bajo']],[16,'Chasquidos',['chasquido']],[28,'Vibráfono',['vibra']],[48,'Platillo',['plato']],[64,'Clarinete',['clarinete']]],
  ladrones:[[0,'Primer ladrón',['pulsada']],[8,'Reloj y bajo',['tic','bajo']],[16,'Segundo ladrón',['marimba']],[32,'Tercer ladrón',['caja']],[40,'Percusión',['plato','bombo']]],
  reloj:[[0,'Tictac',['tic']],[9,'Caja de música',['caja']],[24,'Bajo',['bajo']],[36,'Piano eléctrico',['electrico']],[48,'Cuerdas',['colchon']]],
  guante:[[0,'Piano eléctrico',['electrico','colchon']],[16,'Bajo',['bajo']],[32,'Vibráfono',['vibra']],[48,'Flauta',['flauta']],[64,'Percusión suave',['plato','chasquido','bombo']]]};
const VUELTAS={puntillas:3,ladrones:2,reloj:3,guante:2},ENTRA=5,SALE=6,ESCALON=2.5;
const PAUSA=()=>40+Math.random()*60;
function Musica(ac,destino){const T=taller(ac,destino),mm=ac.createGain(),ms=ac.createGain();mm.connect(T.sal);ms.connect(T.sal);const bot=T.mesa(.12,0,.2,ms);
  let s=null,ultima='puntillas',espera=null,vivo=false; // espera: hora en que vuelve la música
  const rampa=(g,v,en,dura)=>{const t=ac.currentTime,a=g.value;g.cancelScheduledValues(t);g.setValueAtTime(a,t);g.setValueAtTime(a,t+en);g.linearRampToValueAtTime(v,t+en+dura)};
  const corta=(seg=.4)=>{if(!s)return;const x=s;s=null;rampa(x.m.vol.gain,0,0,seg);setTimeout(()=>{x.m.fuera();x.capas.forEach(c=>c.g.disconnect())},seg*1000+400)};
  const otra=()=>{const l=Object.keys(CANCIONES).filter(k=>k!=ultima);return l[Math.floor(Math.random()*l.length)]};
  const aparece=(k=otra())=>{corta();espera=null;vivo=true;ultima=k;const c=CANCIONES[k],p=60/c.bpm,m=T.mesa(c.sala,c.eco,p*.75,mm);m.vol.gain.value=NIVEL[k];
    const capas=CAPAS[k].map(([b,n,ins])=>{const g=ac.createGain();g.gain.value=0;g.connect(m.ent);return{b,n,ins,g,ent:g,dentro:false}});
    s={k,c,p,m,capas,de:Object.fromEntries(capas.flatMap(x=>x.ins.map(i=>[i,x]))),t0:ac.currentTime+.12,i:0,v:0,fin:null}};
  const seva=()=>{if(!s||s.fin)return;const n=s.capas.length,t=ac.currentTime;s.capas.forEach((x,i)=>{x.dentro=false;rampa(x.g.gain,0,(n-1-i)*ESCALON,SALE)});s.fin=t+(n-1)*ESCALON+SALE};
  // un solo reloj, el del audio: si la app se esconde y el audio se suspende, todo espera con él
  const late=()=>{const t=ac.currentTime;
    if(s){const x=s,b=(t-x.t0)/x.p;
      if(!x.fin){for(const y of x.capas)if(!y.dentro&&b>=y.b){y.dentro=true;rampa(y.g.gain,1,0,ENTRA)}
        if(b*x.p>=x.c.pulsos*x.p*VUELTAS[x.k]-(x.capas.length-1)*ESCALON-SALE)seva()}
      for(;;){const e=x.c.e[x.i],h=x.t0+(x.v*x.c.pulsos+real(x.c,e[0]))*x.p;if(h>t+.35||x.fin&&h>x.fin)break;
        // solo se tocan las capas que se oyen o están a punto de entrar
        const y=x.de[e[3]];if(h>t-.05&&(y.dentro||x.fin||(h-x.t0)/x.p>=y.b-.01))T.toca(e[3],Math.max(h,t),e[1],e[2]*x.p,e[4],y,e[5]);if(++x.i==x.c.e.length){x.i=0;x.v++}}
      if(x.fin&&t>x.fin){corta(1.5);espera=t+PAUSA()}
    }else if(vivo&&espera!=null&&t>=espera)aparece()};
  setInterval(()=>{if(s||vivo)late()},90);
  const acorde=()=>{const c=CANCIONES[s?s.k:ultima];let i=0;if(s)i=Math.floor(Math.max(0,(ac.currentTime-s.t0)/s.p)%c.pulsos/c.comp);return c.ac[i].map(n=>midi(n+'4')%12)};
  const boton=(j,q,tarda=0)=>{const pc=acorde(),esc=[];for(let m=69;m<100;m++)if(pc.includes(m%12))esc.push(m);const t=ac.currentTime+.005+tarda;BOTONES[j][q]((i,a,d,v,ins)=>T.toca(ins,t+a,esc[i],d,v,bot),(a,m,v,ins='cerrojo')=>T.toca(ins,t+a,m,.1,v,bot))};
  return{aparece,seva,boton,mm,ms,
    empieza(seg=3){corta();vivo=true;espera=ac.currentTime+seg}, // al abrir el menú: silencio y luego música
    calla(seg=1.4){vivo=false;espera=null;corta(seg)},
    get estado(){const t=ac.currentTime;if(s)return{fase:s.fin?'sale':s.capas.every(x=>x.dentro)?'suena':'entra',k:s.k,capas:s.capas.map(x=>[x.n,x.g.gain.value])};return vivo&&espera!=null?{fase:'pausa',faltan:Math.max(0,espera-t)}:{fase:'nada'}}}}

// tono(i, retraso, duración, fuerza, instrumento): i es la nota i del acorde que suena
const BOTONES={
  eco:{pulsa(n){n(2,0,.3,.9,'vibra');n(2,.13,.3,.4,'vibra');n(2,.26,.3,.17,'vibra')},vuelve(n){n(2,0,.2,.8,'vibra');n(0,.09,.3,.7,'vibra');n(0,.22,.3,.28,'vibra')},si(n){n(1,0,.2,.7,'vibra');n(3,.08,.3,.8,'vibra');n(3,.21,.3,.32,'vibra')},no(n){n(3,0,.2,.6,'vibra');n(1,.08,.3,.6,'vibra')},entra(n){[0,1,2,3].forEach((i,k)=>{n(i,k*.075,.3,.85,'vibra');n(i,.3+k*.075,.3,.32,'vibra')})}},
  cuerda:{pulsa(n){n(1,0,.2,0.41,'pulsada')},vuelve(n){n(2,0,.2,0.33,'pulsada');n(0,.08,.2,0.33,'pulsada')},si(n){n(1,0,.2,0.33,'pulsada');n(3,.07,.2,0.37,'pulsada')},no(n){n(3,0,.2,0.28,'pulsada');n(1,.07,.2,0.28,'pulsada')},entra(n){[0,1,2,3,4].forEach((i,k)=>n(i,k*.06,.2,0.37,'pulsada'))}},
  cerrojo:{pulsa(n,g){g(0,76,1);g(.035,83,.6)},vuelve(n,g){g(0,81,.8);g(.05,71,1)},si(n,g){g(0,74,.8);g(.06,86,.9)},no(n,g){g(0,86,.7);g(.06,74,.8)},entra(n,g){[0,.05,.1,.15].forEach((a,i)=>g(a,84+i,.45));g(.24,64,1.3);g(.27,50,.7,'bombo');n(2,.27,.4,.45,'vibra')}}};

// ---------- lo que usa el juego ----------
const A=window.App,lee=(k,o)=>{try{const v=localStorage[k];return v==null?o:Math.min(100,Math.max(0,+v||0))}catch(e){return o}};
let ac=null,mu=null,ef=null,menu=false,suena=false;
// quien tenía quitado el sonido hasta la 2.3 sigue sin él. En las partidas por wifi la página es otra y los volúmenes los recuerda la app
let mudo=false;try{mudo=!!localStorage.eco_mudo}catch(e){}
let vm=lee('eco_vmus',mudo?0:100),vs=lee('eco_vson',mudo?0:100);
if(A&&A.volumenes){if(document.body.dataset.p=='inicio')A.guardaVolumenes(vm,vs);else{const v=A.volumenes();vm=v>>8;vs=v&255}}
// 0: la app no está delante; 1: solo sonidos, porque otra app usa el audio; 2: todo
let permiso=A&&A.audio?A.audio():2;
const curva=v=>(v/100)**1.6;
const mandos=()=>{if(!ac)return;const t=ac.currentTime;mu.mm.gain.setTargetAtTime(curva(vm),t,.03);mu.ms.gain.setTargetAtTime(curva(vs),t,.03);ef.gain.setTargetAtTime(curva(vs),t,.03)};
const abre=()=>{if(!permiso||document.hidden)return false;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();mu=Musica(ac,ac.destination);ef=ac.createGain();ef.connect(ac.destination);mu.mm.gain.value=curva(vm);mu.ms.gain.value=ef.gain.value=curva(vs)}if(ac.state!='running')ac.resume()}catch(e){return false}return true};
// decide si toca música: en el inicio, con volumen y sin otra app sonando
const mira=()=>{const q=menu&&vm>0&&permiso==2;if(q==suena)return;if(q){if(!abre())return;suena=true;mu.empieza()}else{suena=false;if(mu)mu.calla()}};
const cambia=()=>{if(permiso&&!document.hidden){if(ac||menu)abre()}else if(ac)ac.suspend();mira()};
addEventListener('pointerdown',abre,true);document.addEventListener('visibilitychange',cambia);
window.audio=n=>{permiso=n;cambia()};

// qué suena en cada botón: Eco para jugar, Cuerda para moverse por la app y Cerrojo para comprar, abrir y forzar
const ENTRA_A=new Set('pro ya entraN mis otro avsig sig rep ext rondaJ rondaP crear reanudar ir unir empezar masPaso perG reiS'.split(' ')),VUELVE_A=new Set('ini cierraT mapa niv nop ecosNo rondaX rondaS sala2 cerrar finC perV perfiles'.split(' '));
function gesto(b){const d=b.dataset,a=d.a;if(b.closest('#pz,#barra')||['esp','des','dej'].includes(b.id))return null; // esos ya suenan por lo que hacen; la barra de abajo va en silencio para no cansar
  if(b.id=='sab'||d.s=='f')return'cerrojo pulsa';if(d.s)return d.s=='0'?'cuerda vuelve':null;
  if(b.getAttribute('role')=='switch')return b.getAttribute('aria-checked')=='true'?'cuerda no':'cuerda si';
  if(b.id=='salir'||d.b&&d.b!='sol'&&d.b!='skip'||VUELVE_A.has(a))return'cuerda vuelve';
  if(d.t=='co')return b.dataset.ya!=null?'cerrojo entra':'cuerda pulsa';
  if(a=='av'||a=='wifi'||d.m||d.n=='propia')return'eco pulsa';if(ENTRA_A.has(a)||d.n||d.l||d.u||d.e||d.pf)return'eco entra';return'cuerda pulsa'}
const boton=(j,q,tarda)=>{if(vs&&abre())mu.boton(j,q,tarda)};
let callado=false;document.addEventListener('click',e=>{if(callado)return;const b=e.target.closest&&e.target.closest('button');if(!b||b.disabled)return;const x=gesto(b);if(x)boton(...x.split(' '))},true);
// el botón de atrás del móvil suena como Volver en todas las pantallas, una sola vez; en el inicio no, porque cierra la app
window.atrasMovil=()=>{if(!window.atras)return;if(!document.getElementById('lg'))boton('cuerda','vuelve');callado=true;try{atras()}finally{callado=false}};
return{boton,gesto,
  menu(si){if(si!=menu){menu=si;mira()}},
  // notas sueltas de la partida: [frecuencia, retraso, duración, onda, frecuencia final]
  nota(l){if(!vs||!abre())return;try{l.forEach(x=>{const t=ac.currentTime+x[1],o=ac.createOscillator(),v=ac.createGain();o.type=x[3]||'triangle';o.frequency.setValueAtTime(x[0],t);if(x[4])o.frequency.linearRampToValueAtTime(x[4],t+x[2]);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.16,t+.008);v.gain.exponentialRampToValueAtTime(.001,t+x[2]);o.connect(v);v.connect(ef);o.start(t);o.stop(t+x[2]+.02)})}catch(e){}},
  get musica(){return vm},get sonidos(){return vs},get permiso(){return permiso},get estado(){return mu?mu.estado:{fase:'nada'}},
  pon(cual,v){if(cual=='mus')vm=v;else vs=v;try{localStorage.eco_vmus=vm;localStorage.eco_vson=vs;localStorage.removeItem('eco_mudo')}catch(e){}if(A&&A.guardaVolumenes)A.guardaVolumenes(vm,vs);mandos();mira();
    if(cual=='mus'&&suena&&mu.estado.fase=='pausa')mu.aparece()}}; // para oír el volumen mientras se elige
})();
