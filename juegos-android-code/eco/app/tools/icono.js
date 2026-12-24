// Dibuja los iconos con los ladrones del juego. Uso (desde la carpeta raíz): node tools/icono.js [png de 512]
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs'),R=__dirname+'/..';
(async()=>{const b=await chromium.launch();const pinta=async(px,out,fg)=>{const p=await(await b.newContext({viewport:{width:432,height:432},deviceScaleFactor:px/432})).newPage();
 await p.setContent('<style>body{margin:0;background:transparent}canvas{display:block}</style><canvas id="c" width="1296" height="1296" style="width:432px;height:432px"></canvas>');
 await p.addScriptTag({path:R+'/assets/web/motor.js'});await p.addScriptTag({path:R+'/assets/web/dibujo.js'});
 await p.evaluate(fg=>{const g=document.getElementById('c').getContext('2d');g.scale(3,3);if(!fg){g.beginPath();g.roundRect(0,0,432,432,92);g.clip();g.fillStyle='#2a2358';g.fillRect(0,0,432,432)}
  const k=fg?.72:1.12;g.translate(216,216);g.scale(k,k);g.fillStyle='#ffc94d';g.beginPath();g.arc(0,0,178,0,TAU);g.fill();
  S=330;[[-62,'#8be36b',.45],[-20,'#4fd1ff',.7],[30,'#ff6b8b',1]].forEach(q=>ladron(g,q[0],16,q[1],{a:1,mx:1}));},fg);
 fs.mkdirSync(require('path').dirname(out),{recursive:true});await p.screenshot({path:out,omitBackground:true});await p.close()};
 for(const[d,k]of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})){await pinta(108*k,`${R}/res/mipmap-${d}/ic_fg.png`,true);await pinta(48*k,`${R}/res/mipmap-${d}/ic.png`,false)}
 await pinta(192,R+'/assets/web/img/icon.png',false);if(process.argv[2])await pinta(512,process.argv[2],false);await b.close()})();
