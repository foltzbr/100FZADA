[Português (Brasil)](README.md) · [English](README.en.md) · **Español**

![100FZADA](imagens/capa.png)

# 100FZADA

Ayudante **no oficial** para [100pracada](https://100pracada.thefenomeno.com/), el juego de subasta de fútbol: subasta, minisubasta, cambios, alineación y partido. Funciona en Fútbol Brasileño, Fútbol Europeo, Kings League y Los Mejores, con equipos de 5, 7 u 11. El juego está en portugués; el panel habla PT, EN y ES. *by foltz*

## El panel

| Subasta | Antes del partido | En vivo |
|---|---|---|
| ![Subasta](imagens/painel-leilao.png) | ![Equipo revisado](imagens/painel-escalacao.png) | ![Partido](imagens/painel-partida.png) |

## Cómo descargar

Elige **una** de las dos formas. No uses las dos a la vez o aparecerán dos paneles.

### Forma 1: Tampermonkey (la más fácil)

1. Instala [Tampermonkey](https://www.tampermonkey.net/). En Chrome y Edge, abre los detalles de la extensión Tampermonkey y activa **Permitir secuencias de comandos de usuario** (o el **Modo de desarrollador** en `chrome://extensions`).
2. Instala el script: **[100fzada.user.js](https://raw.githubusercontent.com/foltzbr/100FZADA/main/userscript/100fzada.user.js)** y haz clic en **Instalar**.
3. Abre o recarga el juego. El panel aparece al entrar en una sala.

También funciona con Violentmonkey.

### Forma 2: extensión de Chrome

1. [Descarga el ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Haz clic en **Cargar descomprimida** y elige la carpeta `extensao`.
4. Recarga el juego.

No borres ni muevas la carpeta después de instalar.

## Cómo usar

1. Entra en una sala. Para probar, usa **Treinar contra bots** (entrenar contra bots).
2. Al empezar la subasta, con el equipo vacío, activa **Subasta automática** (la colocación y el pasar se activan con ella).
3. En **Pujar cuando falten**, elige el segundo del reloj (de 1 a 10; por defecto 4).
4. Antes de los partidos, activa **Formación automática** y **Táctica automática**.
5. Revisa tu equipo y haz clic tú en **Pronto** (listo).

Todos los interruptores empiezan apagados y se reinician en cada sala. Con alguno encendido, una franja roja avisa.

| Interruptor | Qué hace |
|---|---|
| Subasta automática | Puja +1 en el segundo elegido, hasta el tope |
| Colocación automática | Pone al jugador ganado en un puesto |
| Pasar automático | Pasa cuando la siguiente puja ya supera el tope |
| Mercado automático | En la minisubasta, una puja por ronda a la mayor ganancia |
| Cambios automáticos | Envía la mejor propuesta, **ofreciendo todo tu dinero** |
| Formación automática | Revisa el equipo antes de cada partido y lo arregla si hace falta |
| Táctica automática | Cambia la postura según marcador y minuto |

## Antes de cada puja

- Si no puede leer la posición del jugador o los puestos libres, **no puja**.
- **Nunca compra un jugador fuera de posición.**
- Tope por jugador (sube en el último puesto o cuando quedan pocas oportunidades de gastar):

| Equipo | De campo | Portero |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

- Al principio solo va a por cracks y buenos porteros. El juego llena gratis los puestos que sobren.
- En salas con **nota oculta** usa una clasificación propia basada en la vida real. **Nunca usa las notas ocultas del juego.** Los botones **Crack**, **Bueno** y **Flojo** ajustan a un jugador.

## Antes de cada partido

El panel muestra **Equipo revisado** o lo que está mal: fuera de posición, sin portero o hay una alineación mejor. Con la Formación automática activada, lo arregla. Lo que cambies a mano después se respeta.

## Idioma

Botones **PT**, **EN** y **ES** en la parte superior del panel.

## Conviene saber

- No promete victorias. Las reglas se ajustaron con subastas simuladas y partidas contra bots.
- La clasificación de jugadores es una opinión y puede fallar, sobre todo en Kings.
- Los automatismos gastan el dinero del juego y mueven tu equipo sin preguntar.
- No hace clic en Listo, Empezar, Todo ni Salir, y no intenta ocultar que se está usando. Acuérdalo con tu sala.
- Todo queda en tu navegador: no se envía nada fuera.
- Si el sitio del juego cambia, puede dejar de funcionar.
- Proyecto sin relación con 100pracada.

Guía completa (en portugués): [LEIA-ME](extensao/LEIA-ME.md).

## Para trabajar en el código

JavaScript puro, sin dependencias. Requiere [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js              # subastas simuladas: 0.25 contra la actual
node ferramentas/monta-userscript.js    # genera el userscript
```

## Licencia

Código abierto: puedes usarlo, estudiarlo, cambiarlo y compartirlo gratis, manteniendo el crédito. **No se puede vender.** Licencia MIT con la condición *Commons Clause*: ver [LICENSE](LICENSE).
