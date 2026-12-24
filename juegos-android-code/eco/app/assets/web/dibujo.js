// Dibujo del museo. La app usa el estilo «noche»; «cartel» y «plano» fueron las otras dos propuestas y siguen aquí, sin usar.
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
const TAU=Math.PI*2;
const COL={noche:['#ff6b8b','#4fd1ff','#8be36b','#ffb14d','#c79bff'],cartel:['#1f7a78','#1d1a17','#e08a1e','#8a3b6b','#4a6fa5'],plano:['#ffd866','#ff8f7a','#8ff0c0','#f5b3ff','#ffffff']};
const PU={noche:['#ff5470','#38b6ff','#6fe06a','#ff9f38'],cartel:['#d9412b','#1f7a78','#e08a1e','#8a3b6b'],plano:['#ff8f7a','#8ff0c0','#ffd866','#d9b3ff']};
let est='noche',G=null,S=40,OX=0,OY=0,CW=0,CH=0,fijo=null,fijoK='';
const cx=c=>OX+(c%W+.5)*S,cy=c=>OY+((c/W|0)+.5)*S;
const az=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)};
function poli(g,p){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()}
function paredes(m){const r=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;
  if(m.R[c]&&x<W-1)r.push([OX+(x+1)*S,OY+y*S,OX+(x+1)*S,OY+(y+1)*S,m.R[c]]);
  if(m.D[c]&&y<H-1)r.push([OX+x*S,OY+(y+1)*S,OX+(x+1)*S,OY+(y+1)*S,m.D[c]])}return r}
// ventanas y entrada por donde se puede salir
function salidas(g,m,e){(m.X||[]).forEach((x,i)=>{if(e==null?x.z:x.no)return;const X=cx(x.c),Y=cy(x.c);g.save();g.translate(X,Y);g.rotate([0,Math.PI/2,Math.PI,-Math.PI/2][x.d]);g.translate(0,-S/2);
  if(i){g.fillStyle={noche:'#7fe3ff',cartel:'#f4e6c8',plano:'#174a7c'}[est];g.strokeStyle={noche:'#0d0a22',cartel:'#1d1a17',plano:'#eef6ff'}[est];g.lineWidth=S*.05;g.beginPath();g.rect(-S*.36,-S*.12,S*.72,S*.24);g.fill();g.stroke();g.beginPath();g.moveTo(0,-S*.12);g.lineTo(0,S*.12);g.stroke()
    if(e<2){ // cerrada: persiana y cerradura
      g.fillStyle='#8a4a5e';g.fillRect(-S*.36,-S*.12,S*.72,S*.24);g.strokeStyle='#4a2234';g.lineWidth=S*.03;g.beginPath();for(const a of[-.04,.04]){g.moveTo(-S*.36,S*a);g.lineTo(S*.36,S*a)}g.stroke();g.rotate(-[0,Math.PI/2,Math.PI,-Math.PI/2][x.d]);candado(g,0,0,S*.42,e);g.restore();return}}
  g.fillStyle={noche:'#7fe3ff',cartel:i?'#1f7a78':'#f4e6c8',plano:'#8ff0c0'}[est];const y=i?S*.4:S*.12;if(i){poli(g,[[-S*.13,y],[S*.13,y],[0,y-S*.2]]);g.fill()}else if(est!='plano'){poli(g,[[-S*.13,-S*.02],[S*.13,-S*.02],[0,-S*.2]]);g.fill()}g.restore()})}
function candado(g,x,y,s,medio){g.save();g.translate(x,y);g.scale(s,s);if(medio)g.rotate(.35);g.strokeStyle='#f3ecff';g.lineWidth=.12;g.beginPath();g.arc(0,-.12,.2,Math.PI,0);g.stroke();g.fillStyle=medio?'#ff9f38':'#ffc94d';g.strokeStyle='#1a1238';g.lineWidth=.07;g.beginPath();g.roundRect(-.32,-.12,.64,.48,.1);g.fill();g.stroke();g.fillStyle='#1a1238';g.beginPath();g.arc(0,.1,.08,0,TAU);g.fill();g.restore()}
// vitrina: e 0 cerrada, 1 a medio forzar, 2 abierta, 3 rota. Lo de detrás va antes que la pieza
function vitrina(g,x,y,e,frente){g.save();g.translate(x,y);g.scale(S,S);
  if(!frente){g.fillStyle='#0d0a22';g.beginPath();g.roundRect(-.4,-.34,.8,.76,.08);g.fill();g.fillStyle='#6d5b9e';g.fillRect(-.36,.26,.72,.13);if(e>1){g.strokeStyle='#a9e8ff66';g.lineWidth=.03;g.strokeRect(-.35,-.29,.7,.55)}if(e==3){g.fillStyle='#c9f3ff';[[-.3,.2,.1],[-.12,.31,.07],[.1,.24,.09],[.27,.33,.08],[.31,.12,.06]].forEach(q=>{poli(g,[[q[0],q[1]-q[2]],[q[0]+q[2],q[1]+q[2]*.6],[q[0]-q[2]*.7,q[1]+q[2]]]);g.fill()})}}
  else if(e<2){g.fillStyle='#8fe3ff38';g.strokeStyle='#c9f3ff';g.lineWidth=.045;g.beginPath();g.roundRect(-.37,-.36,.74,.64,.06);g.fill();g.stroke();g.strokeStyle='#ffffffb0';g.lineWidth=.05;g.beginPath();g.moveTo(-.26,-.08);g.lineTo(-.08,-.27);g.moveTo(-.26,.08);g.lineTo(-.18,0);g.stroke();candado(g,.2,.24,.36,e)}
  g.restore()}
// sensor de peso: base con luz roja; apagada cuando la pieza ya no está o hay un cebo encima
function sensor(g,x,y,on,t){g.save();g.translate(x,y);g.scale(S,S);g.strokeStyle=on?'#ff5470':'#6a6390';g.lineWidth=.05;g.beginPath();g.ellipse(0,.3,.34,.12,0,0,TAU);g.fillStyle='#0d0a22cc';g.fill();g.stroke();g.fillStyle=on?t%1200<700?'#ff2d4d':'#8a1a30':'#4a4470';for(const a of[-.33,.33]){g.beginPath();g.arc(a,.3,.065,0,TAU);g.fill()}g.restore()}
// láser entre dos casillas. on: encendido ahora; cambia: parpadea porque cambia en el próximo paso
function laserD(g,q,on,cambia,t){const x=cx(q.c),y=cy(q.c);g.save();g.translate(x,y);if(q.d==2)g.rotate(Math.PI/2);g.translate(S/2,0);g.scale(S,S);
  if(on){g.globalAlpha=cambia?.55+.45*Math.sin(t/90):1;g.lineCap='round';g.strokeStyle='#ff2d4d55';g.lineWidth=.2;g.beginPath();g.moveTo(0,-.36);g.lineTo(0,.36);g.stroke();g.strokeStyle='#ff5470';g.lineWidth=.08;g.stroke();g.strokeStyle='#fff';g.lineWidth=.025;g.stroke();g.globalAlpha=1}
  else{g.globalAlpha=cambia?.55+.45*Math.sin(t/90):.4;g.strokeStyle='#ff8fa3';g.lineWidth=.03;g.setLineDash([.04,.09]);g.beginPath();g.moveTo(0,-.34);g.lineTo(0,.34);g.stroke();g.setLineDash([]);g.globalAlpha=1}
  for(const a of[-1,1]){g.fillStyle='#0d0a22';g.beginPath();g.roundRect(-.11,a*.42-.09,.22,.18,.05);g.fill();g.fillStyle=on?'#ff2d4d':'#8d86b5';g.beginPath();g.arc(0,a*.42,.05,0,TAU);g.fill()}g.restore()}
function crujido(g,c,vivo){const x=cx(c),y=cy(c);g.save();g.translate(x,y);g.scale(S,S);g.fillStyle='#7a5638';g.beginPath();g.roundRect(-.44,-.42,.88,.84,.06);g.fill();g.strokeStyle='#4a3020';g.lineWidth=.035;g.lineCap=g.lineJoin='round';g.beginPath();for(const a of[-.14,.14]){g.moveTo(-.44,a);g.lineTo(.44,a)}g.moveTo(-.12,-.42);g.lineTo(-.12,-.14);g.moveTo(.18,-.14);g.lineTo(.18,.14);g.moveTo(-.2,.14);g.lineTo(-.2,.42);g.stroke();g.strokeStyle='#20130c';g.lineWidth=.055;g.beginPath();g.moveTo(-.3,-.28);g.lineTo(-.1,-.1);g.lineTo(-.16,.04);g.lineTo(.08,.12);g.lineTo(.04,.26);g.lineTo(.28,.34);g.moveTo(.08,.12);g.lineTo(.26,0);g.stroke();
  if(vivo){g.strokeStyle='#ffe89a';g.lineWidth=.05;for(const r of[.5,.64]){g.beginPath();g.arc(0,0,r,-.5,.5);g.moveTo(-Math.cos(.5)*r,-Math.sin(.5)*r);g.arc(0,0,r,Math.PI+.5,Math.PI-.5,true);g.stroke()}}g.restore()}
// pesa que marca la pieza que se levanta entre dos
function pesa(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.fillStyle='#d8d2f0';g.strokeStyle='#1a1238';g.lineWidth=.06;g.beginPath();g.arc(0,-.22,.1,0,TAU);g.stroke();poli(g,[[-.2,-.14],[.2,-.14],[.32,.3],[-.32,.3]]);g.fill();g.stroke();g.fillStyle='#1a1238';g.font='.34px Righteous';g.textAlign='center';g.fillText('2',0,.22);g.restore()}
// objetos de la tienda, centrados y con lado 1
function objetoD(g,k,x,y,s,t=0){g.save();g.translate(x,y);g.scale(s,s);g.lineWidth=.05;g.lineJoin=g.lineCap='round';g.strokeStyle='#1a1238';const f=c=>{g.fillStyle=c;g.fill();g.stroke()},R=(a,b,c,d,r)=>{g.beginPath();g.roundRect(a,b,c,d,r)};
  if(k=='radio'){R(-.36,-.12,.72,.46,.08);f('#ff9f38');g.beginPath();g.moveTo(.2,-.12);g.lineTo(.32,-.4);g.stroke();g.beginPath();g.arc(-.15,.11,.14,0,TAU);f('#3a2a5a');R(.06,-.02,.22,.1,.03);f('#fff3c4');for(const a of[.1,.22]){g.beginPath();g.arc(a,.21,.04,0,TAU);g.fillStyle='#1a1238';g.fill()}}
  if(k=='llave'){g.lineWidth=.17;g.beginPath();g.arc(-.17,-.17,.15,0,TAU);g.moveTo(-.06,-.06);g.lineTo(.3,.3);g.moveTo(.12,.12);g.lineTo(.23,.01);g.moveTo(.24,.24);g.lineTo(.35,.13);g.stroke();g.strokeStyle='#6fe06a';g.lineWidth=.08;g.stroke()}
  if(k=='humo'){g.beginPath();g.arc(-.02,.1,.27,0,TAU);f('#6a6390');R(-.1,-.27,.16,.14,.03);f('#4a4470');g.beginPath();g.moveTo(0,-.27);g.quadraticCurveTo(.08,-.42,.24,-.36);g.strokeStyle='#c98b4a';g.stroke();g.fillStyle='#ffc94d';g.beginPath();g.arc(.26,-.36,.06,0,TAU);g.fill();g.fillStyle='#ffffff55';g.beginPath();g.arc(-.12,0,.07,0,TAU);g.fill()}
  if(k=='arena'){for(const a of[-.38,.29]){R(-.27,a,.54,.1,.03);f('#c98b4a')}poli(g,[[-.2,-.28],[.2,-.28],[.03,0],[.2,.29],[-.2,.29],[-.03,0]]);f('#d9f4ff');poli(g,[[-.11,-.13],[.11,-.13],[0,.03]]);g.fillStyle='#ffc94d';g.fill();poli(g,[[-.17,.27],[.17,.27],[0,.1]]);g.fill()}
  if(k=='paso'){g.beginPath();g.moveTo(-.32,-.22);g.lineTo(-.08,-.22);g.quadraticCurveTo(-.04,0,.18,.02);g.quadraticCurveTo(.36,.05,.36,.2);g.lineTo(-.32,.2);g.closePath();f('#4fd1ff');R(-.35,.18,.73,.12,.05);f('#f3ecff');g.fillStyle='#ffc94d';g.font='.34px Righteous';g.textAlign='center';g.fillText('+1',.2,-.12)}
  if(k=='reglas'){for(const z of[-1,1]){g.beginPath();g.moveTo(0,-.24);g.quadraticCurveTo(z*.2,-.36,z*.4,-.26);g.lineTo(z*.4,.26);g.quadraticCurveTo(z*.2,.16,0,.3);g.closePath();f(z<0?'#f3ecff':'#d8d2f0')}g.strokeStyle='#7767c9';g.lineWidth=.045;g.beginPath();for(const y of[-.12,.02])for(const z of[-1,1]){g.moveTo(z*.1,y);g.lineTo(z*.3,y-.04)}g.stroke()}
  if(k=='retos'){for(const[r,c]of[[.36,'#ff5470'],[.24,'#f3ecff'],[.12,'#ff5470']]){g.beginPath();g.arc(-.04,.04,r,0,TAU);f(c)}g.lineWidth=.12;g.beginPath();g.moveTo(-.04,.04);g.lineTo(.3,-.3);g.stroke();g.strokeStyle='#ffc94d';g.lineWidth=.055;g.stroke();poli(g,[[.24,-.24],[.27,-.4],[.36,-.36],[.4,-.27]]);g.fillStyle='#ffc94d';g.fill()}
  if(k=='rachas'){g.beginPath();g.moveTo(.02,-.42);g.bezierCurveTo(.1,-.2,.34,-.12,.3,.14);g.bezierCurveTo(.27,.34,.12,.4,0,.4);g.bezierCurveTo(-.16,.4,-.32,.3,-.31,.1);g.bezierCurveTo(-.3,-.04,-.2,-.1,-.17,-.22);g.bezierCurveTo(-.1,-.16,-.08,-.1,-.08,-.06);g.bezierCurveTo(0,-.14,.04,-.28,.02,-.42);f('#ff7a3d');g.beginPath();g.moveTo(.02,-.02);g.bezierCurveTo(.06,.08,.17,.12,.15,.24);g.bezierCurveTo(.13,.35,-.13,.35,-.15,.22);g.bezierCurveTo(-.15,.12,-.02,.1,.02,-.02);g.fillStyle='#ffd84d';g.fill()}
  if(k=='son'){poli(g,[[-.36,-.12],[-.2,-.12],[0,-.3],[0,.3],[-.2,.12],[-.36,.12]]);f('#f3ecff');g.strokeStyle='#f3ecff';g.lineWidth=.07;g.beginPath();g.arc(0,0,.18,-.8,.8);g.moveTo(Math.cos(.8)*.33,-Math.sin(.8)*.33);g.arc(0,0,.33,-.8,.8);g.stroke()}
  if(k=='musica'){g.strokeStyle='#f3ecff';g.lineWidth=.075;g.beginPath();g.moveTo(-.16,.22);g.lineTo(-.16,-.28);g.lineTo(.26,-.36);g.lineTo(.26,.14);g.moveTo(-.16,-.15);g.lineTo(.26,-.23);g.stroke();g.fillStyle='#ffc94d';g.lineWidth=.045;g.strokeStyle='#1a1238';for(const[a,b]of[[-.25,.24],[.17,.16]]){g.beginPath();g.ellipse(a,b,.13,.1,-.3,0,TAU);g.fill();g.stroke()}}
  if(k=='ajustes'){g.beginPath();for(let i=0;i<32;i++){const r=i%4<2?.4:.29,a=(i+.5)*TAU/32-TAU/16;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();f('#f3ecff');g.beginPath();g.arc(0,0,.13,0,TAU);f('#28224f')}
  if(k=='tienda'){R(-.3,-.14,.6,.5,.08);f('#ffc94d');g.beginPath();g.arc(0,-.14,.15,Math.PI,0);g.stroke();g.fillStyle='#1a1238';g.font='.32px Righteous';g.textAlign='center';g.fillText('★',0,.23)}
  g.restore()}
function humo(g,z,n,t){z.forEach((c,i)=>{for(let k=0;k<4;k++){const a=t/1400+i*1.7+k*1.6;g.globalAlpha=n>1?.62:.4;g.fillStyle=k%2?'#cfc8ea':'#a89fce';g.beginPath();g.arc(cx(c)+Math.cos(a)*S*.2,cy(c)+Math.sin(a*1.2)*S*.18,S*(.3+.04*Math.sin(a*2)),0,TAU);g.fill()}});g.globalAlpha=1}
function marco(m){const sx=OX+(m.S%W)*S,X=OX+W*S,Y=OY+H*S;return[[OX,OY,X,OY,1],[OX,OY,OX,Y,1],[X,OY,X,Y,1],[OX,Y,sx,Y,1],[sx+S,Y,X,Y,1]]}
function salas(m){const id=Array(W*H).fill(-1);let n=0;for(let c=0;c<W*H;c++)if(id[c]<0){const q=[c];id[c]=n;while(q.length){const a=q.pop();for(let d=0;d<4;d++)if(borde(m,a,d)==0){const b=vecino(a,d);if(id[b]<0){id[b]=n;q.push(b)}}}n++}return id}
// ---------- fondo fijo ----------
const FONDO={
 noche(g,m){for(let c=0;c<W*H;c++){const x=OX+c%W*S,y=OY+(c/W|0)*S;g.fillStyle=(c%W+(c/W|0))%2?'#3a3270':'#342c66';g.fillRect(x,y,S,S);
   g.fillStyle='#ffffff08';g.fillRect(x+S*.08,y+S*.08,S*.84,S*.84)}
  // alfombra de entrada
  const sx=cx(m.S),sy=cy(m.S);g.fillStyle='#8f3560';g.fillRect(sx-S*.32,sy-S*.3,S*.64,S*.95);g.strokeStyle='#e0b45c';g.lineWidth=S*.04;g.strokeRect(sx-S*.26,sy-S*.24,S*.52,S*.9);
  const ps=[...paredes(m).filter(p=>p[4]==1),...marco(m)];g.lineCap='round';
  g.strokeStyle='#0d0a22';g.lineWidth=S*.17;ps.forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]+S*.1);g.lineTo(p[2],p[3]+S*.1);g.stroke()});
  g.strokeStyle='#7767c9';g.lineWidth=S*.15;ps.forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke()});
  g.strokeStyle='#a597ee';g.lineWidth=S*.05;ps.forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]-S*.03);g.lineTo(p[2],p[3]-S*.03);g.stroke()})},
 cartel(g,m){const X=OX+W*S,Y=OY+H*S;g.fillStyle='#1d1a17';poli(g,[[OX-S*.2,OY-S*.16],[X+S*.14,OY-S*.22],[X+S*.2,Y+S*.13],[OX-S*.13,Y+S*.2]]);g.fill();
  const id=salas(m),pal=['#f4e6c8','#ecd9b0','#f7eed8','#e8cf9e'];
  for(let c=0;c<W*H;c++){g.fillStyle=pal[(id[c]*3+1)%4];g.fillRect(OX+c%W*S-.5,OY+(c/W|0)*S-.5,S+1,S+1)}
  g.fillStyle='#1d1a1726';for(let c=0;c<W*H;c++){g.beginPath();g.arc(cx(c),cy(c),S*.035,0,TAU);g.fill()}
  g.fillStyle='#d9412b';poli(g,[[cx(m.S)-S*.36,cy(m.S)+S*.28],[cx(m.S)+S*.34,cy(m.S)+S*.24],[cx(m.S)+S*.4,cy(m.S)+S*.72],[cx(m.S)-S*.42,cy(m.S)+S*.72]]);g.fill();
  g.fillStyle='#1d1a17';paredes(m).filter(p=>p[4]==1).forEach((p,i)=>{const a=S*(.06+.05*az(i)),b=S*(.06+.05*az(i+50)),k=S*.05;
    if(p[0]==p[2])poli(g,[[p[0]-a,p[1]-k],[p[0]+b,p[1]-k],[p[0]+a,p[3]+k],[p[0]-b,p[3]+k]]);else poli(g,[[p[0]-k,p[1]-a],[p[2]+k,p[1]-b],[p[2]+k,p[1]+a],[p[0]-k,p[1]+b]]);g.fill()})},
 plano(g,m){g.strokeStyle='#ffffff12';g.lineWidth=1;const q=S/4;g.beginPath();for(let x=OX%q;x<CW;x+=q){g.moveTo(x,0);g.lineTo(x,CH)}for(let y=OY%q;y<CH;y+=q){g.moveTo(0,y);g.lineTo(CW,y)}g.stroke();
  g.strokeStyle='#ffffff2e';g.setLineDash([S*.05,S*.09]);g.beginPath();for(let x=1;x<W;x++){g.moveTo(OX+x*S,OY);g.lineTo(OX+x*S,OY+H*S)}for(let y=1;y<H;y++){g.moveTo(OX,OY+y*S);g.lineTo(OX+W*S,OY+y*S)}g.stroke();g.setLineDash([]);
  const ps=[...paredes(m).filter(p=>p[4]==1),...marco(m)];g.lineCap='square';
  g.strokeStyle='#eef6ff';g.lineWidth=S*.13;ps.forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke()});
  g.strokeStyle='#174a7c';g.lineWidth=S*.07;ps.forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke()});
  g.fillStyle='#eef6ff';g.font=`${S*.26}px Arqui`;g.textAlign='center';g.fillText('entrada',cx(m.S),OY+H*S+S*.3);
  // cotas
  g.strokeStyle='#a9cdec';g.lineWidth=1;const y=OY-S*.2;g.beginPath();g.moveTo(OX,y);g.lineTo(OX+W*S,y);g.moveTo(OX,y-5);g.lineTo(OX,y+5);g.moveTo(OX+W*S,y-5);g.lineTo(OX+W*S,y+5);g.stroke()}
};
// ---------- piezas ----------
function puerta(g,p,ab){const k=p[4]-2,col=PU[est][k],v=p[0]==p[2],x=p[0],y=p[1];g.save();g.translate(x,y);if(v)g.rotate(Math.PI/2);
  if(est=='noche'){const w=ab?S*.16:S*.5;g.fillStyle='#0d0a22';g.fillRect(0,-S*.09,S,S*.18);g.fillStyle=col;if(!ab){g.shadowColor=col;g.shadowBlur=S*.2}g.fillRect(0,-S*.08,w,S*.16);g.fillRect(S-w,-S*.08,w,S*.16);if(ab){g.fillStyle='#3a3270';g.shadowBlur=0;g.fillRect(w,-S*.1,S-2*w,S*.2)}}
  else if(est=='cartel'){g.fillStyle=col;if(ab){poli(g,[[-S*.04,-S*.1],[S*.14,-S*.08],[S*.12,S*.1],[-S*.04,S*.08]]);g.fill();poli(g,[[S*.88,-S*.08],[S*1.04,-S*.1],[S*1.04,S*.09],[S*.86,S*.1]]);g.fill()}else{poli(g,[[-S*.03,-S*.13],[S*1.03,-S*.09],[S*1.03,S*.13],[-S*.03,S*.1]]);g.fill();g.fillStyle='#f4e6c8';for(let i=1;i<5;i++){g.beginPath();g.arc(i*S*.2,0,S*.035,0,TAU);g.fill()}}}
  else{g.strokeStyle=col;g.lineWidth=S*.07;g.lineCap='round';g.beginPath();g.moveTo(S*.04,0);if(ab)g.lineTo(S*.04,-S*.8);else g.lineTo(S*.96,0);g.stroke();g.lineWidth=1.5;g.setLineDash([4,4]);g.beginPath();g.arc(S*.04,0,S*.84,-Math.PI/2,0);g.stroke();g.setLineDash([])}
  g.restore()}
function boton(g,b,on,doble){const x=cx(b.c),y=cy(b.c),col=PU[est][b.k];
  if(est=='noche'){g.fillStyle='#0d0a22';g.beginPath();g.roundRect(x-S*.34,y-S*.3,S*.68,S*.68,S*.14);g.fill();g.fillStyle=col;g.globalAlpha=on?1:.85;g.beginPath();g.roundRect(x-S*.28,y-S*(on?.22:.31),S*.56,S*.52,S*.1);g.fill();g.globalAlpha=1;g.fillStyle='#ffffff55';g.fillRect(x-S*.18,y-S*(on?.16:.25),S*.36,S*.06)}
  else if(est=='cartel'){g.fillStyle=col;poli(g,[[x-S*.36,y-S*.3],[x+S*.32,y-S*.36],[x+S*.36,y+S*.32],[x-S*.32,y+S*.35]]);g.fill();g.fillStyle='#f4e6c8';g.beginPath();g.arc(x,y,S*(on?.12:.2),0,TAU);g.fill()}
  else{g.strokeStyle=col;g.lineWidth=S*.05;g.beginPath();g.arc(x,y,S*.32,0,TAU);g.stroke();g.beginPath();g.arc(x,y,S*.22,0,TAU);if(on){g.fillStyle=col;g.fill()}else{g.stroke()}}
  if(doble){g.fillStyle=est=='cartel'?'#1d1a17':'#fff';for(const a of[-1,1]){g.beginPath();g.arc(x+a*S*.09,y+(est=='noche'?S*.02:0),S*.05,0,TAU);g.fill()}}}
function pieza(g,v,x,y,s,t){g.save();g.translate(x,y);g.scale(s,s);const n=est=='noche',c=est=='cartel',pl=est=='plano';g.lineJoin='round';
  if(n){g.fillStyle='#ffdf8a22';g.beginPath();g.arc(0,0,.44,0,TAU);g.fill()}
  const f=(col,ln)=>{if(pl){g.fillStyle='#174a7c';g.fill();g.strokeStyle='#ffd866';g.lineWidth=.045;g.stroke()}else{g.fillStyle=col;g.fill();if(n){g.strokeStyle='#1a1238';g.lineWidth=.04;g.stroke()}}};
  if(v==5){poli(g,[[-.26,-.06],[-.14,-.22],[.14,-.22],[.26,-.06],[0,.26]]);f(n?'#7ff0ff':'#1f7a78');g.beginPath();g.moveTo(-.26,-.06);g.lineTo(.26,-.06);g.moveTo(-.1,-.06);g.lineTo(0,.24);g.lineTo(.1,-.06);g.strokeStyle=pl?'#ffd866':n?'#2b8fb0':'#f4e6c8';g.lineWidth=.035;g.stroke()}
  if(v==3){poli(g,[[-.26,.2],[-.28,-.18],[-.12,.0],[0,-.24],[.12,0],[.28,-.18],[.26,.2]]);f(n?'#ffc94d':'#e08a1e');g.fillStyle=pl?'#ffd866':n?'#ff5470':'#d9412b';for(const a of[-.13,0,.13]){g.beginPath();g.arc(a,.12,.035,0,TAU);g.fill()}}
  if(v==2){g.beginPath();g.rect(-.24,-.2,.48,.42);f(n?'#c98b4a':'#1d1a17');g.beginPath();g.rect(-.17,-.13,.34,.28);g.fillStyle=pl?'#174a7c':n?'#9ad8c4':'#f2b32c';g.fill();if(pl)g.stroke();poli(g,[[-.17,.15],[-.04,-.03],[.05,.08],[.1,.02],[.17,.15]]);g.fillStyle=pl?'#ffd866':n?'#3f7f6d':'#d9412b';g.fill()}
  if(v==1){g.beginPath();g.moveTo(-.09,-.24);g.lineTo(.09,-.24);g.lineTo(.07,-.13);g.bezierCurveTo(.28,-.04,.2,.18,.09,.25);g.lineTo(-.09,.25);g.bezierCurveTo(-.2,.18,-.28,-.04,-.07,-.13);g.closePath();f(n?'#ff9a76':'#8a3b6b');g.beginPath();g.moveTo(-.18,.04);g.lineTo(.18,.04);g.strokeStyle=pl?'#ffd866':'#fff2d8';g.lineWidth=.05;g.stroke()}
  g.restore()}
function ladron(g,x,y,col,o){const s=S,b=o.salto||0;g.save();g.translate(x,y-b*s*.12);g.globalAlpha=o.a==null?1:o.a;g.scale(s,s);
  if(est=='noche'){g.fillStyle='#0005';g.beginPath();g.ellipse(0,.3+b*.12,.22,.07,0,0,TAU);g.fill();
    g.fillStyle=col;g.beginPath();g.moveTo(-.22,.3);g.lineTo(-.22,-.08);g.bezierCurveTo(-.22,-.4,.22,-.4,.22,-.08);g.lineTo(.22,.3);g.quadraticCurveTo(.11,.22,0,.3);g.quadraticCurveTo(-.11,.22,-.22,.3);g.fill();
    g.fillStyle='#1a1238';g.beginPath();g.roundRect(-.235,-.14,.47,.15,.07);g.fill();g.beginPath();g.moveTo(.22,-.1);g.lineTo(.34,-.17);g.lineTo(.32,-.02);g.fill();
    g.fillStyle='#fff';g.beginPath();g.ellipse(-.09,-.065,.05,.055,0,0,TAU);g.ellipse(.09,-.065,.05,.055,0,0,TAU);g.fill();g.fillStyle='#1a1238';const m=(o.mx||0)*.025;g.beginPath();g.arc(-.09+m,-.06,.025,0,TAU);g.arc(.09+m,-.06,.025,0,TAU);g.fill();
    g.strokeStyle='#ffffff66';g.lineWidth=.045;for(const h of[.09,.18]){g.beginPath();g.moveTo(-.2,h);g.lineTo(.2,h);g.stroke()}}
  else if(est=='cartel'){g.strokeStyle='#f4e6c8';g.lineWidth=.09;g.lineJoin='round';[[[-.2,.36],[-.24,.0],[-.12,-.08],[.14,-.06],[.25,.02],[.18,.37],[.04,.35],[0,.2],[-.05,.36]],[[-.15,-.1],[-.17,-.3],[.14,-.33],[.17,-.1]],[[-.27,-.27],[.27,-.31],[.26,-.25],[-.26,-.21]]].forEach(q=>{poli(g,q);g.stroke()});g.fillStyle=col;poli(g,[[-.2,.36],[-.24,.0],[-.12,-.08],[.14,-.06],[.25,.02],[.18,.37],[.04,.35],[0,.2],[-.05,.36]]);g.fill();
    g.fillStyle=col;poli(g,[[-.15,-.1],[-.17,-.3],[.14,-.33],[.17,-.1]]);g.fill();poli(g,[[-.27,-.27],[.27,-.31],[.26,-.25],[-.26,-.21]]);g.fill();
    g.fillStyle='#f4e6c8';poli(g,[[-.13,-.2],[-.02,-.17],[-.03,-.12],[-.12,-.14]]);g.fill();poli(g,[[.13,-.21],[.03,-.17],[.04,-.12],[.13,-.15]]);g.fill()}
  else{g.fillStyle=col;g.beginPath();g.moveTo(-.22,.3);g.bezierCurveTo(-.2,.12,-.08,.1,-.08,-.04);g.arc(0,-.15,.14,2.2,.94);g.bezierCurveTo(.08,.1,.2,.12,.22,.3);g.closePath();g.fill();g.strokeStyle='#0d3052';g.lineWidth=.035;g.stroke();
    g.fillStyle='#0d3052';g.font='.24px Arqui';g.textAlign='center';g.fillText(o.n||'',0,.26)}
  if(o.preso){g.globalAlpha=1;g.strokeStyle=est=='cartel'?'#d9412b':'#fff';g.lineWidth=.05;for(const a of[-.18,-.06,.06,.18]){g.beginPath();g.moveTo(a,-.36);g.lineTo(a,.34);g.stroke()}g.beginPath();g.moveTo(-.24,-.36);g.lineTo(.24,-.36);g.moveTo(-.24,.34);g.lineTo(.24,.34);g.stroke()}
  g.restore()}
function vigila(g,x,y,ang,ln,busy){g.save();g.translate(x,y);g.scale(S,S);
  if(!busy){g.save();g.rotate(ang);const L=ln+.45,w0=.12,w1=.42;if(est=='noche'){const q=g.createLinearGradient(0,0,L,0);q.addColorStop(0,'#ffe89acc');q.addColorStop(1,'#ffe89a30');g.fillStyle=q}else g.fillStyle=est=='cartel'?'#f2b32cd9':'#ff8f7a33';
    poli(g,[[.1,-w0],[L,-w1],[L,w1],[.1,w0]]);g.fill();if(est=='plano'){g.save();g.clip();g.strokeStyle='#ff8f7a';g.lineWidth=.02;g.beginPath();for(let i=0;i<L+1;i+=.14){g.moveTo(i,-.5);g.lineTo(i-.4,.5)}g.stroke();g.restore();poli(g,[[.1,-w0],[L,-w1],[L,w1],[.1,w0]]);g.strokeStyle='#ff8f7a';g.lineWidth=.03;g.stroke()}g.restore()}
  if(est=='noche'){g.fillStyle='#0005';g.beginPath();g.ellipse(0,.31,.24,.07,0,0,TAU);g.fill();g.fillStyle='#4a6bd8';g.beginPath();g.roundRect(-.23,-.02,.46,.33,.12);g.fill();g.fillStyle='#f6c9a4';g.beginPath();g.arc(0,-.1,.19,0,TAU);g.fill();g.fillStyle='#27398c';g.beginPath();g.moveTo(-.23,-.14);g.quadraticCurveTo(-.24,-.38,0,-.38);g.quadraticCurveTo(.24,-.38,.23,-.14);g.closePath();g.fill();g.fillStyle='#ffc94d';g.beginPath();g.arc(0,-.25,.05,0,TAU);g.fill();g.fillStyle='#1a1238';g.beginPath();g.arc(-.07+Math.cos(ang)*.03,-.07,.025,0,TAU);g.arc(.07+Math.cos(ang)*.03,-.07,.025,0,TAU);g.fill();g.fillRect(-.09,.0,.18,.045)}
  else if(est=='cartel'){g.fillStyle='#d9412b';poli(g,[[-.26,.36],[-.3,-.02],[-.1,-.1],[.12,-.1],[.3,-.04],[.27,.35]]);g.fill();g.fillStyle='#1d1a17';poli(g,[[-.13,-.08],[-.14,-.26],[.14,-.25],[.12,-.07]]);g.fill();poli(g,[[-.22,-.2],[-.2,-.3],[-.24,-.4],[.25,-.42],[.2,-.29],[.22,-.2]]);g.fill();g.fillStyle='#f2b32c';poli(g,[[0,-.39],[.05,-.32],[0,-.25],[-.05,-.32]]);g.fill()}
  else{g.rotate(ang);g.fillStyle='#ff8f7a';g.strokeStyle='#0d3052';g.lineWidth=.035;poli(g,[[.3,0],[-.2,-.25],[-.1,0],[-.2,.25]]);g.fill();g.stroke()}
  g.restore()}
const tono=(n,c,p)=>est=='noche'?n:est=='cartel'?c:p;
function palanca(g,b,on){const x=cx(b.c),y=cy(b.c),col=PU[est][b.k];g.save();g.translate(x,y);g.scale(S,S);g.lineCap='round';
  g.strokeStyle=col;g.lineWidth=.09;g.beginPath();g.moveTo(0,.12);g.lineTo(on?.22:-.22,-.2);g.stroke();g.fillStyle=col;g.beginPath();g.arc(on?.22:-.22,-.2,.1,0,TAU);g.fill();
  g.fillStyle=tono('#0d0a22','#1d1a17','#174a7c');g.beginPath();g.rect(-.28,.1,.56,.2);g.fill();if(est=='plano'){g.lineWidth=.045;g.stroke()}else{g.fillStyle=col;g.fillRect(-.2,.17,.4,.05)}g.restore()}
function planta(g,c,frente){const x=cx(c),y=cy(c);g.save();g.translate(x,y);g.scale(S,S);
  if(!frente){g.fillStyle=tono('#0a0820aa','#1d1a1755','#0d305299');g.beginPath();if(est=='noche')g.roundRect(-.46,-.46,.92,.92,.16);else g.rect(-.46,-.46,.92,.92);g.fill();if(est=='plano'){g.strokeStyle='#8ff0c0';g.lineWidth=.03;g.setLineDash([.08,.06]);g.stroke();g.setLineDash([])}}
  else{const hoja=tono('#2fae7a','#1f7a78','#174a7c'),h2=tono('#57d69c','#2b9a8c','#174a7c');[[-.3,.05,-.7],[-.12,-.02,-.25],[.08,-.02,.2],[.28,.05,.65],[-.04,.1,0]].forEach((q,i)=>{g.save();g.translate(q[0]*.7,.36);g.rotate(q[2]);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.15,-.22,0,-.44);g.quadraticCurveTo(.15,-.22,0,0);g.fillStyle=i%2?h2:hoja;g.globalAlpha=.93;g.fill();if(est=='plano'){g.strokeStyle='#8ff0c0';g.lineWidth=.03;g.stroke()}g.restore()});
    poli(g,[[-.2,.28],[.2,.28],[.15,.47],[-.15,.47]]);g.fillStyle=tono('#c8683f','#8a3b6b','#174a7c');g.fill();if(est=='plano'){g.strokeStyle='#8ff0c0';g.lineWidth=.03;g.stroke()}}
  g.restore()}
function terminal(g,c,cam,t){const x=cx(c),y=cy(c);g.save();g.translate(x,y);g.scale(S,S);const on=cam>0,k=on?tono('#8be36b','#2b9a8c','#8ff0c0'):tono('#c79bff','#d9412b','#d9b3ff');
  g.fillStyle=tono('#0d0a22','#1d1a17','#174a7c');g.strokeStyle=k;g.lineWidth=.045;g.beginPath();g.rect(-.34,-.32,.68,.5);g.fill();if(est!='cartel')g.stroke();g.beginPath();g.rect(-.12,.18,.24,.12);g.fill();if(est=='plano')g.stroke();
  g.fillStyle=k;if(on){g.font='.38px '+tono('Righteous','Londrina','Arqui');g.textAlign='center';g.fillText(cam,0,.07)}else{g.fillRect(-.24,-.2,.28,.06);g.fillRect(-.24,-.08,.4,.06);if(t%900<500)g.fillRect(-.24,.04,.12,.06)}g.restore()}
// n0: paso; na: paso del que viene; p: avance entre los dos. El contorno tenue es hacia dónde mirará después, y parpadea cuando va a girar en el próximo paso
function camara(g,m,q,b,t,n0=0,na=n0,p=1){const off=b.off||b.cam>0,x=cx(q.c),y=cy(q.c),A=[-Math.PI/2,0,Math.PI/2,Math.PI],f=miraCam(q,n0),fa=miraCam(q,na),n=ve(m,q.c,f,b.ab,VCAM).length-1;let da=A[f]-A[fa];if(da>Math.PI)da-=TAU;if(da<-Math.PI)da+=TAU;
  if(q.g!=null){const o=f==q.f?q.g:q.f,L=ve(m,q.c,o,b.ab,VCAM).length-1+.47,ya=miraCam(q,n0+1)!=f;g.save();g.translate(x,y);g.rotate(A[o]);g.scale(S,S);g.globalAlpha=ya?.55+.35*Math.sin(t/150):.35;g.strokeStyle=off?'#8d86b5':tono('#ff8fa3','#8a3b6b','#d9b3ff');g.lineWidth=ya?.04:.025;g.setLineDash([.03,.11]);g.lineCap='round';poli(g,[[-.3,-.05],[L,-.4],[L,.4],[-.3,.05]]);g.stroke();g.restore()}
  g.save();g.translate(x,y);g.rotate(A[fa]+da*p);g.scale(S,S);
  if(!off){const L=n+.47;g.fillStyle=tono('#ff547044','#8a3b6b55','#d9b3ff33');poli(g,[[-.3,-.05],[L,-.4],[L,.4],[-.3,.05]]);g.fill();g.strokeStyle=tono('#ff8fa3','#8a3b6b','#d9b3ff');g.lineWidth=.025;g.setLineDash([.1,.08]);g.stroke();g.setLineDash([])}
  g.fillStyle=off?tono('#6a6390','#8d8470','#5f87ab'):tono('#f3ecff','#8a3b6b','#d9b3ff');g.fillRect(-.5,-.07,.14,.14);g.beginPath();g.rect(-.4,-.14,.34,.28);g.fill();poli(g,[[-.06,-.07],[.05,-.13],[.05,.13],[-.06,.07]]);g.fill();
  g.fillStyle=off?'#0006':t%1000<500?'#ff2d4d':'#7a1526';g.beginPath();g.arc(-.28,0,.05,0,TAU);g.fill();g.restore()}
function cebo(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=tono('#b9b4cc','#8d8470','#174a7c');g.strokeStyle=tono('#1a1238','#1d1a17','#eef6ff');g.lineWidth=.04;g.setLineDash([.08,.05]);g.beginPath();g.moveTo(-.09,-.22);g.lineTo(.09,-.22);g.quadraticCurveTo(.02,-.12,.16,-.04);g.quadraticCurveTo(.32,.25,0,.27);g.quadraticCurveTo(-.32,.25,-.16,-.04);g.quadraticCurveTo(-.02,-.12,-.09,-.22);g.closePath();g.fill();g.stroke();g.setLineDash([]);g.fillStyle=g.strokeStyle;g.font='bold .28px Nunito';g.textAlign='center';g.fillText('?',0,.19);g.restore()}
function garita(g,c,frente,cerrada){const x=cx(c),y=cy(c);g.save();g.translate(x,y);g.scale(S,S);
  if(!frente){g.fillStyle='#20407a';g.beginPath();g.roundRect(-.46,-.46,.92,.92,.08);g.fill();g.strokeStyle='#8fb4ff';g.lineWidth=.045;g.stroke();g.fillStyle='#ffc94d';g.font='.2px Righteous';g.textAlign='center';if(!cerrada){g.beginPath();g.arc(-.05,-.02,.11,0,TAU);g.moveTo(.06,.0);g.lineWidth=.055;g.strokeStyle='#ffc94d';g.stroke();g.beginPath();g.moveTo(.06,0);g.lineTo(.3,0);g.lineTo(.3,.11);g.moveTo(.2,0);g.lineTo(.2,.08);g.stroke()}}
  else if(cerrada){g.strokeStyle='#dbe6ff';g.lineWidth=.05;g.lineCap='round';g.beginPath();for(let i=-2;i<3;i++){g.moveTo(i*.18,-.42);g.lineTo(i*.18,.42)}g.moveTo(-.42,-.42);g.lineTo(.42,-.42);g.moveTo(-.42,.42);g.lineTo(.42,.42);g.stroke()}
  g.restore()}
function aviso(g,x,y,col){g.save();g.translate(x,y);g.scale(S,S);g.fillStyle=col||tono('#ff3355','#d9412b','#ff8f7a');g.beginPath();g.arc(0,0,.15,0,TAU);g.fill();g.fillStyle='#fff';g.fillRect(-.03,-.1,.06,.12);g.fillRect(-.03,.05,.06,.05);g.restore()}
// dibujo suelto para las explicaciones
function icono(n){if(n.startsWith('o_')){const c=document.createElement('canvas');c.width=c.height=156;const g=c.getContext('2d');objetoD(g,n.slice(2),78,80,150);return c.toDataURL()}const S0=S,x0=OX,y0=OY,c=document.createElement('canvas'),z=52;c.width=c.height=z*3;const g=c.getContext('2d');g.scale(3,3);S=n=='camara'||n=='guardia'?26:48;OX=OY=(z-S)/2;const f={ab:0,cam:0,off:false},m={R:Array(48).fill(0),D:Array(48).fill(0),S:0};
  ({escondite(){planta(g,0,0);planta(g,0,1)},cebo(){cebo(g,z/2,z/2,S)},terminal(){terminal(g,0,0,0)},palanca(){palanca(g,{c:0,k:1},false)},doble(){boton(g,{c:0,k:2},false,true)},placa(){boton(g,{c:0,k:0},false)},vitrina(){const x=z/2;vitrina(g,x,x,0,0);pieza(g,3,x,x,S*.8);vitrina(g,x,x,0,1)},rota(){const x=z/2;vitrina(g,x,x,3,0);pieza(g,3,x,x-3,S*.8)},laser(){OX=OY=0;S=z;g.save();g.translate(-z/2,0);laserD(g,{c:0,d:1,i:0},true,false,0);g.restore()},pesada(){pieza(g,3,z/2-3,z/2-3,S);pesa(g,z/2+13,z/2+12,24)},cruje(){crujido(g,0,false)},sensor(){sensor(g,z/2,z/2,true,0);pieza(g,5,z/2,z/2-3,S*.9)},ventana(){g.fillStyle='#3a3270';g.fillRect(OX,OY+6,S,S-6);salidas(g,{X:[{c:-9,d:0},{c:0,d:0,z:1}]},0)},alarma(){OX-=0;S=80;aviso(g,z/2,z/2)},
    gira(){OX=OY=3;S=24;m.R[1]=1;m.D[6]=1;camara(g,m,{c:0,f:1,g:2,i:0},f,0)},camara(){OX=4;m.R[1]=1;camara(g,m,{c:0,f:1},f,0)},guardia(){vigila(g,14,z/2,0,1,false)},salida(){OX=OY=(z-S)/2;m.X=[{c:1,d:0},{c:0,d:0}];g.fillStyle=tono('#3a3270','#e8cf9e','#174a7c');g.fillRect(OX,OY,S,S);g.save();OX=OX;salidas(g,{X:[{c:-9,d:0},{c:0,d:0}]});g.restore()},garita(){garita(g,0,0);S=36;ladron(g,z/2,z/2+2,COL[est][1],{mx:0});S=48;garita(g,0,1,true)},ronda(){S=30;vigila(g,15,z/2,0,1,false);S=44;aviso(g,24,11,'#ff9f38')},ladron(){ladron(g,z/2,z/2,COL[est][0],{n:1})},soltar(){S=34;ladron(g,17,22,COL[est][0],{mx:0});pieza(g,5,39,37,26)}})[n]();S=S0;OX=x0;OY=y0;return c.toDataURL()}
// ---------- escena ----------
function mide(cv,arr=0){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3);CW=r.width;CH=r.height;if(cv.width!=Math.round(CW*d)||cv.height!=Math.round(CH*d)){cv.width=Math.round(CW*d);cv.height=Math.round(CH*d)}G=cv.getContext('2d');G.setTransform(d,0,0,d,0,0);S=Math.floor(Math.min(CW/(W+.45),CH/(H+.85)));OX=(CW-S*W)/2;OY=(CH-S*H)/2-(est=='plano'?S*.02:0);return d}
const mezcla=(a,b,p)=>a+(b-a)*p;
// v:{m,a,b,p,dueños,vivo,rastro:[celdas por ladrón],opc,t}
function escena(cv,v){const d=mide(cv),g=G,k=[est,CW,CH,v.m.id].join();
  if(k!=fijoK){fijo=document.createElement('canvas');fijo.width=cv.width;fijo.height=cv.height;const q=fijo.getContext('2d');q.setTransform(d,0,0,d,0,0);FONDO[est](q,v.m);salidas(q,v.m);fijoK=k}
  g.clearRect(0,0,CW,CH);g.drawImage(fijo,0,0,CW,CH);
  const {m,a,b,p}=v,ab=p<.5?a.ab:b.ab;
  if(m.J>=0)garita(g,m.J,0);m.E.forEach(c=>planta(g,c,0));m.H.forEach(c=>terminal(g,c,b.cam,v.t));m.B.forEach((q,i)=>q.t?palanca(g,q,(p<.5?a:b).pal>>i&1):boton(g,q,ab>>q.k&1||(p<.5?a:b).ls.some(l=>!l.preso&&l.c==q.c),m.B.filter(z=>z.k==q.k).length>1));paredes(m).filter(q=>q[4]>1).forEach(q=>puerta(g,q,ab>>(q[4]-2)&1));
  (m.P||[]).forEach(c=>crujido(g,c,b.ev.some(e=>e.e=='cruje'&&e.c==c)));(m.Q||[]).forEach(q=>{const n=p<.5?v.na:v.nb,on=laserOn(q,n);laserD(g,q,on,p>=1&&laserOn(q,n+1)!=on,v.t)});
  salidas(g,{X:m.X.map(x=>x.z?x:{no:1})},(p<.5?a:b).vn);
  const est1=p<.5?a:b;m.L.forEach((l,i)=>{if(l.b)vitrina(g,cx(l.c),cy(l.c),est1.vi,0);if(l.s&&v.sen!==false)sensor(g,cx(l.c),cy(l.c),est1.lo[i].s,v.t)});
  // ronda de cada guardia
  g.lineCap='round';m.G.forEach((q,j)=>{if(b.gs[j].m&&b.gs[j].m!=5)return;g.strokeStyle=est=='cartel'?'#d9412b88':est=='noche'?'#ffe89a55':'#ff8f7a99';g.lineWidth=S*.05;g.setLineDash([1,S*.16]);g.beginPath();q.p.forEach((c,i)=>i?g.lineTo(cx(c),cy(c)):g.moveTo(cx(c),cy(c)));g.stroke();g.setLineDash([])});
  // rastro de los ecos: por dónde van a pasar
  (v.rastro||[]).forEach((r,i)=>{if(!r||r.length<2)return;g.strokeStyle=v.col[i];g.globalAlpha=.6;g.lineWidth=S*.07;g.lineJoin='round';g.setLineDash([S*.1,S*.13]);g.beginPath();const o=(i-1.5)*S*.07;r.forEach((c,n)=>n?g.lineTo(cx(c)+o,cy(c)+o):g.moveTo(cx(c)+o,cy(c)+o));g.stroke();g.setLineDash([]);g.globalAlpha=1});
  m.K.forEach(q=>camara(g,m,q,b,v.t,v.nb,v.na,p));
  b.ce.forEach((l,i)=>{if(l.q==-3)cebo(g,cx(l.c),cy(l.c),S);else if(l.q==-1&&a.ce[i].q>=0)cebo(g,cx(l.c),cy(l.c),S*(.5+.5*p));else if(a.ce[i].q==-1)cebo(g,cx(a.ce[i].c),cy(a.ce[i].c),S*(l.q>=0?1-p*.6:1))});
  b.lo.forEach((l,i)=>{if(l.q==-1&&a.lo[i].q>=0)pieza(g,m.L[i].v,cx(l.c),cy(l.c),S*(.55+.45*p));else if(a.lo[i].q==-1)pieza(g,m.L[i].v,cx(a.lo[i].c),cy(a.lo[i].c)+Math.sin(v.t/500+i)*S*.02,S*(l.q!=-1?1-p*.6:1))});
  m.L.forEach((l,i)=>{if(l.b)vitrina(g,cx(l.c),cy(l.c),est1.vi,1);if(l.w&&b.lo[i].q==-1&&a.lo[i].q==-1)pesa(g,cx(b.lo[i].c)+S*.27,cy(b.lo[i].c)+S*.24,S*.42)});
  if(b.ra){const x=cx(b.ra.c),y=cy(b.ra.c)+S*.12;g.strokeStyle='#ffc94d';g.lineWidth=S*.04;const suena=b.ev.some(e=>e.e=='radio')||b.gs.some(q=>q.m==7);if(suena)for(let i=0;i<3;i++){const z=(v.t/1100+i/3)%1;g.globalAlpha=(1-z)*.7;g.beginPath();g.arc(x,y,S*(.3+z*1.1),0,TAU);g.stroke()}g.globalAlpha=1;objetoD(g,'radio',x,y,S*.72)}
  if(v.opc)v.opc.forEach(c=>{const x=cx(c),y=cy(c),z=.5+.5*Math.sin(v.t/260);g.strokeStyle=v.col[v.vivo];g.lineWidth=S*.06;g.globalAlpha=.55+.4*z;g.beginPath();if(est=='noche')g.roundRect(x-S*.38,y-S*.38,S*.76,S*.76,S*.18);else g.rect(x-S*.39,y-S*.39,S*.78,S*.78);g.stroke();g.globalAlpha=1});
  const vz=a.gs.map((q,j)=>{const f=b.gs[j],dir=[-Math.PI/2,0,Math.PI/2,Math.PI],n=ve(m,f.c,f.f,b.ab,VISTA+(f.al>0)).length-1,n0=ve(m,q.c,q.f,a.ab,VISTA+(q.al>0)).length-1,ciego=x=>x.m==2||x.m==3||x.m==4||x.m==6;let da=dir[f.f]-dir[q.f];if(da>Math.PI)da-=TAU;if(da<-Math.PI)da+=TAU;
    return{x:mezcla(cx(q.c),cx(f.c),p),y:mezcla(cy(q.c),cy(f.c),p),an:dir[q.f]+da*p,n:mezcla(n0,n,p),oc:ciego(p<1?q:f)}});
  const juntos={};b.ls.forEach((l,i)=>{(juntos[l.c]=juntos[l.c]||[]).push(i)});
  const ord=b.ls.map((_,i)=>i).sort((x,y)=>(x==v.vivo)-(y==v.vivo)||x-y);
  vz.forEach((z,j)=>{const q=b.gs[j];vigila(g,z.x,z.y,z.an,z.n,z.oc);if(q.al>0&&!z.oc)aviso(g,z.x+S*.26,z.y-S*.34,'#ff9f38');if(q.m==6){g.fillStyle='#ffe89a';g.font=`${S*.26}px Righteous`;g.textAlign='center';for(let i=0;i<3;i++)g.fillText('★',z.x+Math.cos(v.t/300+i*2.1)*S*.26,z.y-S*.36+Math.sin(v.t/300+i*2.1)*S*.08)}
    if(q.m==7&&!z.oc){aviso(g,z.x+S*.26,z.y-S*.34,'#38b6ff')}
    if(q.m==1&&!z.oc){aviso(g,z.x+S*.26,z.y-S*.34);g.globalAlpha=.5+.5*Math.sin(v.t/180);if(q.c!=q.o)aviso(g,cx(q.o)-S*.3,cy(q.o)-S*.3);g.globalAlpha=1}});
  ord.forEach(i=>{const A=a.ls[i]||b.ls[i],B=b.ls[i],j=juntos[B.c],o=j.length>1?(j.indexOf(i)-(j.length-1)/2)*S*Math.min(.26,.6/j.length):0;
    let x=mezcla(cx(A.c),cx(B.c),p)+o,y=mezcla(cy(A.c),cy(B.c),p);const ch=(b.ev||[]).find(e=>e.e=='choca'&&e.i==i);if(ch&&p<1){const q=Math.sin(p*Math.PI)*S*.16;x+=DX[ch.d]*q;y+=DY[ch.d]*q}
    const vivo=v.vivo==null||i==v.vivo,mv=A.c!=B.c,pr=p<1?A.preso:B.preso;
    if(pr&&B.c!=m.J)x-=S*.2;
    ladron(g,x,y,v.col[i],{a:vivo?1:.62,salto:mv?Math.sin(p*Math.PI):0,mx:B.c%W-A.c%W,preso:pr&&!(B.c==m.J&&A.c==B.c),n:i+1});
    let n=0;b.lo.forEach((l,q)=>{if(l.q==i&&(a.lo[q].q==i||p>=1))pieza(g,m.L[q].v,x+S*(.24-n*.03),y-S*(.18+.17*n++),S*.55)});b.ce.forEach((l,q)=>{if(l.q==i&&(a.ce[q].q==i||p>=1))cebo(g,x-S*.24,y-S*(.1+.17*n++),S*.5)})});
  m.E.forEach(c=>planta(g,c,1));
  // lo que se deja detrás de una planta asoma por encima
  if(p>=1){b.lo.forEach((l,i)=>{if(l.q==-1&&m.E.includes(l.c))pieza(g,m.L[i].v,cx(l.c),cy(l.c)-S*.2,S*.7)});b.ce.forEach(l=>{if(l.q==-1&&m.E.includes(l.c))cebo(g,cx(l.c),cy(l.c)-S*.2,S*.7)})}
  const nu=(p<.5?a:b).hu;if(nu)humo(g,nu.z,nu.n,v.t);
  if(m.J>=0)garita(g,m.J,1,b.ls.some(l=>l.preso&&l.c==m.J));
}
