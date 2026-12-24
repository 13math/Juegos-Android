/* Retratos propios de Caradura. Cada uno ocupa un cuadro de 160 x 150 y se apoya en el borde de abajo. */
var K = '#17181D';
function busto(piel, ropa, cuello, ancho) {
  return '<path d="M18 150c0-28 24-38 62-38s62 10 62 38z" fill="' + ropa + '"/><rect x="65" y="94" width="30" height="32" fill="' + piel + '"/><path d="M65 104c8 7 22 7 30 0v8c-8 7-22 7-30 0z" fill="#000" opacity=".16"/>' + (cuello || '')
    + '<rect x="29" y="54" width="16" height="22" rx="8" fill="' + piel + '"/><rect x="115" y="54" width="16" height="22" rx="8" fill="' + piel + '"/><rect x="38" y="18" width="84" height="88" rx="34" fill="' + piel + '"/>';
}
var CAMISA = '<path d="M80 126l-15-13-9 8 15 21zM80 126l15-13 9 8-15 21z" fill="#fff"/>';
var AREAS = {
  direccion: { n: 'Dirección', t: 'Cobra 3', p: 'Impide los anticipos', bg: '#C6F24E', d:
    busto('#E9A77C', '#23262E', CAMISA + '<path d="M80 126l-6 6 6 18 6-18z" fill="#E5383B"/>')
    + '<path d="M34 52C30 14 60 4 88 8c28 2 42 20 38 46-14-4-22-14-28-24-16 14-40 22-64 22z" fill="#5B2A1A"/>'
    + '<g fill="#fff" stroke="#17181D" stroke-width="5"><circle cx="62" cy="58" r="13"/><circle cx="98" cy="58" r="13"/><path d="M75 57h10"/></g><circle cx="66" cy="60" r="4.500" fill="#17181D"/><circle cx="102" cy="60" r="4.500" fill="#17181D"/>'
    + '<path d="M60 82h42c-2 12-12 16-22 16s-18-5-20-16z" fill="#fff" stroke="#17181D" stroke-width="4" stroke-linejoin="round"/><path d="M84 83h9v8h-9z" fill="#F2B21B"/>' },
  personal: { n: 'Personal', t: 'Paga 3 y despide', p: '', bg: '#FF8FA8', d:
    busto('#8C5A3C', '#2B3A67', CAMISA + '<path d="M58 118c4 10 12 18 22 20 10-2 18-10 22-20" stroke="#C6F24E" stroke-width="4" fill="none"/><rect x="71" y="134" width="18" height="16" rx="2" fill="#fff"/><path d="M75 141h10" stroke="#17181D" stroke-width="3"/>')
    + '<path d="M36 50c-4-30 18-42 44-42s48 12 44 42c-7-13-16-18-44-18s-37 5-44 18z" fill="#17181D"/>'
    + '<path d="M50 52h23M87 52h23" stroke="#17181D" stroke-width="6" stroke-linecap="round"/><path d="M52 60h20c0 12-20 12-20 0zM88 60h20c0 12-20 12-20 0z" fill="#fff"/><circle cx="62" cy="63" r="4.500" fill="#17181D"/><circle cx="98" cy="63" r="4.500" fill="#17181D"/><path d="M62 88h36" stroke="#17181D" stroke-width="5" stroke-linecap="round"/>' },
  ventas: { n: 'Ventas', t: 'Quita 2', p: 'Impide que te quiten', bg: '#FF9A3D', d:
    '<path d="M22 118C10 60 26 4 80 4s70 56 58 114l-10 22H32z" fill="#8A1F2D"/>'
    + busto('#F6C9A0', '#0E7C66', '<path d="M62 112l18 22 18-22 8 4-20 34H74l-20-34z" fill="#FFE08A"/>')
    + '<path d="M36 54C34 22 58 8 86 12c24 2 40 18 38 42-20-2-40-12-50-26-8 14-20 24-38 26z" fill="#8A1F2D"/>'
    + '<circle cx="62" cy="60" r="9" fill="#fff"/><circle cx="64" cy="61" r="5" fill="#17181D"/><path d="M88 62c6-7 16-7 21 0" stroke="#17181D" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50 46c6-6 16-6 22-1M90 47c6-4 14-3 18 1" stroke="#17181D" stroke-width="4.500" fill="none" stroke-linecap="round"/>'
    + '<path d="M58 78c12 5 30 5 44-2-2 16-12 23-22 23S60 92 58 78z" fill="#fff" stroke="#B3192B" stroke-width="5" stroke-linejoin="round"/><path d="M34 60C32 26 52 8 80 8" stroke="#17181D" stroke-width="5" fill="none"/><rect x="26" y="54" width="14" height="25" rx="6" fill="#17181D"/><path d="M33 78c2 12 10 17 22 16" stroke="#17181D" stroke-width="4" fill="none" stroke-linecap="round"/>' },
  archivo: { n: 'Archivo', t: 'Cambia cartas', p: 'Impide que te quiten', bg: '#8CC4FF', d:
    '<circle cx="80" cy="12" r="17" fill="#EDEFF2"/><path d="M64 12c8 6 24 6 32 0" stroke="#B9C1CB" stroke-width="3" fill="none"/>'
    + busto('#D99B6C', '#6B3FA0', '<path d="M62 112c6 12 30 12 36 0l8 4c-8 18-44 18-52 0z" fill="#fff"/>')
    + '<path d="M34 62C28 22 52 10 80 10s52 12 46 52c-6-8-10-20-12-26-20 6-48 6-68 0-2 6-6 18-12 26z" fill="#EDEFF2"/>'
    + '<path d="M52 50c5-5 14-5 19-1M89 49c5-4 14-4 19 1" stroke="#17181D" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="64" cy="58" r="4.500" fill="#17181D"/><circle cx="100" cy="58" r="4.500" fill="#17181D"/><path d="M50 68h24v5a12 10 0 0 1-24 0zM86 68h24v5a12 10 0 0 1-24 0zM74 70h12" fill="#fff" fill-opacity=".55" stroke="#17181D" stroke-width="4"/><path d="M68 94c8 3 17 2 23-3" stroke="#17181D" stroke-width="5" fill="none" stroke-linecap="round"/>'
    + '<path d="M14 118h34l6 8h26v24H14z" fill="#F2B21B"/><path d="M14 132h66v18H14z" fill="#FFD35C"/><path d="M24 141h26" stroke="#17181D" stroke-width="4"/>' },
  sindicato: { n: 'Sindicato', t: 'Impide los despidos', p: '', bg: '#FF5B4D', d:
    busto('#C98459', '#3C6E47', '<path d="M52 114h56l-6 14H58z" fill="#2C5234"/>')
    + '<path d="M38 62c2 10 8 12 18 12 8-8 40-8 48 0 10 0 16-2 18-12v14c0 26-16 42-42 42S38 102 38 76z" fill="#3B2216"/><path d="M62 88c10 6 26 6 36 0-2 9-9 12-18 12s-16-3-18-12z" fill="#fff"/>'
    + '<path d="M34 46C32 14 56 2 80 2s48 12 46 44z" fill="#1F3A8A"/><rect x="30" y="38" width="100" height="14" rx="7" fill="#2E55C9"/>'
    + '<circle cx="63" cy="66" r="5" fill="#17181D"/><circle cx="97" cy="66" r="5" fill="#17181D"/><path d="M52 60l20 1M108 55l-19 5" stroke="#17181D" stroke-width="5" stroke-linecap="round"/>'
    + '<path d="M98 122l34-18v42l-34-12z" fill="#fff" stroke="#17181D" stroke-width="4" stroke-linejoin="round"/><path d="M86 120h12v16H86z" fill="#17181D"/><path d="M142 112l10-6M144 125h12M142 138l10 6" stroke="#17181D" stroke-width="4" stroke-linecap="round"/>' }
};
var ORDEN = ['direccion', 'personal', 'ventas', 'archivo', 'sindicato'];
function CARA(k) { return '<svg class="cara" viewBox="0 0 160 150" aria-hidden="true">' + AREAS[k].d + '</svg>'; }
/** Dorso: una tarjeta de fichar con la cara en blanco. */
var DORSO = '<svg class="cara" viewBox="0 0 160 150" aria-hidden="true"><path d="M18 150c0-28 24-38 62-38s62 10 62 38z" fill="#3A3D47"/><rect x="38" y="18" width="84" height="88" rx="34" fill="#4B4F5B"/><path d="M66 50c0-20 30-20 30-2 0 12-16 12-16 24" fill="none" stroke="#C6F24E" stroke-width="10" stroke-linecap="round"/><circle cx="80" cy="88" r="6" fill="#C6F24E"/></svg>';
var BILLETE = '<svg class="bi" viewBox="0 0 28 18" aria-hidden="true"><rect x="1" y="1" width="26" height="16" rx="2" fill="#2E9E5B"/><circle cx="14" cy="9" r="4.500" fill="#D8F5C8"/><path d="M4 4.500h3M21 13.500h3" stroke="#D8F5C8" stroke-width="2"/></svg>';
/* Los cinco, asomados en la portada */
var PLANTILLA = '<div class="plan">' + ORDEN.map(function (k) { return '<span style="background:' + AREAS[k].bg + '">' + CARA(k) + '</span>'; }).join('') + '</div>';
