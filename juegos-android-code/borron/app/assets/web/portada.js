'use strict';
/* Menú, hoja de la wifi y aparición del logotipo al abrir. Común a todos los juegos; cada home.html define C y su escena.
   C: puerto, quien (cómo se llama a quien creó la partida), uno y varios (letra pequeña de los botones), c1 y c2 (clases de los botones), vuelve, creditos, t (duración de la aparición). */
var $ = function (i) { return document.getElementById(i) }, A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
/** Parte un título en letras para animarlas una a una. */
function letras(e) { var t = e.textContent; e.setAttribute('aria-label', t); e.innerHTML = t.split('').map(function (c, i) { return '<i aria-hidden="true" style="--i:' + i + '">' + c + '</i>' }).join('') }
/** Tarea de adorno que se repite mientras el menú está a la vista. */
function adorno(ms, f) { if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(function () { if (!document.hidden && !document.body.classList.contains('abre') && !$('hoja').classList.contains('v') && !$('ov').innerHTML) f() }, ms) }

(function () {
  var g = A && A.guardada();
  $('bot').insertAdjacentHTML('beforeend', '<div id="er"></div><div class="fi luego" style="--n:1"><button class="btn ' + C.c1 + '" id="un">Un móvil<small>' + C.uno + '</small></button><button class="btn ' + C.c2 + '" id="wi">Por wifi<small>' + C.varios + '</small></button></div>'
    + '<div class="fi luego" style="--n:2">' + (g ? '<button class="btn alt" id="rs">Reanudar</button>' : '') + '<button class="btn alt" id="rl">Reglas</button></div>'
    + (C.creditos ? '<button class="cre luego" style="--n:3" id="cd">' + C.creditos[0] + '</button>' : ''));
  $('app').insertAdjacentHTML('afterend', '<div class="hoja" id="hoja"><div class="p" role="dialog" aria-label="Por wifi"><h2>Por wifi</h2><p class="q">Todos en la misma wifi. Quien no tenga la app entra desde el navegador.</p><div id="er2"></div>'
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" placeholder="Como te conocen en la mesa"><button class="btn ' + C.c2 + '" id="cr">Crear una partida</button>'
    + '<h3>Unirse a una partida</h3><div id="fo" aria-live="polite"></div>'
    + '<form id="mf" class="row"><input class="field" id="ip" inputmode="decimal" autocomplete="off" aria-label="Dirección del móvil que creó la partida" placeholder="o escribe su dirección" style="flex:1;min-width:0"><button class="btn alt">Ir</button></form>'
    + '<button class="btn alt" id="vo">Volver</button></div></div>');
})();

/* tamaño del escenario */
function mide() {
  var e = $('esc'), w = e.clientWidth, h = e.clientHeight, u = Math.max(.3, Math.min(w / 390, h / (C.alto || 430))), s = $('st').style;
  s.setProperty('--u', u); s.setProperty('--H', h / u + 'px'); s.setProperty('--W', w / u + 'px');
  if (document.body.classList.contains('abre')) { var l = $('lg'), y = l.offsetTop + l.offsetHeight / 2; s.setProperty('--dy', innerHeight / 2 / u - y + 'px'); s.setProperty('--cy', innerHeight / 2 / u + 'px') }
}
mide(); addEventListener('resize', mide);

/* menú y hoja */
function hoja(v) { $('hoja').classList.toggle('v', v); if (!v) { document.activeElement && document.activeElement.blur(); err('') } }
function pon(i, t) { $(i).innerHTML = t ? '<div class="err" role="alert">' + esc(t) + '</div>' : ''; if (t) $(i).scrollIntoView() }
function err(t) { var h = $('hoja').classList.contains('v'); pon('er', h ? '' : t); pon('er2', h ? t : ''); mide() }
function name() { var n = $('nm').value.trim(); if (!n) { err('Escribe tu nombre.'); $('nm').focus(); return null } try { localStorage.setItem('n', n) } catch (e) { } err(''); return n }
function found(l) {
  $('fo').innerHTML = l.length ? l.map(function (g) { return '<button class="found" data-u="' + esc(g.url) + '"><span><b>Partida de ' + esc(g.host || 'alguien') + '</b><span>' + (g.open ? g.players + (g.players === 1 ? ' persona' : ' personas') : 'ya ha empezado') + '</span></span><b>' + (g.open || !C.vuelve ? 'Entrar' : 'Volver') + '</b></button>' }).join('') : '<p class="small">Buscando partidas en esta wifi…</p>';
}
function texto(h) { $('ov').innerHTML = '<div class="ovl"><div class="in"><div class="rules">' + h + '</div><div class="acts"><button class="btn" id="cl">Cerrar</button></div></div></div>'; $('cl').onclick = function () { $('ov').innerHTML = '' } }
try { $('nm').value = localStorage.getItem('n') || '' } catch (e) { }
found([]); window.found = found;
$('un').onclick = function () { err(''); if (A) A.unMovil() };
$('wi').onclick = function () { err(''); hoja(true) };
$('vo').onclick = function () { hoja(false) };
$('hoja').onclick = function (e) { if (e.target === this) hoja(false) };
$('cr').onclick = function () { var n = name(); if (n && A) A.crear(n) };
if ($('rs')) $('rs').onclick = function () { err(''); A.reanudar() };
$('rl').onclick = function () { texto(RULES) };
if ($('cd')) $('cd').onclick = function () { texto(C.creditos[1]) };
$('fo').onclick = function (e) { var b = e.target.closest('[data-u]'); if (b) { var n = name(); if (n && A) A.unir(b.dataset.u, n) } };
$('mf').onsubmit = function (e) {
  e.preventDefault(); var v = $('ip').value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/,/g, '.');
  if (!/^[0-9.]{7,15}(:\d{2,5})?$/.test(v)) return err('Escribe la dirección que aparece en ' + C.quien + ', por ejemplo 192.168.1.20:' + C.puerto + '.');
  if (v.indexOf(':') < 0) v += ':' + C.puerto; var n = name(); if (n && A) A.unir('http://' + v, n);
};
window.atras = function () { if ($('ov').innerHTML) $('ov').innerHTML = ''; else if ($('hoja').classList.contains('v')) hoja(false); else if (A) A.cerrar() };

/* La app abre home.html#abre la primera vez; al volver de una partida no se repite. Un # con otro texto es un aviso de error. */
function aviso() { var h = location.hash.slice(1); if (h && h !== 'abre') { hoja(true); err(decodeURIComponent(h)) } }
aviso(); addEventListener('hashchange', aviso);
(function () {
  var b = document.body, c = b.classList, r; if (!c.contains('abre')) return;
  function fin() { clearTimeout(r); c.remove('abre', 'espera'); document.removeEventListener('pointerdown', salta) }
  /* el toque que salta la aparición no debe pulsar además el botón que haya debajo */
  function salta() { fin(); function no(e) { e.stopPropagation(); e.preventDefault() } document.addEventListener('click', no, true); setTimeout(function () { document.removeEventListener('click', no, true) }, 450) }
  function ya() { if (!c.contains('espera')) return; mide(); c.remove('espera'); r = setTimeout(fin, C.t || 1700) }
  c.add('espera'); document.addEventListener('pointerdown', salta);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(ya) }); setTimeout(ya, 700);
})();
if (A) A.buscar();
