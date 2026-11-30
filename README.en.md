[Português (Brasil)](README.md) | English | [Español](README.es.md)

<img src="imagens/capa-animada.svg" alt="100FZADA" width="100%">

<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.27.0-0b0c09?style=flat-square&labelColor=555" alt="version 0.27.0"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform Tampermonkey"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install from Greasy Fork"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="MIT license with Commons Clause"></a>

<img src="imagens/demo.gif" alt="The 100FZADA panel during the auction, lineup and match" align="right" width="270">

A helper for [100pracada](https://100pracada.thefenomeno.com/), the football auction game. It follows the auction with you, checks your team before every match and adjusts tactics while the ball is rolling. Works with the Brazilian, European, Kings League and The Greatest rooms, with 5, 7 or 11-a-side teams. The game itself is in Portuguese.

It is unofficial and not affiliated with the game site.

**[Install from Greasy Fork](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)** or [download the extension as a ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip).

## What it does

- Bids at the second you choose and stops at the limit.
- Never bids without reading the position, and never buys a player out of position.
- In the mini auction and trades, points to the change that improves your team the most.
- Before a match, shows "Team checked" or what is wrong.
- During the match, changes mentality by score and minute.
- The panel speaks Portuguese, English and Spanish.

<br clear="right">

## Install

Pick one way only. With both enabled you get two panels.

### With Tampermonkey (easiest)

1. Install [Tampermonkey](https://www.tampermonkey.net/) or Violentmonkey. On Chrome, Edge and Brave, open the extension details and turn on "Allow user scripts" (or "Developer mode" in `chrome://extensions`).
2. Open the [Greasy Fork page](https://greasyfork.org/scripts/608305-100fzada) and click "Install this script".
3. Reload the game. The panel shows up when you join a room.

### As a Chrome extension

1. [Download the ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) and unzip it into a folder you will keep.
2. Open `chrome://extensions` and turn on "Developer mode".
3. Click "Load unpacked" and choose the `extensao` folder.
4. Reload the game.

## On your phone

<img src="imagens/celular.png" alt="The game on a phone with the 100FZADA bar above the bid buttons" align="right" width="220">

On a phone the panel becomes a slim bar above the bid buttons, showing the player limit and a button to turn automation on. Tap it to open the full panel.

1. In Kiwi Browser, download [100fzada-celular.zip](https://github.com/foltzbr/100FZADA/releases/latest/download/100fzada-celular.zip). Do not unzip it.
2. Open the menu, go to Extensions, turn on developer mode, tap "+ (from .zip/.crx/.user.js)" and pick the file.
3. Reload the game.

Kiwi stopped receiving updates in 2025. If it fails, Firefox for Android with Tampermonkey installs the same script from Greasy Fork. Keep the screen on and the game open: in the background the phone pauses the extension.

<br clear="right">

## Use

1. Join a room. To try it out, choose "Treinar contra bots" (train against bots).
2. At the start of the auction, with an empty team, turn on Auto auction.
3. Under "Bid when the clock shows", pick the second (default 4).
4. Before the matches, turn on Auto formation and Auto tactics.
5. Look at your team and click Pronto (ready) yourself.

## The switches

They all start off and reset in each room. While any is on, a red banner tells you.

| Switch | What it does |
|---|---|
| Auto auction | Bids +1 at the chosen second, up to the limit |
| Auto placement | Puts the player you won into a spot |
| Auto pass | Passes when the next bid is already above the limit |
| Auto market | In the mini auction, one bid per round on the biggest gain |
| Auto trades | Sends the best offer, offering all your money |
| Auto formation | Checks the team before a match and fixes it if needed |
| Auto tactics | Changes mentality by score and minute |

## How it spends your money

The game fills leftover spots for free, so early on it only goes for stars and good goalkeepers. Each player has a limit, which rises on your last open spot or when few chances to spend are left:

| Team | Outfield | Goalkeeper |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

In hidden rating rooms it uses its own ranking, based on real life, and never the hidden ratings of the game. The Star, Good and Weak buttons correct a player.

## Before every match

It looks for players out of position, a missing goalkeeper and a better lineup. With Auto formation on, it fixes them. Changes you make by hand afterwards are kept.

## Good to know

- No promise of winning. The rules were tuned on simulated auctions and practice games against bots.
- The player ranking is opinion and can be wrong, especially in Kings.
- Automations spend your in-game money and move your team without asking.
- It never clicks Ready, Start, All-in or Leave, and does not try to hide that it is in use. Agree on it with your room.
- Nothing leaves your browser.
- If the game site changes, it may stop working.

## Working on the code

Plain JavaScript, no dependencies. Requires [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js
node ferramentas/monta-userscript.js
```

The first command runs the tests. The others simulate auctions and build the userscript. The full guide, in Portuguese, is in [LEIA-ME](extensao/LEIA-ME.md).

## License

You may use, study, change and share it for free, keeping the credit. You may not sell it. MIT license with the Commons Clause condition: see [LICENSE](LICENSE).
