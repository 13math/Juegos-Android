# Ensueño

Juego de cartas narrativo original para Android: quien narra da una pista sobre una de sus cartas, los demás ponen cartas parecidas para despistar y todos votan cuál era la buena.

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador (QR).
También se puede jugar con un solo móvil que se va pasando. De 3 a 8 jugadores. Se pueden añadir fotos del móvil como cartas.

- `src/…/Game.java`: reglas. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android (incluye el selector de fotos).
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `assets/web/cards`: las 101 ilustraciones.
- `../arte`: generador de las ilustraciones (`el.py` piezas, `cartas.py` escenas). `../tools/render.py` las pasa a imagen.
- `test`: `Sim` (3.000 partidas al azar), `ui.py` (partida con varios navegadores), `uno.py` (un solo móvil).
- `compilar.sh`: genera `build/Ensueno.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Juego, reglas e ilustraciones originales. Tipografías Fraunces y Nunito (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
