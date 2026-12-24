'use strict';
var S = null, tok = null, busy = false, net = true, joinErr = '', hostKey = '', isLocal = false;
var seat = '', sel = [], zoom = null, lastTurn = -1, lastPhase = '', menu = '', uploading = 0;
var COLORS = ['#E8836B', '#F2C14E', '#7FC8A9', '#6FA8DC', '#B48EDB', '#E88BB4', '#A8D46F', '#F0A35E'];
var $ = function (i) { return document.getElementById(i); };
var cache = {};
var A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?', color: 0, id: id }; }
function nm(id) { return esc(P(id).name); }
function col(id) { return COLORS[P(id).color % COLORS.length]; }
function dot(id) { var p = P(id); return '<span class="dot" style="background:' + col(id) + '">' + esc(p.name.charAt(0).toUpperCase()) + '</span>'; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t) { $('toast').innerHTML = '<div class="toast">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 3200); }
function img(c) { return c >= 1000 ? 'photo/' + c + '.jpg' : 'cards/' + (c < 10 ? '0' : '') + c + '.webp'; }
var TK = 'en_tok@' + location.host;

/* ---------- red ---------- */
var ctl = null;
function req(path, body, ms, raw) {
  var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 10000);
  var o = { method: body ? 'POST' : 'GET', headers: {}, cache: 'no-store' };
  if (tok) o.headers['X-Token'] = tok;
  if (body) o.body = raw ? body : JSON.stringify(body);
  if (c) o.signal = c.signal;
  if (!body) ctl = c;
  return fetch('/api/' + path, o).then(function (r) { return r.json().then(function (j) { clearTimeout(t); if (!r.ok) { var e = new Error(j.error || 'Error'); e.code = r.status; throw e; } return j; }); });
}
function act(o, then) {
  if (busy) return;
  busy = true;
  if (S && isLocal && seat && o.a.indexOf('host.')) o.as = seat;
  if (S && o.a.indexOf('host.') && o.a !== 'leave' && o.a !== 'photo.del') o.turn = S.turn;
  req('act', o).then(function () { busy = false; if (then) then(); }, function (e) { busy = false; toast(e.code ? e.message : 'No hay conexión con el anfitrión.'); });
}
var loopId = 0;
function poll(id) {
  if (!tok || id !== loopId) return;
  req('poll?v=' + (S ? S.v : 0) + (seat ? '&as=' + seat.slice(1) : ''), null, 22000).then(function (s) {
    if (id !== loopId) return;
    net = true; update(s); poll(id);
  }, function (e) {
    if (id !== loopId) return;
    if (e.code === 403) { tok = null; S = null; store(TK, null); joinErr = e.message; cache = {}; draw(); return; }
    net = false; draw();
    setTimeout(function () { poll(id); }, 1200);
  });
}
function listen() { loopId++; if (ctl) ctl.abort(); poll(loopId); }
document.addEventListener('visibilitychange', function () { if (document.hidden) { if (seat) table(); } else if (tok) { if (S) S.v = 0; listen(); } });

function join(name, key) {
  if (busy) return;
  busy = true;
  req('join', { name: name, key: key || '' }).then(function (r) {
    busy = false; tok = r.token; store(TK, tok); store('n', name); joinErr = ''; listen();
  }, function (e) { busy = false; joinErr = e.code ? e.message : 'No hay conexión con el anfitrión.'; draw(); });
}

/* ---------- un solo móvil ---------- */
// A quién hay que pasarle el móvil porque le toca algo en secreto
function pass() {
  if (!S || !isLocal || seat) return null;
  var p = S.phase, l = [];
  if (p === 'clue') l = [P(S.st)];
  else if (p === 'play' || p === 'vote') l = S.players.filter(function (x) { return x.id !== S.st && !x.done; });
  return l.length ? l[0] : null;
}
function open1(id) { seat = id; sel = []; closeZoom(); S.v = 0; draw(); listen(); }
function table() { seat = ''; sel = []; closeZoom(); if (S) S.v = 0; draw(); listen(); }
function mine() { return !isLocal || (seat && S && S.me.id === seat); }

/* ---------- estado ---------- */
function update(s) {
  var old = S;
  S = s;
  if (!old || old.turn !== s.turn || old.phase !== s.phase) { sel = []; if (zoom && zoom.mode !== 'view') closeZoom(); }
  draw();
}

function amHost() { return S && S.me.host; }
function stName() { return S.st === S.me.id && mine() ? 'tú' : nm(S.st); }

/* ---------- pantallas ---------- */
function draw() {
  put('nt', !net && tok ? '<div class="net">Sin conexión con el anfitrión. Reintentando…</div>' : '');
  if (!tok) { put('hd', ''); put('bd', joinView()); return; }
  if (!S) { put('hd', ''); put('bd', '<p class="pad small" style="margin-top:40px;text-align:center">Conectando…</p>'); return; }
  var waitingSeat = isLocal && seat && S.me.id !== seat;
  $('cv').innerHTML = waitingSeat ? '<div class="cover"><p class="small">Un momento…</p></div>' : '';
  if (waitingSeat) return;
  put('hd', header());
  var b = S.phase === 'lobby' ? lobby() : isLocal && !seat ? tableView() : phaseView();
  put('bd', b);
}

function joinView() {
  var n = store('n') || '';
  return '<div class="enter"><div class="logo"><h1>Ensueño</h1><p>Entrar en la partida</p></div>' + (joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '')
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" value="' + esc(n) + '" placeholder="Como te conocen en la mesa">'
    + '<div style="margin-top:14px"><button class="btn" data-act="join">Entrar en la sala</button></div></div>';
}

function header() {
  var t, s = '', tools = '';
  if (S.phase === 'lobby') {
    t = isLocal ? 'Partida en un solo móvil' : 'Sala de ' + esc(hostName());
    s = S.players.length + (S.players.length === 1 ? ' jugador' : ' jugadores');
    tools = '<button class="chipb" data-act="rules">Reglas</button><button class="chipb" data-act="exit">Salir</button>';
  } else {
    if (isLocal && seat) { t = 'Móvil de ' + nm(seat); s = 'Que nadie más mire'; tools = '<button class="chipb gold" data-act="table">Tapar</button>'; }
    else {
      t = S.phase === 'over' ? 'Fin de la partida' : 'Ronda ' + S.round;
      s = S.phase === 'over' ? '' : 'Narra ' + stName() + ' · a ' + S.cfg.goal + ' puntos';
      tools = '<button class="chipb" data-act="scores">Marcador</button><button class="chipb" data-act="menu" aria-label="Menú">⋯</button>';
    }
  }
  return '<div class="top"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><div class="tools">' + tools + '</div></div>';
}
function hostName() { for (var i = 0; i < S.players.length; i++) if (S.players[i].host) return S.players[i].name; return 'alguien'; }

var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="white"/g, 'fill="#F6EBD6"').replace(/fill="black"/g, 'fill="#1D1A2B"'); } return qrC[u]; }

function lobby() {
  var h = '', host = amHost(), n = S.players.length;
  if (!isLocal) {
    var u = (S.urls || [])[0];
    h += u ? '<div class="qr"><div class="code">' + qr(u) + '</div><div><span>Para entrar, escaneen el código con la cámara o abran Ensueño y busquen la partida. También vale escribir:</span><b>' + esc(u.replace('http://', '')) + '</b></div></div>'
      : '<div class="wait">No encuentro la wifi. Conecten todos los móviles a la misma red (o activa el punto de acceso de este móvil).</div>';
  }
  h += '<h2 class="sec pad">Jugadores</h2><div class="plist">';
  S.players.forEach(function (p, i) {
    var me = p.id === S.me.id;
    h += '<div class="pl">' + dot(p.id) + '<span class="nm">' + esc(p.name) + (me && !isLocal ? '<small>tú</small>' : '') + (p.host ? '<small>anfitrión</small>' : '') + (!p.online ? '<small>desconectado</small>' : '') + '</span>'
      + (host && i > 0 ? '<button class="x" data-act="up" data-id="' + p.id + '" aria-label="Subir">↑</button>' : '')
      + (host && (isLocal || !me) ? '<button class="x" data-act="remove" data-id="' + p.id + '" aria-label="Quitar">✕</button>' : '') + '</div>';
  });
  h += '</div>';
  if (isLocal) h += '<form class="row pad" id="addf"><input class="field" id="an" maxlength="14" autocomplete="off" placeholder="Nombre del jugador" style="flex:1;min-width:0"><button class="btn" style="width:auto">Añadir</button></form>';
  if (n < 3) h += '<p class="hint" style="margin-top:8px">Hacen falta al menos 3 jugadores' + (isLocal ? '.' : '. Que entren los demás desde su móvil.') + '</p>';
  // fotos
  h += '<h2 class="sec pad">Sus fotos</h2>';
  if (S.photos.length) {
    h += '<div class="photos">' + S.photos.map(function (f) {
      var can = host || f.by === S.me.id;
      return '<div class="ph"><img src="photo/' + f.id + '.jpg" alt="" loading="lazy">' + (can ? '<button data-act="pdel" data-id="' + f.id + '" aria-label="Quitar foto">✕</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  h += '<p class="hint">' + (S.photos.length ? S.photos.length + (S.photos.length === 1 ? ' foto se mezclará' : ' fotos se mezclarán') + ' con las cartas.' : 'Pueden añadir fotos del móvil para usarlas como cartas extra (opcional).') + (uploading ? ' Subiendo ' + uploading + '…' : '') + '</p>'
    + '<div class="pad"><button class="btn soft" data-act="photo">Añadir fotos</button></div>';
  // ajustes
  if (host) {
    h += '<h2 class="sec pad">Ajustes</h2><div class="box"><div class="opt"><div class="l"><b>Puntos para ganar</b><span>Unos 30 minutos con 30 puntos</span></div></div><div class="seg" style="padding-bottom:12px">'
      + [15, 20, 30, 40].map(function (g) { return '<button data-act="goal" data-g="' + g + '" class="' + (S.cfg.goal === g ? 'on' : '') + '">' + g + '</button>'; }).join('') + '</div>'
      + (S.photos.length ? '<div class="opt"><div class="l"><b>Usar las cartas de Ensueño</b><span>Si lo quitas, se juega solo con sus fotos</span></div><button class="sw' + (S.cfg.builtIn ? ' on' : '') + '" data-act="builtin" aria-label="Usar las cartas de Ensueño"></button></div>' : '')
      + '</div>';
    h += '<div class="bar"><button class="btn" data-act="start"' + (n < 3 ? ' disabled' : '') + '>Empezar la partida</button></div>';
  } else h += '<div class="wait" style="margin-top:18px">Esperando a que ' + esc(hostName()) + ' empiece la partida.</div>';
  return h;
}

function clueBox() {
  if (S.phase === 'clue' || S.phase === 'lobby') return '';
  return '<div class="clue"><small>La pista de ' + nm(S.st) + '</small>' + (S.clue ? '<q>' + esc(S.clue) + '</q>' : '<q class="voice">La ha dicho en voz alta</q>') + '</div>';
}

function cardH(c, o) {
  o = o || {};
  var cls = 'card' + (o.mine ? ' mine' : '') + (o.sel ? ' sel' : '') + (o.st ? ' st' : '') + (o.pop ? ' pop' : '');
  return '<div><button class="' + cls + '" data-act="zoom" data-c="' + c + '" data-mode="' + (o.mode || 'view') + '" data-list="' + (o.list || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>'
    + '<img src="' + img(c) + '" alt="Carta" loading="lazy">' + (o.num ? '<span class="num">' + o.num + '</span>' : '') + (o.tag ? '<span class="tag">' + o.tag + '</span>' : '') + (o.sel ? '<span class="chk">✓</span>' : '') + '</button>' + (o.under || '') + '</div>';
}

function waitList(filter, text) {
  var l = S.players.filter(filter);
  if (!l.length) return '';
  return '<div class="wait">' + text + '<div class="ppl">' + l.map(function (p) { return '<span class="pp' + (p.online ? '' : ' off') + '">' + dot(p.id) + esc(p.name) + '</span>'; }).join('') + '</div></div>';
}

function handGrid(mode) {
  var h = S.me.hand, list = h.join(',');
  return '<div class="grid">' + h.map(function (c) { return cardH(c, { mode: mode, list: list, sel: sel.indexOf(c) >= 0 }); }).join('') + '</div>';
}

function phaseView() {
  var p = S.phase, me = S.me, isSt = S.st === me.id, h = '';
  if (p === 'clue') {
    if (isSt) h += '<p class="say"><b>Te toca narrar.</b> Elige una carta de tu mano y piensa una pista: una palabra, una frase, un sonido… Ni muy obvia ni muy rara.</p>' + handGrid('clue');
    else h += '<div class="wait">' + nm(S.st) + ' está eligiendo carta y pensando la pista.</div><h3 class="hint" style="margin-top:6px">Tu mano</h3>' + handGrid('view');
  } else if (p === 'play') {
    h += clueBox();
    if (!isSt && !me.played.length) {
      h += '<p class="say">' + (S.per === 2 ? 'Elige <b>dos cartas</b> de tu mano' : 'Elige la carta de tu mano') + ' que mejor encaje con la pista, para despistar a los demás.</p>' + handGrid(S.per === 2 ? 'pick' : 'play');
      if (S.per === 2) h += '<div class="bar"><button class="btn" data-act="play2"' + (sel.length === 2 ? '' : ' disabled') + '>' + (sel.length === 2 ? 'Poner estas dos cartas' : 'Elige ' + (2 - sel.length) + (sel.length ? ' carta más' : ' cartas')) + '</button></div>';
    } else {
      h += waitList(function (x) { return x.id !== S.st && !x.done; }, 'Esperando a que pongan su carta:');
      h += '<h3 class="hint">' + (isSt ? 'Tu carta' : me.played.length > 1 ? 'Tus cartas' : 'Tu carta') + '</h3><div class="grid">' + me.played.map(function (c) { return cardH(c, { list: me.played.join(',') }); }).join('') + '</div>';
      if (!isSt) h += '<h3 class="hint" style="margin-top:14px">Tu mano</h3>' + handGrid('view');
    }
  } else if (p === 'vote') {
    h += clueBox();
    var voted = me.vote >= 0, list = S.table.map(function (t) { return t.card; }).join(',');
    if (!isSt && !voted) h += '<p class="say">¿Cuál es la carta de <b>' + nm(S.st) + '</b>? Toca una para verla en grande y votarla. La tuya no se puede votar.</p>';
    else h += waitList(function (x) { return x.id !== S.st && !x.done; }, 'Esperando a que voten:');
    h += '<div class="grid">' + S.table.map(function (t, i) {
      var own = t.owner === me.id;
      return cardH(t.card, { num: i + 1, mine: own && !isSt, tag: own ? (isSt ? 'Tu carta' : 'Tuya') : voted && me.vote === t.card ? 'Tu voto' : '', sel: me.vote === t.card, mode: !isSt && !voted && !own ? 'vote' : 'view', list: list });
    }).join('') + '</div>';
  } else if (p === 'reveal') h += reveal();
  else if (p === 'over') h += over();
  return h;
}

function tableView() {
  var p = S.phase, h = '', w = pass();
  if (p === 'reveal') return reveal();
  if (p === 'over') return over();
  if (p !== 'clue') h += clueBox();
  if (p === 'vote') {
    h += '<p class="say">Miren bien las cartas de la mesa. Luego, uno a uno, voten en secreto.</p><div class="grid">' + S.table.map(function (t, i) { return cardH(t.card, { num: i + 1, list: S.table.map(function (x) { return x.card; }).join(',') }); }).join('') + '</div>';
  }
  if (w) {
    var why = p === 'clue' ? 'Te toca narrar: elige carta y pista sin que nadie la vea.' : p === 'play' ? 'Elige en secreto la carta que pondrás en la mesa.' : 'Vota en secreto la carta que crees que es la de ' + nm(S.st) + '.';
    h = '<div class="pass"><span class="small">Pásale el móvil a</span><div class="who" style="color:' + col(w.id) + '">' + esc(w.name) + '</div><p>' + why + '</p><button class="btn" data-act="seat" data-id="' + w.id + '">Soy ' + esc(w.name) + ', ver mis cartas</button></div>' + h;
    if (p !== 'clue') h += waitList(function (x) { return x.id !== S.st && !x.done && x.id !== w.id; }, 'Después les tocará a:');
  }
  return h;
}

function reveal() {
  var h = '', t = S.st, r = S.result, found = S.players.filter(function (p) { return p.id !== t && p.vote === S.stCard; });
  var head = r === 'all' ? 'Todos la han encontrado' : r === 'none' ? 'Nadie la ha encontrado' : found.length === 1 ? 'La ha encontrado ' + nm(found[0].id) : 'La han encontrado ' + found.length + ' jugadores';
  var expl = r === 'some' ? nm(t) + ' y quienes acertaron ganan 3 puntos.' : r === 'all' ? 'La pista era demasiado clara: ' + nm(t) + ' no suma y los demás ganan 2.' : 'La pista era demasiado rara: ' + nm(t) + ' no suma y los demás ganan 2.';
  h += clueBox() + '<div class="result"><h3>' + head + '</h3>' + expl + ' Cada voto a una carta falsa da 1 punto a quien la puso.</div>';
  h += '<div class="grid">' + S.table.map(function (x) {
    var vs = S.players.filter(function (p) { return p.vote === x.card; });
    var isT = x.card === S.stCard;
    var under = '<div class="under"><b style="color:' + col(x.owner) + '">' + nm(x.owner) + '</b>' + (isT ? 'narrador' : '') + '<div class="votes">' + vs.map(function (p) { return dot(p.id); }).join('') + '</div></div>';
    return cardH(x.card, { st: isT, under: under, list: S.table.map(function (y) { return y.card; }).join(',') });
  }).join('') + '</div>';
  h += '<h2 class="sec pad">Puntos</h2>' + scores(true);
  var can = isLocal || S.st === S.me.id || amHost();
  h += '<div class="bar">' + (can ? '<button class="btn" data-act="next">Siguiente ronda</button>' : '<div class="wait" style="margin:0">Esperando a que ' + nm(S.st) + ' pase de ronda.</div>') + '</div>';
  return h;
}

function scores(gains) {
  var l = S.players.slice().sort(function (a, b) { return b.score - a.score; }), g = S.cfg.goal;
  return '<div class="score">' + l.map(function (p) {
    return '<div class="sc">' + dot(p.id) + '<span class="nm">' + esc(p.name) + '</span><span class="pts">' + (gains && p.gain ? '<i>+' + p.gain + '</i>' : '') + p.score + '</span>'
      + '<div class="track"><span style="width:' + Math.min(100, p.score / g * 100) + '%;background:' + col(p.id) + '"></span></div></div>';
  }).join('') + '</div>';
}

function over() {
  var w = (S.winner || '').split(',').filter(Boolean), h = '<div class="over"><div class="crown">👑</div>';
  h += '<h2>' + (w.length > 1 ? 'Empate entre ' + w.map(nm).join(' y ') : w.length ? 'Gana ' + nm(w[0]) : 'Fin') + '</h2><p class="small">' + (w.length ? P(w[0]).score + ' puntos' : '') + '</p></div>';
  h += '<h2 class="sec pad">Clasificación</h2>' + scores(false);
  h += '<div class="bar">' + (amHost() ? '<button class="btn" data-act="again">Jugar otra vez</button>' : '<div class="wait" style="margin:0">Si quieren otra, el anfitrión puede empezarla.</div>') + '<button class="btn alt" data-act="exit">Salir</button></div>';
  return h;
}

/* ---------- carta en grande ---------- */
function openZoom(c, mode, list) {
  zoom = { c: +c, mode: mode, list: list ? list.split(',').map(Number) : [+c] };
  drawZoom();
}
function closeZoom() { zoom = null; $('ov').innerHTML = ''; }
function drawZoom() {
  if (!zoom) return;
  var z = zoom, a = '', i = z.list.indexOf(z.c);
  if (z.mode === 'clue') a = '<input class="field" id="cl" maxlength="80" autocomplete="off" placeholder="Escribe la pista (opcional)" value="' + esc(($('cl') || {}).value || '') + '"><p class="small" style="margin:6px 2px 12px">Si lo prefieren, deja esto en blanco y dila en voz alta.</p><button class="btn" data-act="doclue">Narrar con esta carta</button>';
  else if (z.mode === 'play') a = '<button class="btn" data-act="doplay">Poner esta carta</button>';
  else if (z.mode === 'pick') a = '<button class="btn" data-act="dopick">' + (sel.indexOf(z.c) >= 0 ? 'Quitar de la elección' : 'Elegir esta carta') + '</button>';
  else if (z.mode === 'vote') a = '<button class="btn" data-act="dovote">Votar esta carta</button>';
  var nav = z.list.length > 1 ? '<div class="row" style="margin-bottom:10px"><button class="btn soft" data-act="zprev"' + (i <= 0 ? ' disabled' : '') + '>‹ Anterior</button><button class="btn soft" data-act="znext"' + (i >= z.list.length - 1 ? ' disabled' : '') + '>Siguiente ›</button></div>' : '';
  var h = '<div class="ovl"><div class="in"><img class="big' + (z.mode === 'clue' ? ' s' : '') + '" src="' + img(z.c) + '" alt="Carta">' + '<div class="acts">' + nav + a + '<button class="btn alt" data-act="zclose">Volver</button></div></div></div>';
  var keep = $('cl') && document.activeElement === $('cl');
  $('ov').innerHTML = h;
  if (keep && $('cl')) $('cl').focus();
}
function zoomMove(d) {
  var l = zoom.list, i = l.indexOf(zoom.c) + d;
  if (i < 0 || i >= l.length) return;
  var c = l[i];
  // al votar, la carta propia solo se puede ver
  if (S.phase === 'vote' && zoom.mode !== 'view') { var t = S.table.filter(function (x) { return x.card === c; })[0]; zoom.mode = t && t.owner === S.me.id ? 'vview' : 'vote'; }
  else if (zoom.mode === 'vview') zoom.mode = 'vote';
  zoom.c = c;
  drawZoom();
}

/* ---------- menús ---------- */
function overlay(title, body) {
  $('ov').innerHTML = '<div class="ovl"><div class="in"><h2>' + title + '</h2>' + body + '<div class="acts" style="margin-top:16px"><button class="btn alt" data-act="oclose">Cerrar</button></div></div></div>';
}
function showMenu() {
  var h = '<button class="btn soft" data-act="rules">Cómo se juega</button>';
  if (amHost() && S.phase !== 'over') {
    h += '<h3 class="hint" style="margin:18px 0 8px;padding:0">Si alguien se ha ido de la partida</h3>' + S.players.filter(function (p) { return isLocal || p.id !== S.me.id; }).map(function (p) {
      return '<button class="btn alt" data-act="kick" data-id="' + p.id + '">Quitar a ' + esc(p.name) + (p.online ? '' : ' (desconectado)') + '</button>';
    }).join('');
    h += '<button class="btn soft" style="margin-top:18px" data-act="end">Terminar la partida ahora</button>';
  }
  if (A) h += '<button class="btn soft" style="margin-top:10px" data-act="exit">Salir al inicio</button>';
  overlay('Menú', h);
}
function confirmBox(text, actName, id) {
  overlay(text, '<button class="btn" data-act="' + actName + '" data-id="' + (id || '') + '">Sí</button>');
}

/* ---------- fotos ---------- */
function shrink(file) {
  return new Promise(function (ok, bad) {
    var u = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var W = 480, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H;
      var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      c.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(u);
      c.toBlob(function (b) { b ? ok(b) : bad(new Error('Esa imagen no vale.')); }, 'image/jpeg', .82);
    };
    im.onerror = function () { URL.revokeObjectURL(u); bad(new Error('No se ha podido abrir una imagen.')); };
    im.src = u;
  });
}
$('pf').onchange = function () {
  var files = Array.prototype.slice.call(this.files || []);
  this.value = '';
  if (!files.length) return;
  uploading = files.length; draw();
  var chain = Promise.resolve(), fails = 0;
  files.forEach(function (f) {
    chain = chain.then(function () { return shrink(f); }).then(function (b) { return req('photo', b, 30000, true); })
      .catch(function (e) { fails++; if (e.code) toast(e.message); }).then(function () { uploading--; draw(); });
  });
  chain.then(function () { uploading = 0; if (fails && fails === files.length) toast('No se ha podido subir ninguna foto.'); draw(); });
};

/* ---------- toques ---------- */
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  var k = b.dataset.act, id = b.dataset.id;
  if (k === 'join') { var n = ($('nm').value || '').trim(); if (!n) { joinErr = 'Escribe tu nombre.'; cache = {}; draw(); return; } join(n, ''); }
  else if (k === 'zoom') openZoom(b.dataset.c, b.dataset.mode, b.dataset.list);
  else if (k === 'zclose' || k === 'oclose') closeZoom();
  else if (k === 'zprev') zoomMove(-1);
  else if (k === 'znext') zoomMove(1);
  else if (k === 'doclue') { var t = ($('cl') || {}).value || '', c = zoom.c; act({ a: 'clue', card: c, text: t }, done); }
  else if (k === 'doplay') act({ a: 'play', cards: [zoom.c] }, done);
  else if (k === 'dopick') { var i = sel.indexOf(zoom.c); if (i >= 0) sel.splice(i, 1); else if (sel.length < 2) sel.push(zoom.c); else { sel.shift(); sel.push(zoom.c); } closeZoom(); draw(); }
  else if (k === 'play2') act({ a: 'play', cards: sel.slice() }, done);
  else if (k === 'dovote') act({ a: 'vote', card: zoom.c }, done);
  else if (k === 'next') act({ a: 'next' });
  else if (k === 'start') act({ a: 'host.start' });
  else if (k === 'again') act({ a: 'host.again' });
  else if (k === 'goal') act({ a: 'host.config', goal: +b.dataset.g });
  else if (k === 'builtin') act({ a: 'host.config', builtIn: !S.cfg.builtIn });
  else if (k === 'remove') act({ a: 'host.remove', id: id });
  else if (k === 'up') act({ a: 'host.up', id: id });
  else if (k === 'photo') $('pf').click();
  else if (k === 'pdel') act({ a: amHost() ? 'host.photo.del' : 'photo.del', id: +id });
  else if (k === 'seat') open1(id);
  else if (k === 'table') table();
  else if (k === 'scores') overlay('Marcador', '<p class="small" style="margin-bottom:12px">Gana quien llegue antes a ' + S.cfg.goal + ' puntos.</p>' + scores(false).replace('class="score"', 'class="score" style="padding:0"'));
  else if (k === 'menu') showMenu();
  else if (k === 'rules') overlay('', '<div class="rules">' + RULES + '</div>');
  else if (k === 'kick') confirmBox('¿Quitar a ' + nm(id) + ' de la partida?', 'kick2', id);
  else if (k === 'kick2') { closeZoom(); act({ a: 'host.remove', id: id }); }
  else if (k === 'end') confirmBox('¿Terminar la partida ahora? Ganará quien vaya primero.', 'end2');
  else if (k === 'end2') { closeZoom(); act({ a: 'host.end' }); }
  else if (k === 'exit') { if (S && S.phase !== 'lobby' && S.phase !== 'over' && !$('ov').innerHTML.match(/Salir de verdad/)) confirmBox(amHost() && !isLocal ? '¿Salir? La partida se cerrará para todos.' : '¿Salir de la partida?', 'exit2'); else exit(); }
  else if (k === 'exit2') exit();
});
function done() { closeZoom(); sel = []; if (isLocal && seat) table(); }
function exit() {
  closeZoom();
  if (A) { A.salir(); return; }
  if (S && S.phase === 'lobby' && !amHost()) act({ a: 'leave' }, function () { tok = null; S = null; store(TK, null); joinErr = ''; cache = {}; draw(); });
  else toast('Para salir, cierra esta pestaña.');
}
document.addEventListener('submit', function (e) {
  if (e.target.id === 'addf') { e.preventDefault(); var v = $('an').value.trim(); if (v) act({ a: 'host.add', name: v }, function () { var f = $('an'); if (f) { f.value = ''; f.focus(); } }); }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'nm') { var b = document.querySelector('[data-act=join]'); if (b) b.click(); } });
window.atras = function () {
  if ($('ov').innerHTML) closeZoom();
  else if (isLocal && seat) table();
  else if (S && S.phase !== 'lobby' && S.phase !== 'over') confirmBox(amHost() && !isLocal ? '¿Salir? La partida se cerrará para todos.' : '¿Salir de la partida?', 'exit2');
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
