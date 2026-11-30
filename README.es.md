<p align="center"><a href="README.md">Português (Brasil)</a> · <a href="README.en.md">English</a> · <b>Español</b></p>

<p align="center"><img src="imagens/banner.svg" alt="100FZADA" width="100%"></p>

<p align="center">
<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.26.1-0b0c09?style=flat-square&labelColor=555" alt="version"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/Chrome-extension-4285f4?style=flat-square&labelColor=555&logo=googlechrome&logoColor=white" alt="Chrome"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/greasyfork/dt/608305?style=flat-square&label=instalaciones&color=d6ff2e&labelColor=555" alt="instalaciones"></a>
<a href="https://github.com/foltzbr/100FZADA/tree/main/extensao/test"><img src="https://img.shields.io/badge/pruebas-175_passing-2ea44f?style=flat-square&labelColor=555" alt="pruebas"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="licencia"></a>
<a href="https://github.com/foltzbr/100FZADA"><img src="https://img.shields.io/badge/idiomas-PT_%C2%B7_EN_%C2%B7_ES-ff4a2f?style=flat-square&labelColor=555" alt="idiomas"></a>
<a href="https://github.com/foltzbr/100FZADA/stargazers"><img src="https://img.shields.io/github/stars/foltzbr/100FZADA?style=flat-square&labelColor=555&color=d6ff2e" alt="stars"></a>
</p>

<p align="center">Ayudante <b>no oficial</b> para <a href="https://100pracada.thefenomeno.com/">100pracada</a>, el juego de subasta de fútbol.<br>Brasileño, Europeo, Kings League y Los Mejores, con equipos de 5, 7 u 11. El juego está en portugués. <i>by foltz</i></p>

<p align="center">
<a href="https://update.greasyfork.org/scripts/608305/100FZADA.user.js"><img src="https://img.shields.io/badge/%E2%9A%A1%20Instalar%20desde%20Greasy%20Fork-d6ff2e?style=for-the-badge" alt="⚡ Instalar desde Greasy Fork"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/%F0%9F%93%A6%20Descargar%20la%20extensi%C3%B3n%20(ZIP)-0b0c09?style=for-the-badge" alt="📦 Descargar la extensión (ZIP)"></a>
</p>

## 🎬 En acción

<p align="center"><img src="imagens/demo.gif" alt="🎬 En acción" width="360"></p>

## ✨ Qué hace

| Parte | Cómo ayuda |
|---|---|
| 🔨 **Subasta** | Puja en el segundo que elijas, hasta el tope |
| 🛡️ **Frenos** | Si no lee la posición no puja, y nunca compra fuera de posición |
| 🔁 **Mercado y cambios** | Encuentra el cambio que más mejora tu equipo |
| ✅ **Equipo revisado** | Revisa la alineación antes de cada partido |
| 🧠 **Táctica en vivo** | Cambia la postura según marcador y minuto |
| 📈 **Historial** | Ajusta el inicio de los partidos con tus resultados |

## 🗺️ El recorrido de una sala

```mermaid
flowchart LR
  A["Sala"] --> B["Subasta"] --> C["Minisubasta y cambios"] --> D["Equipo revisado"] --> E["Partido"] --> F["Historial"]
  classDef volt fill:#d6ff2e,stroke:#0b0c09,color:#0b0c09;
  class D volt;
```

## Cómo descargar

Elige **una** de las dos formas. No uses las dos a la vez o aparecerán dos paneles.

### Forma 1: Tampermonkey (la más fácil)

1. Instala [Tampermonkey](https://www.tampermonkey.net/). En Chrome, Edge y Brave, abre los detalles de la extensión Tampermonkey y activa **Permitir secuencias de comandos de usuario** (o el **Modo de desarrollador** en `chrome://extensions`).
2. Abre la **[página en Greasy Fork](https://greasyfork.org/scripts/608305-100fzada)** y haz clic en **Instalar este script** (o usa el [enlace directo](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)).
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

## 💚 ¿Te gusta?

Deja una ⭐ en el repositorio y cuenta lo que falle en [Issues](https://github.com/foltzbr/100FZADA/issues).

## Licencia

Código abierto: puedes usarlo, estudiarlo, cambiarlo y compartirlo gratis, manteniendo el crédito. **No se puede vender.** Licencia MIT con la condición *Commons Clause*: ver [LICENSE](LICENSE).
