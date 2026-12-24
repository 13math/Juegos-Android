'use strict';
/* Dibujos propios: topos con casco de obra, túneles, trufas y trucos. */
var K = '#2B1830';
/* Cómo se llama el traidor. Para cambiarlo, basta con esta línea y la frase de home.html. */
var MALO = 'topillo', MALOS = 'topillos', MALO1 = 'Topillo';
var TOPOS = [['#6474B8', '#FFC93C'], ['#8A6BB0', '#F0563F'], ['#4F8C93', '#F7F1E3'], ['#7A6A78', '#3FB6A8'], ['#B0709A', '#8BC34A'], ['#4E5FA0', '#FF9A3C'], ['#8C7FC4', '#F58FB0'], ['#5F7F6E', '#58A6E8']];
/** Un topo asomado. i: color; g: gesto ('' contento, 'mal' tramando, 'zz' distraído). */
function TOPO(i, g) {
  var t = TOPOS[i % 8], f = t[0], c = t[1], s = ' stroke="' + K + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
  var ojo = g === 'mal' ? '<path d="M31 47l11 5M69 47l-11 5" fill="none"' + s + '/><circle cx="38" cy="55" r="3" fill="' + K + '"/><circle cx="62" cy="55" r="3" fill="' + K + '"/>'
    : g === 'zz' ? '<path d="M32 54q5 4 10 0M58 54q5 4 10 0" fill="none"' + s + '/>' : '<circle cx="37" cy="53" r="3.6" fill="' + K + '"/><circle cx="63" cy="53" r="3.6" fill="' + K + '"/><circle cx="38.2" cy="51.8" r="1.2" fill="#fff"/><circle cx="64.2" cy="51.8" r="1.2" fill="#fff"/>';
  return '<svg class="topo" viewBox="0 0 100 104" aria-hidden="true"><path d="M12 104C9 70 18 34 50 34S91 70 88 104z" fill="' + f + '"' + s + '/><path d="M31 104c-1-18 7-25 19-25s20 7 19 25z" fill="#fff" opacity=".28"/>'
    + ojo + '<ellipse cx="50" cy="66" rx="19" ry="12" fill="#fff" opacity=".35"/><path d="M41 73q9 ' + (g === 'mal' ? '3 17-4' : '8 18 0') + '" fill="none"' + s + '/><path d="M41 60q9-8 18 0-2 9-9 9t-9-9z" fill="#FF8FA3"' + s + '/>'
    + '<path d="M22 63l-9-2M23 69l-9 3M78 63l9-2M77 69l9 3" fill="none" stroke="' + K + '" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M4 90q-1-9 5-8 1-7 7-4 4-5 8 1 6 1 4 9-2 12-12 12T4 90zM96 90q1-9-5-8-1-7-7-4-4-5-8 1-6 1-4 9 2 12 12 12T96 90z" fill="#FFB3BE"' + s + '/>'
    + '<path d="M24 42q4 34 26 37 22-3 26-37" fill="none" stroke="' + K + '" stroke-width="2.5" opacity=".55"/><path d="M19 37C19 16 33 7 50 7s31 9 31 30z" fill="' + c + '"' + s + '/><path d="M43 34V6q0-4 7-4t7 4v28z" fill="' + c + '"' + s + '/><path d="M27 30q1-10 8-14" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".75"/><path d="M69 31q0-8-4-13" fill="none" stroke="' + K + '" stroke-width="3" stroke-linecap="round" opacity=".45"/><path d="M12 42q0-8 9-8h58q9 0 9 8 0 3-4 3H16q-4 0-4-3z" fill="' + c + '"' + s + '/></svg>';
}
var LADO = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };
function bocas(card, rot) { var m = { I: 5, L: 3, T: 11, X: 15 }[card.charAt(0)]; return ((m << rot) | (m >> (4 - rot))) & 15; }
function trazo(m, c, w) { var d = ''; [1, 2, 4, 8].forEach(function (b) { if (m & b) d += 'M50 50L' + LADO[b].join(' '); }); return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" fill="none"/><circle cx="50" cy="50" r="' + w / 2 + '" fill="' + c + '"/>'; }
/** Un tramo de túnel. luz: llega desde la madriguera. */
function TUNEL(card, rot, luz) {
  var m = bocas(card, rot || 0), h = trazo(m, K, 56) + trazo(m, luz ? '#F6C77D' : '#A9798A', 45) + trazo(m, luz ? '#FFE0A3' : '#B98A99', 25);
  if (/!/.test(card)) h += '<path d="M24 60q-4-18 10-24 8-14 24-7 17-1 18 16 7 16-8 23-8 10-22 6-18 2-22-14z" fill="#8E8AA0" stroke="' + K + '" stroke-width="5"/><path d="M38 40l10 9-4 12M60 36l-3 11 11 8" fill="none" stroke="' + K + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  return h;
}
function MADRIGUERA() { return '<path d="M-4 104Q8 28 50 26T104 104z" fill="#6FBF4B" stroke="' + K + '" stroke-width="5"/><path d="M22 52l-4-12M34 40l-2-12M70 42l4-12M82 58l6-10" stroke="' + K + '" stroke-width="4" stroke-linecap="round"/><path d="M22 100V78a28 28 0 0 1 56 0v22z" fill="#FFE0A3" stroke="' + K + '" stroke-width="5"/>'; }
/** Un escondite: '' tapado, 'trufas' o 'bota'. */
function META(k) {
  var h = '<circle cx="50" cy="50" r="45" fill="' + (k === 'trufas' ? '#FFE0A3' : k ? '#A9798A' : '#6FBF4B') + '" stroke="' + K + '" stroke-width="5"/>';
  if (k === 'trufas') return h + '<g fill="#6B3F4F" stroke="' + K + '" stroke-width="4.5"><path d="M18 62q-2-18 15-18 17-2 17 15 0 15-16 15-14 0-16-12z"/><path d="M50 62q0-17 16-17 17 1 16 17-1 13-16 13-15-1-16-13z"/><path d="M33 40q0-17 17-17t17 16q-1 15-17 15-16-1-17-14z"/></g><g fill="#E9B8A6"><circle cx="44" cy="35" r="3"/><circle cx="55" cy="42" r="3"/><circle cx="30" cy="56" r="3"/><circle cx="38" cy="65" r="2.6"/><circle cx="64" cy="58" r="3"/><circle cx="72" cy="66" r="2.6"/></g>';
  if (k) return h + '<path d="M36 20h25l-2 30q18 3 21 12 3 8 0 14H34q-3-28 2-56z" fill="#3E7C8A" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/><path d="M34 74h47v8H34zM45 34h14M44 44h14" fill="#fff" stroke="' + K + '" stroke-width="4.5" stroke-linecap="round"/>';
  return h + '<text x="50" y="69" font-family="Tit" font-size="50" text-anchor="middle" fill="' + K + '">?</text>';
}

var FILA = '<div class="plan">' + [[1, ''], [0, ''], [4, 'mal'], [3, ''], [6, 'zz']].map(function (x) { return '<span>' + TOPO(x[0], x[1]) + '</span>'; }).join('') + '</div>';
(function () {
  var s = ' stroke="' + K + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  window.TRUCOS = {
    nana: { n: 'Nana', t: 'Duerme a alguien: no podrá cavar hasta despertarse.', d: '<path d="M62 14a32 32 0 1 0 20 46A27 27 0 0 1 62 14z" fill="#FFC93C"' + s + '/><path d="M68 18h16L68 36h16" fill="none"' + s + '/>' },
    cafe: { n: 'Café', t: 'Despierta a alguien, también a ti.', d: '<path d="M68 38h10q12 0 12 11T78 60H66" fill="none"' + s + '/><path d="M18 32h52v24q0 20-20 20H38q-20 0-20-20z" fill="#fff"' + s + '/><path d="M20 40h48" stroke="#8A4B2A" stroke-width="7"/><path d="M34 22q-6-6 0-12M52 22q-6-6 0-12" fill="none"' + s + '/>' },
    derrumbe: { n: 'Derrumbe', t: 'Toca el túnel que quieras quitar.', d: '<path d="M8 74q2-22 22-22 8-12 24-6 18-4 20 14 18 0 18 14z" fill="#8E8AA0"' + s + '/><path d="M50 8v24M38 22l12 12 12-12" fill="none" stroke="#C8321F" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' },
    olfato: { n: 'Olfato', t: 'Toca un escondite para olisquearlo a solas.', d: '<path d="M22 34q28-28 56 0 2 34-28 34T22 34z" fill="#FF8FA3"' + s + '/><ellipse cx="39" cy="46" rx="5" ry="7" fill="' + K + '"/><ellipse cx="61" cy="46" rx="5" ry="7" fill="' + K + '"/><path d="M10 20q-6 8 0 16M90 20q6 8 0 16" fill="none"' + s + '/>' }
  };
})();
