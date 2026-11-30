[Português (Brasil)](README.md) · **English** · [Español](README.es.md)

![100FZADA](imagens/capa.png)

# 100FZADA

**Unofficial** helper for [100pracada](https://100pracada.thefenomeno.com/), the football auction game: auction, mini auction, trades, lineup and match. Works with Brazilian Football, European Football, Kings League and The Greatest, with 5, 7 or 11-a-side teams. The game itself is in Portuguese; the panel speaks PT, EN and ES. *by foltz*

## The panel

| Auction | Before the match | Live |
|---|---|---|
| ![Auction](imagens/painel-leilao.png) | ![Team checked](imagens/painel-escalacao.png) | ![Match](imagens/painel-partida.png) |

## How to download

Pick **one** of the two ways. Do not use both at once, or you will get two panels.

### Option 1: Tampermonkey (easiest)

1. Install [Tampermonkey](https://www.tampermonkey.net/). On Chrome and Edge, open the Tampermonkey extension details and turn on **Allow user scripts** (or **Developer mode** in `chrome://extensions`).
2. Install the script: **[100fzada.user.js](https://raw.githubusercontent.com/foltzbr/100FZADA/main/userscript/100fzada.user.js)** and click **Install**.
3. Open or reload the game. The panel shows up when you join a room.

Violentmonkey works too.

### Option 2: Chrome extension

1. [Download the ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extensao` folder.
4. Reload the game.

Do not delete or move the folder after installing.

## How to use

1. Join a room. To try it out, use **Treinar contra bots** (train against bots).
2. At the start of the auction, with an empty team, turn on **Auto auction** (placement and pass turn on with it).
3. Under **Bid when the clock shows**, choose the second (1 to 10; default 4).
4. Before the matches, turn on **Auto formation** and **Auto tactics**.
5. Check your team and click **Pronto** (ready) yourself.

Every switch starts off and resets in each room. While any is on, a red banner tells you.

| Switch | What it does |
|---|---|
| Auto auction | Bids +1 at the chosen second, up to the limit |
| Auto placement | Puts the player you won into a spot |
| Auto pass | Passes when the next bid is already above the limit |
| Auto market | In the mini auction, one bid per round on the biggest gain |
| Auto trades | Sends the best offer, **offering all your money** |
| Auto formation | Checks the team before each match and fixes it if needed |
| Auto tactics | Changes mentality by score and minute |

## Before every bid

- If it cannot read the player position or your open spots, **no bid**.
- **Never buys a player out of position.**
- Per-player limit (it rises on your last open spot, or when few chances to spend are left):

| Team | Outfield | Goalkeeper |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

- Early on it only goes for stars and good goalkeepers. The game fills leftover spots for free.
- In **hidden rating** rooms it uses its own real-life ranking. **It never uses the game's hidden ratings.** The **Star**, **Good** and **Weak** buttons override a player.

## Before every match

The panel shows **Team checked** or what is wrong: out of position, no goalkeeper, or a better lineup. With Auto formation on, it fixes it. Manual changes you make afterwards are kept.

## Language

**PT**, **EN** and **ES** buttons at the top of the panel.

## Good to know

- No promise of winning. The rules were tuned on simulated auctions and practice games against bots.
- The player ranking is opinion and can be wrong, especially in Kings.
- Automations spend your in-game money and move your team without asking.
- It never clicks Ready, Start, All-in or Leave, and it does not try to hide that it is being used. Agree on its use with your room.
- Everything stays in your browser: nothing is sent anywhere.
- If the game site changes, it may stop working.
- Not affiliated with 100pracada.

Full guide (Portuguese): [LEIA-ME](extensao/LEIA-ME.md).

## Working on the code

Plain JavaScript, no dependencies. Requires [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js              # simulated auctions: 0.25 vs current
node ferramentas/monta-userscript.js    # builds the userscript
```

## License

Open code: you may use, study, change and share it for free, keeping the credit. **You may not sell it.** MIT license with the *Commons Clause* condition: see [LICENSE](LICENSE).
