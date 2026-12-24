'use strict';
var S = null, tok = null, seen = -1, queue = [], ann = null, annT = 0;
var sel = null, shown = false, lastTurn = -1, net = true, win = null, busy = false, joinErr = '', myTurn = false;
var seat = '', role1 = '', nein = {}, secretTurn = -1, cool = 0, hidden = false, pinNow = '', pad = null;   // modo de un solo móvil: seat = quien lo tiene en la mano
var $ = function (i) { return document.getElementById(i); };
var cache = {};
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
function P(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return { name: '?' }; }
function N(id) { return S.me.id === id ? 'tú' : esc(P(id).name); }
function names(a) { return a.map(function (i) { return esc(P(i).name); }).join(', ') || 'Nadie'; }
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
function toast(t) { $('toast').innerHTML = '<div class="toast">' + esc(t) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').innerHTML = ''; }, 3200); }

/* ---------- red ---------- */
var ctl = null, pend = '';
function req(path, body, ms) {
  var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 8000);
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
  if (S && S.local) { if (o.a.indexOf('host.')) o.as = seat || S.pres; o.turn = S.turn; }
  else if (S && o.a.indexOf('host.') && o.a !== 'ready' && o.a !== 'vote' && o.a !== 'leave') o.turn = S.turn;
  req('act', o).then(function (r) { busy = false; if (S && S.local && seat) table(); if (then) then(r); }, function (e) { busy = false; toast(e.code ? e.message : 'No hay conexión con el anfitrión.'); });
}
var loopId = 0;
function poll(id) {
  if (!tok || id !== loopId) return;
  req('poll?v=' + (S ? S.v : 0) + (seat ? '&as=' + seat.slice(1) : ''), null, 22000).then(function (s) {
    if (id !== loopId) return;
    net = true; update(s); poll(id);
  }, function (e) {
    if (id !== loopId) return;
    if (e.code === 403) { tok = null; S = null; store('sh_tok', null); joinErr = e.message; cache = {}; win = null; queue = []; ann = null; seen = -1; if (pend) { var n = pend; pend = ''; joinErr = ''; join(n, ''); } draw(); return; }
    net = false; draw();
    setTimeout(function () { poll(id); }, 1200);
  });
}
// Un solo móvil: al abrir el sitio de alguien se pide su información; al cerrarlo se tapa antes de nada
function open1(id, why) { if ((!why && Date.now() < cool) || busy) return; seat = id; role1 = why || ''; hidden = true; S.v = 0; sel = null; shown = true; win = null; draw(); listen(); }
function table() { seat = ''; pinNow = ''; pad = null; role1 = ''; hidden = true; S.v = 0; sel = null; win = null; roleHtml.on = false; cool = Date.now() + 700; draw(); listen(); }
function human(id) { return !P(id).bot; }
function ctl1() { return S.local && !seat && ['nominate', 'veto', 'investigate', 'special', 'kill'].indexOf(S.phase) >= 0 && human(S.pres) ? S.pres : S.me.id; }
// A quién hay que pasarle el móvil porque le toca algo secreto
function pass() {
  if (!S.local || seat) return null;
  var p = S.phase, l = [], w = '';
  if (p === 'roles') { l = S.players.filter(function (x) { return !x.ready; }); w = 'ver mi rol'; }
  else if (p === 'night' || p === 'debate') return null;
  else if (p === 'vote' && secretTurn === S.turn) { l = S.players.filter(function (x) { return !x.dead && !x.voted && !x.bot; }); w = 'votar'; }
  else if (p === 'presDiscard' || p === 'peek') { l = [P(S.pres)]; w = 'ver las leyes'; }
  else if (p === 'investigated') { l = [P(S.pres)]; w = 'ver su afiliación'; }
  else if (p === 'chanEnact') { l = [P(S.chan)]; w = 'ver las leyes'; }
  l = l.filter(function (x) { return !x.bot; });
  return l.length ? { id: l[0].id, w: w, left: l.length } : null;
}
function listen() { loopId++; if (ctl) ctl.abort(); poll(loopId); }
document.addEventListener('visibilitychange', function () { if (document.hidden) { if (seat) table(); } else if (tok) { if (S) S.v = 0; listen(); } });

function join(name, key) {
  if (busy) return;
  busy = true;
  req('join', { name: name, key: key || '' }).then(function (r) {
    busy = false; tok = r.token; store('sh_tok', tok); store('sh_name', name); joinErr = ''; listen();
  }, function (e) { busy = false; joinErr = e.code ? e.message : 'No hay conexión con el anfitrión.'; draw(); });
}

/* ---------- estado ---------- */
function need() {
  if (!S) return false;
  var m = S.me, p = S.phase, iP = S.pres === m.id, iC = S.chan === m.id;
  if (p === 'roles') return !m.ready;
  if (p === 'night') return m.host;
  if (m.dead || p === 'debate') return false;
  if (p === 'vote') return m.vote === undefined;
  if (p === 'chanEnact') return iC;
  return iP && ['nominate', 'presDiscard', 'veto', 'peek', 'investigate', 'investigated', 'special', 'kill'].indexOf(p) >= 0;
}
function update(s) {
  if (s.local) { if ((s.me.id || '') !== seat) return; hidden = false; }
  if (S && S.phase === 'debate' && s.phase !== 'debate' && S.me.host) beep(2);
  S = s; pend = '';
  if (s.phase === 'debate') { deb.end = s.left < 0 ? 0 : Date.now() + s.left; clearInterval(deb.t); deb.t = setInterval(clock, 250); } else clearInterval(deb.t);
  if (s.phase !== 'night' && night.i >= 0) nightStop();
  if (s.phase === 'lobby' && s.me.host && !update.cfg) { update.cfg = 1; var c = null; try { c = JSON.parse(store('sh_cfg')); } catch (e) { } if (c) { c.a = 'host.config'; setTimeout(function () { act(c); }, 0); } }
  if (s.turn !== lastTurn) { lastTurn = s.turn; sel = null; shown = !!(s.local && seat); nein = {}; if (win === 'role' && s.phase === 'nominate') win = null; }
  var last = s.events.length ? s.events[s.events.length - 1].n : 0;
  if (seen < 0) seen = last;                              // al recargar no se repite lo ya pasado
  if (s.phase === 'lobby') { seen = last; queue = []; ann = null; clearTimeout(annT); }
  s.events.forEach(function (e) { if (e.n > seen) { seen = e.n; if (e.t === 'pin' && S.local) toast('Han fallado tres veces el PIN de ' + P(e.id).name + '.'); if (['vote', 'policy', 'kill', 'special', 'investigate', 'veto'].indexOf(e.t) >= 0) queue.push(e); } });
  var t = need();
  if (t && !myTurn && !s.local && navigator.vibrate) try { navigator.vibrate(90); } catch (e) { }
  myTurn = t;
  if (!ann) nextAnn();
  draw();
}
function nextAnn() {
  clearTimeout(annT);
  ann = queue.shift() || null;
  if (ann && !(S && S.local)) annT = setTimeout(function () { nextAnn(); draw(); }, ann.t === 'vote' ? 5200 : 4200);
}

/* ---------- debate ---------- */
var deb = { end: 0, t: 0, beeped: 0 }, snd = null;
function left() { return Math.max(0, Math.ceil((deb.end - Date.now()) / 1000)); }
function mmss(n) { return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }
function clock() {
  var e = $('tm'); if (!e || !deb.end) return;
  var n = left(); e.textContent = mmss(n); e.className = 'tm' + (n <= 10 ? ' end' : '');
  if (n === 10 && deb.beeped !== S.turn && S.me.host) { deb.beeped = S.turn; beep(1); }
}
function beep(n) {
  try {
    snd = snd || new (window.AudioContext || window.webkitAudioContext)();
    for (var i = 0; i < n; i++) { var o = snd.createOscillator(), g = snd.createGain(), t = snd.currentTime + i * .28; o.frequency.value = 660; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(snd.destination); o.start(t); o.stop(t + .24); }
  } catch (e) { }
}

/* ---------- reconocimiento con los ojos cerrados ---------- */
var VOZ = {
  a: 'Cierren todos los ojos y pongan un puño delante, sobre la mesa.',
  b1: 'Hitler, mantén los ojos cerrados y levanta el pulgar. Fascista, abre los ojos y mira quién es Hitler.',
  bn: 'Hitler, mantén los ojos cerrados y levanta el pulgar. Fascistas, abran los ojos y reconózcanse. El del pulgar levantado es Hitler.',
  bh: 'Fascista y Hitler, abran los ojos y reconózcanse. Hitler, levanta el pulgar.',
  c1: 'Fascista, cierra los ojos. Hitler, baja el pulgar.',
  cn: 'Fascistas, cierren los ojos. Hitler, baja el pulgar.',
  ch: 'Fascista y Hitler, cierren los ojos. Hitler, baja el pulgar.',
  d: 'Abran todos los ojos. Empieza la partida.'
};
var night = { i: -1, t: 0, au: null };
function nightSteps() { var n = S.players.length, k = n <= 6 ? (S.cfg.hitlerKnows ? 'h' : '1') : 'n'; return [['a', 8], ['b' + k, k === 'n' ? 19 : 16], ['c' + k, 9], ['d', 0]]; }
function say(k) {
  if (night.au) { night.au.pause(); night.au = null; }
  var ok = false;
  try { ok = !!(window.App && App.decir && App.decir(VOZ[k])); } catch (e) { }
  if (!ok) { night.au = new Audio('audio/' + k + '.mp3'); var p = night.au.play(); if (p) p.catch(function () { }); }
}
function nightGo(i) {
  clearTimeout(night.t);
  night.i = i;
  var s = nightSteps()[i]; say(s[0]); draw();
  if (s[1]) night.t = setTimeout(function () { nightGo(i + 1); }, s[1] * 1000 * (window.RAPIDO || 1));
}
function nightStop() { clearTimeout(night.t); night.i = -1; if (night.au) { night.au.pause(); night.au = null; } try { if (window.App && App.callar) App.callar(); } catch (e) { } }

/* ---------- iconos ---------- */
var I = {
  peek: '<path d="M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 16.5l8 4 8-4"/>',
  investigate: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21" stroke-width="3"/>',
  special: '<path d="M3 17l2-9 4 4 3-7 3 7 4-4 2 9z"/>',
  kill: '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'
};
var PN = { peek: 'Ver las 3 próximas leyes', investigate: 'Investigar afiliación', special: 'Elección especial', kill: 'Ejecutar a un jugador' };
function ic(k) { return I[k] ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="' + PN[k] + '">' + I[k] + '</svg>' : ''; }

/* ---------- pintar ---------- */
function draw() {
  if (!S) return drawJoin();
  if (S.local && hidden) { shell('hid', '<div id="nb"></div>'); put('nb', netbar()); put('ov', ''); return; }
  if (S.phase === 'lobby') { if (S.local) drawNames(); else drawLobby(); } else drawGame();
  drawOv();
}
function shell(kind, html) { if (kind !== 'game') $('app').className = ''; if (cache.shell !== kind) { cache = { shell: kind }; $('app').innerHTML = html; } }
function drawJoin() {
  if (tok) { shell('load', '<div class="enter"><img class="logo" src="img/logo.webp" alt="Secret Hitler"><p style="text-align:center" id="ld"></p></div>'); put('ld', net ? 'Conectando…' : 'No se encuentra al anfitrión. Comprueben que están en la misma wifi y que su app sigue abierta.'); put('ov', ''); return; }
  put('ov', '');
  shell('join', '<form class="enter" id="jf"><img class="logo" src="img/logo.webp" alt="Secret Hitler"><div id="je"></div><label for="nm">Tu nombre</label><input class="field" id="nm" maxlength="14" autocomplete="off" placeholder="Como te conocen en la mesa"><button class="btn" style="margin-top:14px">Entrar en la sala</button></form>');
  if (cache.je === undefined) $('nm').value = store('sh_name') || '';
  put('je', joinErr ? '<div class="err">' + esc(joinErr) + '</div>' : '');
}
function netbar() { return net ? '' : '<div class="net">Sin conexión con el anfitrión. Reintentando…</div>'; }
var qrC = {};
function qr(u) { if (!qrC[u]) { var q = qrcode(0, 'M'); q.addData(u); q.make(); qrC[u] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="white"/g, 'fill="#FBF1DC"').replace(/fill="black"/g, 'fill="#2A2630"'); } return qrC[u]; }
function invite() {
  var u = S.urls && S.urls[0];
  if (!u) return '<div class="qr"><div><b>Este móvil no está en ninguna red</b><p>Conéctalo a una wifi o activa su punto de acceso para que los demás puedan entrar.</p></div></div>';
  return '<div class="qr">' + qr(u) + '<div><b>Únanse desde la misma wifi</b><p>Escaneen el código con la cámara. También vale un iPhone o un ordenador.</p><div class="u">' + esc(u.replace('http://', '')) + '</div></div></div>';
}
function drawLobby() {
  shell('lobby', '<div id="nb"></div><div class="top"><b>Sala</b><div class="tools"><button class="chipb" data-w="cfg" id="cb">Ajustes</button><button class="chipb" data-w="rules">Reglas</button><button class="chipb" data-a="exit">Salir</button></div></div><div class="scroll"><div class="lobby"><div id="inv"></div><div class="list" id="ls"></div></div></div><div class="bar" id="br"></div>');
  put('nb', netbar()); put('inv', invite()); $('cb').style.display = S.me.host ? '' : 'none';
  var h = S.me.host, n = S.players.length;
  put('ls', '<h3>' + n + (n === 1 ? ' jugador' : ' jugadores') + '</h3>' + S.players.map(function (p, i) {
    return '<div class="li"><b>' + esc(p.name) + '</b><span class="i">' + (p.id === S.me.id ? 'tú' : p.host ? 'anfitrión' : p.bot ? 'máquina' : p.online ? '' : 'desconectado') + '</span>' +
      (h && i > 0 ? '<button class="ic" data-a="up" data-id="' + p.id + '" aria-label="Subir a ' + esc(p.name) + '">↑</button>' : '') +
      (h && p.id !== S.me.id ? '<button class="ic" data-a="remove" data-id="' + p.id + '" aria-label="Quitar a ' + esc(p.name) + '">×</button>' : '') + '</div>';
  }).join('') + (h && n < 10 ? '<button class="add" data-a="bot">Añadir un jugador de la máquina</button>' : '') +
    '<p class="small" style="margin-top:12px">' + (h ? 'Ordena la lista como están sentados: la presidencia pasa hacia abajo. Deja esta app abierta durante la partida.' : 'La presidencia pasa en el orden de la lista. ' + cfgText()) + '</p>');
  put('br', h ? '<button class="btn" data-a="start"' + (n < 5 ? ' disabled' : '') + '>' + (n < 5 ? 'Faltan ' + (5 - n) + ' para empezar' : 'Empezar la partida') + '</button>'
    : '<p style="text-align:center">' + names(S.players.filter(function (p) { return p.host; }).map(function (p) { return p.id; })) + ' empezará la partida cuando estén todos.</p>');
}
function drawNames() {
  shell('names', '<div id="nb"></div><div class="top"><b>Un móvil</b><div class="tools"><button class="chipb" data-w="cfg">Ajustes</button><button class="chipb" data-w="rules">Reglas</button><button class="chipb" data-a="exit">Salir</button></div></div><div class="scroll"><div class="lobby"><form id="nf"><label for="pn1">¿Quién juega?</label><div class="addp"><input class="field" id="pn1" maxlength="14" autocomplete="off" enterkeyhint="done" placeholder="Nombre"><button class="btn">Añadir</button></div></form><div class="list" id="ls"></div></div></div><div class="bar" id="br"></div>');
  put('nb', netbar());
  var n = S.players.length, old = [];
  try { old = JSON.parse(store('sh_names') || '[]'); } catch (e) { }
  put('ls', (n ? '<h3>' + n + (n === 1 ? ' jugador' : ' jugadores') + '</h3>' : '') + S.players.map(function (p, i) {
    return '<div class="li"><b>' + esc(p.name) + '</b>' + (p.bot ? '<span class="i">máquina</span>' : '') + (i ? '<button class="ic" data-a="up" data-id="' + p.id + '" aria-label="Subir a ' + esc(p.name) + '">↑</button>' : '') +
      '<button class="ic" data-a="remove" data-id="' + p.id + '" aria-label="Quitar a ' + esc(p.name) + '">×</button></div>';
  }).join('') + (!n && old.length ? '<button class="add" data-a="last" style="padding:8px 14px">Los de la última vez: ' + esc(old.join(', ')) + '</button>' : '') +
    (n < 10 ? '<button class="add" data-a="bot">Añadir un jugador de la máquina</button>' : '') +
    '<p class="small" style="margin-top:12px">Ordena la lista como están sentados: la presidencia pasa hacia abajo.</p>');
  put('br', '<button class="btn" data-a="start"' + (n < 5 ? ' disabled' : '') + '>' + (n < 5 ? (n === 4 ? 'Falta 1' : 'Faltan ' + (5 - n)) + ' para empezar' : 'Empezar la partida') + '</button>');
}
function board() {
  var i, l = '', f = '', tr = '';
  for (i = 1; i <= 5; i++) l += i <= S.lib ? '<div class="slot on"><img src="img/ley_L.webp" alt="Ley liberal"></div>' : '<div class="slot"></div>';
  for (i = 1; i <= 6; i++) f += i <= S.fas ? '<div class="slot on"><img src="img/ley_F.webp" alt="Ley fascista"></div>' : '<button class="slot' + (i > 3 ? ' hot' : '') + '" data-a="pw" data-id="' + (i === 6 ? 'win' : S.powers[i - 1]) + '">' + ic(S.powers[i - 1]) + '</button>';
  for (i = 1; i <= 3; i++) tr += '<i class="' + (i <= S.tracker ? 'on' : '') + '"></i>';
  return '<div class="track lib"><div class="end slot"><img src="img/emb_L.webp" alt="Liberales"></div>' + l + '</div><div class="track fas"><div class="end slot"><img src="img/emb_F.webp" alt="Fascistas"></div>' + f + '</div>' +
    '<div class="meta"><span class="trk' + (S.tracker === 2 ? ' warn' : '') + '">' + tr + '&nbsp;Rechazos seguidos</span><span>Mazo ' + S.deck + ' · Descartes ' + S.discard + '</span></div>';
}
function canPick(p) {
  var ph = S.phase;
  if (S.pres !== ctl1() || S.me.dead) return false;
  if (ph === 'nominate') return p.eligible;
  if (p.dead || p.id === S.me.id) return false;
  return ph === 'special' || ph === 'kill' || (ph === 'investigate' && !p.investigated);
}
var RN = { liberal: 'Liberal', fascist: 'Fascista', hitler: 'Hitler' };
function seats() {
  return S.players.map(function (p) {
    var pr = S.pres === p.id, ch = S.chan === p.id, sub = [], over = S.phase === 'over', can = canPick(p), k = S.me.known[p.id];
    if (p.dead) sub.push('ejecutado');
    if (pr) sub.push(S.phase === 'debate' ? 'presidente' : S.phase === 'nominate' || S.phase === 'vote' ? 'candidato' : 'presidente');
    else if (ch) sub.push(S.phase === 'vote' ? 'candidato' : 'canciller');
    else if (S.phase === 'nominate' && !p.dead && !p.eligible) sub.push('estuvo en el gobierno');
    if (over) sub = [RN[p.role]].concat(p.dead ? ['ejecutado'] : []);
    else if (!p.dead && p.auto) sub.push('juega la máquina');
    else if (!p.dead && !p.online) sub.push('desconectado');
    if (!over && k) sub.push(k === 'L' ? 'es liberal' : 'es fascista');
    else if (!over && p.cleared && !p.dead) sub.push('no es Hitler');
    var tag = over ? '<i class="pt ' + (p.role === 'liberal' ? 'L' : p.role === 'hitler' ? 'H' : 'F') + '"></i>' : pr ? '<i class="tag p" style="font-style:normal" title="Presidente">P</i>' : ch ? '<i class="tag c" style="font-style:normal" title="Canciller">C</i>' : '';
    var v = S.phase === 'vote' && !p.dead ? (p.voted ? '<i class="tag ok" style="font-style:normal" title="Ya ha votado">✓</i>' : '<i class="tag wait" title="Falta su voto"></i>') : S.phase === 'roles' || (S.phase === 'debate' && !S.local && !p.dead && !p.bot) ? (p.ready ? '<i class="tag ok" style="font-style:normal">✓</i>' : '<i class="tag wait"></i>') : '';
    var tog = S.local && !seat && S.phase === 'vote' && secretTurn !== S.turn && !p.dead && !p.bot;
    if (tog) return '<button data-a="tog" data-id="' + p.id + '" aria-pressed="' + !!nein[p.id] + '" class="seat tog"><span class="n"><b>' + esc(p.name) + '</b>' + (sub.length ? '<span>' + sub.join(' · ') + '</span>' : '') + '</span><i class="vt' + (nein[p.id] ? ' no' : '') + '" style="font-style:normal">' + (nein[p.id] ? 'nein' : 'ja') + '</i></button>';
    var cls = 'seat' + (p.id === S.me.id ? ' me' : '') + (p.dead ? ' dead' : '') + (p.online ? '' : ' off') + (can ? ' can' : '') + (sel === p.id ? ' sel' : '');
    return (can ? '<button data-a="pick" data-id="' + p.id + '"' : '<div') + ' class="' + cls + '">' + tag + '<span class="n"><b>' + esc(p.name) + '</b>' + (sub.length ? '<span>' + sub.join(' · ') + '</span>' : '') + '</span>' + v + (can ? '</button>' : '</div>');
  }).join('');
}
function laws(cards, pick, verb) {
  if (!shown) { var b = ''; for (var i = 0; i < cards.length; i++) b += '<div class="law"><div class="back"><span>LEY</span></div></div>'; return '<div class="laws">' + b + '</div><button class="btn ink go" data-a="show">Ver las leyes sin que nadie mire</button>'; }
  return '<div class="laws">' + cards.split('').map(function (c, i) {
    var im = '<img src="img/ley_' + c + '.webp" alt="Ley ' + (c === 'L' ? 'liberal' : 'fascista') + '">';
    return pick ? '<button class="law' + (sel === i ? ' sel' : '') + '" data-a="law" data-i="' + i + '" aria-pressed="' + (sel === i) + '">' + im + '</button>' : '<div class="law">' + im + '</div>';
  }).join('') + '</div>' + (pick ? '<button class="btn go" data-a="' + pick + '"' + (sel === null ? ' disabled' : '') + '>' + verb + '</button>' : '');
}
function panel() {
  var m = S.me, p = S.phase, me1 = ctl1(), iP = S.pres === me1, iC = S.chan === m.id, pr = N(S.pres), ch = N(S.chan), to = pass(), h = function (t, s) {
    if (S.local && !seat && iP && p !== 'over') t = pr + ': ' + t.charAt(0).toLowerCase() + t.slice(1); return '<h2>' + t + '</h2>' + (s ? '<p>' + s + '</p>' : ''); };
  var who = sel && typeof sel === 'string' ? esc(P(sel).name) : '';
  var go = function (a, t) { return '<button class="btn go" data-a="' + a + '"' + (who ? '' : ' disabled') + '>' + t + '</button>'; };
  if (p === 'over') {
    var L = S.winner === 'L', why = { policies: L ? 'Han aprobado cinco leyes liberales.' : 'Han aprobado seis leyes fascistas.', hitlerDead: 'Hitler ha sido ejecutado.', hitlerChan: 'Hitler ha llegado a canciller.' }[S.reason];
    return '<div class="final"><img src="img/emb_' + S.winner + '.webp" alt=""><h2>Ganan los ' + (L ? 'liberales' : 'fascistas') + '</h2><p>' + why + (S.local ? '' : ' ' + ((m.role === 'liberal') === L ? 'Estabas en el bando ganador.' : 'Tu bando ha perdido.')) + '</p></div>' +
      (m.host ? '<button class="btn go" data-a="again">Jugar otra partida</button>' : '<p style="text-align:center">El anfitrión puede empezar otra partida.</p>');
  }
  if (to) {
    var nm = esc(P(to.id).name);
    return '<div class="pass"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="10" height="18" rx="2"/><path d="M16 12h6M19 9l3 3-3 3"/></svg><div><h2>Pasa el móvil a ' + nm + '</h2><p>' + (p === 'roles' || p === 'vote' ? (to.left === 1 ? 'Es la última persona.' : 'Después ' + (to.left === 2 ? 'queda 1 persona.' : 'quedan ' + (to.left - 1) + ' personas.')) : p === 'presDiscard' ? 'Verá tres leyes y descartará una.' : p === 'chanEnact' ? (S.vetoRefused ? 'Veto rechazado: tiene que aprobar una ley.' : 'Recibe dos leyes y aprueba una.') : 'Solo lo puede ver quien preside.') + '</p></div></div><button class="btn ink go" data-a="open" data-id="' + to.id + '">Soy ' + nm + ', ' + to.w + '</button>';
  }
  if (p === 'vote' && S.local && !seat) {
    var hs = S.players.filter(function (x) { return !x.dead && !x.bot; }), no = hs.filter(function (x) { return nein[x.id]; }).length;
    return h('¿Aprueban este gobierno?', 'Presidente: <b>' + esc(P(S.pres).name) + '</b> · Canciller: <b>' + esc(P(S.chan).name) + '</b>') + '<p>Voten a la vez con el pulgar arriba o abajo. Luego toca a quien haya votado nein.</p>' +
      (hs.length ? '<button class="btn go" data-a="votes">Registrar: ' + (hs.length - no) + ' ja, ' + no + ' nein</button><button class="btn alt" data-a="secret">Pasar el móvil y votar en secreto</button>' : '');
  }
  if (p === 'night') {
    if (!m.host) return h('Cierra los ojos', 'Escucha el móvil de ' + esc((S.players.filter(function (x) { return x.host; })[0] || {}).name || 'quien organiza') + ' y haz lo que diga.');
    if (night.i < 0) return h('Ahora, reconózcanse', 'Una voz irá guiando: los fascistas abrirán los ojos y Hitler levantará el pulgar' + (S.cfg.hitlerKnows && S.players.length <= 6 ? '.' : ' sin ver a nadie.') + ' Sube el volumen y deja el móvil en el centro.') + '<button class="btn go" data-a="nstart">Empezar</button><button class="btn alt" data-a="nend">Saltar este paso</button>';
    var st = nightSteps()[night.i];
    return h(VOZ[st[0]]) + (night.i === 3 ? '<button class="btn go" data-a="nend">Continuar</button><button class="btn alt" data-a="nstart">Repetirlo</button>' : '<div class="nb"><i style="animation-duration:' + st[1] + 's"></i></div><button class="btn alt" data-a="nstart">Volver a empezar</button>');
  }
  if (p === 'debate') {
    var al = S.players.filter(function (x) { return !x.dead && !x.bot; }), rd = al.filter(function (x) { return x.ready; }).length;
    var nx = S.next ? { peek: 'verá las tres próximas leyes', investigate: 'investigará a alguien', special: 'elegirá al próximo presidente', kill: 'ejecutará a alguien' }[S.next] : '';
    return '<div class="dbh"><h2>Debate</h2>' + (S.cfg.debate > 0 ? '<b id="tm" class="tm">' + '</b>' : '') + '</div><p>' + (nx ? 'Después, ' + esc(P(S.pres).name) + ' ' + nx + '.' : 'Presidente y canciller: cuenten qué leyes han visto. Se puede mentir.') + '</p>' +
      (S.local || m.dead ? '' : '<button class="btn go" data-a="rdy"' + (m.ready ? ' disabled' : '') + '>' + (m.ready ? 'Esperando a los demás' : 'Listo para seguir') + ' (' + rd + ' de ' + al.length + ')</button>') +
      (m.host ? '<div class="row' + (S.local ? ' go' : '') + '" style="margin-top:' + (S.local ? 14 : 10) + 'px">' + (S.cfg.debate > 0 ? '<button class="btn alt" data-a="more">+1 minuto</button>' : '') + '<button class="btn' + (S.local ? '' : ' alt') + '" data-a="skip">' + (S.cfg.debate > 0 ? 'Saltar' : 'Terminar el debate') + '</button></div>' : '');
  }
  if (p === 'roles') {
    var w = S.players.filter(function (x) { return !x.ready; }).length;
    return m.ready ? h('Listo', 'Faltan ' + w + (w === 1 ? ' persona' : ' personas') + ' por ver su rol.') : h('Mira tu rol en secreto', 'Que nadie vea tu pantalla.') + '<button class="btn go" data-w="role">Ver mi rol</button>';
  }
  if (m.dead && p !== 'debate') return h('Has sido ejecutado', 'No puedes votar ni hablar sobre la partida. No digas tu rol.');
  if (p === 'nominate') return iP ? h('Elige a tu canciller', 'Toca un nombre de la lista. Pueden hablarlo antes.') + go('nominate', who ? 'Proponer a ' + who : 'Elige a alguien') : h(pr + ' está eligiendo canciller', S.fas >= 3 ? 'Cuidado: si Hitler sale elegido canciller, ganan los fascistas.' : 'Debatan a quién quieren.');
  if (p === 'vote') {
    var d = S.players.filter(function (x) { return !x.dead; }), v = d.filter(function (x) { return x.voted; }).length, me = m.vote;
    return h('¿Apruebas este gobierno?', 'Presidente: <b>' + esc(P(S.pres).name) + '</b> · Canciller: <b>' + esc(P(S.chan).name) + '</b>') +
      '<div class="ballots' + (me === undefined ? '' : ' done') + '"><button class="ballot ja' + (me === true ? ' on' : '') + '" data-a="ja" aria-pressed="' + (me === true) + '"><img src="img/ja.png" alt="Ja">SÍ</button><button class="ballot nein' + (me === false ? ' on' : '') + '" data-a="nein" aria-pressed="' + (me === false) + '"><img src="img/nein.png" alt="Nein">NO</button></div>' +
      '<p style="text-align:center;margin-top:10px">' + (me === undefined ? 'Han votado ' + v + ' de ' + d.length + '.' : 'Han votado ' + v + ' de ' + d.length + '. Puedes cambiar tu voto hasta que voten todos.') + '</p>';
  }
  if (p === 'presDiscard') return iP ? h('Descarta una ley', 'Las otras dos pasan a ' + ch + '.') + laws(S.cards, 'discard', 'Descartar esta') : h(pr + ' está viendo tres leyes', 'Descarta una y pasa dos a ' + (iC ? 'ti' : ch) + '. Nadie puede hablar hasta que se apruebe una ley.');
  if (p === 'chanEnact') return iC ? h('Aprueba una ley', S.vetoRefused ? 'El presidente ha rechazado el veto: tienes que aprobar una.' : 'La otra se descarta en secreto.') + laws(S.cards, 'enact', 'Aprobar esta') + (S.canVeto && shown ? '<button class="btn alt" data-a="veto">Proponer el veto</button>' : '') : h(ch + ' está eligiendo una ley', 'Ha recibido dos leyes del presidente.');
  if (p === 'veto') return iP ? h(S.local ? '¿aceptas el veto de ' + ch + '?' : ch + ' propone el veto', 'Si aceptas, se tiran las dos leyes y cuenta como gobierno rechazado.') + '<div class="row go"><button class="btn ink" data-a="vno">Rechazar</button><button class="btn" data-a="vyes">Aceptar</button></div>' : h((iC ? 'Has propuesto' : ch + ' propone') + ' el veto', (iP ? '' : pr + ' tiene que aceptarlo o rechazarlo.'));
  if (p === 'peek') return iP ? h('Las tres próximas leyes', 'Solo las ves tú. Cuenta lo que quieras.') + laws(S.cards) + (shown ? '<button class="btn go" data-a="done">Listo</button>' : '') : h(pr + ' está viendo las tres próximas leyes');
  if (p === 'investigate') return iP ? h('Investiga a alguien', 'Verás si es liberal o fascista. Hitler aparece como fascista.') + go('target', who ? 'Investigar a ' + who : 'Elige a alguien') : h(pr + ' va a investigar a alguien', 'Verá su afiliación en secreto.');
  if (p === 'investigated') {
    if (!iP) return h(pr + ' está viendo ' + (S.target === m.id ? 'tu afiliación' : 'la afiliación de ' + esc(P(S.target).name)), 'Puede decir la verdad o mentir.');
    var k = m.known[S.target];
    return shown ? '<div style="text-align:center"><img src="img/emb_' + k + '.webp" alt="" style="width:120px;margin:0 auto 8px">' + h(esc(P(S.target).name) + ' es ' + (k === 'L' ? 'liberal' : 'fascista'), 'Solo lo sabes tú. Cuenta lo que quieras.') + '</div><button class="btn go" data-a="done">Listo</button>'
      : h('Afiliación de ' + esc(P(S.target).name), 'Que nadie vea tu pantalla.') + '<button class="btn ink go" data-a="show">Ver su afiliación</button>';
  }
  if (p === 'special') return iP ? h('Elige al próximo presidente', 'Puede ser cualquiera. Después, el turno vuelve al orden normal.') + go('target', who ? 'Elegir a ' + who : 'Elige a alguien') : h(pr + ' está eligiendo al próximo presidente');
  if (p === 'kill') return iP ? h('Ejecuta a un jugador', 'Quedará fuera de la partida. Si es Hitler, ganan los liberales.') + go('kill', who ? 'Ejecutar a ' + who : 'Elige a alguien') : h(pr + ' va a ejecutar a alguien', 'Es el momento de convencerle.');
  return '';
}
function drawGame() {
  shell('game', '<div id="nb"></div><div class="top"><b id="rd"></b><div class="tools"><button class="chipb" data-a="roles" id="rb"></button><button class="chipb" data-w="menu">Más</button></div></div><div class="scroll"><div class="board" id="bd"></div><div class="seats" id="st"></div></div><div class="panel" id="pn" aria-live="polite"></div>');
  put('nb', netbar());
  put('rb', S.local ? (seat ? 'Tapar' : 'Roles') : 'Mi rol');
  put('rd', S.phase === 'over' ? 'Fin de la partida' : S.phase === 'roles' ? 'Reparto de roles' : S.phase === 'night' ? 'Reconocimiento' : 'Ronda ' + S.round);
  $('app').className = S.local && !seat && S.phase === 'vote' && secretTurn !== S.turn ? 'mesa' : '';
  var dark = S.phase === 'night' && night.i >= 0 && night.i < 3 || S.phase === 'night' && !S.me.host;
  if (dark) $('app').className = 'noche';
  put('bd', board()); put('st', seats());
  if (put('pn', panel()) && S.turn !== drawGame.t) { drawGame.t = S.turn; $('pn').scrollTop = 0; }
  clock();
  $('pn').className = 'panel' + (need() ? ' turn' : '');
}

/* ---------- ventanas ---------- */
function annHtml(e) {
  var t = '', a = '';
  if (e.t === 'vote') {
    a = '<div class="mask"><img src="img/' + (e.ok ? 'ja' : 'nein') + '.png" alt=""></div>';
    t = '<h2 style="margin-top:14px">' + (e.ok ? 'Gobierno elegido' : 'Gobierno rechazado') + '</h2><p>Presidente ' + esc(P(e.pres).name) + ', canciller ' + esc(P(e.chan).name) + '</p><div class="votes"><div class="j"><b>JA (' + e.ja.length + ')</b>' + names(e.ja) + '</div><div class="n"><b>NEIN (' + e.nein.length + ')</b>' + names(e.nein) + '</div></div>';
  } else if (e.t === 'policy') {
    a = '<div class="art"><img src="img/ley_' + e.p + '.webp" alt=""></div>';
    t = '<h2>Se aprueba una ley ' + (e.p === 'L' ? 'liberal' : 'fascista') + '</h2><p>' + (e.chaos ? 'Tres gobiernos rechazados: sale la primera ley del mazo, sin poderes.' : 'Presidente ' + esc(P(e.pres).name) + ', canciller ' + esc(P(e.chan).name)) + '</p>';
  } else if (e.t === 'kill') {
    t = '<h2>' + esc(P(e.id).name) + ' ha sido ejecutado</h2><p>' + (e.hitler ? 'Era Hitler.' : 'No era Hitler. Su afiliación sigue siendo secreta.') + '</p>';
  } else if (e.t === 'special') t = '<h2>Elección especial</h2><p>' + esc(P(e.by).name) + ' elige a ' + esc(P(e.id).name) + ' como próximo presidente.</p>';
  else if (e.t === 'investigate') t = '<h2>Investigación</h2><p>' + esc(P(e.by).name) + ' investiga la afiliación de ' + esc(P(e.id).name) + '.</p>';
  else if (e.t === 'veto') t = '<h2>Veto ' + (e.ok ? 'aceptado' : 'rechazado') + '</h2><p>' + (e.ok ? 'Se descartan las dos leyes.' : esc(P(e.chan).name) + ' tiene que aprobar una ley.') + '</p>';
  return '<div class="ov ann" data-a="next"><div class="box">' + a + t + '<button class="tap" data-a="next">Toca para continuar</button></div></div>';
}
function roleHtml() {
  var r = S.me.role, f = S.phase === 'roles' && !S.me.ready;
  if (!roleHtml.on && !S.local) return '<div class="ov"><div class="box"><button class="rolecard roleback" data-a="flip">TU ROL<img src="img/logo.webp" alt="">TOCA</button>' + (f ? '' : '<button class="btn alt" data-w="">Cerrar</button>') + '</div></div>';
  var mates = S.players.filter(function (p) { return p.id !== S.me.id && p.role && S.phase !== 'over'; });
  var t = { liberal: 'Aprueben leyes liberales y encuentren a Hitler.', fascist: 'Haz que Hitler llegue a canciller sin que los descubran.', hitler: 'Parece liberal. Los fascistas saben quién eres.' }[r];
  if (S.night && S.phase === 'roles') t += { liberal: '', fascist: ' Se reconocerán enseguida, con los ojos cerrados para los demás.', hitler: S.cfg.hitlerKnows && S.players.length <= 6 ? ' Cuando lo diga la voz, abre los ojos y levanta el pulgar.' : ' Cuando lo diga la voz, levanta el pulgar sin abrir los ojos.' }[r];
  else if (r === 'hitler' && !mates.length && S.phase !== 'over') t += ' Tú no sabes quiénes son ellos.';
  var vs = S.local && S.me.views > 1 && S.phase !== 'over' ? '<p class="views">Tu rol se ha abierto ' + S.me.views + ' veces, contando esta. Si alguna no fuiste tú, alguien sabe tu PIN.</p>' : '';
  return '<div class="ov"><div class="box"><div class="rolecard"><img src="img/rol_' + r + '.webp" alt="' + RN[r] + '"></div><p style="color:var(--cream)">' + t + '</p>' +
    (mates.length ? '<p>' + (mates.length > 1 ? 'Tus compañeros:' : 'Tu compañero:') + '</p><div class="mates">' + mates.map(function (p) { return '<span class="' + (p.role === 'hitler' ? 'h' : '') + '">' + esc(p.name) + (p.role === 'hitler' ? ' es Hitler' : '') + '</span>'; }).join('') + '</div>' : '') +
    vs + (S.local ? Object.keys(S.me.known).map(function (i) { return '<p>Investigaste a ' + esc(P(i).name) + ': es ' + (S.me.known[i] === 'L' ? 'liberal' : 'fascista') + '.</p>'; }).join('') : '') +
    '<button class="btn" style="margin-top:18px" data-a="' + (f ? 'ready' : 'close') + '">' + (f ? 'Ya lo sé, ocultar' : 'Ocultar') + '</button></div></div>';
}
function histHtml() {
  var h = '', g = 0;
  S.events.forEach(function (e) {
    var x = '';
    if (e.t === 'vote') { g++; x = '<b>' + g + '. ' + esc(P(e.pres).name) + ' y ' + esc(P(e.chan).name) + ': ' + (e.ok ? 'elegidos' : 'rechazados') + '</b><span>Ja: ' + names(e.ja) + '</span><span>Nein: ' + names(e.nein) + '</span>'; }
    else if (e.t === 'policy') x = '<b class="' + e.p + '">Ley ' + (e.p === 'L' ? 'liberal' : 'fascista') + '</b>' + (e.chaos ? ' sacada del mazo' : '');
    else if (e.t === 'kill') x = esc(P(e.by).name) + ' ejecuta a ' + esc(P(e.id).name);
    else if (e.t === 'investigate') x = esc(P(e.by).name) + ' investiga a ' + esc(P(e.id).name);
    else if (e.t === 'special') x = esc(P(e.by).name) + ' elige presidente a ' + esc(P(e.id).name);
    else if (e.t === 'veto') x = 'Veto ' + (e.ok ? 'aceptado' : 'rechazado');
    else if (e.t === 'pin') x = 'Tres intentos fallidos con el PIN de ' + esc(P(e.id).name);
    else if (e.t === 'shuffle') x = 'Se baraja el descarte con el mazo';
    if (x) h = '<div class="hist">' + x + '</div>' + h;
  });
  return h || '<p>Todavía no ha pasado nada.</p>';
}
function sheet(t, b) { return '<div class="ov" data-w=""><div class="box sheet"><h2>' + t + '</h2>' + b + '<button class="btn ink" data-w="">Cerrar</button></div></div>'; }
/* ---------- ajustes ---------- */
function cfgText() {
  var d = S.cfg.debate;
  return (d === 0 ? 'Sin debate tras las leyes.' : d < 0 ? 'Debate sin límite tras cada ley.' : 'Debate de ' + mmss(d) + ' tras cada ley.');
}
function opts(k, l) { return '<div class="opts">' + l.map(function (o) { return '<button data-a="cfg" data-id="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (String(S.cfg[k]) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
function cfgHtml() {
  var lob = S.phase === 'lobby';
  return sheet('Ajustes', '<h3>Debate tras cada ley</h3>' + opts('debate', [[0, 'No'], [60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min'], [-1, 'Sin límite']]) +
    '<p class="sm">Siempre se puede saltar o alargar.' + (lob ? '' : ' El cambio vale desde la próxima ley.') + '</p>' +
    (lob ? '<h3>Reconocerse al empezar</h3>' + opts('ritual', [[true, 'Con ojos cerrados'], [false, 'En la pantalla']]) + '<p class="sm">Con ojos cerrados, una voz guía el reconocimiento. Si juega la máquina, los nombres salen en la carta de rol.</p>' +
      '<h3>Con 5 o 6 jugadores, Hitler…</h3>' + opts('hitlerKnows', [[false, 'No sabe nada'], [true, 'Conoce al fascista']]) + '<p class="sm">El reglamento original usa la segunda. Con 7 o más, Hitler nunca sabe quiénes son.</p>' +
      (S.local ? '<h3>PIN para volver a ver el rol</h3>' + opts('pin', [[true, 'Sí'], [false, 'No']]) : '') : ''));
}
/* ---------- PIN ---------- */
function padHtml() {
  var n = esc(P(pad.id).name), nu = pad.mode === 'new';
  return '<div class="ov"><div class="box"><h2>' + (nu ? n + ', elige un PIN' : 'PIN de ' + n) + '</h2><p>' + (nu ? 'Cuatro números que solo sepas tú. Te lo pedirá si quieres volver a ver tu rol.' : 'Solo ' + n + ' puede abrir este rol.') + '</p>' +
    '<div class="pin">' + [0, 1, 2, 3].map(function (i) { var c = pad.v.charAt(i); return '<i>' + (c ? (nu ? c : '•') : '') + '</i>'; }).join('') + '</div>' +
    '<div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map(function (k) { return '<button data-a="key" data-id="' + k + '"' + (k === 'C' ? ' aria-label="Cancelar"' : k === '←' ? ' aria-label="Borrar"' : '') + '>' + (k === 'C' ? '×' : k) + '</button>'; }).join('') + '</div>' +
    (nu ? '<button class="btn" data-a="pinok"' + (pad.v.length < 4 ? ' disabled' : '') + '>Guardar y ver mi rol</button><button class="btn alt" data-a="nopin">Sin PIN: no podré volver a verlo</button>'
      : S.phase === 'roles' ? '<button class="btn alt" data-a="newpin">He olvidado mi PIN</button>' : '') + '</div></div>';
}
function askRole(id) {          // abre el rol de alguien pidiendo su PIN, o creándolo la primera vez
  if (!S.cfg.pin || S.phase === 'over') return openRole(id, '');
  var st = P(id).pin;
  if (st === 'none' && S.phase !== 'roles') return toast(P(id).name + ' no puso PIN, así que su rol no se puede volver a ver.');
  pad = { id: id, mode: st === 'set' ? 'ask' : 'new', v: '' }; win = null; draw();
}
function openRole(id, v) {
  if (busy) return;
  busy = true;
  req('act', { a: 'host.open', id: id, pin: v }).then(function () { busy = false; pad = null; pinNow = v; open1(id, 'role'); }, function (e) { busy = false; if (pad) pad.v = ''; toast(e.code ? e.message : 'Algo ha fallado. Prueba otra vez.'); draw(); });
}
function setPin(v) {
  var id = pad.id;
  if (busy) return;
  busy = true;
  req('act', { a: 'host.pin', id: id, pin: v }).then(function () { busy = false; openRole(id, v); }, function (e) { busy = false; toast(e.message); });
}
function menuHtml() {
  var off = S.me.host ? S.players.filter(function (p) { return !p.bot && !p.dead && p.id !== S.me.id && (!p.online || p.auto); }) : [];
  return sheet('Partida', '<button class="btn alt" data-w="hist">Historial de gobiernos</button><button class="btn alt" data-w="rules">Cómo se juega</button>' + (S.me.host ? '<button class="btn alt" data-w="cfg">Ajustes</button>' : '') +
    off.map(function (p) { return '<h3>' + esc(p.name) + ' se ha desconectado</h3><button class="btn alt" data-a="auto" data-id="' + p.id + '">' + (p.auto ? 'Dejar de jugar por ' + esc(p.name) : 'Que la máquina juegue en su lugar') + '</button>' + (p.online ? '' : '<button class="btn alt" data-a="link" data-id="' + p.id + '">Volver a entrar con otro móvil</button>'); }).join('') +
    '<button class="btn alt" data-a="exit">Salir de la partida</button>');
}
function drawOv() {
  var o = '';
  if (ann) o = annHtml(ann);
  else if (pad) o = padHtml();
  else if (win === 'cfg' && S.me.host) o = cfgHtml();
  else if (S.local && seat && S.me.role && (role1 || S.phase === 'roles')) o = roleHtml();
  else if (win === 'role' && S.me.role && !S.local) o = roleHtml();
  else if (win === 'roles') o = sheet('Volver a ver un rol', '<p>Elige tu nombre y mira la pantalla a solas.' + (S.cfg.pin && S.phase !== 'over' ? ' Te pedirá tu PIN.' : '') + '</p>' + S.players.filter(function (p) { return !p.bot; }).map(function (p) { return '<button class="btn alt" data-a="see" data-id="' + p.id + '">' + esc(p.name) + '</button>'; }).join(''));
  else if (win === 'rules') o = sheet('Cómo se juega', RULES);
  else if (win === 'hist') o = sheet('Historial', histHtml());
  else if (win === 'menu') o = menuHtml();
  else if (win && win.ask) o = '<div class="ov"><div class="box sheet"><h2>' + win.ask + '</h2><p>' + win.txt + '</p><div class="row" style="margin-top:16px"><button class="btn ink" style="margin:0" data-w="">Cancelar</button><button class="btn" style="margin:0" data-a="yes">' + win.ok + '</button></div></div></div>';
  else if (win && win.link) o = sheet('Entrar como ' + esc(win.name), '<div class="qr" style="padding:0">' + qr(win.link) + '<p>Escanea este código con el otro móvil. El anterior deja de valer y en este código está su rol: que no lo use nadie más.</p></div>');
  // Si es la misma ventana con otro contenido, se actualiza sin repetir la animación ni perder el desplazamiento
  var kind = !o ? '' : ann ? 'ann' + ann.n : pad ? 'pad' + pad.id + pad.mode : S.local && seat ? 'rol' + seat : win === 'role' ? 'rol' + !!roleHtml.on : typeof win === 'string' ? win : 'ask';
  var same = kind && kind === drawOv.kind, bx = same && document.querySelector('#ov .box'), y = bx ? bx.scrollTop : 0;
  drawOv.kind = kind;
  $('ov').className = same ? 'still' : '';
  if (put('ov', o) && y) { bx = document.querySelector('#ov .box'); if (bx) bx.scrollTop = y; }
}
// Al teclear solo cambian las casillas: el teclado no se vuelve a dibujar
function padType() {
  var b = document.querySelectorAll('#ov .pin i'), k = $('ov').querySelector('[data-a=pinok]');
  if (b.length !== 4) return draw();
  for (var i = 0; i < 4; i++) { var c = pad.v.charAt(i); b[i].textContent = c ? (pad.mode === 'new' ? c : '•') : ''; }
  if (k) k.disabled = pad.v.length < 4;
  cache.ov = padHtml();
}
function exit() {
  var lobby = S && S.phase === 'lobby';
  if (S && S.local) win = { ask: '¿Salir de la partida?', txt: lobby ? 'Se borrará la lista de jugadores.' : S.phase === 'over' ? 'La partida ya ha terminado.' : 'Podrás reanudarla desde la pantalla de inicio.', ok: 'Salir', f: leave };
  else win = S && S.me.host ? { ask: '¿Cerrar la sala?', txt: lobby ? 'Se cerrará para todos.' : 'La partida se para para todos. Podrás reanudarla desde la pantalla de inicio.', ok: 'Cerrar', f: leave }
    : { ask: '¿Salir?', txt: lobby ? 'Dejarás libre tu sitio.' : 'Podrás volver a entrar desde este mismo móvil.', ok: 'Salir', f: leave };
  draw();
}
function leave() {
  var bye = function () { if (window.App) App.salir(); else { loopId++; S = null; tok = null; cache = {}; win = null; seen = -1; draw(); } };
  if (S && S.phase === 'lobby' && !S.me.host) { store('sh_tok', null); req('act', { a: 'leave' }).then(bye, bye); } else bye();
}
window.atras = function () {          // botón «atrás» de Android
  if (ann) { nextAnn(); draw(); } else if (pad) { pad = null; draw(); } else if (S && S.local && seat) table(); else if (win && !(win === 'role' && S.phase === 'roles')) { win = null; roleHtml.on = false; draw(); } else if (S) exit(); else if (window.App) App.salir();
};

/* ---------- toques ---------- */
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-a],[data-w]');
  if (!b || b.disabled) return;
  if (b.classList.contains('ov') && ev.target !== b && b.dataset.w === '') return;   // toque dentro de la ventana
  if (b.dataset.w !== undefined) { win = b.dataset.w || null; roleHtml.on = false; return draw(); }
  var a = b.dataset.a, id = b.dataset.id;
  switch (a) {
    case 'next': nextAnn(); return draw();
    case 'flip': roleHtml.on = true; return draw();
    case 'close': if (S.local) return table(); win = null; roleHtml.on = false; return draw();
    case 'ready': return act({ a: 'ready' }, function () { if (S.local) return; win = null; roleHtml.on = false; draw(); });
    case 'show': shown = true; sel = null; return draw();
    case 'pw': return toast(id === 'win' ? 'Con esta ley ganan los fascistas' : id ? 'Poder: ' + PN[id].toLowerCase() : 'Esta ley no da ningún poder');
    case 'roles': if (S.local && seat) return table(); win = S.local ? 'roles' : 'role'; roleHtml.on = false; return draw();
    case 'open': if (S.phase === 'roles') { if (Date.now() >= cool) askRole(id); return; } return open1(id);
    case 'see': return askRole(id);
    case 'key': if (id === 'C') { pad = null; return draw(); } if (id === '←') pad.v = pad.v.slice(0, -1); else if (pad.v.length < 4) pad.v += id; padType(); if ( pad.mode === 'ask' && pad.v.length === 4) openRole(pad.id, pad.v); return;
    case 'pinok': return setPin(pad.v);
    case 'nopin': return setPin('');
    case 'newpin': pad = { id: pad.id, mode: 'new', v: '' }; return draw();
    case 'nstart': return nightGo(0);
    case 'nend': nightStop(); return act({ a: 'host.night' });
    case 'rdy': return act({ a: 'ready' });
    case 'skip': case 'more': var d = { a: 'host.' + a, turn: S.turn }; return act(d);
    case 'cfg': var c = { a: 'host.config' }, vv = b.dataset.v; c[id] = vv === 'true' ? true : vv === 'false' ? false : +vv; S.cfg[id] = c[id]; store('sh_cfg', JSON.stringify(S.cfg)); draw(); return act(c);
    case 'secret': secretTurn = S.turn; cool = Date.now() + 500; return draw();
    case 'tog': nein[id] = !nein[id]; return draw();
    case 'votes': return act({ a: 'host.votes', nein: nein });
    case 'last': var l = JSON.parse(store('sh_names') || '[]'); return (function nx() { if (l.length) act({ a: 'host.add', name: l.shift() }, nx); })();
    case 'pick': sel = id; return draw();
    case 'law': sel = +b.dataset.i; return draw();
    case 'ja': case 'nein': return act({ a: 'vote', ja: a === 'ja' });
    case 'nominate': case 'target': return act({ a: a, id: sel });
    case 'kill': var t = sel; win = { ask: '¿Ejecutar a ' + esc(P(t).name) + '?', txt: 'No se puede deshacer.', ok: 'Ejecutar', f: function () { win = null; act({ a: 'target', id: t }); draw(); } }; return draw();
    case 'discard': case 'enact': return act({ a: a, i: sel });
    case 'veto': case 'done': return act({ a: a });
    case 'vyes': case 'vno': return act({ a: 'vetoReply', ok: a === 'vyes' });
    case 'yes': return win.f();
    case 'exit': return exit();
    case 'link': return act({ a: 'host.link', id: id }, function (r) { var u = S.urls && S.urls[0]; if (!u) return toast('Este móvil no está en ninguna red.'); win = { link: u + '/#t=' + r.link, name: P(id).name }; draw(); });
    case 'start': if (S.local) store('sh_names', JSON.stringify(S.players.filter(function (p) { return !p.bot; }).map(function (p) { return p.name; }))); return act({ a: 'host.start' });
    case 'up': case 'remove': case 'auto': case 'bot': case 'again': return act({ a: 'host.' + a, id: id });
  }
});
document.addEventListener('submit', function (e) { e.preventDefault(); if (S && S.local) { var f = $('pn1'), v = f.value; if (v.trim()) act({ a: 'host.add', name: v }, function () { f.value = ''; f.focus(); }); } else join($('nm').value, ''); });

/* ---------- arranque ---------- */
(function () {
  var h = {};
  location.hash.slice(1).split('&').forEach(function (s) { var i = s.indexOf('='); if (i > 0) h[s.slice(0, i)] = decodeURIComponent(s.slice(i + 1)); });
  if (location.hash) history.replaceState(null, '', '/');
  tok = h.t || store('sh_tok');
  if (h.t) store('sh_tok', h.t);
  if (h.l) { tok = h.k; store('sh_tok', tok); draw(); listen(); }
  else if (h.k) { tok = null; draw(); join(h.n || 'Anfitrión', h.k); }
  else if (tok) { pend = h.n || ''; draw(); listen(); }
  else { draw(); if (h.n) join(h.n, ''); }
})();
