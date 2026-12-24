var CHULETA = '<ul class="chu">' + ORDEN.map(function (k) {
  var a = AREAS[k], m = { direccion: 'Cobra 3 billetes.<br>Impide los anticipos.', personal: 'Paga 3 y alguien pierde una carta.', ventas: 'Quita 2 billetes.<br>Impide que Ventas te quite.', archivo: 'Coge 2 cartas y devuelve 2.<br>Impide que Ventas te quite.', sindicato: 'Impide que Personal te despida.' }[k];
  return '<li style="background:' + a.bg + '">' + CARA(k) + '<div><b>' + a.n + '</b><span>' + m + '</span></div></li>';
}).join('') + '</ul><p><b>Sin ser de ningún sitio:</b> fichar (cobras 1), pedir un anticipo (cobras 2, lo impide Dirección) o dar un chivatazo (pagas 7, alguien pierde una carta y no se puede impedir).</p><p>De cada departamento hay 3 cartas, o 4 si juegan 7 u 8 personas.</p>';
var RULES = '<h2>Cómo se juega</h2>'
+ '<p>Cada persona tiene <b>dos cartas ocultas</b> y 2 billetes. Las cartas dicen de qué departamento eres. Quien se queda sin cartas se va a la calle, y <b>gana la última persona que siga en la oficina</b>.</p>'
+ '<h3>En tu turno</h3><p>Haces una sola cosa: fichar, pedir un anticipo, dar un chivatazo o decir que eres de un departamento y usar su truco. <b>Puedes mentir</b>: nadie ve tus cartas.</p>'
+ '<h3>¡Qué morro!</h3><p>Cuando alguien dice de qué departamento es, cualquiera puede no creérselo.</p><ul><li><b>Era mentira:</b> pierde una carta y la jugada no vale. Si había pagado, recupera los billetes.</li><li><b>Era verdad:</b> la pierde quien dudó, y la jugada sigue. La carta enseñada vuelve al mazo y se cambia por otra.</li></ul>'
+ '<h3>Impedir una jugada</h3><p>Si te quieren despedir o quitar billetes, puedes decir que eres del departamento que lo impide. Un anticipo lo puede impedir cualquiera. Eso también puede ser mentira, y también se puede dudar. Lo que se pagó por un despido impedido no se recupera.</p>'
+ '<h3>Perder una carta</h3><p>Eliges cuál, y queda a la vista. Ya no cuenta para nada.</p>'
+ '<h3>Con 10 billetes</h3><p>Si empiezas el turno con 10 o más, tienes que dar un chivatazo.</p>'
+ '<h3>Los departamentos</h3>' + CHULETA
+ '<h3>Entre dos</h3><p>Quien empieza sale con 1 billete en vez de 2.</p>'
+ '<h3>Con un solo móvil</h3><p>Se lo pasan para ver las cartas y luego se queda en la mesa. Las jugadas se dicen en voz alta y se marcan en la pantalla. Si alguien dice «¡Qué morro!», el móvil comprueba si era verdad. Para volver a ver tus cartas, toca «Mirar mis cartas» en cualquier turno.</p>'
+ '<h3>El PIN</h3><p>Con un solo móvil, cada persona elige cuatro números al ver sus cartas por primera vez, y se los pedirá siempre que quiera abrirlas. Quien prefiera jugar sin PIN puede hacerlo, pero cualquiera podría mirar sus cartas. Tras tres fallos seguidos hay que esperar un minuto. Si olvidas el PIN a media partida, no podrás ver tus cartas hasta la siguiente, pero sí seguir jugando.</p>';
