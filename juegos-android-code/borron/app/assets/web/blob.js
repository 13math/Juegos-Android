/* Manchas de tinta: la misma semilla da siempre la misma forma */
function blob(seed, color, cls) {
  var s = (seed * 7919 + 13) % 2147483647, n = 11, p = [], d = '', h, i, a, b;
  function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  for (i = 0; i < n; i++) { a = i / n * 6.283; b = 40 + r() * 9; p.push([50 + Math.cos(a) * b, 50 + Math.sin(a) * b]); }
  function mid(x, y) { return ((x[0] + y[0]) / 2).toFixed(1) + ' ' + ((x[1] + y[1]) / 2).toFixed(1); }
  d = 'M' + mid(p[n - 1], p[0]);
  for (i = 0; i < n; i++) d += 'Q' + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1) + ' ' + mid(p[i], p[(i + 1) % n]);
  h = '<path d="' + d + 'Z"/>';
  for (i = 0; i < 4; i++) { a = r() * 6.283; b = 49 + r() * 5; h += '<circle cx="' + (50 + Math.cos(a) * b).toFixed(1) + '" cy="' + (50 + Math.sin(a) * b).toFixed(1) + '" r="' + (1 + r() * 2.6).toFixed(1) + '"/>'; }
  return '<svg class="blob ' + (cls || '') + '" viewBox="0 0 100 100" preserveAspectRatio="none" fill="' + color + '" aria-hidden="true">' + h + '</svg>';
}
