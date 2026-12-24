# Polizón

Juego del infiltrado para Android, en español. Todo el mundo sabe en qué escala ha atracado el barco menos el polizón; con preguntas hay que descubrirlo antes de que adivine dónde están. De 3 a 10 personas.

Un móvil crea la partida y hace de servidor; los demás entran por la misma wifi, con la app o con el navegador (QR). También se juega con un solo móvil que se va pasando.

- `src/…/Game.java`: reglas. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `assets/web`: pantallas. `home.html` es el menú, con su escena; `portada.js` y `portada.css` (iguales en todos los juegos) ponen los botones, la hoja de la wifi y la aparición del logotipo, que solo sale con `home.html#abre`. `lugares.txt`: escalas y papeles (`dibujo|nombre|papel|…`), se puede editar. `pistas.txt`: pistas del polizón (`frase|dibujos a los que les va bien`). `arte.js`: dibujos y banderas.
- `../tools/icono.py`: dibuja los iconos.
- `test`: `Sim` (15.000 rondas al azar), `ui.py net|local|grande` (partidas tocando la pantalla). Se compilan en `build/t` con el JSON de Android.
- `compilar.sh`: genera `build/Polizon.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Nombre, escalas y dibujos propios. Tipografías Saira y Saira Stencil One (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
