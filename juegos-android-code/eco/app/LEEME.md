# Eco

Robos en bucle para Android, en español. Cada ladrón tiene 14 pasos (10 si se quita la regla de salir, y entonces basta con llevar todas las piezas a la vez); luego el tiempo vuelve atrás y entra otro mientras los anteriores repiten lo que hicieron. De 1 a 6 personas: aventura con 48 niveles, a solas, en equipo o en duelo (cada persona resuelve el mismo museo por su cuenta), con un solo móvil o por wifi (la app, o el navegador con un QR).

- `assets/web/motor.js`: reglas. `dibujo.js`: dibujo. `juego.js`: partida, niveles, puzles y ayuda. `casa.js`: inicio. `aventura.js`: mapa, historia y niveles de la aventura; `niveles.js`: sus 48 museos, que escribe `tools/aventura.js`. `red.js`: sala y partida por wifi. `zoom.js`: evita que la página se quede ampliada en un navegador. `taller.js`: códigos de museo y preparación en segundo plano. `genera.js`: el generador en WebAssembly (lo crea `tools/wasm.sh`).
- `src/…/Game.java`: turnos y puntos de la sala. `Server.java`: servidor y búsqueda en la red. `MainActivity.java`: parte de Android.
- `tools/genera.cpp`: crea museos y calcula el mínimo exacto de ladrones (`genera semilla banderas [cuántos]`; banderas: 1 salida, 2 escondites, 4 activadores, 8 alarma, 16 cámaras, 32 garita y rescates, 64 cámaras que giran). Solo entrega museos que ha resuelto sin contar con rescates ni con soltar cosas. La misma semilla da el mismo museo en cualquier móvil, así que cambiar el generador cambia lo que significan los códigos. Con una copia de `motor.js` al lado, `genera semilla banderas coteja | node coteja.js` comprueba que sus reglas y las de `motor.js` coinciden; `coteja-wasm.js` compara la versión WebAssembly con la nativa.
- `test/local.js`, `test/wifi.js`, `test/aventura.js` y `test/salir.js`: partidas enteras tocando la pantalla (el uso está en su primera línea).
- `tools/icono.js`: iconos. `compilar.sh`: genera `build/Eco.apk`. `firma.jks` es la clave de firma; hace falta la misma para publicar actualizaciones. Contraseña: `secreto`.

Nombre, textos, reglas y dibujos propios. Tipografías Righteous y Nunito (SIL OFL 1.1). Códigos QR: qrcode-generator de Kazuhiko Arase (MIT).

Licencia CC BY-NC-SA 4.0, © 2026 Carlos: ver `../LICENCIA.md`. Los textos completos van dentro de la app, en `assets/licencias`; al cambiar una fuente o una biblioteca hay que cambiar también su licencia ahí.
