// Confirmación al pulsar la X: node test/salir.js ancho alto
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const [w,h]=process.argv.slice(2).map(Number),errs=[];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(15000);
const ok=(c,t)=>{if(!c)errs.push(t)},sh=n=>p.screenshot({path:__dirname+`/../build/cap/salir_${n}_${w}.png`}),hay=s=>p.isVisible('#capa2 '+s),abierta=()=>p.isVisible('#capa2 .p'),
 entiende=async()=>{await p.waitForFunction(()=>g&&g.fr&&(document.querySelector('.fi')||g.fase=='juega'));if(await p.$('.fi'))await p.click('[data-a=ya]')},
 abre=async(modo,niv,cod)=>{await p.click(`[data-m=${modo}]`);if(cod)await p.fill('#sem',cod);await p.click(`[data-n=${niv}]`)};
await p.goto('file://'+__dirname+'/../assets/web/home.html');
// a solas: seguir conserva la partida
await abre('solo','facil');await entiende();await p.click('#esp');await p.waitForFunction(()=>g.t==1&&!anim);const id=await p.evaluate(()=>g.m.id);await p.click('#salir');await sh('solo');
ok(await hay('.cod')&&(await p.textContent('#capa2 .cod')).includes(id),'sin código');ok(await hay('[data-b=sol]'),'sin solución');await p.click('#capa2 [data-k]');ok(await p.textContent('#capa2 [data-k]')=='Copiado','no copia');
await p.click('[data-b=no]');ok(!await abierta()&&await p.evaluate(()=>g.t==1&&g.fase=='juega'),'no conserva');
await p.evaluate(()=>atras());ok(await abierta(),'atrás no pregunta');await p.evaluate(()=>atras());ok(!await abierta(),'atrás no cierra');
// solución en mitad de un movimiento
await p.click('#esp');await p.evaluate(()=>{atras();document.querySelector('[data-b=sol]').click()});await p.waitForSelector('#capa [data-a=otro]',{timeout:60000});ok((await p.textContent('#capa h2'))=='Así se podía','solución');
await p.click('#salir');ok(!await abierta()&&await p.isVisible('#lg'),'pregunta al acabar');
await abre('solo','facil',id);await entiende();await p.click('#salir');await sh('vista');ok(!await hay('.cod')&&!await hay('[data-b=sol]'),'enseña el código ya vista');await p.click('[data-b=si]');ok(await p.isVisible('#lg'),'no sale');
// duelo: código sí, solución no
await abre('duelo','normal');await p.waitForSelector('#capa .p [data-a]');await p.waitForFunction(()=>g&&g.duelo);await p.click('#salir',{force:true}).catch(()=>{});if(!await abierta())await p.evaluate(()=>atras());await sh('duelo');ok(await hay('.cod')&&!await hay('[data-b=sol]'),'duelo');await p.click('[data-b=si]');
// el puzle se para mientras se pregunta
await abre('solo','dificil');await entiende();await p.evaluate(()=>{sabotea()});await p.waitForTimeout(300);await p.evaluate(()=>atras());const a=await p.evaluate(()=>parseFloat($('pzb').style.width));await p.waitForTimeout(2500);const c=await p.evaluate(()=>parseFloat($('pzb').style.width));ok(Math.abs(a-c)<3,['puzle',a,c]);await sh('puzle');await p.click('[data-b=no]');await p.waitForTimeout(700);ok(await p.evaluate(()=>parseFloat($('pzb').style.width))<c,'puzle parado');
await p.evaluate(()=>{atras();document.querySelector('[data-b=si]').click()});
// aventura: sin código y vuelve al mapa
await p.evaluate(()=>nivel(0));await entiende();await p.click('#salir');await sh('aventura');ok(!await hay('.cod')&&await hay('[data-b=sol]'),'aventura');await p.click('[data-b=si]');ok(await p.isVisible('#ruta')&&!await abierta(),'no vuelve al mapa');
console.log('salir',w,'errores',JSON.stringify(errs));await b.close();process.exit(errs.length?1:0)})().catch(e=>{console.log('salir FALLO',e.stack.slice(0,500),errs);process.exit(1)});
