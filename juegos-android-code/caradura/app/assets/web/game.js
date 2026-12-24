'use strict';
var S = null, tok = null, busy = false, net = true, joinErr = '', hostKey = '', isLocal = false;
var peek = '', open = false, endAt = 0, seenRound = -1, sel = [], ovGame = false, flashSeen = -1, holdOver = false, pend = null, pinNow = '', pad = null;
var $ = function (i) { return document.getElementById(i); };
var cache = {};
var A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?', id: id, flag: 0 }; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t, cls) { $('toast').innerHTML = '<div class="toast ' + (cls || '') + '">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 2600); }
var TK = 'cd_tok@' + location.host;

/* ---------- red ---------- */
var ctl = null;
function req(path, body, ms) {
  var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 10000);
  var o = { method: body ? 'POST' : 'GET', headers: {}, cache: 'no-store' };
  if (tok) o.headers['X-Token'] = tok;
  if (pinNow) o.headers['X-Pin'] = pinNow;
  if (body) o.body = JSON.stringify(body);
  if (c) o.signal = c.signal;
  if (!body) ctl = c;
  return fetch('/api/' + path, o).then(function (r) { return r.json().then(function (j) { clearTimeout(t); if (!r.ok) { var e = new Error(j.error || 'Error'); e.code = r.status; throw e; } return j; }); });
}
function act(o, then) {
  if (busy) return;
  busy = true;
  if (S && /^(seen|play|ok|doubt|block|lose|swap)$/.test(o.a)) o.turn = S.turn;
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
/* ---------- PIN ---------- */
function padHtml() {
  var n = esc(P(pad.id).name), nu = pad.mode === 'new', ph = S.phase;
  return '<div class="ovl"><div class="in padd"><h2>' + (nu ? n + ', elige un PIN' : 'PIN de ' + n) + '</h2><p>' + (nu ? 'Cuatro números que solo sepas tú. Te lo pedirá cada vez que quieras ver tus cartas.' : 'Solo ' + n + ' puede abrir estas cartas.') + '</p>'
    + '<div class="pin" aria-live="polite">' + [0, 1, 2, 3].map(function (i) { return '<i>' + padChar(i) + '</i>'; }).join('') + '</div>'
    + '<div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '←'].map(function (k) { return k === '' ? '<span></span>' : '<button data-act="key" data-w="' + k + '"' + (k === '←' ? ' aria-label="Borrar"' : '') + '>' + k + '</button>'; }).join('') + '</div><div class="acts">'
    + (nu ? '<button class="btn" data-act="pinok"' + (pad.v.length < 4 ? ' disabled' : '') + '>Guardar y ver mis cartas</button><div class="row" style="margin-top:8px"><button class="btn b2" data-act="nopin">Jugar sin PIN</button><button class="btn alt" data-act="oclose">Volver</button></div>'
      : ph === 'deal' || ph === 'lose' || ph === 'swap' ? '<button class="btn b2" data-act="forgot">He olvidado mi PIN</button>' : '')
    + (nu ? '' : '<button class="btn alt" data-act="oclose">Volver</button>') + '</div></div></div>';
}
function padChar(i) { var c = pad.v.charAt(i); return c ? pad.mode === 'new' ? c : '•' : ''; }
function showPad(id, mode) { pad = { id: id, mode: mode, v: '' }; ovGame = true; $('ov').innerHTML = padHtml(); }
/** Al teclear solo cambian las casillas: el teclado no se vuelve a dibujar. */
function padType() {
  var b = document.querySelectorAll('.pin i'), k = document.querySelector('[data-act=pinok]');
  for (var i = 0; i < b.length; i++) b[i].textContent = padChar(i);
  if (k) k.disabled = pad.v.length < 4;
}
/** Destapa las cartas de alguien, pidiendo antes su PIN o creándolo la primera vez. */
function askCards(id) {
  var st = P(id).pin;
  if (!S.cfg.pin || (st === 'none' && S.phase !== 'deal')) return openCards(id, '');
  showPad(id, st === 'set' ? 'ask' : 'new');
}
function openCards(id, v) {
  if (busy) return;
  busy = true;
  req('act', { a: 'host.open', id: id, pin: v }).then(function () { busy = false; $('toast').innerHTML = ''; closeOv(); look(id, v); }, function (e) { busy = false; if (pad) { pad.v = ''; padType(); } toast(e.code ? e.message : 'Algo ha fallado. Prueba otra vez.'); });
}
function setPin(v) {
  var id = pad.id;
  if (busy) return;
  busy = true;
  req('act', { a: 'host.pin', id: id, pin: v }).then(function () { busy = false; openCards(id, v); }, function (e) { busy = false; toast(e.message); });
}

/** Con un solo móvil: destapa las cartas de alguien o las tapa ('' = tapadas). Al tapar se redibuja antes de pedir nada. */
function look(id, pin) {
  peek = id; pinNow = pin || ''; sel = [];
  if (S) { S.v = 0; delete S.hand; delete S.drawn; }
  draw(); listen();
}
function update(s) {
  var old = S, first = !old;
  S = s;
  endAt = Date.now() + (s.ms || 0);
  if (seenRound !== s.round) { seenRound = s.round; open = false; }
  if (!old || old.turn !== s.turn) { sel = []; if (ovGame) closeOv(); }
  if (old && old.phase !== s.phase && (s.phase === 'over' || s.phase === 'lobby' || old.phase === 'lobby' || old.phase === 'over')) { closeOv(); $('bd').scrollTop = 0; }
  var f = s.flash;
  if (!f) flashSeen = 0; else if (first) flashSeen = f.n; else if (f.n !== flashSeen) { flashSeen = f.n; flash(f); }
  draw();
  if (old && (old.turn !== s.turn) && !isLocal && myTask()) { buzz(); $('bd').scrollTop = 0; }
}
/** ¿Hay algo que solo puedo hacer yo ahora mismo? */
function myTask() { return S.phase === 'turn' || S.phase === 'swap' ? S.cur === S.me.id : S.phase === 'lose' ? S.loser === S.me.id : !!S.can; }
var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
var ac = null;
function sound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }
function tone(l) {
  if (!ac) return;
  try { l.forEach(function (x) { var t = ac.currentTime + x[1], o = ac.createOscillator(), g = ac.createGain(); o.type = x[3] || 'triangle'; o.frequency.setValueAtTime(x[0], t); if (x[4]) o.frequency.linearRampToValueAtTime(x[4], t + x[2]); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + x[2]); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + x[2] + .02); }); } catch (e) { }
}
/** Timbre de recepción: te toca. */
function buzz() { if (navigator.vibrate) navigator.vibrate(60); tone([[1568, 0, .5], [3136, 0, .3]]); }
/** Alguien ha dudado: se enseña la tarjeta y cae el sello. */
function flash(f) {
  var who = P(f.who), by = P(f.by), a = AREAS[f.as], n = f.n;
  $('toast').innerHTML = '';
  $('fx').innerHTML = '<div class="fl' + (f.ok ? '' : ' no') + '"><p>' + esc(by.name) + ' dice:</p><h2>¡Qué morro!</h2><div class="flip"><div class="side bk">' + DORSO + '</div><div class="side" style="background:' + a.bg + '"><b>' + a.n + '</b>' + CARA(f.as) + '<i>' + (f.ok ? 'Verdad' : 'Mentira') + '</i></div></div><p class="end">'
    + (f.ok ? esc(who.name) + ' sí es de ' + a.n + ' y cambia esa carta. ' + esc(by.name) + ' pierde una.' : esc(who.name) + ' no es de ' + a.n + ' y pierde una carta.') + '</p></div>';
  holdOver = true;
  setTimeout(function () { if (flashSeen === n) tone(f.ok ? [[523, 0, .2], [784, .13, .4]] : [[220, 0, .5, 'sawtooth', 90]]); if (navigator.vibrate) navigator.vibrate(f.ok ? 80 : [80, 60, 200]); }, calm ? 0 : 1250);
  clearTimeout(flash.t); flash.t = setTimeout(endFlash, 3500);
}
function endFlash() { clearTimeout(flash.t); $('fx').innerHTML = ''; holdOver = false; draw(); }

function amHost() { return S && S.me.host; }
function live() { return S.players.filter(function (p) { return p.alive; }); }
function hostName() { for (var i = 0; i < S.players.length; i++) if (S.players[i].host) return S.players[i].name; return 'alguien'; }
function mine(id) { return !!id && id === S.me.id; }

/* ---------- pantallas ---------- */
function draw() {
  put('nt', !net && tok ? '<div class="net">Sin conexión con el móvil principal. Reintentando…</div>' : '');
  if (!tok) { put('hd', ''); put('bd', joinView()); return; }
  if (!S) { put('hd', ''); put('bd', '<p class="pad" style="margin-top:40px;text-align:center">Conectando…</p>'); return; }
  if (holdOver) return;                                      // mientras dura la animación no se adelanta el resultado
  put('hd', header());
  put('bd', S.phase === 'lobby' ? lobby() : S.phase === 'over' ? over() : S.phase === 'deal' ? deal() : isLocal && peek && S.phase !== 'lose' && S.phase !== 'swap' ? peekView() : table());
  clock();
}
function clock() {
  var e = $('tm');
  if (!e || !S) return;
  var s = S.timed ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : 0;
  e.textContent = S.timed ? s + ' s' : '';
  e.className = S.timed && s <= 7 ? 'late' : '';
}
setInterval(clock, 250);

function joinView() {
  return '<div class="enter">' + PLANTILLA + '<h1 class="logo">Caradura</h1>' + (joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '')
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" value="' + esc(store('n') || '') + '" placeholder="Como te conocen en la mesa">'
    + '<div style="margin-top:12px"><button class="btn" data-act="join">Entrar en la oficina</button></div></div>';
}
function header() {
  var t, s = '', tools = '<button class="chipb" data-act="menu" aria-label="Menú">⋯</button>';
  if (S.phase === 'lobby') {
    t = isLocal ? 'Un solo móvil' : 'Oficina de ' + esc(hostName());
    s = S.players.length + (S.players.length === 1 ? ' persona' : ' personas');
    tools = '<button class="chipb" data-act="rules">Reglas</button><button class="chipb" data-act="exit">Salir</button>';
  } else if (S.phase === 'over') { t = 'Partida ' + S.round; s = 'Terminada'; }
  else if (S.phase === 'deal') { t = 'Partida ' + S.round; s = 'Reparto, ' + S.dealN + ' de ' + S.players.length; }
  else { t = mine(S.cur) ? 'Tu turno' : 'Turno de ' + esc(P(S.cur).name); s = 'Partida ' + S.round; tools = '<i id="tm"></i><button class="chipb" data-act="help">Chuleta</button>' + tools; }
  return '<div class="top"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><div class="tools">' + tools + '</div></div>';
}

/* ---------- piezas ---------- */
var COL = ['#2456E6', '#D6336C', '#0E7C66', '#B35300', '#6B3FA0', '#A61E1E', '#3D5A00', '#17181D'];
function ini(p) { return '<i class="ini" style="background:' + COL[p.color % 8] + '">' + esc(p.name.charAt(0).toUpperCase()) + '</i>'; }
function money(n) { return '<span class="mo">' + BILLETE + '<b>' + n + '</b></span>'; }
function mini(k) { return k ? '<span class="mi" style="background:' + AREAS[k].bg + '" title="' + AREAS[k].n + '">' + CARA(k) + '</span>' : '<span class="mi bk">' + DORSO + '</span>'; }
function minis(p) { var h = ''; for (var i = 0; i < p.n; i++) h += mini(p.hand ? p.hand[i] : ''); return '<span class="mis">' + h + p.lost.map(function (k) { return '<span class="off">' + mini(k) + '</span>'; }).join('') + '</span>'; }
function card(k, extra, tag) { var a = AREAS[k]; return '<' + (tag || 'div') + ' class="card' + (extra && extra.c || '') + '" style="background:' + a.bg + '"' + (extra && extra.a || '') + '><b>' + a.n + '</b><small>' + a.t + (a.p ? '<br>' + a.p : '') + '</small>' + CARA(k) + '</' + (tag || 'div') + '>'; }
var BACK = '<div class="card bk"><b>Oculta</b>' + DORSO + '</div>';
function tiles() {
  return '<div class="mesa">' + S.players.filter(function (p) { return p.in && !mine(p.id); }).map(function (p) {
    return '<div class="ti' + (p.id === S.cur ? ' on' : '') + (p.alive ? '' : ' out') + '"><div><span class="nm">' + esc(p.name) + '</span>' + (p.alive ? money(p.cash) + (p.wait && S.phase !== 'shield' ? '<em title="Falta por responder">•••</em>' : !p.online && !isLocal ? '<em>sin conexión</em>' : '') : '<em>a la calle</em>') + '</div>' + minis(p) + '</div>';
  }).join('') + '</div>';
}
function hand() {
  if (isLocal) return '';
  var me = P(S.me.id);
  if (!S.hand) return '<p class="wait">' + (S.me.in ? 'Estás en la calle, pero puedes mirar cómo acaba.' : 'Hay una partida en marcha. Entras en la siguiente.') + '</p>';
  return '<div class="mio"><div class="mh"><span>' + (open ? 'Tus cartas. Toca para taparlas' : 'Toca para ver tus cartas') + '</span>' + money(me.cash) + '</div><button class="cards" data-act="flip" aria-label="' + (open ? 'Tapar' : 'Ver') + ' tus cartas">' + S.hand.map(function (k) { return open ? card(k, null, 'span') : BACK.replace(/div/g, 'span'); }).join('') + me.lost.map(function (k) { return card(k, { c: ' gone' }, 'span'); }).join('') + '</button></div>';
}
function feed(n) { var l = S.log.slice(-n).reverse(); return '<ul class="feed" aria-live="polite">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }

/* ---------- sala ---------- */
var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#17181D"'); } return qrC[u]; }


function opts(list, cur, a) { return '<div class="seg">' + list.map(function (o) { return '<button data-act="' + a + '" data-n="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
function lobby() {
  var h = '', host = amHost(), pts = S.players.some(function (p) { return p.wins; });
  if (S.notice) h += '<div class="wait">' + esc(S.notice) + '</div>';
  if (!isLocal) {
    var u = (S.urls || [])[0];
    h += u ? '<div class="qr"><div class="code">' + qr(u) + '</div><div><span>Para entrar, escaneen el código con la cámara o abran Caradura y busquen la partida. También vale escribir:</span><b>' + esc(u.replace('http://', '')) + '</b></div></div>'
      : '<div class="wait">No encuentro la wifi. Conecten cada móvil a la misma red (o activen el punto de acceso de este móvil).</div>';
  }
  h += '<div class="crew">' + S.players.map(function (p) {
    var can = isLocal || (host && p.id !== S.me.id);
    return '<div class="pl' + (p.online || isLocal ? '' : ' off') + '">' + ini(p) + '<b>' + esc(p.name) + (p.id === S.me.id ? '<small>tú</small>' : !p.online && !isLocal ? '<small>sin conexión</small>' : '') + '</b>' + (pts ? '<u>' + p.wins + (p.wins === 1 ? ' victoria' : ' victorias') + '</u>' : '') + (can ? '<button data-act="' + (isLocal ? 'ndel' : 'kick') + '" data-id="' + p.id + '" aria-label="Quitar a ' + esc(p.name) + '">✕</button>' : '') + '</div>';
  }).join('') + '</div>';
  if (isLocal) {
    var old = store('cd_names');
    h += '<div class="pad">' + (S.players.length < 8 ? '<div class="row"><input class="field" id="nn" maxlength="14" autocomplete="off" aria-label="Nombre" placeholder="Nombre de quien juega"><button class="btn b2" data-act="nadd" style="width:auto">Añadir</button></div>' : '')
      + (!S.players.length && old ? '<button class="link" data-act="nold">Repetir nombres: ' + esc(old.split(',').join(', ')) + '</button>' : '') + '</div>';
    h += '<div class="set" style="margin-top:18px"><b>PIN para mirar las cartas</b>' + opts([[1, 'Sí'], [0, 'No']], S.cfg.pin ? 1 : 0, 'pincfg') + '<p class="small" style="margin-top:8px">Cada persona elige el suyo al ver sus cartas por primera vez.</p></div>';
  } else if (host) h += '<div class="set"><b>Tiempo para responder a cada jugada</b>' + opts([[15, '15 s'], [30, '30 s'], [60, '60 s'], [0, 'Sin límite']], S.cfg.secs, 'secs') + '<p class="small" style="margin-top:8px">Quien no responde a tiempo, deja pasar la jugada.</p></div>';
  if (host) h += '<div class="bar">' + (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Repartir</button></div>';
  else h += '<div class="bar"><p style="margin:0">Esperando a que ' + esc(hostName()) + ' reparta.</p></div>';
  return h;
}

/* ---------- un solo móvil ---------- */
function pass(id, why, btn) { var p = P(id); return '<div class="play"><div class="big"><p>Pasen el móvil a</p><h2>' + esc(p.name) + '</h2><p>' + why + '</p></div><div class="bar"><button class="btn" data-act="look" data-id="' + id + '">' + btn + '</button></div></div>'; }
function deal() {
  if (peek === S.deal) return '<div class="play"><div class="cards">' + (S.hand ? S.hand.map(function (k) { return card(k); }).join('') : BACK + BACK) + '</div><p class="say">Memorízalas. En la mesa podrás decir que eres de cualquier departamento, sea verdad o no.</p><div class="bar"><button class="btn" data-act="seen">' + (S.dealN < S.players.length ? 'Tapar y pasar el móvil' : 'Tapar y empezar') + '</button></div></div>';
  return pass(S.deal, 'Que nadie más mire.', 'Ver mis cartas');
}
function peekView() {
  return '<div class="play"><h2 class="ask">Cartas de ' + esc(P(peek).name) + '</h2><div class="cards">' + (S.hand ? S.hand.map(function (k) { return card(k); }).join('') : BACK + BACK) + '</div>' + (S.cfg.pin && P(peek).pin === 'set' && S.views > 1 ? '<p class="say">Tus cartas se han abierto ' + S.views + ' veces en esta partida, contando esta. Si alguna no fuiste tú, alguien sabe tu PIN.</p>' : '') + '<div class="bar"><button class="btn" data-act="cover">Tapar</button></div></div>';
}

/* ---------- mesa ---------- */
var JUGADAS = [['fichar', 'Fichar', 'Cobras 1', 0], ['anticipo', 'Anticipo', 'Cobras 2', 0], ['direccion', 'Soy de Dirección', 'Cobras 3', 0], ['ventas', 'Soy de Ventas', 'Quitas 2 a alguien', 0], ['archivo', 'Soy de Archivo', 'Cambias cartas', 0], ['personal', 'Soy de Personal', 'Pagas 3 y despides', 3], ['chivatazo', 'Chivatazo', 'Pagas 7 y alguien pierde una carta seguro', 7]];
function table() {
  var h = '<div class="play">' + tiles(), t = S.phase, my = isLocal ? true : mine(S.cur);
  if (t === 'turn') return h + hand() + (my ? moves() : '<h2 class="ask">' + esc(P(S.cur).name) + ' está pensando qué hacer</h2>' + feed(4)) + lookBar() + '</div>';
  if (t === 'lose' || t === 'swap') return h + choose(t === 'lose' ? S.loser : S.cur) + '</div>';
  return '<div class="play">' + claimBox() + tiles() + hand() + asking() + '</div>';
}
function lookBar() { return isLocal ? '<div class="bar"><button class="btn b2" data-act="again">Mirar mis cartas</button></div>' : ''; }
function moves() {
  var c = P(S.cur).cash, full = c >= 10;
  return (isLocal ? '<h2 class="ask">' + esc(P(S.cur).name) + ', ¿qué haces?</h2>' : '') + (full ? '<p class="wait">Tienes 10 billetes o más: toca dar un chivatazo.</p>' : '')
    + '<div class="acts2">' + JUGADAS.map(function (j) {
      var no = c < j[3] || (full && j[0] !== 'chivatazo') || (j[0] === 'ventas' && !live().some(function (p) { return p.id !== S.cur && p.cash > 0; }));
      return '<button data-act="move" data-w="' + j[0] + '"' + (no ? ' disabled' : '') + ' class="mv' + (j[0] === 'chivatazo' ? ' wide' : '') + '"><span><b>' + j[1] + '</b><small>' + j[2] + '</small></span>' + (AREAS[j[0]] ? mini(j[0]) : '') + '</button>';
    }).join('') + '</div>' + feed(3);
}
/** Frase de lo que está pasando, dicha para quien mira. */
function claimText() {
  var c = esc(P(S.cur).name), t = mine(S.target) ? 'ti' : esc(P(S.target).name), a = S.action;
  if (S.phase === 'block') return '<b>' + (mine(S.blocker) ? 'Dices que eres' : esc(P(S.blocker).name) + ' dice que es') + ' de ' + AREAS[S.blockAs].n + '</b><span>y lo impide</span>';
  if (a === 'anticipo') return '<b>' + (mine(S.cur) ? 'Pides' : c + ' pide') + ' un anticipo</b><span>para cobrar 2 billetes</span>';
  return '<b>' + (mine(S.cur) ? 'Dices que eres' : c + ' dice que es') + ' de ' + AREAS[a].n + '</b><span>' + (a === 'direccion' ? 'y cobra 3 billetes' : a === 'archivo' ? 'y quiere cambiar cartas' : a === 'ventas' ? 'y quiere quitarle 2 a ' + t : 'y quiere despedir a ' + t).replace('quitarle 2 a ti', 'quitarte 2').replace('despedir a ti', 'despedirte') + '</span>';
}
function claimBox() {
  var k = S.phase === 'block' ? S.blockAs : S.action, a = AREAS[k];
  return '<div class="claim" style="background:' + (a ? a.bg : '#fff') + '"><div>' + claimText() + '</div>' + (a ? CARA(k) : '<span class="bigbi">' + BILLETE + BILLETE + '</span>') + '</div>';
}
function asking() {
  var h = '', b = '';
  var stop = S.phase !== 'block' ? S.stops : [];
  if (isLocal) {
    var tg = S.target ? esc(P(S.target).name) : '';
    b = S.phase === 'shield' ? '<p>Era verdad. ' + tg + ' todavía puede impedirlo.</p>' : S.doubtable ? '<p>¿Alguien no se lo cree?</p>' : '<p>¿Alguien lo impide?</p>';
    if (S.doubtable) b += '<button class="btn" data-act="ldoubt">¡Qué morro!</button>';
    b += stop.map(function (s) { return '<button class="btn b2" data-act="lblock" data-w="' + s + '">' + (tg ? tg + ' es' : 'Alguien es') + ' de ' + AREAS[s].n + ' y lo impide</button>'; }).join('');
    return h + feed(2) + '<div class="bar">' + b + '<button class="btn alt" data-act="ok">Nadie dice nada</button></div>';
  }
  if (S.can) {
    b = S.phase === 'shield' ? '<p>Era verdad. ¿Lo impides?</p>' : '';
    if (S.doubtable) b += '<button class="btn" data-act="doubt">¡Qué morro!</button>';
    if (S.mayBlock) b += stop.map(function (s) { return '<button class="btn b2" data-act="block" data-w="' + s + '">Lo impido: soy de ' + AREAS[s].n + '</button>'; }).join('');
    return h + '<div class="bar">' + b + '<button class="btn alt" data-act="ok">Lo dejo pasar</button></div>';
  }
  var n = S.players.filter(function (p) { return p.wait; }).map(function (p) { return esc(p.name); });
  return h + '<p class="say">' + (n.length ? 'Falta' + (n.length > 1 ? 'n' : '') + ' por responder: ' + lista(n) : '') + '</p>';
}
function choose(id) {
  var lose = S.phase === 'lose', p = P(id);
  if (isLocal ? peek !== id : !mine(id)) return isLocal ? pass(id, lose ? 'Tiene que perder una carta.' : 'Puede cambiar sus cartas.', 'Ver mis cartas').replace('<div class="play">', '<div class="grow">')
    : hand() + '<h2 class="ask">' + esc(p.name) + (lose ? ' elige qué carta pierde' : ' está cambiando cartas') + '</h2>' + feed(3);
  if (!S.hand) return '<div class="cards">' + BACK + BACK + '</div>';
  if (lose) return '<h2 class="ask">Elige la carta que pierdes</h2><p class="hint">Quedará a la vista de todo el mundo.</p><div class="cards">' + S.hand.map(function (k, i) { return card(k, { c: sel[0] === i ? ' sel' : '', a: ' data-act="pick1" data-n="' + i + '" aria-pressed="' + (sel[0] === i) + '"' }, 'button'); }).join('') + '</div><div class="bar"><button class="btn" data-act="lose"' + (sel.length ? '' : ' disabled') + '>Perder esta carta</button></div>';
  var all = S.hand.concat(S.drawn || []), n = S.hand.length;
  return '<h2 class="ask">' + (n === 1 ? 'Quédate con una' : 'Quédate con dos') + '</h2><p class="hint">Las demás vuelven al mazo.</p><div class="cards">' + all.map(function (k, i) { var on = sel.indexOf(i) >= 0; return card(k, { c: on ? ' sel' : '', a: ' data-act="pick" data-n="' + i + '" aria-pressed="' + on + '"' }, 'button'); }).join('') + '</div><div class="bar"><button class="btn" data-act="swap"' + (sel.length === n ? '' : ' disabled') + '>' + (n === 1 ? 'Quedarme con esta' : 'Quedarme con estas') + '</button></div>';
}
function who(l, a) { return '<div class="who">' + l.map(function (p) { return '<button data-act="' + a + '" data-id="' + p.id + '">' + ini(p) + '<b>' + esc(p.name) + '</b>' + (S.phase === 'turn' && a === 'aim' ? money(p.cash) : '') + '</button>'; }).join('') + '</div>'; }
function lista(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0]; }
function over() {
  var w = P(S.winner), l = S.players.filter(function (p) { return p.in; }).sort(function (a, b) { return (b.id === S.winner) - (a.id === S.winner) || b.wins - a.wins; });
  var top = l.slice().sort(function (a, b) { return b.lies - a.lies; }), m = top[0] ? top[0].lies : 0, best = top.filter(function (p) { return p.lies === m; });
  var h = '<div class="play over"><div class="res"><p>Se queda con la empresa</p><h2>' + esc(S.winnerName) + '</h2><div class="cards">' + (w.hand || []).map(function (k) { return card(k); }).join('') + '</div></div>'
    + (m ? '<p class="mor"><b>' + 'El premio al morro' + '</b>' + lista(best.map(function (p) { return esc(p.name); })) + ', con ' + m + (m === 1 ? ' mentira' : ' mentiras') + '</p>' : '<p class="mor"><b>Partida ejemplar</b>Nadie ha dicho ni una mentira</p>')
    + '<div class="crew">' + l.map(function (p) {
      return '<div class="pl">' + ini(p) + '<b>' + esc(p.name) + '<small>' + (p.lies ? 'Mintió ' + p.lies + (p.lies === 1 ? ' vez' : ' veces') + (p.caught ? ' y le pillaron ' + p.caught : ' sin que le pillaran') : 'No mintió') + '</small></b><u>' + p.wins + (p.wins === 1 ? ' victoria' : ' victorias') + '</u></div>';
    }).join('') + '</div>';
  return h + '<div class="bar">' + (amHost() ? (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<div class="row"><button class="btn b2" data-act="lobby">Volver a la sala</button><button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Otra partida</button></div>' : '<p style="margin:0">' + esc(hostName()) + ' puede empezar otra partida.</p>') + '</div></div>';
}

/* ---------- menús ---------- */
function closeOv() { $('ov').innerHTML = ''; ovGame = false; pad = null; }
function overlay(title, body, close, game) {
  ovGame = !!game; pad = null;
  $('ov').innerHTML = '<div class="ovl"><div class="in">' + (title ? '<h2>' + title + '</h2>' : '') + body + '<div class="acts"><button class="btn alt" data-act="oclose">' + (close || 'Cerrar') + '</button></div></div></div>';
}
function showMenu() {
  var h = '<button class="btn b2" data-act="rules">Cómo se juega</button><button class="btn b2" data-act="log">Qué ha pasado</button>', pl = S.phase !== 'over';
  if (amHost()) {
    if (!isLocal && /^(ask|shield|block)$/.test(S.phase)) h += '<button class="btn b2" data-act="unlock">No esperar más respuestas</button>';
    if (pl) h += '<button class="btn b2" data-act="end">Dejar esta partida a medias</button>';
    else if (S.players.some(function (p) { return p.wins; })) h += '<button class="btn b2" data-act="reset">Poner las victorias a cero</button>';
    if (!isLocal) h += '<h3 style="margin:24px 0 8px">Si alguien se ha ido</h3>' + S.players.filter(function (p) { return p.id !== S.me.id; }).map(function (p) { return '<button class="btn alt" data-act="kick" data-id="' + p.id + '">Quitar a ' + esc(p.name) + (p.online ? '' : ' (sin conexión)') + '</button>'; }).join('');
  } else h += '<button class="btn b2" data-act="leave">Dejar la partida</button>';
  if (A) h += '<button class="btn alt" data-act="exit">Salir al inicio</button>';
  overlay('Menú', h);
}
function confirmBox(text, a, d) { overlay(text, '<button class="btn" data-act="' + a + '" ' + (d || '') + '>Sí</button>', 'No'); }
function leaveQ() { return amHost() && !isLocal ? '¿Salir? La partida se cerrará para todo el mundo.' : '¿Salir de la partida?'; }


/* ---------- toques ---------- */
function doPlay(id) { var w = pend; closeOv(); act({ a: 'play', 'do': w, id: id || '', by: S.cur }); }
document.addEventListener('click', function (e) {
  sound();
  if ($('fx').innerHTML) { if (flash.t && e.target.closest('#fx')) endFlash(); return; }
  var b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  var k = b.dataset.act, id = b.dataset.id, n = +b.dataset.n, w = b.dataset.w;
  if (k === 'join') doJoin();
  else if (k === 'oclose') closeOv();
  else if (k === 'flip') { open = !open; draw(); }
  else if (k === 'look') askCards(id);
  else if (k === 'key') { if (!pad || busy) return; if (w === '←') pad.v = pad.v.slice(0, -1); else if (pad.v.length < 4) pad.v += w; padType(); if (pad.mode === 'ask' && pad.v.length === 4) openCards(pad.id, pad.v); }
  else if (k === 'pinok') { if (pad.v.length === 4) setPin(pad.v); }
  else if (k === 'nopin') setPin('');
  else if (k === 'forgot') {
    if (S.phase === 'deal') showPad(pad.id, 'new');
    else confirmBox(S.phase === 'lose' ? 'Sin PIN no puedes ver tus cartas. ¿Pierdes una al azar?' : 'Sin PIN no puedes ver tus cartas. ¿Te quedas con las que tenías?', 'blind');
  }
  else if (k === 'blind') { closeOv(); act({ a: S.phase, blind: true, by: S.phase === 'lose' ? S.loser : S.cur }, function () { look(''); }); }
  else if (k === 'pincfg') act({ a: 'host.config', pin: !!n });
  else if (k === 'cover') look('');
  else if (k === 'seen') { if (!S.hand) return; peek = ''; act({ a: 'seen' }, function () { look(''); }); }
  else if (k === 'move') {
    pend = w;
    if (w === 'personal' || w === 'ventas' || w === 'chivatazo') overlay(w === 'personal' ? '¿A quién despides?' : w === 'ventas' ? '¿A quién le quitas 2?' : '¿Sobre quién es el chivatazo?', who(live().filter(function (p) { return p.id !== S.cur && (w !== 'ventas' || p.cash > 0); }), 'aim'), 'Volver', true);
    else doPlay();
  }
  else if (k === 'aim') doPlay(id);
  else if (k === 'ok' || k === 'doubt') act({ a: k });
  else if (k === 'block') act({ a: 'block', as: w });
  else if (k === 'ldoubt') overlay('¿Quién no se lo cree?', who(live().filter(function (p) { return p.wait; }), 'ldoubt2'), 'Volver', true);
  else if (k === 'ldoubt2') { closeOv(); act({ a: 'doubt', by: id }); }
  else if (k === 'lblock') { if (S.target) act({ a: 'block', as: w, by: S.target }); else { pend = w; overlay('¿Quién es de ' + AREAS[w].n + '?', who(live().filter(function (p) { return p.wait; }), 'lblock2'), 'Volver', true); } }
  else if (k === 'lblock2') { closeOv(); act({ a: 'block', as: pend, by: id }); }
  else if (k === 'pick1') { sel = [n]; draw(); }
  else if (k === 'pick') { var i = sel.indexOf(n); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= S.hand.length) sel.shift(); sel.push(n); } draw(); }
  else if (k === 'lose' || k === 'swap') { var o = k === 'lose' ? { a: 'lose', i: sel[0], by: S.loser } : { a: 'swap', keep: sel.slice(), by: S.cur }; act(o, isLocal ? function () { look(''); } : null); }
  else if (k === 'again') overlay('¿De quién son las cartas?', '<p style="margin-bottom:12px">Elige tu nombre y mira la pantalla a solas.' + (S.cfg.pin ? ' Te pedirá tu PIN.' : '') + '</p>' + who(live(), 'again2'), 'Volver', true);
  else if (k === 'again2') { closeOv(); askCards(id); }
  else if (k === 'help') overlay('Chuleta', CHULETA);
  else if (k === 'log') overlay('Qué ha pasado', feed(40));
  else if (k === 'start') { closeOv(); if (isLocal) store('cd_names', S.players.map(function (p) { return p.name; }).join(',')); act({ a: 'host.start' }); }
  else if (k === 'lobby') act({ a: 'host.lobby' });
  else if (k === 'unlock') { closeOv(); act({ a: 'host.unlock' }); }
  else if (k === 'reset') { closeOv(); act({ a: 'host.reset' }); }
  else if (k === 'secs') act({ a: 'host.config', secs: n });
  else if (k === 'nadd') addName();
  else if (k === 'nold') act({ a: 'name.add', text: store('cd_names') });
  else if (k === 'ndel') act({ a: 'name.del', id: id });
  else if (k === 'menu') showMenu();
  else if (k === 'rules') overlay('', '<div class="rules">' + RULES + '</div>');
  else if (k === 'kick') confirmBox('¿Quitar a ' + esc(P(id).name) + ' de la partida?', 'kick2', 'data-id="' + id + '"');
  else if (k === 'kick2') { closeOv(); act({ a: 'host.remove', id: id }); }
  else if (k === 'end') confirmBox('¿Dejar esta partida a medias? No gana nadie.', 'end2');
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
  else if (hostKey) join(q.n || store('n') || 'Jefatura', hostKey);
  else if (store(TK)) { tok = store(TK); listen(); }
  else if (q.n) join(q.n, '');
  draw();
})();
