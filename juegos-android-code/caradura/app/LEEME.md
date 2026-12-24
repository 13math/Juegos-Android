# Caradura

Juego de faroles para Android, en español. Cada persona tiene dos cartas ocultas, dice ser del departamento que le conviene y el resto decide si se lo cree. De 2 a 8 personas.

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador (QR). También se juega con un solo móvil que se va pasando, con un PIN por persona para mirar las cartas.

- `src/…/Game.java`: reglas. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `arte.js`: retratos. `rules.js`: reglas y chuleta.
- `../tools/icono.py`: dibuja los iconos.
- `test`: `Sim` (reglas, PIN y 9.000 partidas al azar; `Sim 0 4` juega la primera de cuatro partes), `ui.py net|dos|grande|local` (partidas tocando la pantalla). Se compilan en `build/t` con el JSON de Android.
- `compilar.sh`: genera `build/Caradura.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Nombre, textos y dibujos propios. Tipografías Bowlby One y Figtree (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
