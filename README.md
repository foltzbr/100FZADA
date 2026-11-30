<p align="center"><b>Português (Brasil)</b> · <a href="README.en.md">English</a> · <a href="README.es.md">Español</a></p>

<p align="center"><img src="imagens/banner.svg" alt="100FZADA" width="100%"></p>

<p align="center">
<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.26.1-0b0c09?style=flat-square&labelColor=555" alt="version"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/Chrome-extension-4285f4?style=flat-square&labelColor=555&logo=googlechrome&logoColor=white" alt="Chrome"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/greasyfork/dt/608305?style=flat-square&label=instala%C3%A7%C3%B5es&color=d6ff2e&labelColor=555" alt="instalações"></a>
<a href="https://github.com/foltzbr/100FZADA/tree/main/extensao/test"><img src="https://img.shields.io/badge/testes-175_passing-2ea44f?style=flat-square&labelColor=555" alt="testes"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="licença"></a>
<a href="https://github.com/foltzbr/100FZADA"><img src="https://img.shields.io/badge/idiomas-PT_%C2%B7_EN_%C2%B7_ES-ff4a2f?style=flat-square&labelColor=555" alt="idiomas"></a>
<a href="https://github.com/foltzbr/100FZADA/stargazers"><img src="https://img.shields.io/github/stars/foltzbr/100FZADA?style=flat-square&labelColor=555&color=d6ff2e" alt="stars"></a>
</p>

<p align="center">Ajudante <b>não oficial</b> para o <a href="https://100pracada.thefenomeno.com/">100pracada</a>, o jogo de leilão de futebol.<br>Brasileiro, Europeu, Kings League e Os Maiores, com time de 5, 7 ou 11. <i>by foltz</i></p>

<p align="center">
<a href="https://update.greasyfork.org/scripts/608305/100FZADA.user.js"><img src="https://img.shields.io/badge/%E2%9A%A1%20Instalar%20pelo%20Greasy%20Fork-d6ff2e?style=for-the-badge" alt="⚡ Instalar pelo Greasy Fork"></a>
<a href="https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/%F0%9F%93%A6%20Baixar%20a%20extens%C3%A3o%20(ZIP)-0b0c09?style=for-the-badge" alt="📦 Baixar a extensão (ZIP)"></a>
</p>

## 🎬 Em ação

<p align="center"><img src="imagens/demo.gif" alt="🎬 Em ação" width="360"></p>

## ✨ O que ele faz

| Parte | Como ajuda |
|---|---|
| 🔨 **Leilão** | Dá o lance no segundo que você escolher, até o teto |
| 🛡️ **Travas** | Sem ler a posição não dá lance, e nunca compra improvisado |
| 🔁 **Mercado e trocas** | Acha a troca que mais melhora o time |
| ✅ **Time conferido** | Revisa a escalação antes de cada jogo |
| 🧠 **Tática ao vivo** | Muda a postura pelo placar e pelo minuto |
| 📈 **Histórico** | Ajusta o começo dos jogos pelos seus resultados |

## 🗺️ O caminho de uma sala

```mermaid
flowchart LR
  A["Sala"] --> B["Leilão"] --> C["Minileilão e trocas"] --> D["Time conferido"] --> E["Partida"] --> F["Histórico"]
  classDef volt fill:#d6ff2e,stroke:#0b0c09,color:#0b0c09;
  class D volt;
```

## Como baixar

Escolha **um** dos dois jeitos. Não use os dois ao mesmo tempo, senão aparecem dois painéis.

### Jeito 1: Tampermonkey (mais fácil)

1. Instale o [Tampermonkey](https://www.tampermonkey.net/) no navegador. No Chrome, Edge e Brave, abra os detalhes da extensão Tampermonkey e ligue **Permitir scripts de usuário** (ou o **Modo do desenvolvedor** em `chrome://extensions`).
2. Abra a página no **[Greasy Fork](https://greasyfork.org/scripts/608305-100fzada)** e clique em **Instalar o script** (ou use o [link direto](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)).
3. Abra ou recarregue o jogo. O painel aparece quando você entra numa sala.

Também funciona com o Violentmonkey.

### Jeito 2: extensão do Chrome

1. [Baixe o ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) e descompacte.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `extensao`.
4. Recarregue o jogo.

Não apague nem mova a pasta depois de instalar.

## Como usar

1. Entre numa sala. Para experimentar, use **Treinar contra bots**.
2. No começo do leilão, com o time vazio, ligue **Leilão automático** (a colocação e o passar ligam junto).
3. Escolha em **Dar lance quando faltar** o segundo do relógio (de 1 a 10; o padrão é 4).
4. Antes dos jogos, ligue **Formação automática** e **Tática automática**.
5. Confira o time e clique você mesmo em **Pronto**.

Todas as chaves começam desligadas e são zeradas a cada sala. Com alguma ligada, uma faixa vermelha avisa.

| Chave | O que faz |
|---|---|
| Leilão automático | Dá +1 no segundo escolhido, até o teto |
| Colocação automática | Põe o arrematado numa vaga |
| Passar automático | Passa quando o próximo lance já está acima do teto |
| Mercado automático | No minileilão, um lance por rodada no maior ganho |
| Trocas automáticas | Envia a melhor proposta, **oferecendo todo o seu dinheiro** |
| Formação automática | Confere o time antes de cada jogo e arruma se precisar |
| Tática automática | Muda a postura pelo placar e pelo minuto |

## Antes de cada lance

- Sem conseguir ler a posição do jogador ou as vagas abertas, **não dá lance**.
- **Nunca compra improvisado.**
- Teto por jogador (sobe na última vaga ou quando restam poucas chances de gastar):

| Time | Linha | Goleiro |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

- No começo só disputa craques e goleiros bons. A vaga que sobra o jogo preenche de graça.
- Nas salas com **nota escondida** usa uma classificação própria, baseada na vida real. **Nunca usa as notas escondidas do jogo.** Os botões **Craque**, **Bom** e **Fraco** ajustam um jogador.

## Antes de cada jogo

O painel mostra **Time conferido** ou o que está errado: fora de posição, sem goleiro ou escalação melhor. Com a Formação automática ligada, ele arruma. O que você trocar na mão depois fica como está.

## Idioma

Botões **PT**, **EN** e **ES** no topo do painel.

## Bom saber

- Não há promessa de vitória. As regras foram ajustadas em leilões simulados e treinos contra bots.
- A classificação dos jogadores é opinião e pode errar, principalmente na Kings.
- Os automáticos gastam o dinheiro do jogo e mexem no time sem perguntar.
- A extensão não clica em Pronto, Começar, Tudo nem Sair, e não tenta esconder que está sendo usada. Combine o uso com a sua sala.
- Tudo fica no seu navegador: nada é enviado para fora.
- Se o site do jogo mudar, pode parar de funcionar.
- Projeto sem ligação com o 100pracada.

Guia completo: [LEIA-ME](extensao/LEIA-ME.md).

## Para quem for mexer no código

JavaScript puro, sem dependências. Precisa do [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js              # leilões simulados: 0.25 contra a versão atual
node ferramentas/monta-userscript.js    # gera o userscript
```

## 💚 Curtiu?

Deixe uma ⭐ no repositório e conte o que quebrou em [Issues](https://github.com/foltzbr/100FZADA/issues).

## Licença

Código aberto: pode usar, estudar, mudar e compartilhar de graça, mantendo o crédito. **Não pode vender.** É a licença MIT com a condição *Commons Clause*: veja [LICENSE](LICENSE).
