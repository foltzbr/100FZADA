[Português (Brasil)](README.md) | [English](README.en.md) | Español

<img src="imagens/capa-animada.svg" alt="100FZADA" width="100%">

<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.27.0-0b0c09?style=flat-square&labelColor=555" alt="version 0.27.0"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform Tampermonkey"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install from Greasy Fork"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="licencia MIT con Commons Clause"></a>

<img src="imagens/demo.gif" alt="El panel de 100FZADA en la subasta, la alineación y el partido" align="right" width="270">

Un ayudante para [100pracada](https://100pracada.thefenomeno.com/), el juego de subasta de fútbol. Sigue la subasta contigo, revisa tu equipo antes de cada partido y ajusta la táctica mientras rueda el balón. Funciona en las salas Brasileña, Europea, Kings League y Los Mejores, con equipos de 5, 7 u 11. El juego está en portugués.

No es oficial ni tiene relación con el sitio del juego.

**[Instalar desde Greasy Fork](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)** o [descargar la extensión en ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip).

## Qué hace

- Puja en el segundo que elijas y se detiene en el tope.
- No puja sin leer la posición, y nunca compra a nadie fuera de posición.
- En la minisubasta y los cambios, señala el que más mejora tu equipo.
- Antes del partido, muestra "Equipo revisado" o lo que está mal.
- Durante el partido, cambia la postura según marcador y minuto.
- El panel habla portugués, inglés y español.

<br clear="right">

## Instalar

Elige una sola forma. Con las dos activas aparecen dos paneles.

### Con Tampermonkey (la más fácil)

1. Instala [Tampermonkey](https://www.tampermonkey.net/) o Violentmonkey. En Chrome, Edge y Brave, abre los detalles de la extensión y activa "Permitir secuencias de comandos de usuario" (o el "Modo de desarrollador" en `chrome://extensions`).
2. Abre la [página en Greasy Fork](https://greasyfork.org/scripts/608305-100fzada) y haz clic en "Instalar este script".
3. Recarga el juego. El panel aparece al entrar en una sala.

### Como extensión de Chrome

1. [Descarga el ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) y descomprímelo en una carpeta que vayas a conservar.
2. Abre `chrome://extensions` y activa el "Modo de desarrollador".
3. Haz clic en "Cargar descomprimida" y elige la carpeta `extensao`.
4. Recarga el juego.

## En el celular

<img src="imagens/celular.png" alt="El juego en el celular con la barra de 100FZADA sobre los botones de puja" align="right" width="220">

En el celular el panel se convierte en una barra fina sobre los botones de puja, con el tope del jugador y un botón para activar el automático. Tócala para abrir el panel completo.

1. En Kiwi Browser, descarga [100fzada-celular.zip](https://github.com/foltzbr/100FZADA/releases/latest/download/100fzada-celular.zip). No lo descomprimas.
2. Abre el menú, entra en Extensiones, activa el modo de desarrollador, toca "+ (from .zip/.crx/.user.js)" y elige el archivo.
3. Recarga el juego.

Kiwi dejó de actualizarse en 2025. Si falla, Firefox para Android con Tampermonkey instala el mismo script desde Greasy Fork. Mantén la pantalla encendida y el juego abierto: en segundo plano el celular pausa la extensión.

<br clear="right">

## Usar

1. Entra en una sala. Para probar, elige "Treinar contra bots" (entrenar contra bots).
2. Al empezar la subasta, con el equipo vacío, activa la Subasta automática.
3. En "Pujar cuando falten", elige el segundo del reloj (por defecto 4).
4. Antes de los partidos, activa la Formación automática y la Táctica automática.
5. Mira tu equipo y haz clic tú en Pronto (listo).

## Los interruptores

Todos empiezan apagados y se reinician en cada sala. Con alguno encendido, una franja roja avisa.

| Interruptor | Qué hace |
|---|---|
| Subasta automática | Puja +1 en el segundo elegido, hasta el tope |
| Colocación automática | Pone al jugador ganado en un puesto |
| Pasar automático | Pasa cuando la siguiente puja ya supera el tope |
| Mercado automático | En la minisubasta, una puja por ronda a la mayor ganancia |
| Cambios automáticos | Envía la mejor propuesta, ofreciendo todo tu dinero |
| Formación automática | Revisa el equipo antes del partido y lo arregla si hace falta |
| Táctica automática | Cambia la postura según marcador y minuto |

## Cómo gasta tu dinero

El juego llena gratis los puestos que sobran, así que al principio solo va a por cracks y buenos porteros. Cada jugador tiene un tope, que sube en el último puesto o cuando quedan pocas oportunidades de gastar:

| Equipo | De campo | Portero |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

En salas con nota oculta usa su propia clasificación, basada en la vida real, y nunca las notas ocultas del juego. Los botones Crack, Bueno y Flojo corrigen a un jugador.

## Antes de cada partido

Busca jugadores fuera de posición, falta de portero y una alineación mejor. Con la Formación automática activada, lo arregla. Lo que cambies a mano después se respeta.

## Conviene saber

- No promete victorias. Las reglas se ajustaron con subastas simuladas y partidas contra bots.
- La clasificación de jugadores es una opinión y puede fallar, sobre todo en Kings.
- Los automatismos gastan el dinero del juego y mueven tu equipo sin preguntar.
- No hace clic en Listo, Empezar, Todo ni Salir, y no intenta ocultar que se usa. Acuérdalo con tu sala.
- Nada sale de tu navegador.
- Si el sitio del juego cambia, puede dejar de funcionar.

## Para trabajar en el código

JavaScript puro, sin dependencias. Requiere [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js
node ferramentas/monta-userscript.js
```

El primer comando ejecuta las pruebas. Los otros simulan subastas y generan el userscript. La guía completa, en portugués, está en [LEIA-ME](extensao/LEIA-ME.md).

## Licencia

Puedes usarlo, estudiarlo, cambiarlo y compartirlo gratis, manteniendo el crédito. No se puede vender. Licencia MIT con la condición Commons Clause: ver [LICENSE](LICENSE).
