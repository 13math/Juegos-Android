# Juegos de mesa para Android

Siete juegos en español para jugar en grupo, con un solo móvil o con varios por wifi. Sin anuncios, sin cuentas y sin internet.

| | Juego | De qué va | Personas |
|:-:|---|---|:-:|
| <img src="juegos-android-code/borron/app/assets/web/img/icon.png" width="72" alt="Icono de Borrón"> | [**Borrón**](borron) | Dos equipos buscan sus palabras a partir de pistas de una sola palabra. Quien destapa el borrón pierde en el acto. | 4 a 20 |
| <img src="juegos-android-code/caradura/app/assets/web/img/icon.png" width="72" alt="Icono de Caradura"> | [**Caradura**](caradura) | Faroles en la oficina: di que eres del departamento que te conviene y confía en que nadie lo dude. | 2 a 8 |
| <img src="juegos-android-code/ensueno/app/assets/web/img/icon.png" width="72" alt="Icono de Ensueño"> | [**Ensueño**](ensueno) | Da una pista sobre una carta ilustrada: tiene que acertarla alguien, pero no todos. | 3 a 8 |
| <img src="juegos-android-code/polizon/app/assets/web/img/icon.png" width="72" alt="Icono de Polizón"> | [**Polizón**](polizon) | Todos saben dónde ha atracado el barco menos el polizón. Descúbranlo con preguntas antes de que lo adivine. | 3 a 10 |
| <img src="juegos-android-code/topera/app/assets/web/img/icon.png" width="72" alt="Icono de Topera"> | [**Topera**](topera) | Los topos cavan juntos en busca de trufas, pero alguno quiere que no lleguen. | 3 a 8 |
| <img src="juegos-android-code/secret-hitler/res/mipmap-xxxhdpi/ic.png" width="72" alt="Icono de Secret Hitler"> | [**Secret Hitler**](secret-hitler) | Versión no oficial en español del juego de roles ocultos. | 5 a 10 |

# Juego digital

ECO no es propiamente un juego de mesa, está pensado para jugarse en un dispositivo móvil.

| | Juego | De qué va | Personas |
|:-:|---|---|:-:|
| <img src="juegos-android-code/eco/app/assets/web/img/icon.png" width="72" alt="Icono de Eco"> | [**Eco**](eco) | Robos en bucle: cada ladrón entra en el museo mientras los anteriores repiten sus pasos. Tiene una aventura de 48 niveles. | 1 a 6 |

## Instalar

1. Descarga el APK del juego desde la sección **Releases** de este repositorio.
2. Ábrelo en el móvil y permite la instalación desde ese origen si Android lo pide.

Hace falta Android 6 o posterior. Las versiones nuevas se instalan encima de las anteriores.

## Jugar

- **Con un solo móvil:** se pasa de mano en mano o se deja en la mesa, según el juego.
- **Por wifi:** un móvil crea la partida y los demás se unen desde la misma red, con la app o escaneando el código QR. Con el QR se juega en el navegador, así que también sirve un iPhone.

Las reglas de cada juego están dentro de la app.

## Compilar

En Ubuntu o Debian:

```sh
sudo apt install aapt zipalign apksigner dalvik-exchange android-sdk-platform-23 default-jdk
sh eco/app/compilar.sh
```

El APK queda en `eco/app/build/`. Los demás juegos se compilan igual, cambiando la carpeta. El de Secret Hitler está en `secret-hitler/compilar.sh`.

Las claves de firma no están en el repositorio. Si falta `firma.jks`, el script crea una nueva, y Android no instalará ese APK encima de uno firmado con otra clave: antes hay que desinstalar el anterior.

## Cómo están hechos

Cada juego es independiente: las pantallas son HTML, CSS y JavaScript, y la parte de Android y el servidor de la partida son Java. El `LEEME.md` de cada uno explica sus archivos y sus pruebas.

## Licencia

© 2026 Carlos. Los juegos se publican con la licencia [Creative Commons Atribución-NoComercial-CompartirIgual 4.0 Internacional](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es) (CC BY-NC-SA 4.0). Puedes compartirlos y hacer variantes si:

- citas la autoría e indicas los cambios,
- no los usas con fines comerciales,
- publicas tus variantes con esta misma licencia.

Las tipografías y bibliotecas de otras personas conservan sus propias licencias, detalladas en el `LICENCIA.md` de cada juego.

### Secret Hitler

El juego original es de Max Temkin, Mike Boxleiter y Tommy Maranges, con ilustraciones de Mackenzie Schubert ([secrethitler.com](https://www.secrethitler.com)). Esta adaptación no es oficial ni cuenta con su respaldo. Cambios: coloreado, traducido al español y adaptado a móvil. No se puede vender ni subir a tiendas de aplicaciones.
