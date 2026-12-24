# Topera

Juego de túneles y traidores para Android, en español. Los topos cavan juntos hasta dos escondites con trufas y alguno de ellos, el topillo, intenta que no lleguen. De 3 a 8 personas.

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador (QR). También se juega con un solo móvil que se va pasando, con un PIN por persona.

- `src/…/Game.java`: reglas; arriba están el mazo, los tamaños de tablero y cuántas cartas y topillos hay. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `arte.js`: topos, túneles y trucos. `rules.js`: reglas y chuleta.
- `../tools/icono.py`: dibuja los iconos.
- `test`: `Sim` (reglas, secretos, 6.000 partidas al azar y equilibrio; `Sim 0 4` juega la primera de cuatro partes), `ui.py net|grande|local` (partidas tocando la pantalla); `Run` puede dejar una partida a una jugada del final. Se compilan en `build/t` con el JSON de Android.
- `compilar.sh`: genera `build/Topera.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Nombre, textos, reglas y dibujos propios. Tipografías Chango y Rubik (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
