<p align="center"><a href="README.md">Português (Brasil)</a> · <b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center"><img src="imagens/banner.svg" alt="100FZADA" width="100%"></p>

<p align="center">
<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.26.1-0b0c09?style=flat-square&labelColor=555" alt="version"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/Chrome-extension-4285f4?style=flat-square&labelColor=555&logo=googlechrome&logoColor=white" alt="Chrome"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/greasyfork/dt/608305?style=flat-square&label=installs&color=d6ff2e&labelColor=555" alt="installs"></a>
<a href="https://github.com/foltzbr/100FZADA/tree/main/extensao/test"><img src="https://img.shields.io/badge/tests-175_passing-2ea44f?style=flat-square&labelColor=555" alt="tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="license"></a>
<a href="https://github.com/foltzbr/100FZADA"><img src="https://img.shields.io/badge/languages-PT_%C2%B7_EN_%C2%B7_ES-ff4a2f?style=flat-square&labelColor=555" alt="languages"></a>
<a href="https://github.com/foltzbr/100FZADA/stargazers"><img src="https://img.shields.io/github/stars/foltzbr/100FZADA?style=flat-square&labelColor=555&color=d6ff2e" alt="stars"></a>
</p>

<p align="center"><b>Unofficial</b> helper for <a href="https://100pracada.thefenomeno.com/">100pracada</a>, the football auction game.<br>Brazilian, European, Kings League and The Greatest, with 5, 7 or 11-a-side teams. The game is in Portuguese. <i>by foltz</i></p>

<p align="center">
<a href="https://update.greasyfork.org/scripts/608305/100FZADA.user.js"><img src="https://img.shields.io/badge/%E2%9A%A1%20Install%20from%20Greasy%20Fork-d6ff2e?style=for-the-badge" alt="⚡ Install from Greasy Fork"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/%F0%9F%93%A6%20Download%20the%20extension%20(ZIP)-0b0c09?style=for-the-badge" alt="📦 Download the extension (ZIP)"></a>
</p>

## 🎬 In action

<p align="center"><img src="imagens/demo.gif" alt="🎬 In action" width="360"></p>

## ✨ What it does

| Part | How it helps |
|---|---|
| 🔨 **Auction** | Bids at the second you choose, up to the limit |
| 🛡️ **Safeguards** | No bid if it cannot read the position, and never out of position |
| 🔁 **Market and trades** | Finds the swap that improves your team the most |
| ✅ **Team checked** | Reviews your lineup before every match |
| 🧠 **Live tactics** | Changes mentality by score and minute |
| 📈 **History** | Tunes how matches start from your own results |

## 🗺️ A room from start to finish

```mermaid
flowchart LR
  A["Room"] --> B["Auction"] --> C["Mini auction and trades"] --> D["Team checked"] --> E["Match"] --> F["History"]
  classDef volt fill:#d6ff2e,stroke:#0b0c09,color:#0b0c09;
  class D volt;
```

## How to download

Pick **one** of the two ways. Do not use both at once, or you will get two panels.

### Option 1: Tampermonkey (easiest)

1. Install [Tampermonkey](https://www.tampermonkey.net/). On Chrome, Edge and Brave, open the Tampermonkey extension details and turn on **Allow user scripts** (or **Developer mode** in `chrome://extensions`).
2. Open the **[Greasy Fork page](https://greasyfork.org/scripts/608305-100fzada)** and click **Install this script** (or use the [direct link](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)).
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

## 💚 Enjoying it?

Leave a ⭐ on the repository and report what broke in [Issues](https://github.com/foltzbr/100FZADA/issues).

## License

Open code: you may use, study, change and share it for free, keeping the credit. **You may not sell it.** MIT license with the *Commons Clause* condition: see [LICENSE](LICENSE).
