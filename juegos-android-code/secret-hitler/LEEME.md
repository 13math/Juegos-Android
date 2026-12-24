# Secret Hitler, versión no oficial para Android

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador.
También se puede jugar con un solo móvil que se va pasando, sin ninguna conexión.

- `src/…/Game.java`: reglas. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `test`: simulación de partidas (`Sim`) y pruebas con navegador (`ui.py`, `extra.py`, `uno.py` para un solo móvil y `reloj.py` para el debate).
- `compilar.sh`: genera `build/SecretHitler.apk`. `firma.jks` es la clave con la que se firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Juego original de Max Temkin, Mike Boxleiter y Tommy Maranges, ilustrado por Mackenzie Schubert. Licencia CC BY-NC-SA 4.0:
https://creativecommons.org/licenses/by-nc-sa/4.0/. Cambios: coloreado, traducido al español y adaptado a móvil. Uso no comercial.
Voces de reserva generadas con eSpeak NG. Tipografía Jost (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos por la adaptación: ver `LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
