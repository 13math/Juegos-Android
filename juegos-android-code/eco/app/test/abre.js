// Apertura de la app con los guiones cargando despacio: no puede asomar ningún botón antes de tiempo. Uso (desde la raíz): node test/abre.js ancho alto
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const [w,h]=process.argv.slice(2).map(Number),errs=[];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*.js',async r=>{await new Promise(k=>setTimeout(k,r.request().url().includes('motor.js')?700:60));r.continue()});
const ve=()=>p.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>{let o=1;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);o*=+s.opacity;if(s.display=='none')o=0}return o>.02&&getComputedStyle(e).visibility!='hidden'&&e.getBoundingClientRect().width>0}).map(e=>e.id||e.dataset.a||e.dataset.m));
const u='file://'+process.cwd()+'/assets/web/';p.goto(u+'home.html#abre').catch(()=>{});const t0=Date.now();let antes='',tb=0,ta=0;
while(Date.now()-t0<7000){let v;try{v=await ve()}catch(e){continue}const s=v.join();if(s!=antes){console.log(Date.now()-t0,s||'(nada)');antes=s;await p.screenshot({path:`build/cap/abre${w}_${Date.now()-t0}.png`})}if(v.includes('des')||v.includes('esp')||v.includes('salir')&&!await p.evaluate(()=>document.getElementById('capa').className.includes('ini')))errs.push('asoma '+s);if(v.includes('av')&&!tb)tb=Date.now();if(v.includes('aju')&&!ta)ta=Date.now();await p.waitForTimeout(15)}
if(!tb||!ta||Math.abs(tb-ta)>120)errs.push('ajustes a destiempo '+[tb-t0,ta-t0]);if(!await p.isVisible('#aju'))errs.push('sin ajustes');
await p.click('[data-m=solo]');await p.click('[data-n=facil]');await p.waitForFunction(()=>g&&g.fr);await p.waitForTimeout(300);if(!(await ve()).includes('esp'))errs.push('sin botones en la partida');
console.log('abre',w,'errores',JSON.stringify([...new Set(errs)]));await b.close();process.exit(errs.length?1:0)})();
