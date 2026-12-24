// Pantalla de inicio de la app: partida en este móvil y entrada a la partida por wifi
const A=window.App;let hallados=[],error='';
function wifi(){let n='';try{n=mem.eco_nombre||(varios()?perfil().n:'')}catch(e){}
  panel(`<div class="rol lleno"><h2>Un móvil por persona</h2><p>Todos en la misma wifi. Quien no tenga la app entra desde el navegador.</p>${error?`<div class="err">${esc(error)}</div>`:''}
    <label for="nm">Tu nombre</label><input class="campo" id="nm" maxlength="14" autocomplete="off" value="${esc(n)}">
    <button class="b" data-a="crear"><span class="t">Crear partida</span></button>${A&&A.guardada()?'<button class="b s" data-a="reanudar"><span class="t">Reanudar la última</span></button>':''}
    <h3>Unirse a una partida</h3><div class="lis" id="fo" aria-live="polite"></div>
    <div class="fila"><input class="campo" id="ip" inputmode="decimal" autocomplete="off" aria-label="Dirección del móvil que creó la partida" placeholder="o escribe la dirección" style="flex:2;min-width:0"><button class="b s" data-a="ir"><span class="t">Ir</span></button></div></div>
    <button class="b s" data-a="ini"><span class="t">Volver</span></button>`);lista2()}
function lista2(){const f=$('fo');if(f)f.innerHTML=hallados.length?hallados.map(p=>`<button data-u="${esc(p.url)}"><span>Partida de ${esc(p.host||'alguien')}<small>${p.open?p.players+(p.players==1?' persona':' personas'):'Ya empezó'}</small></span><b>Entrar</b></button>`).join(''):'<p class="sub">Buscando partidas en esta wifi…</p>'}
window.found=l=>{hallados=l;lista2()};
window.err=t=>{error=t;wifi()};
function nombre(){const n=$('nm').value.trim();if(!n){err('Escribe tu nombre.');return null}try{mem.eco_nombre=n}catch(e){}error='';return n}
function licencia(){panel(`<h2>Créditos y licencia</h2><div class="rol lleno"><p>Eco © 2026 Carlos.</p><p>Reglas, textos, dibujos, música y código con licencia <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es" style="color:inherit">CC BY-NC-SA 4.0</a>.</p><p>Pueden copiar, compartir y adaptar este juego si citan la autoría, indican los cambios, no ganan dinero con ello y usan esta misma licencia.</p><p>Tipografías Righteous y Nunito, con licencia SIL OFL 1.1. Códigos QR de Kazuhiko Arase, con licencia MIT.</p>${guardiaDormido()}</div><button class="b" data-a="ini"><span class="t">Cerrar</span></button>`)}
// ajustes: volumen de la música y de los sonidos, de 0 a 100
function ajustesSonido(){const f=(k,t,v,i)=>`<div class="vo"><img alt="" src="${icono(i)}"><label for="v-${k}">${t}</label><output id="o-${k}">${v||'No'}</output><input type="range" id="v-${k}" data-v="${k}" min="0" max="100" step="5" value="${v}" style="--v:${v}%"></div>`;
  panel(`<div class="mc"><h2>Ajustes</h2><img class="eng" alt="" src="${icono('o_ajustes')}"></div><div class="rol lleno">${f('mus','Música',Sonido.musica,'o_musica')}${f('son','Sonidos',Sonido.sonidos,'o_son')}<p class="sub">La música aparece y se va poco a poco, con ratos de silencio. Se calla durante el robo y cuando suena otra app.</p>${filasP()}</div><button class="b" data-a="ini"><span class="t">Volver</span></button>`)}
$('capa').addEventListener('input',e=>{const k=e.target.dataset.v;if(!k)return;const v=+e.target.value;e.target.style.setProperty('--v',v+'%');$('o-'+k).textContent=v||'No';Sonido.pon(k,v)});
$('capa').addEventListener('change',e=>{if(e.target.dataset.v=='son')Sonido.boton('eco','pulsa')});
window.boton2=b=>{const a=b.dataset.a;if(a=='aju')return ajustesSonido();if(a=='lic')return licencia();if(perfilBoton(b)||avBoton(b)||tiendaBoton(b)||rondaBoton(b))return;if(!A)return;
  if(a=='crear'){const n=nombre();if(n)A.crear(n)}if(a=='reanudar')A.reanudar();if(b.dataset.u){const n=nombre();if(n)A.unir(b.dataset.u,n)}
  if(a=='ir'){let v=$('ip').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/,/g,'.');if(!/^[0-9.]{7,15}(:\d{2,5})?$/.test(v))return err('Escribe la dirección que aparece en el móvil que creó la partida, por ejemplo 192.168.1.20:8785.');if(!v.includes(':'))v+=':8785';const n=nombre();if(n)A.unir('http://'+v,n)}};
// salir: si hay una partida sin acabar, antes pregunta. El código y la solución solo salen si no se ha visto ya la solución
const alInicio=()=>{cierra2();if(g&&!g.hecho){corta();gastado()}if(g&&g.av!=null)mapa(g.av);else{error='';inicio()}};
window.atras=()=>{if($('capa2').className)return cierra2();if($('ro'))return rondaAtras();const tie=document.querySelector('[data-a=cierraT]');if(tie)return tie.click();if($('lg')){if(A)A.cerrar();return}if(!g||g.hecho)return alInicio();
  const av=g.av!=null,nueva=!yaVista(g.m.id),sol=nueva&&!g.duelo&&g.fase!='final';
  dudas(`<h2>${av?'¿Salir del nivel?':'¿Salir de la partida?'}</h2><p>Se pierde lo que llevas en este museo.${!nueva?'':av?' Podrás volver a intentarlo desde el mapa.':' Con el código puedes volver a jugarlo desde cero.'}${enRacha()?` Se cortará tu racha de ${enRacha()}.`:''}</p>${nueva&&!av?verCodigo(g.m):''}${botonesSalir}${sol?`<button class="b s" data-b="sol"><span class="t">Ver solución</span></button><p class="sub">Si la ves, ${av?'este nivel dará dos estrellas como mucho':'este museo ya no da estrellas'}.</p>`:''}`)};
$('capa2').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k){copia(b.dataset.k);b.textContent='Copiado';return}const k=b.dataset.b;if(k=='si')return alInicio();cierra2();if(k=='sol')solYa()};
inicio();const errorHash=()=>{const h=location.hash.slice(1);if(h&&h!='abre')err(decodeURIComponent(h))};errorHash();addEventListener('hashchange',errorHash);
// La app abre home.html#abre: aparece el logotipo y luego los botones. Al volver de una partida no se repite; un toque lo salta.
if(location.hash=='#abre'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const c=document.body.classList,fin=()=>{clearTimeout(r);c.remove('abre');document.removeEventListener('pointerdown',salta);abre0=Math.min(abre0,performance.now()-ABRE*1000+300)};const no=e=>{e.stopPropagation();e.preventDefault()},salta=()=>{fin();document.addEventListener('click',no,true);setTimeout(()=>document.removeEventListener('click',no,true),450)};let r=0,ya=()=>{if(r)return;abre0=performance.now();r=setTimeout(fin,ABRE*1000-300)};
  c.add('abre');abre0=1e15;document.addEventListener('pointerdown',salta);document.fonts.load('40px Righteous').then(ya,ya);setTimeout(ya,700)}
$('app').classList.remove('carga');
if(A)A.buscar();
