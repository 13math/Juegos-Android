'use strict';
var S = null, tok = null, busy = false, net = true, joinErr = '', hostKey = '', isLocal = false;
var peek = '', open = false, endAt = 0, out = {}, outRound = -1, by = '', holdOver = false, horned = false;
var $ = function (i) { return document.getElementById(i); };
var cache = {};
var A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?', id: id, flag: 0 }; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t, cls) { $('toast').innerHTML = '<div class="toast ' + (cls || '') + '">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 2600); }
var TK = 'po_tok@' + location.host;

/* ---------- red ---------- */
var ctl = null;
function req(path, body, ms) {
  var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 10000);
  var o = { method: body ? 'POST' : 'GET', headers: {}, cache: 'no-store' };
  if (tok) o.headers['X-Token'] = tok;
  if (body) o.body = JSON.stringify(body);
  if (c) o.signal = c.signal;
  if (!body) ctl = c;
  return fetch('/api/' + path, o).then(function (r) { return r.json().then(function (j) { clearTimeout(t); if (!r.ok) { var e = new Error(j.error || 'Error'); e.code = r.status; throw e; } return j; }); });
}
function act(o, then) {
  if (busy) return;
  busy = true;
  if (S && /^(seen|accuse|vote|guess|final)$/.test(o.a)) o.turn = S.turn;
  req('act', o).then(function () { busy = false; if (then) then(); }, function (e) { busy = false; toast(e.code ? e.message : 'No hay conexión con el móvil principal.'); });
}
var loopId = 0;
function poll(id) {
  if (!tok || id !== loopId) return;
  req('poll?v=' + (S ? S.v : 0) + (peek ? '&peek=' + peek.slice(1) : ''), null, 22000).then(function (s) {
    if (id !== loopId) return;
    net = true; update(s); poll(id);
  }, function (e) {
    if (id !== loopId) return;
    if (e.code === 403) { tok = null; S = null; store(TK, null); joinErr = e.message; cache = {}; closeOv(); draw(); return; }
    net = false; draw();
    setTimeout(function () { poll(id); }, 1200);
  });
}
function listen() { loopId++; if (ctl) ctl.abort(); poll(loopId); }
document.addEventListener('visibilitychange', function () { if (document.hidden) { if (peek) look(''); if (open) { open = false; draw(); } } else if (tok) { if (S) S.v = 0; listen(); } });

function join(name, key) {
  if (busy) return;
  busy = true;
  req('join', { name: name, key: key || '' }).then(function (r) {
    busy = false; tok = r.token; store(TK, tok); store('n', name); joinErr = ''; listen();
  }, function (e) { busy = false; joinErr = e.code ? e.message : 'No hay conexión con el móvil principal.'; draw(); });
}


/* ---------- estado ---------- */
/** Con un solo móvil: destapa el pasaje de alguien o lo tapa ('' = tapado). Al tapar se redibuja antes de pedir nada. */
function look(id) {
  peek = id;
  if (S) { S.v = 0; delete S.ticket; }
  draw(); listen();
}
function update(s) {
  var old = S;
  S = s;
  endAt = Date.now() + (s.ms || 0);
  if (outRound !== s.round) { outRound = s.round; out = {}; open = false; }
  if (s.phase !== 'play') open = s.phase === 'over' ? false : open;
  if (old && old.phase !== s.phase) {
    if (old.phase !== 'lobby' || s.phase !== 'play') closeOv();
    if (old.phase === 'vote' && s.phase === 'play') toast('No hay acuerdo. El reloj sigue.');
    if (s.phase === 'final') horn();
    if (s.phase === 'over') reveal();
    if ($('bd')) $('bd').scrollTop = 0;
  }
  draw();
}
var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Sirena de barco cuando se acaba el tiempo. */
var ac = null;
function sound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }
function horn() {
  if (navigator.vibrate) navigator.vibrate([500, 200, 900]);
  if (!ac) return;
  try {
    var t = ac.currentTime, f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 620; f.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(0, t);
    [[0, .5], [.7, 1.6]].forEach(function (x) { g.gain.setValueAtTime(0, t + x[0]); g.gain.linearRampToValueAtTime(.5, t + x[0] + .08); g.gain.setValueAtTime(.5, t + x[0] + x[1] - .15); g.gain.linearRampToValueAtTime(0, t + x[0] + x[1]); });
    [98, 123.5, 147].forEach(function (q) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(t); o.stop(t + 2.4); });
  } catch (e) { }
}
/** Final de la ronda: sube la marea, se abre la bodega y sale quién era. */
function reveal() {
  $('toast').innerHTML = '';
  if (calm) return;
  var p = P(S.spy);
  $('fx').innerHTML = '<div class="sea"><svg viewBox="0 0 120 10" preserveAspectRatio="none"><path fill="#0C2438" d="M0 10V6q5-6 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0V10z"/></svg><div><span>De polizón iba</span><i>' + bandera(p.flag) + '</i><b>' + esc(S.spyName) + '</b></div></div>';
  holdOver = true;
  setTimeout(function () { holdOver = false; draw(); }, 900);
  setTimeout(function () { $('fx').innerHTML = ''; }, 3900);
}

function amHost() { return S && S.me.host; }
function ins() { return S.players.filter(function (p) { return p.in; }); }
function hostName() { for (var i = 0; i < S.players.length; i++) if (S.players[i].host) return S.players[i].name; return 'alguien'; }

/* ---------- pantallas ---------- */
function draw() {
  put('nt', !net && tok ? '<div class="net">Sin conexión con el móvil principal. Reintentando…</div>' : '');
  if (!tok) { put('hd', ''); put('bd', joinView()); return; }
  if (!S) { put('hd', ''); put('bd', '<p class="pad" style="margin-top:40px;text-align:center">Conectando…</p>'); return; }
  if (holdOver && S.phase === 'over') return;
  put('hd', header());
  put('bd', S.phase === 'lobby' ? lobby() : !S.me.in ? waiting() : S.phase === 'deal' ? deal() : S.phase === 'play' ? play() : S.phase === 'vote' ? vote() : S.phase === 'final' ? final_() : over());
  clock();
}
function clock() {
  var e = $('tm');
  if (!e || !S) return;
  var s = Math.max(0, Math.ceil((S.phase === 'play' ? endAt - Date.now() : S.ms) / 1000));
  e.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  e.className = S.phase !== 'play' ? 'stop' : s <= 30 ? 'late' : '';
}
setInterval(clock, 250);

function joinView() {
  return '<div class="enter"><div class="logo">' + EMPAVESADO + '<h1>Polizón</h1></div>' + (joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '')
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" value="' + esc(store('n') || '') + '" placeholder="Como te conocen en la mesa">'
    + '<div style="margin-top:12px"><button class="btn" data-act="join">Subir al barco</button></div></div>';
}
function header() {
  var t, s = '', tools = '<button class="chipb" data-act="menu" aria-label="Menú">⋯</button>';
  if (S.phase === 'lobby') {
    t = isLocal ? 'Un solo móvil' : 'Barco de ' + esc(hostName());
    s = S.players.length + (S.players.length === 1 ? ' persona a bordo' : ' personas a bordo');
    tools = '<button class="chipb" data-act="rules">Reglas</button><button class="chipb" data-act="exit">Salir</button>';
  } else if (S.phase === 'over') { t = 'Ronda ' + S.round; s = 'Terminada'; }
  else if (S.phase === 'deal') { t = 'Ronda ' + S.round; s = 'Pasaje ' + S.dealN + ' de ' + S.players.length; }
  else return '<div class="top"><div class="t"><i id="tm"></i></div><div class="tools">' + tools + '</div></div>';
  return '<div class="top"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><div class="tools">' + tools + '</div></div>';
}

/* ---------- pasaje ---------- */
/** Los papeles hablan de tú («Vendes pipas»); al hablar de otra persona, en tercera («Vende pipas»). */
function ella(r) { return r.replace(/^Te /, 'Se ').replace(/^((?:Se )?[A-Za-zñíá]+[aeá])s (?=[a-zñ])/, '$1 '); }
function ticket(art, small, name, role, cls) {
  return '<div class="tk ' + (cls || '') + '"><div class="im">' + ARTE(art) + '</div><div class="tx"><small>' + small + '</small><b' + (name.length > 13 ? ' class="l"' : '') + '>' + esc(name) + '</b>' + (role ? '<span>' + role + '</span>' : '') + '</div></div>';
}
function myTicket() {
  var t = S.ticket;
  return t.spy ? ticket('polizon', 'Viajas de', 'Polizón', t.clue ? 'Pista: <em>' + esc(t.clue) + '</em>' : t.clue === '' ? 'Esta vez no hay pista' : 'Averigua dónde estamos') : ticket(t.art, 'Estamos en', t.place, t.role ? '<em>' + esc(t.role) + '</em>' : '');
}
var BACK = '<div class="tk back"><div class="im">' + bandera(0) + '</div><div class="tx"><b class="l">Tu pasaje</b><span>Toca para verlo sin que miren</span></div></div>';

/* ---------- sala ---------- */
var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#0C2438"'); } return qrC[u]; }


function opts(list, cur, a) { return '<div class="seg">' + list.map(function (o) { return '<button data-act="' + a + '" data-n="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
function chk(on, a, t) { return '<button class="chk' + (on ? ' on' : '') + '" data-act="' + a + '" role="checkbox" aria-checked="' + on + '"><i>' + (on ? '✓' : '') + '</i>' + t + '</button>'; }
function lobby() {
  var h = '', host = amHost(), pts = S.players.some(function (p) { return p.points; });
  if (S.notice) h += '<div class="wait">' + esc(S.notice) + '</div>';
  if (!isLocal) {
    var u = (S.urls || [])[0];
    h += u ? '<div class="qr"><div class="code">' + qr(u) + '</div><div><span>Para subir, escaneen el código con la cámara o abran Polizón y busquen la partida. También vale escribir:</span><b>' + esc(u.replace('http://', '')) + '</b></div></div>'
      : '<div class="wait">No encuentro la wifi. Conecten cada móvil a la misma red (o activen el punto de acceso de este móvil).</div>';
  }
  h += '<div class="crew">' + S.players.map(function (p) {
    var can = isLocal || (host && p.id !== S.me.id);
    return '<div class="pl' + (p.online || isLocal ? '' : ' off') + '">' + bandera(p.flag) + '<b>' + esc(p.name) + (p.id === S.me.id ? '<small>tú</small>' : !p.online && !isLocal ? '<small>sin conexión</small>' : '') + '</b>' + (pts ? '<i>' + p.points + '</i>' : '') + (can ? '<button data-act="' + (isLocal ? 'ndel' : 'kick') + '" data-id="' + p.id + '" aria-label="Quitar a ' + esc(p.name) + '">✕</button>' : '') + '</div>';
  }).join('') + '</div>';
  if (isLocal) {
    var old = store('po_names');
    h += '<div class="pad">' + (S.players.length < 10 ? '<div class="row"><input class="field" id="nn" maxlength="14" autocomplete="off" aria-label="Nombre" placeholder="Nombre de quien juega"><button class="btn b2" data-act="nadd" style="width:auto">Añadir</button></div>' : '')
      + (!S.players.length && old ? '<button class="link" data-act="nold">Repetir nombres: ' + esc(old.split(',').join(', ')) + '</button>' : '') + '</div>';
  }
  if (host) {
    h += '<h2 class="sec pad">Ajustes</h2><div class="set"><b>Duración de la ronda</b>' + opts([[5, '5 min'], [6, '6 min'], [8, '8 min'], [10, '10 min']], S.cfg.mins, 'mins') + '</div>'
      + '<div class="set"><b>Escalas posibles</b>' + opts([[12, '12, fácil'], [20, '20'], [30, '30, difícil']], S.cfg.size, 'size') + '</div>'
      + '<div class="pad">' + chk(S.cfg.roles, 'roles', 'Repartir papeles') + chk(S.cfg.clues, 'clues', 'Dar una pista breve al polizón') + '</div>';
  }
  h += '<h2 class="sec pad">Escalas propias</h2><div class="pad" style="padding-bottom:12px">';
  if (S.own.length) h += '<div class="own">' + S.own.map(function (o) { var can = host || o.by === S.me.id; return '<span class="' + (can ? '' : 'no') + '">' + esc(o.w) + (can ? '<button data-act="wdel" data-w="' + esc(o.w) + '" aria-label="Quitar ' + esc(o.w) + '">✕</button>' : '') + '</span>'; }).join('') + '</div>';
  else h += '<p style="margin-bottom:8px">Pueden añadir sitios del grupo, como el bar de siempre (opcional).</p>';
  h += (host && S.own.length ? chk(!S.cfg.builtIn, 'builtin', 'Jugar solo con las propias') : '') + '<button class="btn alt" data-act="words">Añadir escalas</button></div>';
  if (host) h += '<div class="bar">' + (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Repartir los pasajes</button></div>';
  else h += '<div class="bar"><p style="margin:0">Esperando a que ' + esc(hostName()) + ' reparta los pasajes.</p></div>';
  return h;
}

/* ---------- ronda ---------- */
function waiting() { return '<div class="big"><h2>Hay una ronda en marcha</h2><p>Subirás al barco en la siguiente.</p></div>'; }
function deal() {
  var p = P(S.deal);
  if (peek === p.id) return '<div class="play">' + (S.ticket ? myTicket() : '<div class="tk back"></div>') + '<p class="say">' + (!S.ticket ? '' : S.ticket.spy ? 'Disimula. Escucha las respuestas y busca la escala en la lista que saldrá luego.' : 'Memorízalo. Alguien del grupo no sabe dónde están.') + '</p><div class="bar"><button class="btn" data-act="seen">' + (S.dealN < S.players.length ? 'Tapar y pasar el móvil' : 'Tapar y empezar') + '</button></div></div>';
  return '<div class="play"><div class="big"><p>Pasen el móvil a</p>' + bandera(p.flag) + '<h2>' + esc(p.name) + '</h2></div><div class="bar"><button class="btn b2" data-act="look" data-id="' + p.id + '">Ver mi pasaje</button></div></div>';
}
function places(pick) {
  return '<div class="places">' + S.list.map(function (n) { return '<button data-act="' + (pick ? 'gpick' : 'strike') + '" data-w="' + esc(n) + '" class="' + (out[n] ? 'x' : '') + '"' + (pick ? '' : ' aria-pressed="' + !!out[n] + '"') + '>' + esc(n) + '</button>'; }).join('') + '</div>';
}
function play() {
  var f = P(S.first), h = '<div class="play">';
  if (!isLocal) h += '<button class="tkb" data-act="flip" aria-label="' + (open ? 'Tapar' : 'Ver') + ' tu pasaje">' + (open && S.ticket ? myTicket() : BACK) + '</button>';
  h += '<p class="first">' + bandera(f.flag) + '<span>Empieza preguntando <b>' + (f.id === S.me.id ? 'tú' : esc(f.name)) + '</b></span></p><h2 class="esc">¿Dónde estamos?</h2>' + places();
  return h + '<div class="bar row"><button class="btn b2" data-act="guess">Voy de polizón</button><button class="btn" data-act="accuse"' + (S.me.accused || (isLocal && !ins().some(function (p) { return !p.accused; })) ? ' disabled' : '') + '>' + (S.me.accused ? 'Ya has señalado' : 'Señalar') + '</button></div></div>';
}
function duo(a, b) { return '<div class="duo"><div>' + bandera(a.flag) + '<b>' + esc(a.name) + '</b></div><span>señala a</span><div>' + bandera(b.flag) + '<b>' + esc(b.name) + '</b></div></div>'; }
function vote() {
  var a = P(S.accuser), b = P(S.suspect), h = '<div class="play">' + duo(a, b), me = P(S.me.id);
  if (isLocal) return h + '<p class="say">' + esc(b.name) + ' se defiende y vota el resto. ¿Hay acuerdo en que es quien va de polizón?</p><div class="bar"><button class="btn" data-act="yes">Sí, hay acuerdo</button><button class="btn b2" data-act="no">No hay acuerdo</button></div></div>';
  h += '<div class="chips">' + ins().filter(function (p) { return p.id !== b.id; }).map(function (p) { return '<span class="' + (p.voted ? 'ok' : '') + '">' + esc(p.name) + (p.voted ? ' ✓' : '') + '</span>'; }).join('') + '</div>';
  if (S.me.id === b.id) h += '<p class="say">Te señalan a ti. Convence a alguien de que tienes pasaje.</p>';
  else if (me.voted) h += '<p class="say">Esperando al resto. Hace falta que todo el mundo esté de acuerdo.</p>';
  else h += '<p class="say">Si todo el mundo está de acuerdo, se descubre su pasaje y se acaba la ronda.</p><div class="bar"><button class="btn" data-act="yes">Sí, va de polizón</button><button class="btn b2" data-act="no">No, sigamos</button></div>';
  return h + '</div>';
}
function who(l, a, cur) { return '<div class="who">' + l.map(function (p) { return '<button data-act="' + a + '" data-id="' + p.id + '" class="' + (cur === p.id ? 'on' : '') + '">' + bandera(p.flag) + '<b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>'; }
function final_() {
  var h = '<div class="play"><h2 class="time">Se acabó el tiempo</h2><p class="say" style="margin-top:0">' + (isLocal ? 'A la de tres, señalen a la vez. ¿A quién ha señalado más gente?' : 'Señala a quien crees que va de polizón. Puedes cambiar hasta que acabe la votación.') + '</p>';
  h += who(ins().filter(function (p) { return p.id !== S.me.id; }), 'final', S.mine);
  if (isLocal) h += '<div class="bar"><button class="btn b2" data-act="tie">Hay empate</button></div>';
  else { var n = ins().filter(function (p) { return !p.voted; }); h += '<p class="say">' + (n.length ? 'Falta' + (n.length > 1 ? 'n' : '') + ': ' + n.map(function (p) { return esc(p.name); }).join(', ') : '') + '</p>'; }
  return h + '</div>';
}
function over() {
  var sus = S.suspect && P(S.suspect).name, spy = P(S.spy), T = {
    caught: ['¡Fin del viaje!', 'Señalaron a ' + esc(S.spyName) + ' y acertaron.'], wrong: ['¡Fin del viaje!', esc(S.spyName) + ' dijo «' + esc(S.guess) + '» y no era.'],
    guessed: ['¡Lo adivinó!', esc(S.spyName) + ' averiguó la escala.'], innocent: ['¡Se escapó!', 'Señalaron a ' + esc(sus || '') + ', que tenía su pasaje en regla.'], escaped: ['¡Se escapó!', 'No hubo acuerdo y ' + esc(S.spyName) + ' sigue a bordo.']
  }[S.why];
  var l = S.players.slice().sort(function (a, b) { return b.points - a.points; });
  var h = '<div class="play over"><div class="res ' + (S.crew ? 'c' : 's') + '"><h2>' + T[0] + '</h2><p>' + T[1] + (S.clue ? ' Su pista era «' + esc(S.clue) + '».' : '') + '</p></div>' + ticket(S.art, 'Estaban en', S.place, 'Polizón: <em>' + esc(S.spyName) + '</em>')
    + '<div class="crew">' + l.map(function (p) {
      var v = p.vote && p.vote !== 'si' && p.vote !== 'no' ? 'señaló a ' + esc(P(p.vote).name) : '', sub = [p.spy ? 'Polizón' : esc(ella(p.role || '')), v].filter(Boolean).join(', ');
      return '<div class="pl' + (p.spy ? ' spy' : '') + '">' + bandera(p.flag) + '<b>' + esc(p.name) + (sub ? '<small>' + sub + '</small>' : '') + '</b>' + (p.gained ? '<u>+' + p.gained + '</u>' : '') + '<i>' + p.points + '</i></div>';
    }).join('') + '</div>';
  return h + '<div class="bar">' + (amHost() ? (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<div class="row"><button class="btn b2" data-act="lobby">Volver al puerto</button><button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Otra ronda</button></div>' : '<p style="margin:0">' + esc(hostName()) + ' puede empezar otra ronda.</p>') + '</div></div>';
}

/* ---------- menús ---------- */
function closeOv() { $('ov').innerHTML = ''; }
function overlay(title, body, close) {
  $('ov').innerHTML = '<div class="ovl"><div class="in">' + (title ? '<h2>' + title + '</h2>' : '') + body + '<div class="acts"><button class="btn alt" data-act="oclose">' + (close || 'Cerrar') + '</button></div></div></div>';
}
function showMenu() {
  var h = '<button class="btn b2" data-act="rules">Cómo se juega</button>', pl = S.phase !== 'over';
  if (isLocal && S.phase === 'play') h += '<button class="btn b2" data-act="again">Volver a ver un pasaje</button>';
  if (amHost()) {
    if (!isLocal && (S.phase === 'vote' || S.phase === 'final')) h += '<button class="btn b2" data-act="unlock">' + (S.phase === 'vote' ? 'Anular esta votación' : 'Cerrar la votación ya') + '</button>';
    if (pl) h += '<button class="btn b2" data-act="end">Dejar esta ronda</button>';
    else if (S.players.some(function (p) { return p.points; })) h += '<button class="btn b2" data-act="reset">Poner los puntos a cero</button>';
    if (!isLocal) h += '<h3 style="margin:24px 0 8px">Si alguien se ha ido</h3>' + S.players.filter(function (p) { return p.id !== S.me.id; }).map(function (p) { return '<button class="btn alt" data-act="kick" data-id="' + p.id + '">Quitar a ' + esc(p.name) + (p.online ? '' : ' (sin conexión)') + '</button>'; }).join('');
  } else h += '<button class="btn b2" data-act="leave">Dejar la partida</button>';
  if (A) h += '<button class="btn alt" data-act="exit">Salir al inicio</button>';
  overlay('Menú', h);
}
function confirmBox(text, a, d) { overlay(text, '<button class="btn" data-act="' + a + '" ' + (d || '') + '>Sí</button>', 'No'); }
function leaveQ() { return amHost() && !isLocal ? '¿Salir? La partida se cerrará para todo el mundo.' : '¿Salir de la partida?'; }

/* ---------- toques ---------- */
document.addEventListener('click', function (e) {
  sound();
  var b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  var k = b.dataset.act, id = b.dataset.id, n = +b.dataset.n, w = b.dataset.w;
  if (k === 'join') doJoin();
  else if (k === 'oclose') closeOv();
  else if (k === 'flip') { open = !open; draw(); }
  else if (k === 'strike') { out[w] = !out[w]; draw(); }
  else if (k === 'look') look(id);
  else if (k === 'seen') { if (!S.ticket) return; peek = ''; act({ a: 'seen' }, function () { look(''); }); }
  else if (k === 'guess') overlay(isLocal ? 'Solo si vas de polizón' : '¿Dónde estamos?', '<p style="margin-bottom:12px">Si vas de polizón, elige la escala. Solo tienes un intento y la ronda se acaba.</p>' + places(true), 'Volver');
  else if (k === 'gpick') { if (!isLocal && S.ticket && !S.ticket.spy) { closeOv(); toast('Tú tienes pasaje: no vas de polizón.'); } else confirmBox('¿Seguro que estamos en «' + esc(w) + '»?', 'guess2', 'data-w="' + esc(w) + '"'); }
  else if (k === 'guess2') { closeOv(); act({ a: 'guess', place: w }); }
  else if (k === 'accuse') { if (isLocal) overlay('¿Quién señala?', who(ins().filter(function (p) { return !p.accused; }), 'by'), 'Volver'); else overlay('¿A quién señalas?', '<p style="margin-bottom:12px">Se para el reloj y vota el resto. Solo puedes hacerlo una vez por ronda.</p>' + who(ins().filter(function (p) { return p.id !== S.me.id; }), 'acc'), 'Volver'); }
  else if (k === 'by') { by = id; overlay('¿A quién señala ' + esc(P(id).name) + '?', who(ins().filter(function (p) { return p.id !== id; }), 'acc'), 'Volver'); }
  else if (k === 'acc') { closeOv(); act({ a: 'accuse', id: id, by: by }); }
  else if (k === 'yes' || k === 'no') act({ a: 'vote', yes: k === 'yes' });
  else if (k === 'final') { if (isLocal) confirmBox('¿La mayoría señala a ' + esc(P(id).name) + '?', 'final2', 'data-id="' + id + '"'); else act({ a: 'final', id: id }); }
  else if (k === 'final2') { closeOv(); act({ a: 'final', id: id }); }
  else if (k === 'tie') act({ a: 'final' });
  else if (k === 'again') overlay('¿De quién es el pasaje?', who(ins(), 'again2'), 'Volver');
  else if (k === 'again2') { peek = id; closeOv(); req('poll?v=0&peek=' + id.slice(1)).then(function (s) { if (peek !== id || !s.ticket) return; var t = S.ticket; S.ticket = s.ticket; overlay(esc(P(id).name), myTicket(), 'Tapar'); if (t) S.ticket = t; else delete S.ticket; peek = ''; }, function () { peek = ''; }); }
  else if (k === 'start') { closeOv(); if (isLocal) store('po_names', S.players.map(function (p) { return p.name; }).join(',')); act({ a: 'host.start' }); }
  else if (k === 'lobby') act({ a: 'host.lobby' });
  else if (k === 'unlock') { closeOv(); act({ a: 'host.unlock' }); }
  else if (k === 'reset') { closeOv(); act({ a: 'host.reset' }); }
  else if (k === 'mins') act({ a: 'host.config', mins: n });
  else if (k === 'size') act({ a: 'host.config', size: n });
  else if (k === 'clues') act({ a: 'host.config', clues: !S.cfg.clues });
  else if (k === 'roles') act({ a: 'host.config', roles: !S.cfg.roles });
  else if (k === 'builtin') act({ a: 'host.config', builtIn: !S.cfg.builtIn });
  else if (k === 'nadd') addName();
  else if (k === 'nold') act({ a: 'name.add', text: store('po_names') });
  else if (k === 'ndel') act({ a: 'name.del', id: id });
  else if (k === 'words') { overlay('Añadir escalas', '<p style="margin-bottom:10px">Escribe una por línea o separadas por comas.</p><textarea class="field" id="wt" aria-label="Escalas" placeholder="La casa de Ana, El bar de Pepe"></textarea><button class="btn" style="margin-top:10px" data-act="wadd">Añadir</button>'); $('wt').focus(); }
  else if (k === 'wadd') { if ($('wt').value.trim()) act({ a: 'place.add', text: $('wt').value }, closeOv); }
  else if (k === 'wdel') act({ a: 'place.del', w: w });
  else if (k === 'menu') showMenu();
  else if (k === 'rules') overlay('', '<div class="rules">' + RULES + '</div>');
  else if (k === 'kick') confirmBox('¿Quitar a ' + esc(P(id).name) + ' de la partida?', 'kick2', 'data-id="' + id + '"');
  else if (k === 'kick2') { closeOv(); act({ a: 'host.remove', id: id }); }
  else if (k === 'end') confirmBox('¿Dejar esta ronda? Nadie gana puntos.', 'end2');
  else if (k === 'end2') { closeOv(); peek = ''; act({ a: 'host.lobby' }); }
  else if (k === 'leave') confirmBox('¿Dejar la partida?', 'exit2');
  else if (k === 'exit') { if (S && S.phase !== 'lobby' && S.phase !== 'over') confirmBox(leaveQ(), 'exit2'); else exit(); }
  else if (k === 'exit2') exit();
});
function addName() { var v = $('nn').value.trim(); if (!v) return $('nn').focus(); act({ a: 'name.add', text: v }, function () { if ($('nn')) { $('nn').value = ''; $('nn').focus(); } }); }
function doJoin() { var n = ($('nm').value || '').trim(); if (!n) { joinErr = 'Escribe tu nombre.'; draw(); return; } join(n, ''); }
function exit() {
  closeOv();
  if (S && !amHost()) { act({ a: 'leave' }, function () { loopId++; if (ctl) ctl.abort(); tok = null; S = null; store(TK, null); joinErr = ''; cache = {}; if (A) A.salir(); else draw(); }); return; }
  if (A) A.salir(); else toast('Para cerrar la sala, cierra esta pestaña.');
}
document.addEventListener('keydown', function (e) { if (e.key === 'Enter') { if (e.target.id === 'nm') doJoin(); else if (e.target.id === 'nn') addName(); } });
window.atras = function () {
  if ($('ov').innerHTML) closeOv();
  else if (peek) look('');
  else if (open) { open = false; draw(); }
  else if (S && S.phase !== 'lobby' && S.phase !== 'over') confirmBox(leaveQ(), 'exit2');
  else exit();
};

/* ---------- arranque ---------- */
(function () {
  var q = {};
  location.hash.slice(1).split('&').forEach(function (s) { var i = s.indexOf('='); if (i > 0) q[s.slice(0, i)] = decodeURIComponent(s.slice(i + 1)); });
  hostKey = q.k || '';
  isLocal = q.l === '1';
  history.replaceState(null, '', location.pathname);
  if (isLocal) { tok = hostKey; listen(); }
  else if (hostKey) join(q.n || store('n') || 'Capitanía', hostKey);
  else if (store(TK)) { tok = store(TK); listen(); }
  else if (q.n) join(q.n, '');
  draw();
})();
