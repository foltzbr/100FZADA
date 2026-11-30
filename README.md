**Português (Brasil)** · [English](README.en.md) · [Español](README.es.md)

![100FZADA](imagens/capa.png)

# 100FZADA

Ajudante **não oficial** para o [100pracada](https://100pracada.thefenomeno.com/), o jogo de leilão de futebol: leilão, minileilão, trocas, escalação e partida. Funciona no Futebol Brasileiro, Futebol Europeu, Kings League e Os Maiores, com time de 5, 7 ou 11. *by foltz*

## O painel

| Leilão | Antes do jogo | Na partida |
|---|---|---|
| ![Leilão](imagens/painel-leilao.png) | ![Time conferido](imagens/painel-escalacao.png) | ![Partida](imagens/painel-partida.png) |

## Como baixar

Escolha **um** dos dois jeitos. Não use os dois ao mesmo tempo, senão aparecem dois painéis.

### Jeito 1: Tampermonkey (mais fácil)

1. Instale o [Tampermonkey](https://www.tampermonkey.net/) no navegador. No Chrome e no Edge, abra os detalhes da extensão Tampermonkey e ligue **Permitir scripts de usuário** (ou o **Modo do desenvolvedor** em `chrome://extensions`).
2. Instale o script: **[100fzada.user.js](https://raw.githubusercontent.com/foltzbr/100FZADA/main/userscript/100fzada.user.js)** e clique em **Instalar**.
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

## Licença

Código aberto: pode usar, estudar, mudar e compartilhar de graça, mantendo o crédito. **Não pode vender.** É a licença MIT com a condição *Commons Clause*: veja [LICENSE](LICENSE).
