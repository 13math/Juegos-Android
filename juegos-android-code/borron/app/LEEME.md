# Borrón

Juego de palabras por equipos para Android, en español. Una persona de cada equipo ve los colores y da pistas de una palabra y un número; las demás destapan palabras sin tocar el borrón.

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador (QR). También se juega con un solo móvil en la mesa. Desde 4 personas (hasta 20).

- `src/…/Game.java`: reglas. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `assets/web/palabras.txt`: lista de palabras, separadas por comas; se puede editar.
- `../tools/icono.py`: dibuja los iconos.
- `test`: `Sim` (8.000 partidas al azar), `ui.py net|local` (partidas tocando la pantalla). Se compilan en `build/t` con el JSON de Android.
- `compilar.sh`: genera `build/Borron.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Nombre, palabras y diseño propios. Tipografías Bagel Fat One y Bricolage Grotesque (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
