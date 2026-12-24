'use strict';
var S = null, tok = null, busy = false, net = true, joinErr = '', hostKey = '', isLocal = false;
var peek = '', seenRound = -1, sel = [], spot = null, ovGame = false, seenGoals = null, seenMeet = 0, tapAt = 0, holdOver = false, pinNow = '', pad = null;
var $ = function (i) { return document.getElementById(i); };
var cache = {};
var A = window.App;
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?', id: id, flag: 0 }; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t, cls) { $('toast').innerHTML = '<div class="toast ' + (cls || '') + '">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 2600); }
var TK = 'tp_tok@' + location.host;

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
  if (S && /^(seen|place|trick|discard|done|vote|meet|ballot)$/.test(o.a)) o.turn = S.turn;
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
document.addEventListener('visibilitychange', function () { if (document.hidden) { if (peek) look(''); } else if (tok) { if (S) S.v = 0; listen(); } });

function join(name, key) {
  if (busy) return;
  busy = true;
  req('join', { name: name, key: key || '' }).then(function (r) {
    busy = false; tok = r.token; store(TK, tok); store('n', name); joinErr = ''; listen();
  }, function (e) { busy = false; joinErr = e.code ? e.message : 'No hay conexión con el móvil principal.'; draw(); });
}


/* ---------- PIN ---------- */
function padHtml() {
  var n = esc(P(pad.id).name), nu = pad.mode === 'new', ph = S.phase;
  return '<div class="ovl"><div class="in padd"><h2>' + (nu ? n + ', elige un PIN' : 'PIN de ' + n) + '</h2><p>' + (nu ? 'Cuatro números que solo sepas tú. Te lo pedirá cada vez que quieras ver tus cartas y tu papel.' : 'Solo ' + n + ' puede abrir estas cartas.') + '</p>'
    + '<div class="pin" aria-live="polite">' + [0, 1, 2, 3].map(function (i) { return '<i>' + padChar(i) + '</i>'; }).join('') + '</div>'
    + '<div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '←'].map(function (k) { return k === '' ? '<span></span>' : '<button data-act="key" data-w="' + k + '"' + (k === '←' ? ' aria-label="Borrar"' : '') + '>' + k + '</button>'; }).join('') + '</div><div class="acts">'
    + (nu ? '<button class="btn" data-act="pinok"' + (pad.v.length < 4 ? ' disabled' : '') + '>Guardar y ver mis cartas</button><div class="row" style="margin-top:8px"><button class="btn b2" data-act="nopin">Jugar sin PIN</button><button class="btn alt" data-act="oclose">Volver</button></div>'
      : ph === 'deal' || ph === 'turn' ? '<button class="btn b2" data-act="forgot">He olvidado mi PIN</button>' : '')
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
  peek = id; pinNow = pin || ''; sel = []; spot = null;
  if (S) { S.v = 0; delete S.hand; delete S.bad; delete S.fits; }
  draw(); listen();
}
var ac = null;
function sound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }
function tone(l) {
  if (!ac) return;
  try { l.forEach(function (x) { var t = ac.currentTime + x[1], o = ac.createOscillator(), g = ac.createGain(); o.type = x[3] || 'triangle'; o.frequency.setValueAtTime(x[0], t); if (x[4]) o.frequency.linearRampToValueAtTime(x[4], t + x[2]); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + x[2]); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + x[2] + .02); }); } catch (e) { }
}
/** Timbre de recepción: te toca. */
function buzz() { if (navigator.vibrate) navigator.vibrate(60); tone([[1568, 0, .5], [3136, 0, .3]]); }

/* ---------- estado ---------- */
function update(s) {
  var old = S, first = !old || old.round !== s.round;
  S = s;
  if (!old || old.turn !== s.turn) { sel = []; spot = null; if (ovGame) closeOv(); }
  if (old && old.phase !== s.phase && (/lobby|vote|meet|over/.test(s.phase) || /lobby|meet|over/.test(old.phase))) { closeOv(); $('bd').scrollTop = 0; }
  if (s.fountains) {
    var g = s.fountains.map(function (f) { return f.found; }), hit = -1;
    if (!first && seenGoals) g.forEach(function (x, i) { if (x && !seenGoals[i]) hit = i; });
    seenGoals = g;
    if (hit >= 0) reveal(s.fountains[hit].kind);
    if (!first && s.meet.n > seenMeet) acuerdo(s.meet);
    seenMeet = s.meet.n;
  }
  draw();
  if (seenRound !== s.round) { if (!isLocal && s.hand && s.phase === 'turn') showRole(true); seenRound = s.round; }
  if (old && old.turn !== s.turn && !isLocal && myTask()) buzz();
  else if (old && s.last && s.last[0] >= 0 && old.turn !== s.turn) tone([[150, 0, .12, 'square', 70]]);
}
/** ¿Hay algo que solo puedo hacer yo ahora mismo? */
function myTask() { return S.phase === 'turn' || S.phase === 'look' ? S.cur === S.me.id : /vote|meet/.test(S.phase) ? S.vote === '' : false; }
/** Un túnel llega a un escondite: se enseña lo que había. */
function reveal(k) {
  var ok = k === 'trufas';
  fx('<div class="fl' + (ok ? '' : ' no') + '"><div class="hole"><svg viewBox="0 0 100 100">' + META(k) + '</svg></div><h2>' + (ok ? '¡Trufas!' : 'Una bota vieja') + '</h2><p>' + (ok ? S.won || S.phase === 'vote' ? 'Ya las tienen todas.' : 'Falta el otro escondite.' : 'Las trufas están en los otros dos.') + '</p></div>', ok ? [[523, 0, .2], [659, .12, .2], [784, .24, .4]] : [[220, 0, .5, 'sawtooth', 110]], ok ? 80 : [60, 60, 160]);
}
/** Resultado de una asamblea. */
function acuerdo(m) {
  var p = m.who && P(m.who);
  fx('<div class="fl no"><p>La asamblea señala a</p>' + (p ? '<div class="hole">' + TOPO(p.color, 'zz') + '</div><h2>' + esc(p.name) + '</h2><p>Con ' + m.votes + ' votos, pierde un turno.</p>' : '<h2>Nadie</h2><p>No hay acuerdo, así que se sigue jugando.</p>') + '</div>', [[330, 0, .15], [262, .15, .35]], 60);
}
function fx(html, notes, buzzing) {
  $('toast').innerHTML = '';
  $('fx').innerHTML = html;
  holdOver = true;
  tone(notes);
  if (navigator.vibrate) navigator.vibrate(buzzing);
  clearTimeout(fx.t); fx.t = setTimeout(endFx, 2600);
}
function endFx() { clearTimeout(fx.t); $('fx').innerHTML = ''; holdOver = false; draw(); }
function amHost() { return S && S.me.host; }
function crew() { return S.players.filter(function (p) { return p.in; }); }
function hostName() { for (var i = 0; i < S.players.length; i++) if (S.players[i].host) return S.players[i].name; return 'alguien'; }
function mine(id) { return !!id && id === S.me.id; }
function pts(n) { return n + (n === 1 ? ' punto' : ' puntos'); }
function lista(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0]; }

/* ---------- pantallas ---------- */
function draw() {
  put('nt', !net && tok ? '<div class="net">Sin conexión con el móvil principal. Reintentando…</div>' : '');
  if (!tok) { put('hd', ''); put('bd', joinView()); return; }
  if (!S) { put('hd', ''); put('bd', '<p class="pad" style="margin-top:40px;text-align:center">Conectando…</p>'); return; }
  if (holdOver) return;                                      // mientras se enseña un escondite no se adelanta nada
  put('hd', header());
  put('bd', S.phase === 'lobby' ? lobby() : S.phase === 'over' ? over() : S.phase === 'deal' ? deal() : S.phase === 'vote' ? vote() : S.phase === 'meet' ? meet() : table());
}
function joinView() {
  return '<div class="enter">' + FILA + '<h1 class="logo">Topera</h1>' + (joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '')
    + '<label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" value="' + esc(store('n') || '') + '" placeholder="Como te conocen en la mesa">'
    + '<div style="margin-top:12px"><button class="btn" data-act="join">Entrar en la madriguera</button></div></div>';
}
function header() {
  var t, s = '', tools = '<button class="chipb" data-act="menu" aria-label="Menú">⋯</button>';
  if (S.phase === 'lobby') {
    t = isLocal ? 'Un solo móvil' : 'Madriguera de ' + esc(hostName());
    s = S.players.length + (S.players.length === 1 ? ' persona' : ' personas');
    tools = '<button class="chipb" data-act="rules">Reglas</button><button class="chipb" data-act="exit">Salir</button>';
  } else if (S.phase === 'over') { t = 'Partida ' + S.round; s = 'Terminada'; }
  else if (S.phase === 'meet') { t = 'Asamblea'; s = 'La convoca ' + esc(P(S.meetBy).name); }
  else if (S.phase === 'vote') { t = 'Votación'; s = 'Partida ' + S.round; }
  else if (S.phase === 'deal') { t = 'Partida ' + S.round; s = 'Reparto, ' + S.dealN + ' de ' + S.dealOf; }
  else { t = mine(S.cur) ? 'Tu turno' : 'Turno de ' + esc(P(S.cur).name); s = S.deck ? 'Quedan ' + S.deck + (S.deck === 1 ? ' carta' : ' cartas') : 'Sin mazo: quedan ' + crew().reduce(function (n, p) { return n + p.n; }, 0) + ' en las manos'; tools = '<button class="chipb" data-act="help">Chuleta</button>' + tools; }
  return '<div class="top"><div class="t"><b>' + t + '</b><span>' + s + '</span></div><div class="tools">' + tools + '</div></div>';
}

/* ---------- piezas ---------- */
function cara(p, g) { return '<span class="ca">' + TOPO(p.color, g || '') + '</span>'; }
function feed(n) { var l = S.log.slice(-n).reverse(); return '<ul class="feed" aria-live="polite">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
function strip() {
  return '<div class="fila">' + crew().map(function (p) { return '<div class="' + (p.id === S.cur ? 'on' : '') + (p.online || isLocal ? '' : ' off') + '">' + cara(p, p.busy ? 'zz' : '') + (p.busy ? '<em>zzz</em>' : p.skip ? '<em class="no" aria-label="Pierde su próximo turno">−1</em>' : '') + '<span>' + esc(p.name) + '</span></div>'; }).join('') + '</div>';
}
function svg(h) { return '<svg viewBox="0 0 100 100">' + h + '</svg>'; }
/** El tablero. on: quien mira puede tocarlo en este turno. */
function board(on) {
  var h = '', at = {}, card = on && sel.length === 1 ? S.hand[sel[0]] : '', can = {}, mid = (S.cols - 1) / 2;
  S.board.forEach(function (b) { at[b[0] + ',' + b[1]] = b; });
  if (card && /^[ILTX]/.test(card)) S.fits[sel[0]].forEach(function (f) { can[f[0] + ',' + f[1]] = 1; });
  for (var r = 0; r < S.rows; r++) for (var c = 0; c < S.cols; c++) {
    var k = r + ',' + c, b = at[k], x = '', cls = '', tag = 0, f = r === S.rows - 1 && c % mid === 0 ? S.fountains[c / mid] : null, me = spot && spot.r === r && spot.c === c, lab = '';
    if (r === 0 && c === mid) x = MADRIGUERA();
    else if (f) { x = META(f.kind); if (!f.found && f.kind) cls += ' sabe'; if (card === 'olfato' && !f.found) { tag = 1; cls += ' can'; lab = 'Olisquear este escondite'; } }
    else if (b) { x = TUNEL(b[2], b[3], b[4]); if (S.last[0] === r && S.last[1] === c) cls += ' new'; if (card === 'derrumbe') { tag = 1; cls += ' can'; lab = 'Derrumbar este túnel'; } }
    else if (me) { x = TUNEL(card, spot.rots[spot.i], 1); tag = 1; lab = 'Girar'; }
    else if (can[k]) { tag = 1; cls += ' can hue'; lab = 'Cavar aquí'; }
    if (me) cls += ' sel';
    h += tag ? '<button class="ce' + cls + '" data-act="cell" data-r="' + r + '" data-c="' + c + '" aria-label="' + lab + '">' + svg(x) + '</button>' : '<div class="ce' + cls + '">' + (x ? svg(x) : '') + '</div>';
  }
  return '<div class="tab" style="--r:' + S.rows + ';--c:' + S.cols + '">' + h + '</div>';
}
function naipe(c, i, on) {
  var t = TRUCOS[c], s = sel.indexOf(i) >= 0;
  return '<button class="na' + (t ? ' tr' : '') + (s ? ' sel' : '') + '" data-act="card" data-n="' + i + '"' + (on ? '' : ' disabled') + ' aria-pressed="' + s + '" aria-label="' + (t ? t.n : 'Túnel' + (/!/.test(c) ? ' con pedrusco' : '')) + '">' + svg(t ? t.d : TUNEL(c, 0, 1)) + (t ? '<b>' + t.n + '</b>' : '') + '</button>';
}
function papel(bad) {
  return '<div class="papel' + (bad ? ' mal' : '') + '">' + TOPO(bad ? 4 : 0, bad ? 'mal' : '') + '<div><h2>' + (bad ? 'Eres un ' + MALO + '' : 'Eres un topo honrado') + '</h2><p>' + (bad ? 'Que se acaben las cartas antes de que lleguen a las dos trufas. Y que no se te note.' : 'Lleguen a los dos escondites con trufas antes de que se acaben las cartas.') + '</p></div></div>';
}
function showRole(first) { overlay(first ? 'Partida ' + S.round : 'Tu papel', papel(S.bad) + '<p class="say">' + (S.bads === 1 ? 'Hay un ' + MALO + ' en la partida.' : 'Hay ' + S.bads + ' ' + MALOS + ' en la partida' + (S.bad ? ', pero no sabes quién es el resto.' : '.')) + '</p>' + '<p class="say">La partida acaba al llegar a las dos trufas o cuando nadie tenga cartas. Entonces se vota quién era un ' + MALO + '.</p>', first ? 'Entendido' : 'Tapar'); }

/* ---------- sala ---------- */
var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#2B1830"'); } return qrC[u]; }


function opts(list, cur, a) { return '<div class="seg">' + list.map(function (o) { return '<button data-act="' + a + '" data-n="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
function lobby() {
  var h = '', host = amHost(), some = S.players.some(function (p) { return p.pts; });
  if (S.notice) h += '<div class="wait">' + esc(S.notice) + '</div>';
  if (!isLocal) {
    var u = (S.urls || [])[0];
    h += u ? '<div class="qr"><div class="code">' + qr(u) + '</div><div><span>Para entrar, escaneen el código con la cámara o abran Topera y busquen la partida. También vale escribir:</span><b>' + esc(u.replace('http://', '')) + '</b></div></div>'
      : '<div class="wait">No encuentro la wifi. Conecten cada móvil a la misma red (o activen el punto de acceso de este móvil).</div>';
  }
  h += '<div class="crew">' + S.players.map(function (p) {
    var can = isLocal || (host && p.id !== S.me.id);
    return '<div class="pl' + (p.online || isLocal ? '' : ' off') + '">' + cara(p) + '<b>' + esc(p.name) + (p.id === S.me.id ? '<small>tú</small>' : !p.online && !isLocal ? '<small>sin conexión</small>' : '') + '</b>' + (some ? '<u>' + pts(p.pts) + '</u>' : '') + (can ? '<button data-act="' + (isLocal ? 'ndel' : 'kick') + '" data-id="' + p.id + '" aria-label="Quitar a ' + esc(p.name) + '">✕</button>' : '') + '</div>';
  }).join('') + '</div>';
  if (isLocal) {
    var old = store('tp_names');
    h += '<div class="pad">' + (S.players.length < 8 ? '<div class="row"><input class="field" id="nn" maxlength="14" autocomplete="off" aria-label="Nombre" placeholder="Nombre de quien juega"><button class="btn b2" data-act="nadd" style="width:auto">Añadir</button></div>' : '')
      + (!S.players.length && old ? '<button class="link" data-act="nold">Repetir nombres: ' + esc(old.split(',').join(', ')) + '</button>' : '') + '</div>';
    h += '<div class="set" style="margin-top:18px"><b>PIN para mirar las cartas</b>' + opts([[1, 'Sí'], [0, 'No']], S.cfg.pin ? 1 : 0, 'pincfg') + '<p class="small" style="margin-top:8px">Cada persona elige el suyo al ver sus cartas por primera vez.</p></div>';
  }
  h += '<div class="set"><b>Tamaño del tablero</b>' + (host ? opts([[0, 'Normal<small>5×7</small>'], [1, 'Grande<small>7×9</small>'], [2, 'Enorme<small>9×11</small>']], S.cfg.size, 'size') + '<p class="small" style="margin-top:8px">Cuanto mayor, más cartas y más larga la partida.</p>' : '<p>' + ['Normal, 5×7', 'Grande, 7×9', 'Enorme, 9×11'][S.cfg.size] + '</p>') + '</div>';
  if (host) h += '<div class="bar">' + (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Empezar a cavar</button></div>';
  else h += '<div class="bar"><p style="margin:0">Esperando a que ' + esc(hostName()) + ' empiece.</p></div>';
  return h;
}

/* ---------- un solo móvil ---------- */
function deal() {
  var p = P(S.deal);
  if (peek === S.deal) return '<div class="play">' + (S.hand ? papel(S.bad) + '<h2 class="ask">Tus cartas</h2><div class="mano">' + S.hand.map(function (c, i) { return naipe(c, i, false); }).join('') + '</div>' : '') + '<div class="bar"><button class="btn" data-act="seen">' + (S.dealN < S.dealOf ? 'Tapar y pasar el móvil' : 'Tapar y empezar') + '</button></div></div>';
  return '<div class="play"><div class="big">' + cara(p) + '<p>Pasen el móvil a</p><h2>' + esc(p.name) + '</h2><p>Que nadie más mire.</p></div><div class="bar"><button class="btn" data-act="look" data-id="' + p.id + '">Ver mi papel y mis cartas</button></div></div>';
}

/* ---------- mesa ---------- */
function table() {
  var cur = P(S.cur), show = S.hand && (!isLocal || peek === S.cur && S.of === S.cur), my = show && (isLocal || mine(S.cur)), on = my && S.phase === 'turn', l = S.log[S.log.length - 1] || '';
  var h = '<div class="play mesa">' + strip() + board(on);
  if (S.phase === 'look') {
    var k = S.fountains[S.look].kind, donde = ['de la izquierda', 'del centro', 'de la derecha'][S.look];
    return h + (my ? '<p class="say">En el escondite ' + donde + ' hay ' + (k === 'trufas' ? '<b>trufas</b>' : '<b>una bota vieja</b>') + '. Cuéntalo, o cuenta otra cosa.</p><div class="bar"><button class="btn" data-act="done">Ya lo he visto</button></div>' : '<p class="say">' + esc(cur.name) + ' está olisqueando el escondite ' + donde + '.</p>' + (S.hand && !isLocal ? mano(false) : '')) + '</div>';
  }
  h += '<p class="ult" aria-live="polite">' + (on ? hint() : esc(l)) + '</p>';
  if (isLocal && !show) return h + '<div class="bar"><p>Le toca a <b>' + esc(cur.name) + '</b>. Pásenle el móvil.</p><button class="btn" data-act="look" data-id="' + S.cur + '">Ver mis cartas</button>' + (canMeet() ? '<button class="btn alt" data-act="meetq">Convocar una asamblea</button>' : '') + '</div></div>';
  if (!S.hand) return h + '<p class="say">Hay una partida en marcha. Entras en la siguiente.</p></div>';
  return h + mano(on) + (on ? barra() : '<div class="bar"><div class="row"><button class="btn b2" data-act="role">Ver mi papel</button>' + (canMeet() ? '<button class="btn alt" data-act="meetq">Asamblea</button>' : '') + '</div></div>') + '</div>';
}
/** ¿Puede convocar asamblea quien mira? Con un solo móvil, basta con que le quede a alguien. */
function canMeet() { return S.phase === 'turn' && !S.met && (isLocal ? crew().some(function (p) { return !p.called; }) : S.me.in && !P(S.me.id).called); }
function mano(on) { return '<div class="mano">' + S.hand.map(function (c, i) { return naipe(c, i, on); }).join('') + '</div>'; }
function hint() {
  var busy = P(S.cur).busy, c = S.hand[sel[0]];
  if (sel.length === 2) return 'Tiras dos cartas y te despiertas.';
  if (c === undefined) return busy ? 'Estás de siesta y no puedes cavar. Elige dos cartas para tirarlas y despertarte.' : 'Elige una carta.';
  if (TRUCOS[c]) return TRUCOS[c].t;
  if (busy) return 'De siesta no se cava. Puedes tirarla, o elegir otra y despertarte.';
  if (!S.fits[sel[0]].length) return 'Este túnel no encaja en ningún sitio.';
  return spot ? spot.rots.length > 1 ? 'Toca otra vez el túnel para girarlo.' : 'Aquí solo encaja así.' : /!/.test(c) ? 'Lleva un pedrusco: por aquí no se pasa.' : 'Toca el tablero donde quieras cavar.';
}
function targets(c) { return crew().filter(function (p) { return c === 'nana' ? p.id !== S.cur && !p.busy : p.busy; }); }
function barra() {
  var c = S.hand[sel[0]], b = '', none = !sel.length;
  if (sel.length === 2) b = '<button class="btn" data-act="drop">Tirar las dos</button>';
  else {
    b = '<button class="btn b2" data-act="' + (none ? 'role' : 'drop') + '">' + (none ? 'Ver mi papel' : 'Tirar carta') + '</button>';
    if (c === 'nana' || c === 'cafe') b += '<button class="btn" data-act="aim"' + (targets(c).length ? '' : ' disabled') + '>Elegir a quién</button>';
    else if (none && canMeet()) b += '<button class="btn alt" data-act="meetq">Asamblea</button>';
    else b += '<button class="btn" data-act="go"' + (spot ? '' : ' disabled') + '>' + (c === 'derrumbe' ? 'Derrumbar' : c === 'olfato' ? 'Olisquear' : 'Cavar aquí') + '</button>';
  }
  return '<div class="bar"><div class="row">' + b + '</div></div>';
}
function who(l, a) { return '<div class="who">' + l.map(function (p) { return '<button data-act="' + a + '" data-id="' + p.id + '">' + cara(p, p.busy ? 'zz' : '') + '<b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>'; }

/* ---------- asamblea ---------- */
function meet() {
  var left = crew().filter(function (p) { return !p.voted; }), v = isLocal ? left[0] : P(S.me.id), h = '<div class="play">';
  if (!isLocal && (S.vote !== '' || !S.me.in)) return h + board(false) + '<p class="say">Falta' + (left.length > 1 ? 'n' : '') + ' por votar: ' + lista(left.map(function (p) { return esc(p.name); })) + '.</p></div>';
  return h + '<h2 class="ask">' + esc(v.name) + ', ¿quién debería perder un turno?</h2><p class="hint">' + (isLocal ? 'Vota a solas y pasa el móvil. ' : '') + 'Hacen falta al menos dos votos y que no haya empate.</p>' + who(crew().filter(function (p) { return p.id !== v.id; }), 'ballot') + '<div class="bar"><button class="btn alt" data-act="ballot" data-id="-">Me abstengo</button></div></div>';
}

/* ---------- final ---------- */
function result() { return '<div class="res' + (S.won ? '' : ' mal') + '">' + TOPO(S.won ? 0 : 4, S.won ? '' : 'mal') + '<div><h2>' + (S.won ? 'Ganan los topos honrados' : S.bads === 1 ? 'Gana el ' + MALO + '' : 'Ganan los ' + MALOS + '') + '</h2><p>' + (S.won ? 'Han llegado a todas las trufas.' : 'Se han acabado las cartas y faltan trufas.') + '</p></div></div>'; }
function vote() {
  var left = crew().filter(function (p) { return !p.voted; }), v = isLocal ? left[0] : P(S.me.id), h = '<div class="play">' + result();
  var q = S.bads === 1 ? '¿quién era el ' + MALO + '?' : '¿quién era un ' + MALO + '?';
  if (!isLocal && (S.vote !== '' || !S.me.in)) return h + (S.vote ? '<p class="say">Has señalado a <b>' + esc(P(S.vote).name) + '</b>.</p>' : '') + '<p class="say">Falta' + (left.length > 1 ? 'n' : '') + ' por votar: ' + lista(left.map(function (p) { return esc(p.name); })) + '.</p>' + board(false) + '</div>';
  return h + '<h2 class="ask">' + esc(v.name) + ', ' + q + '</h2>' + (isLocal ? '<p class="hint">Vota a solas y pasa el móvil.</p>' : '') + who(crew().filter(function (p) { return p.id !== v.id; }), 'vote') + '</div>';
}
function over() {
  var l = crew().sort(function (a, b) { return b.pts - a.pts; });
  return '<div class="play over">' + result() + '<div class="crew">' + l.map(function (p) {
    return '<div class="pl' + (p.bad ? ' doble' : '') + '">' + cara(p, p.bad ? 'mal' : '') + '<b>' + esc(p.name) + (p.bad ? '<mark>' + MALO1 + '</mark>' : '') + '<small>' + (p.vote ? 'Señaló a ' + esc(P(p.vote).name) : 'No votó') + '</small></b><u>' + pts(p.pts) + '<small>' + (p.gain ? '+' + p.gain : 'sin sumar') + '</small></u></div>';
  }).join('') + '</div><h2 class="ask">Así quedó la topera</h2>' + board(false) + '<div class="bar">' + (amHost() ? (S.missing ? '<p>' + esc(S.missing) + '</p>' : '') + '<div class="row"><button class="btn b2" data-act="lobby">Volver a la sala</button><button class="btn" data-act="start"' + (S.missing ? ' disabled' : '') + '>Otra partida</button></div>' : '<p style="margin:0">' + esc(hostName()) + ' puede empezar otra partida.</p>') + '</div></div>';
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
    if (/^(turn|look|meet|vote)$/.test(S.phase)) h += '<button class="btn b2" data-act="unlock">' + (S.phase === 'vote' || S.phase === 'meet' ? 'Cerrar la votación' : 'Saltar el turno de ' + esc(P(S.cur).name)) + '</button>';
    if (pl) h += '<button class="btn b2" data-act="end">Dejar esta partida a medias</button>';
    else if (S.players.some(function (p) { return p.pts; })) h += '<button class="btn b2" data-act="reset">Poner los puntos a cero</button>';
    if (!isLocal) h += '<h3 style="margin:24px 0 8px">Si alguien se ha ido</h3>' + S.players.filter(function (p) { return p.id !== S.me.id; }).map(function (p) { return '<button class="btn alt" data-act="kick" data-id="' + p.id + '">Quitar a ' + esc(p.name) + (p.online ? '' : ' (sin conexión)') + '</button>'; }).join('');
  } else h += '<button class="btn b2" data-act="leave">Dejar la partida</button>';
  if (A) h += '<button class="btn alt" data-act="exit">Salir al inicio</button>';
  overlay('Menú', h);
}
function confirmBox(text, a, d) { overlay(text, '<button class="btn" data-act="' + a + '" ' + (d || '') + '>Sí</button>', 'No'); }
function leaveQ() { return amHost() && !isLocal ? '¿Salir? La partida se cerrará para todo el mundo.' : '¿Salir de la partida?'; }

/* ---------- toques ---------- */
/** Con un solo móvil, un doble toque no debe votar también por la siguiente persona. */
function tooSoon() { var n = Date.now(), t = isLocal && n - tapAt < 600; if (!t) tapAt = n; return t; }
function play(o, keep) { o.by = S.cur; act(o, isLocal && !keep ? function () { look(''); } : null); }
document.addEventListener('click', function (e) {
  sound();
  if ($('fx').innerHTML) { endFx(); return; }
  var b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  var k = b.dataset.act, id = b.dataset.id, n = +b.dataset.n, w = b.dataset.w;
  if (k === 'join') doJoin();
  else if (k === 'oclose') closeOv();
  else if (k === 'look') askCards(id);
  else if (k === 'key') { if (!pad || busy) return; if (w === '←') pad.v = pad.v.slice(0, -1); else if (pad.v.length < 4) pad.v += w; padType(); if (pad.mode === 'ask' && pad.v.length === 4) openCards(pad.id, pad.v); }
  else if (k === 'pinok') { if (pad.v.length === 4) setPin(pad.v); }
  else if (k === 'nopin') setPin('');
  else if (k === 'forgot') {
    if (S.phase === 'deal') showPad(pad.id, 'new');
    else confirmBox('Sin PIN no puedes ver tus cartas. ¿Tiras una al azar y pasas el turno?', 'unlock');
  }
  else if (k === 'pincfg') act({ a: 'host.config', pin: !!n });
  else if (k === 'size') act({ a: 'host.config', size: n });
  else if (k === 'seen') { if (!S.hand) return; peek = ''; act({ a: 'seen' }, function () { look(''); }); }
  else if (k === 'role') showRole();
  else if (k === 'card') {
    var i = sel.indexOf(n), max = P(S.cur).busy ? 2 : 1;
    spot = null;
    if (i >= 0) sel.splice(i, 1); else { if (sel.length >= max) sel.shift(); sel.push(n); }
    draw();
  }
  else if (k === 'cell') {
    var r = +b.dataset.r, c = +b.dataset.c, f = S.fits[sel[0]].filter(function (x) { return x[0] === r && x[1] === c; })[0];
    if (spot && spot.r === r && spot.c === c) spot.i = (spot.i + 1) % spot.rots.length; else spot = { r: r, c: c, i: 0, rots: f ? f[2] : [0] };
    draw();
  }
  else if (k === 'go') {
    if (!spot || sel.length !== 1) return;
    var t = S.hand[sel[0]];
    if (t === 'olfato') play({ a: 'trick', i: sel[0], f: spot.c / ((S.cols - 1) / 2) }, true);
    else if (t === 'derrumbe') play({ a: 'trick', i: sel[0], r: spot.r, c: spot.c });
    else play({ a: 'place', i: sel[0], r: spot.r, c: spot.c, rot: spot.rots[spot.i] });
  }
  else if (k === 'aim') { t = S.hand[sel[0]]; overlay(t === 'nana' ? '¿A quién le cantas la nana?' : '¿A quién despiertas?', who(targets(t), 'aim2'), 'Volver', true); }
  else if (k === 'aim2') { closeOv(); play({ a: 'trick', i: sel[0], id: id }); }
  else if (k === 'drop') play({ a: 'discard', cards: sel.slice() });
  else if (k === 'done') play({ a: 'done' });
  else if (k === 'meetq') {
    if (isLocal) overlay('¿Quién convoca la asamblea?', '<p style="margin-bottom:12px">Cada persona puede convocar una por partida.</p>' + who(crew().filter(function (p) { return !p.called; }), 'meet2'), 'Volver', true);
    else confirmBox('¿Convocar una asamblea? Solo puedes hacerlo una vez por partida.', 'meet2');
  }
  else if (k === 'meet2') { closeOv(); act({ a: 'meet', by: id || '' }, isLocal && peek ? function () { look(''); } : null); }
  else if (k === 'ballot') { if (tooSoon()) return; act({ a: 'ballot', id: id, by: isLocal ? crew().filter(function (p) { return !p.voted; })[0].id : '' }); }
  else if (k === 'vote') { if (tooSoon()) return; act({ a: 'vote', id: id, by: isLocal ? crew().filter(function (p) { return !p.voted; })[0].id : '' }); }
  else if (k === 'help') overlay('Chuleta', CHULETA);
  else if (k === 'log') overlay('Qué ha pasado', feed(40));
  else if (k === 'start') { closeOv(); if (isLocal) store('tp_names', S.players.map(function (p) { return p.name; }).join(',')); act({ a: 'host.start' }); }
  else if (k === 'lobby') act({ a: 'host.lobby' });
  else if (k === 'unlock') { closeOv(); peek = ''; act({ a: 'host.unlock' }); }
  else if (k === 'reset') { closeOv(); act({ a: 'host.reset' }); }
  else if (k === 'nadd') addName();
  else if (k === 'nold') act({ a: 'name.add', text: store('tp_names') });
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
  else if (hostKey) join(q.n || store('n') || 'Topo', hostKey);
  else if (store(TK)) { tok = store(TK); listen(); }
  else if (q.n) join(q.n, '');
  draw();
})();

