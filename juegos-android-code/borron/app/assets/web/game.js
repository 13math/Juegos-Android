'use strict';
var S = null, tok = null, busy = false, net = true, joinErr = '', hostKey = '', isLocal = false;
var peek = false, selI = -1, num = 1, clueText = '', secsAt = 0, popI = -1, holdOver = false;
var TEAM = ['Naranja', 'Violeta'], INK = ['#FF6B1A', '#5636E0', '', '#17181C'];
var $ = function (i) { return document.getElementById(i); };
var cache = {};
var A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?', id: id, team: -1 }; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t, cls) { $('toast').innerHTML = '<div class="toast ' + (cls || '') + '">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 2600); }
function numT(n) { return n < 0 ? '∞' : String(n); }
var TK = 'bo_tok@' + location.host;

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
  if (S && /^(clue|mark|open|pass)$/.test(o.a)) o.turn = S.turn;
  req('act', o).then(function () { busy = false; if (then) then(); }, function (e) { busy = false; toast(e.code ? e.message : 'No hay conexión con el anfitrión.'); });
}
var loopId = 0;
function poll(id) {
  if (!tok || id !== loopId) return;
  req('poll?v=' + (S ? S.v : 0) + (peek ? '&peek=1' : ''), null, 22000).then(function (s) {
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
document.addEventListener('visibilitychange', function () { if (document.hidden) { if (peek) look(false); } else if (tok) { if (S) S.v = 0; listen(); } });

function join(name, key) {
  if (busy) return;
  busy = true;
  req('join', { name: name, key: key || '' }).then(function (r) {
    busy = false; tok = r.token; store(TK, tok); store('n', name); joinErr = ''; listen();
  }, function (e) { busy = false; joinErr = e.code ? e.message : 'No hay conexión con el anfitrión.'; draw(); });
}

/* ---------- estado ---------- */
/** Con un solo móvil: destapa o tapa los colores. Al tapar se redibuja antes de pedir nada al servidor. */
function look(on) {
  peek = on;
  if (S) {
    S.v = 0;
    if (!on && S.board) { S.secret = false; S.board.forEach(function (c) { if (!c.open) delete c.k; }); S.peek = false; }
  }
  draw(); listen();
}
function update(s) {
  var old = S;
  S = s;
  secsAt = Date.now() + (s.secs || 0) * 1000;
  popI = -1;
  if (!old || old.turn !== s.turn || old.phase !== s.phase) { selI = -1; if (s.phase === 'clue' && (!old || old.phase !== 'clue')) { num = 1; clueText = ''; } }
  if (s.board && selI >= 0 && s.board[selI].open) selI = -1;
  if (old && old.board && s.board && old.game === s.game && s.last >= 0 && !old.board[s.last].open) opened(old, s);
  draw();
}
function opened(old, s) {
  var i = s.last, c = s.board[i], t = old.team;
  popI = i;
  if (s.phase === 'over') {
    $('toast').innerHTML = '';
    if (c.k === 3) flood(i); else party(s.winner);
    return;
  }
  if (c.k === t) toast(s.team === t && s.phase === 'guess' ? '¡Acierto! ' + c.w + ' es de ' + TEAM[t] + '.' : '¡Acierto! No quedan más intentos.', 't' + t);
  else if (c.k === 2) toast(c.w + ' estaba en blanco. Turno de ' + TEAM[s.team] + '.');
  else toast(c.w + ' era de ' + TEAM[c.k] + '. Turno de ' + TEAM[s.team] + '.', 't' + c.k);
}
var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Mancha suelta en la capa de tinta: centro (x, y), tamaño, color, retraso en ms y animación. */
function splat(x, y, d, color, ms, cls) {
  return blob(Math.floor(Math.random() * 9999), color, cls).replace('<svg', '<svg style="left:' + (x - d / 2).toFixed(0) + 'px;top:' + (y - d / 2).toFixed(0) + 'px;width:' + d.toFixed(0) + 'px;height:' + d.toFixed(0) + 'px;animation-delay:' + ms.toFixed(0) + 'ms"');
}
/** El borrón: salpica, la tinta sale de la palabra, lo cubre todo y luego escurre hasta descubrir el final. */
function flood(i) {
  var e = document.querySelector('[data-i="' + i + '"]');
  if (!e || calm) return;
  var r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight, x = r.left + r.width / 2, y = r.top + r.height / 2, h = '', n;
  for (n = 0; n < 12; n++) { var a = n / 12 * 6.283 + Math.random() * .4, q = 90 + Math.random() * Math.max(W, H) * .5; h += splat(x + Math.cos(a) * q, y + Math.sin(a) * q, 26 + Math.random() * 70, INK[3], 150 + q * 1.1, 'drop'); }
  var d = 'M0 60', k = 7;
  for (n = 0; n < k; n++) { var w = 100 / k, x0 = n * w, dp = 8 + Math.random() * 46; d += 'C' + (x0 + w * .3) + ' 60 ' + (x0 + w * .25) + ' ' + (60 - dp) + ' ' + (x0 + w * .5) + ' ' + (60 - dp) + 'S' + (x0 + w * .7) + ' 60 ' + (x0 + w) + ' 60'; }
  $('ink').innerHTML = h + splat(x, y, 60, INK[3], 0, 'flood')
    + '<div class="sheet"><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path fill="' + INK[3] + '" d="' + d + 'V61H0Z"/></svg><div><b>¡Borrón!</b><span>' + esc(S.board[i].w) + '</span></div></div>';
  holdOver = true;
  setTimeout(function () { holdOver = false; draw(); }, 1700);
  setTimeout(function () { $('ink').innerHTML = ''; }, 3700);
}
/** Victoria: llueven manchas del color del equipo y se secan. */
function party(t) {
  if (calm) return;
  var h = '', W = innerWidth, H = innerHeight;
  for (var n = 0; n < 20; n++) h += splat((n % 4 + Math.random()) * W / 4, (Math.floor(n / 4) + Math.random()) * H / 5, 50 + Math.random() * 130, INK[t], Math.random() * 800, 'dry');
  $('ink').innerHTML = h;
  setTimeout(function () { $('ink').innerHTML = ''; }, 2600);
}

function amHost() { return S && S.me.host; }
function myTurn() { return S.phase === 'guess' && (isLocal || S.me.team === -1 || (S.me.team === S.team && !S.me.giver)); }
function givesNow() { return S.phase === 'clue' && (isLocal ? peek && S.peek : S.me.giver && S.me.team === S.team); }
function giverName(t) { for (var i = 0; i < S.players.length; i++) if (S.players[i].giver && S.players[i].team === t) return S.players[i].name; return ''; }
function picked() { return isLocal ? selI : S.marks[S.me.id] === undefined ? -1 : S.marks[S.me.id]; }

/* ---------- pantallas ---------- */
function draw() {
  put('nt', !net && tok ? '<div class="net">Sin conexión con el anfitrión. Reintentando…</div>' : '');
  if (!tok) { put('hd', ''); put('bd', joinView()); return; }
  if (!S) { put('hd', ''); put('bd', '<p class="pad small" style="margin-top:40px;text-align:center">Conectando…</p>'); return; }
  if (holdOver && S.phase === 'over') return;
  put('hd', header());
  if (put('bd', S.phase === 'lobby' ? lobby() : S.phase === 'over' ? over() : play())) { if ($('cw')) $('cw').value = clueText; }
  setNum(); clock();
}
function setNum() { var l = document.querySelectorAll('[data-act=num]'); for (var i = 0; i < l.length; i++) { var on = +l[i].dataset.n === num; l[i].className = on ? 'on' : ''; l[i].setAttribute('aria-pressed', on); } }
function clock() {
  var e = $('tm');
  if (!e || !S || !S.cfg.limit) return;
  var s = Math.round((secsAt - Date.now()) / 1000);
  e.textContent = s <= 0 ? '¡Tiempo!' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  e.className = s <= 10 ? 'late' : '';
}
setInterval(clock, 500);

function joinView() {
  return '<div class="enter"><div class="logo">' + blob(5, INK[0], 'l1') + blob(9, INK[1], 'l2') + '<h1>Borrón</h1></div>' + (joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '')
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" value="' + esc(store('n') || '') + '" placeholder="Como te conocen en la mesa">'
    + '<div style="margin-top:12px"><button class="btn" data-act="join">Entrar en la sala</button></div></div>';
}

function hostName() { for (var i = 0; i < S.players.length; i++) if (S.players[i].host) return S.players[i].name; return 'alguien'; }
function score(t) { return '<div class="sc t' + t + '" role="img" aria-label="A ' + TEAM[t] + ' le quedan ' + S.left[t] + '">' + blob(t ? 9 : 5, INK[t]) + '<i>' + S.left[t] + '</i></div>'; }

function header() {
  var t, s, tools;
  if (S.phase === 'lobby') {
    t = isLocal ? 'Un solo móvil' : 'Sala de ' + esc(hostName());
    s = isLocal ? 'Hagan dos equipos' : S.players.length + (S.players.length === 1 ? ' persona' : ' personas');
    tools = '<button class="chipb" data-act="rules">Reglas</button><button class="chipb" data-act="exit">Salir</button>';
  } else if (isLocal && peek) {
    t = 'Pistas de ' + TEAM[S.team]; s = 'Que nadie más mire';
    tools = '<button class="chipb dark" data-act="hide">Tapar</button>';
  } else {
    var over = S.phase === 'over';
    t = over ? 'Fin' : 'Turno de ' + TEAM[S.team];
    s = over ? 'Partida ' + S.game : S.cfg.limit ? '<span id="tm" style="display:inline"></span>' : isLocal ? 'Palabras que faltan' : S.me.team < 0 ? 'Móvil en la mesa' : (S.me.giver ? 'Das las pistas de ' : 'Vas con ') + TEAM[S.me.team];
    tools = (over ? '' : score(0) + score(1)) + '<button class="chipb" data-act="menu" aria-label="Menú">⋯</button>';
  }
  return '<div class="top"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><div class="tools">' + tools + '</div></div>';
}

/* ---------- sala ---------- */
var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#17181C"'); } return qrC[u]; }

function person(p) {
  var can = amHost() || p.id === S.me.id, sub = [];
  if (p.giver) sub.push('da las pistas');
  if (p.id === S.me.id) sub.push('tú');
  if (!p.online) sub.push('desconectado');
  return '<button class="pl' + (p.online ? '' : ' off') + '"' + (can ? ' data-act="person" data-id="' + p.id + '"' : ' tabindex="-1"') + '>' + esc(p.name) + (sub.length ? '<small>' + sub.join(' · ') + '</small>' : '') + '</button>';
}
function opts(list, cur, a) { return '<div class="seg">' + list.map(function (o) { return '<button data-act="' + a + '" data-n="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }

function lobby() {
  var h = '', host = amHost(), me = S.me;
  if (S.notice) h += '<div class="wait">' + esc(S.notice) + '</div>';
  if (!isLocal) {
    var u = (S.urls || [])[0];
    h += u ? '<div class="qr"><div class="code">' + qr(u) + '</div><div><span>Para entrar, escaneen el código con la cámara o abran Borrón y busquen la partida. También vale escribir:</span><b>' + esc(u.replace('http://', '')) + '</b></div></div>'
      : '<div class="wait">No encuentro la wifi. Conecten todos los móviles a la misma red (o activen el punto de acceso de este móvil).</div>';
    h += '<div class="teams">' + [0, 1].map(function (t) {
      var l = S.players.filter(function (p) { return p.team === t; });
      return '<div class="tm t' + t + '"><h3><span>' + TEAM[t] + '</span><span>' + l.length + '</span></h3>' + l.map(person).join('') + '</div>';
    }).join('') + '</div>';
    var tb = S.players.filter(function (p) { return p.team < 0; });
    if (tb.length) h += '<div class="mesa"><h3>Móvil en la mesa, para los dos equipos</h3>' + tb.map(person).join('') + '</div>';
    h += '<div class="pad" style="margin-top:10px"><div class="row">';
    h += me.team >= 0 ? '<button class="btn t' + (1 - me.team) + '" data-act="team" data-n="' + (1 - me.team) + '">Ir con ' + TEAM[1 - me.team] + '</button>' + (me.giver ? '' : '<button class="btn alt" data-act="giver">Dar las pistas</button>')
      : '<button class="btn t0" data-act="team" data-n="0">Naranja</button><button class="btn t1" data-act="team" data-n="1">Violeta</button>';
    h += '</div>' + (host && S.players.length > 2 ? '<button class="btn alt" style="margin-top:8px" data-act="shuffle">Hacer equipos al azar</button>' : '') + (me.team >= 0 ? '<button class="link" data-act="team" data-n="-1">Usar este móvil como tablero en la mesa</button>' : '') + '</div>';
  } else {
    h += '<div class="teams"><div class="tm t0" style="min-height:0"><h3 style="padding-bottom:0">Naranja</h3></div><div class="tm t1" style="min-height:0"><h3 style="padding-bottom:0">Violeta</h3></div></div>'
      + '<p class="pad" style="margin-top:12px">Elijan en cada equipo quién dará las pistas. El móvil se queda en la mesa y solo se lo pasan a esa persona cuando le toque.</p>';
  }
  if (host) {
    h += '<h2 class="sec pad">Ajustes</h2><div class="set"><b>Palabras en el tablero</b>' + opts([[25, '25'], [20, '20, más rápida']], S.cfg.size, 'size') + '</div>'
      + '<div class="set"><b>Reloj por turno (solo avisa)</b>' + opts([[0, 'Sin reloj'], [60, '1 min'], [120, '2 min'], [180, '3 min']], S.cfg.limit, 'limit') + '</div>';
  }
  h += '<h2 class="sec pad">Palabras propias</h2><div class="pad" style="padding-bottom:12px">';
  if (S.own.length) h += '<div class="own">' + S.own.map(function (o) { var can = host || o.by === me.id; return '<span class="' + (can ? '' : 'no') + '">' + esc(o.w) + (can ? '<button data-act="wdel" data-w="' + esc(o.w) + '" aria-label="Quitar ' + esc(o.w) + '">✕</button>' : '') + '</span>'; }).join('') + '</div>';
  h += '<p class="small" style="margin-bottom:8px">' + (S.own.length ? S.own.length + (S.own.length === 1 ? ' palabra propia.' : ' palabras propias.') + (S.cfg.builtIn ? ' Salen hasta 8 en cada partida.' : '') : 'Pueden añadir nombres, sitios o bromas del grupo (opcional).') + '</p>'
    + (host && S.own.length ? '<button class="chk' + (S.cfg.builtIn ? '' : ' on') + '" data-act="builtin" role="checkbox" aria-checked="' + !S.cfg.builtIn + '"><i>' + (S.cfg.builtIn ? '' : '✓') + '</i>Jugar solo con las propias</button>' : '')
    + '<button class="btn alt" data-act="words">Añadir palabras</button></div>';
  if (host) h += '<div class="bar">' + (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Empezar la partida</button></div>';
  else h += '<div class="bar"><p style="margin:0">Esperando a que ' + esc(hostName()) + ' empiece la partida.</p></div>';
  return h;
}

/* ---------- tablero ---------- */
/** Tamaño de letra (en % del ancho de la casilla) con el que cabe una palabra. */
var fits = {};
function fit(w) {
  if (!fits[w]) {
    var e = document.createElement('span');
    e.className = 'ruler'; e.textContent = w;
    document.body.appendChild(e);
    fits[w] = 8800 / Math.max(1, e.getBoundingClientRect().width);
    document.body.removeChild(e);
  }
  return fits[w];
}
if (document.fonts && document.fonts.load) document.fonts.load('700 20px Bricolage').then(function () { fits = {}; draw(); });
function board(tap) {
  var mk = {}, me = picked();
  for (var id in S.marks || {}) (mk[S.marks[id]] = mk[S.marks[id]] || []).push(P(id).name);
  return '<div class="board' + (S.cfg.size === 20 ? ' s20' : '') + (S.secret ? ' key' : '') + '">' + S.board.map(function (c, i) {
    var k = c.k, cls = 'c', b = '';
    if (c.open) { cls += ' op o' + k; if (!S.secret && k !== 2) b = blob(i + 3 + S.game * 31, INK[k]); if (i === popI) cls += ' pop'; }
    else if (S.secret) cls += ' k' + k;
    if (tap && i === me) cls += ' sel';
    var f = Math.min(30, Math.min.apply(null, c.w.split(' ').map(fit)));
    var in_ = b + '<span class="w" style="--f:' + f.toFixed(1) + '">' + esc(c.w) + '</span>' + (mk[i] ? '<span class="mk">' + mk[i].map(function (n) { return '<i>' + esc(n.slice(0, mk[i].length > 1 ? 2 : 6)) + '</i>'; }).join('') + '</span>' : '');
    return tap && !c.open ? '<button class="' + cls + '" data-act="cell" data-i="' + i + '">' + in_ + '</button>' : '<div class="' + cls + '" data-i="' + i + '">' + in_ + '</div>';
  }).join('') + '</div>';
}

function play() {
  var h = '<div class="play">', t = S.team, tap = myTurn(), g = giverName(t), L = S.log[S.log.length - 1];
  if (S.phase === 'clue') {
    var mine = givesNow();
    if (!mine) h += '<div class="band t' + t + '"><div><small>' + (isLocal ? 'Pasen el móvil a quien da las pistas de' : esc(g) + ' está pensando una pista para') + '</small><b>' + TEAM[t] + '</b></div></div>';
    h += board(false);
    if (mine) h += '<div class="foot"><input class="field" id="cw" maxlength="24" autocomplete="off" autocapitalize="sentences" aria-label="Pista" placeholder="Tu pista, o dila en voz alta">'
      + '<div class="nums" role="group" aria-label="Número de palabras">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, -1].map(function (n) { return '<button data-act="num" data-n="' + n + '">' + numT(n) + '</button>'; }).join('') + '</div>'
      + '<button class="btn t' + t + '" data-act="clue">Dar la pista</button></div>';
    else if (isLocal) h += '<div class="foot"><button class="btn t' + t + '" data-act="look">Doy las pistas, ver los colores</button></div>';
    else h += '<div class="foot"><p>' + (S.me.giver ? 'Ve pensando la tuya mientras tanto.' : S.me.team === t ? 'Echen un vistazo a las palabras.' : 'Le toca al otro equipo.') + '</p></div>';
  } else {
    var lim = L.num > 0 ? L.num + 1 - S.guesses : 0;
    h += '<div class="band t' + t + '"><div><small>' + (lim ? (lim === 1 ? 'Queda 1 intento' : 'Quedan ' + lim + ' intentos') : 'Intentos sin límite') + '</small><b' + (L.clue ? '' : ' class="m"') + '>' + (L.clue ? esc(L.clue) : 'La pista se ha dicho en voz alta') + '</b></div><div class="n">' + numT(L.num) + '</div></div>';
    h += board(tap);
    if (tap) {
      var i = picked();
      h += '<div class="foot"><div class="row"><button class="btn" data-act="open"' + (i < 0 ? ' disabled' : '') + '>' + (i < 0 ? 'Toquen una palabra' : 'Destapar ' + esc(S.board[i].w)) + '</button>' + (S.guesses ? '<button class="btn alt" data-act="pass">Pasar</button>' : '') + '</div></div>';
    } else h += '<div class="foot"><p>' + (S.me.giver && S.me.team === t ? 'Tu equipo está pensando. Cara de póker.' : 'Está adivinando ' + TEAM[t] + '.') + '</p></div>';
  }
  return h + '</div>';
}

function logH() {
  return S.log.length ? S.log.map(function (l) {
    return '<div class="lg t' + l.team + '"><b>' + (l.clue ? esc(l.clue) : 'En voz alta') + ', ' + numT(l.num) + '</b><p>' + (l.open.length ? l.open.map(function (o) { return esc(o.w) + (o.k === l.team ? ' ✓' : o.k === 2 ? ' (en blanco)' : o.k === 3 ? ' (el borrón)' : ' (de ' + TEAM[o.k] + ')'); }).join(', ') : 'Nada destapado todavía') + '</p></div>';
  }).join('') : '<p>Todavía no hay ninguna pista.</p>';
}

function over() {
  var w = S.winner, lost = 1 - w, x = S.board[S.last];
  var h = '<div class="over"><div class="win t' + w + '"><h2>Gana ' + TEAM[w] + '</h2><p>' + (S.why === 'blot' ? TEAM[lost] + ' ha destapado el borrón: ' + esc(x ? x.w : '') + '.' : 'Todas sus palabras están destapadas. A ' + TEAM[lost] + ' le faltaban ' + S.left[lost] + '.') + '</p></div>';
  h += board(false).replace(' key"', ' fin"');
  h += '<div class="tot"><div>Naranja <b>' + S.wins[0] + '</b></div><div>Violeta <b>' + S.wins[1] + '</b></div></div><h2 class="sec" style="padding:0 8px">Las pistas</h2><div style="padding:0 8px">' + logH() + '</div></div>';
  h += '<div class="bar">' + (amHost() ? '<button class="btn" data-act="again">Otra partida</button><button class="btn alt" data-act="lobby">' + (isLocal ? 'Cambiar los ajustes' : 'Cambiar equipos o ajustes') + '</button>' : '<p style="margin:0">' + esc(hostName()) + ' puede empezar otra.</p>') + '</div>';
  return h;
}

/* ---------- menús ---------- */
function closeOv() { $('ov').innerHTML = ''; }
function overlay(title, body, close) {
  $('ov').innerHTML = '<div class="ovl"><div class="in">' + (title ? '<h2>' + title + '</h2>' : '') + body + '<div class="acts"><button class="btn alt" data-act="oclose">' + (close || 'Cerrar') + '</button></div></div></div>';
}
function showMenu() {
  var h = '<button class="btn" data-act="log">Pistas dadas</button><button class="btn" data-act="rules">Cómo se juega</button>';
  if (amHost()) {
    if (S.phase !== 'over') h += '<button class="btn alt" data-act="end">Dejar esta partida y volver a la sala</button>';
    var l = S.players.filter(function (p) { return p.id !== S.me.id; });
    if (l.length) h += '<h3 style="margin:24px 0 8px">Si alguien se ha ido</h3>' + l.map(function (p) { return '<button class="btn alt" data-act="kick" data-id="' + p.id + '">Quitar a ' + esc(p.name) + (p.online ? '' : ' (desconectado)') + '</button>'; }).join('');
  } else h += '<button class="btn alt" data-act="leave">Dejar la partida</button>';
  if (A) h += '<button class="btn alt" data-act="exit">Salir al inicio</button>';
  overlay('Menú', h);
}
function personMenu(id) {
  var p = P(id), h = '', self = id === S.me.id;
  [0, 1].forEach(function (t) { if (p.team !== t) h += '<button class="btn t' + t + '" data-act="hteam" data-id="' + id + '" data-n="' + t + '">Pasar a ' + TEAM[t] + '</button>'; });
  if (p.team >= 0 && !p.giver) h += '<button class="btn" data-act="hgiver" data-id="' + id + '">Que dé las pistas</button>';
  if (p.team >= 0) h += '<button class="btn alt" data-act="hteam" data-id="' + id + '" data-n="-1">Usar su móvil como tablero en la mesa</button>';
  if (!self) h += '<button class="btn alt" data-act="remove" data-id="' + id + '">Quitar de la sala</button>';
  overlay(esc(p.name), h);
}
function confirmBox(text, a, id) { overlay(text, '<button class="btn" data-act="' + a + '" data-id="' + (id || '') + '">Sí</button>', 'No'); }
function leaveQ() { return amHost() && !isLocal ? '¿Salir? La partida se cerrará para todos.' : '¿Salir de la partida?'; }

/* ---------- toques ---------- */
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  var k = b.dataset.act, id = b.dataset.id, n = +b.dataset.n, self = S && id === S.me.id;
  if (k === 'join') doJoin();
  else if (k === 'oclose') closeOv();
  else if (k === 'cell') { var i = +b.dataset.i; if (isLocal) { selI = selI === i ? -1 : i; popI = -1; draw(); } else act({ a: 'mark', i: i }); }
  else if (k === 'open') { if (picked() >= 0) act({ a: 'open', i: picked() }); }
  else if (k === 'pass') act({ a: 'pass' });
  else if (k === 'num') { num = n; setNum(); }
  else if (k === 'clue') act({ a: 'clue', word: $('cw').value.trim(), num: num }, function () { if (isLocal) look(false); });
  else if (k === 'look') look(true);
  else if (k === 'hide') look(false);
  else if (k === 'team') act({ a: 'team', team: n });
  else if (k === 'giver') act({ a: 'giver' });
  else if (k === 'person') personMenu(id);
  else if (k === 'hteam') { closeOv(); act(self ? { a: 'team', team: n } : { a: 'host.team', id: id, team: n }); }
  else if (k === 'hgiver') { closeOv(); act(self ? { a: 'giver' } : { a: 'host.giver', id: id }); }
  else if (k === 'remove') { closeOv(); act({ a: 'host.remove', id: id }); }
  else if (k === 'shuffle') act({ a: 'host.shuffle' });
  else if (k === 'start') act({ a: 'host.start' });
  else if (k === 'again') act({ a: 'host.again' });
  else if (k === 'lobby') act({ a: 'host.lobby' });
  else if (k === 'size') act({ a: 'host.config', size: n });
  else if (k === 'limit') act({ a: 'host.config', limit: n });
  else if (k === 'builtin') act({ a: 'host.config', builtIn: !S.cfg.builtIn });
  else if (k === 'words') { overlay('Añadir palabras', '<p style="margin-bottom:10px">Escribe una por línea o separadas por comas.</p><textarea class="field" id="wt" aria-label="Palabras" placeholder="Abuela, Teide, Karaoke"></textarea><button class="btn" style="margin-top:10px" data-act="wadd">Añadir</button>'); $('wt').focus(); }
  else if (k === 'wadd') { if ($('wt').value.trim()) act({ a: 'word.add', text: $('wt').value }, closeOv); }
  else if (k === 'wdel') act({ a: 'word.del', w: b.dataset.w });
  else if (k === 'menu') showMenu();
  else if (k === 'log') overlay('Pistas dadas', logH());
  else if (k === 'rules') overlay('', '<div class="rules">' + RULES + '</div>');
  else if (k === 'kick') confirmBox('¿Quitar a ' + esc(P(id).name) + ' de la partida?', 'remove', id);
  else if (k === 'end') confirmBox('¿Dejar esta partida? No contará para nadie.', 'end2');
  else if (k === 'end2') { closeOv(); act({ a: 'host.lobby' }); }
  else if (k === 'leave') confirmBox('¿Dejar la partida?', 'exit2');
  else if (k === 'exit') { if (S && S.phase !== 'lobby' && S.phase !== 'over') confirmBox(leaveQ(), 'exit2'); else exit(); }
  else if (k === 'exit2') exit();
});
function doJoin() { var n = ($('nm').value || '').trim(); if (!n) { joinErr = 'Escribe tu nombre.'; draw(); return; } join(n, ''); }
function exit() {
  closeOv();
  if (S && !amHost()) { act({ a: 'leave' }, function () { loopId++; if (ctl) ctl.abort(); tok = null; S = null; store(TK, null); joinErr = ''; cache = {}; if (A) A.salir(); else draw(); }); return; }
  if (A) A.salir(); else toast('Para cerrar la sala, cierra esta pestaña.');
}
document.addEventListener('input', function (e) { if (e.target.id === 'cw') clueText = e.target.value; });
document.addEventListener('keydown', function (e) { if (e.key === 'Enter') { if (e.target.id === 'nm') doJoin(); else if (e.target.id === 'cw') e.target.blur(); } });
window.atras = function () {
  if ($('ov').innerHTML) closeOv();
  else if (peek) look(false);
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
  else if (hostKey) join(q.n || store('n') || 'Anfitrión', hostKey);
  else if (store(TK)) { tok = store(TK); listen(); }
  else if (q.n) join(q.n, '');
  draw();
})();
