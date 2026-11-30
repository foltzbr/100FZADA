Português (Brasil) | [English](README.en.md) | [Español](README.es.md)

<img src="imagens/capa-animada.svg" alt="100FZADA" width="100%">

<a href="https://github.com/foltzbr/100FZADA/releases"><img src="https://img.shields.io/badge/version-0.27.0-0b0c09?style=flat-square&labelColor=555" alt="version 0.27.0"></a>
<a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/platform-Tampermonkey-d9682f?style=flat-square&labelColor=555" alt="platform Tampermonkey"></a>
<a href="https://greasyfork.org/scripts/608305-100fzada"><img src="https://img.shields.io/badge/install-GreasyFork-5fa80f?style=flat-square&labelColor=555" alt="install from Greasy Fork"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT_%2B_Commons_Clause-ffb000?style=flat-square&labelColor=555" alt="licença MIT com Commons Clause"></a>

<img src="imagens/demo.gif" alt="O painel do 100FZADA no leilão, na escalação e na partida" align="right" width="270">

Um ajudante para o [100pracada](https://100pracada.thefenomeno.com/), o jogo de leilão de futebol. Ele acompanha o leilão com você, confere o time antes de cada partida e mexe na tática enquanto a bola rola. Funciona no Brasileiro, no Europeu, na Kings League e n'Os Maiores, com time de 5, 7 ou 11.

Não é oficial e não tem ligação com o site do jogo.

**[Instalar pelo Greasy Fork](https://update.greasyfork.org/scripts/608305/100FZADA.user.js)** ou [baixar a extensão em ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip).

## O que ele faz

- Dá o lance no segundo que você escolher e para no teto.
- Não dá lance sem ler a posição, e não compra ninguém improvisado.
- No minileilão e nas trocas, aponta a mudança que mais melhora o time.
- Antes do jogo, mostra "Time conferido" ou o que está errado.
- Na partida, muda a postura pelo placar e pelo minuto.
- Tem painel em português, inglês e espanhol.

<br clear="right">

## Instalar

Escolha um jeito só. Com os dois ligados aparecem dois painéis.

### Com Tampermonkey (mais fácil)

1. Instale o [Tampermonkey](https://www.tampermonkey.net/) ou o Violentmonkey. No Chrome, Edge e Brave, abra os detalhes da extensão e ligue "Permitir scripts de usuário" (ou o "Modo do desenvolvedor" em `chrome://extensions`).
2. Abra a [página no Greasy Fork](https://greasyfork.org/scripts/608305-100fzada) e clique em "Instalar o script".
3. Recarregue o jogo. O painel aparece quando você entra numa sala.

### Como extensão do Chrome

1. [Baixe o ZIP](https://github.com/foltzbr/100FZADA/archive/refs/heads/main.zip) e descompacte numa pasta que você não vá apagar.
2. Abra `chrome://extensions` e ligue o "Modo do desenvolvedor".
3. Clique em "Carregar sem compactação" e escolha a pasta `extensao`.
4. Recarregue o jogo.

## No celular

<img src="imagens/celular.png" alt="O jogo no celular com a barra do 100FZADA acima dos botões de lance" align="right" width="220">

No celular o painel vira uma barra fina acima dos botões de lance, com o teto do jogador e um botão para ligar o automático. Toque nela para abrir o painel inteiro.

1. No Kiwi Browser, baixe o [100fzada-celular.zip](https://github.com/foltzbr/100FZADA/releases/latest/download/100fzada-celular.zip). Não descompacte.
2. Abra o menu, vá em Extensões, ligue o modo do desenvolvedor, toque em "+ (from .zip/.crx/.user.js)" e escolha o arquivo.
3. Recarregue o jogo.

O Kiwi parou de receber atualizações em 2025. Se der problema, o Firefox para Android com o Tampermonkey instala o mesmo script do Greasy Fork. Mantenha a tela ligada e o jogo aberto: em segundo plano o celular pausa a extensão.

<br clear="right">

## Usar

1. Entre numa sala. Para experimentar, escolha "Treinar contra bots".
2. No começo do leilão, com o time vazio, ligue o Leilão automático.
3. Em "Dar lance quando faltar", escolha o segundo do relógio (o padrão é 4).
4. Antes dos jogos, ligue a Formação automática e a Tática automática.
5. Olhe o time e clique você mesmo em Pronto.

## As chaves

Todas começam desligadas e zeram a cada sala. Com alguma ligada, uma faixa vermelha avisa.

| Chave | O que faz |
|---|---|
| Leilão automático | Dá +1 no segundo escolhido, até o teto |
| Colocação automática | Põe o arrematado numa vaga |
| Passar automático | Passa quando o próximo lance já está acima do teto |
| Mercado automático | No minileilão, um lance por rodada no maior ganho |
| Trocas automáticas | Envia a melhor proposta, oferecendo todo o seu dinheiro |
| Formação automática | Confere o time antes do jogo e arruma se precisar |
| Tática automática | Muda a postura pelo placar e pelo minuto |

## Como ele gasta o dinheiro

Vaga que sobra o jogo preenche de graça, então no começo ele só disputa craques e goleiros bons. Cada jogador tem um teto, que sobe na última vaga ou quando restam poucas chances de gastar:

| Time | Linha | Goleiro |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

Nas salas com nota escondida ele usa uma classificação própria, baseada na vida real, e nunca as notas escondidas do jogo. Os botões Craque, Bom e Fraco corrigem um jogador.

## Antes de cada jogo

Ele procura gente fora de posição, falta de goleiro e escalação melhor. Com a Formação automática ligada, arruma. O que você trocar na mão depois disso fica como está.

## Bom saber

- Não promete vitória. As regras foram ajustadas em leilões simulados e treinos contra bots.
- A classificação dos jogadores é opinião e pode errar, principalmente na Kings.
- Os automáticos gastam o dinheiro do jogo e mexem no time sem perguntar.
- Ele não clica em Pronto, Começar, Tudo nem Sair, e não tenta esconder que está sendo usado. Combine o uso com a sua sala.
- Nada sai do seu navegador.
- Se o site do jogo mudar, pode parar de funcionar.

## Para mexer no código

JavaScript puro, sem dependências. Precisa do [Node.js](https://nodejs.org/).

```
cd extensao
node --test "test/*.test.js"
```

```
node ferramentas/simula.js
node ferramentas/monta-userscript.js
```

O primeiro comando roda os testes. Os outros simulam leilões e geram o userscript. O guia completo está no [LEIA-ME](extensao/LEIA-ME.md).

## Licença

Pode usar, estudar, mudar e compartilhar de graça, mantendo o crédito. Não pode vender. É a licença MIT com a condição Commons Clause: veja o arquivo [LICENSE](LICENSE).
