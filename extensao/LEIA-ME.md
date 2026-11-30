# 100FZADA

by foltz

Funciona no Futebol Brasileiro, Futebol Europeu, Kings League e Os Maiores, com time de 5, 7 ou 11.

## Atualização automática

A partir da 0.16, quando a pasta ganha uma versão nova, a extensão **recarrega sozinha** assim que você estiver na página inicial do jogo (fora de qualquer sala), e a página recarrega junto. Para chegar na 0.16, recarregue à mão uma última vez. Ela não baixa nada da internet: usa o que estiver na pasta.

## Instalar no Chrome

1. Abra `chrome://extensions`.
2. Ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `extensao`.
4. Recarregue a aba do jogo.

Já instalada: clique no botão de recarregar da extensão e recarregue o jogo. Se mover ou apagar a pasta, ela para de funcionar.

## Painel

- **Arraste pelo topo** para tirar de cima do jogo; a posição fica salva. O botão **–** recolhe.
- **Aplicar no jogo** monta o time de verdade. **Analisar** só mostra a ideia.
- **Conferência antes de cada jogo:** o painel mostra **Time conferido** ou o que está errado (fora de posição, sem goleiro, escalação melhor). Vermelho com a Formação automática desligada.
- O rodapé mostra a versão que está rodando.
- Na partida, **Ajustar tática agora** aplica postura, estilo e formação. O registro mostra o que mudou.

## Idioma

Botões **PT**, **EN** e **ES** no topo do painel. A escolha fica salva. Só o painel é traduzido, não o jogo.

## Automáticos

Todos começam desligados. Com algum ligado, uma faixa vermelha avisa, mesmo com o painel recolhido. Deixe a aba do jogo visível.

| Chave | O que faz |
|---|---|
| Leilão automático | Dá +1 no segundo escolhido, até o teto; ao ligar, liga junto a colocação. Com o time vazio, muda a formação para 1-1-2 (5), 2-2-2 (Kings) ou 4-4-2 (11) |
| Passar automático | Clica em **Passar** quando o próximo lance já está acima do teto, depois de uns 2 s; liga junto com o leilão |
| Colocação automática | Põe o arrematado numa vaga; desligada, o painel só indica qual |
| Formação automática | Antes de cada jogo confere o time e arruma se precisar (uma vez por rodada e a cada troca de elenco); na partida, reforça a defesa quando ganha, se houver uma que sirva |
| Mercado automático | No minileilão, troca o jogador com maior ganho, um lance por rodada |
| Tática automática | Muda a postura pelo placar; se você mudar na mão, espera o próximo gol |

O leilão nunca clica em **Tudo**. Passar tira você daquele lote: para decidir você mesmo, desligue essa chave ou marque o jogador nos primeiros segundos. Os automáticos gastam o dinheiro do jogo e trocam jogadores sem perguntar.

## Leilão

| Cor do teto | Significado |
|---|---|
| Verde-limão | Ainda vale cobrir |
| Vermelho | O próximo lance passa do teto |
| Âmbar | Você está na frente |

O dinheiro é dividido pelas vagas, para não acabar cedo. O jogo não deixa tirar ninguém do gol.

**Antes de cada lance a extensão confere:**

- **Leu a posição?** Se não der para ler as posições do jogador ou as vagas abertas, não dá lance.
- **É da posição?** Nunca compra improvisado, nem no fim: a vaga que sobra o jogo preenche com alguém da posição.
- **Passa do teto por jogador?** Veja a tabela. O teto sobe quando é a última vaga ou restam poucas chances de gastar.

| Time | Teto na linha | Teto no goleiro |
|---|---|---|
| 5 | R$ 40 | R$ 30 |
| 7 (Kings) | R$ 70 | R$ 50 |
| 11 | R$ 25 | R$ 18 |

**Regra principal:** vaga que sobra o jogo preenche de graça com um jogador mediano da posição. Por isso a extensão só paga por quem é melhor que isso e, no começo, **só disputa os craques** (no 5 e na Kings, até a metade do leilão; no 11, até restarem 20% dos lotes). **Goleiro bom** pode ser disputado desde o começo, porque passam poucos. No fim ela aceita pagar mais por um bom; um jogador regular só entra no time de 5 e no gol do 11. Nas salas com nota à mostra, craque é quem está no topo dos que já passaram.

**Notas escondidas:** a extensão usa um ranking próprio, feito com dados da vida real (nunca as notas do jogo).

Nos dois casos o teto sobe quando a posição está acabando, quando você tem mais dinheiro que os rivais e quando restam poucas chances de gastar.

**Você não precisa marcar ninguém:** os 936 jogadores têm nível automático (craque, bom, regular ou reserva), uma classificação própria baseada na vida real, sem usar as notas do jogo. Na Kings a classificação é fraca. Em 30/11/2026 os níveis do Brasileirão e da Europa foram ajustados pelos elencos da ESPN (jogos, gols e assistências de 40 clubes): sobe quem decide jogos.

**Ajuste opcional:** os botões **Craque**, **Bom** e **Fraco** mudam o teto na hora e ficam salvos. Clique de novo para tirar. Borda destacada é o nível que veio do ranking.

O ranking tem uma lista por liga, com 472 nomes conferidos nos elencos publicados no site. Quem não está nela conta como completa elenco. Ele fica em `src/ranking.js`.

**Dar lance quando faltar:** escolha de **1 a 10 s** (o padrão é 4). O automático só age quando o relógio chega nesse número. Com 1 s o lance pode chegar tarde. A escolha fica salva.

## Trocas

O painel mostra até três trocas que melhoram o time. **Enviar** manda a proposta, oferecendo todo o seu dinheiro. Sem a chave de trocas automáticas, nada é enviado sem o seu clique. Nada é aceito sozinho.

## Time

No painel você muda formação, postura e estilo, e troca dois jogadores tocando neles.

**Analisar** é uma prévia calculada pela extensão: o jogo não muda, e o seu **Pronto** continua. **Aplicar** monta a sugestão no jogo, e aí sim cancela o **Pronto**, que você confirma de novo.

Na primeira conferência ou análise de cada sala, a lista **Jogadores** abre e fecha sozinha na sua tela, para ler as posições. A nota prevista pode diferir em alguns décimos da que o jogo mostra depois.

O estilo só é testado ao aplicar, porque o jogo só mostra o encaixe quando ele é escolhido.

Entre um clique e outro a extensão espera um instante, para o jogo responder.

| Sala | O que a análise ajusta |
|---|---|
| Notas à mostra | Formação, posições, estilo e postura |
| Notas escondidas | Formação, posições e postura, pela força estimada no ranking |

Mexer no time pelo painel ou aplicar cancela o seu **Pronto**, e os outros podem ver.

## Na partida (Tática automática)

**Ligue essa chave para a tática valer.** As regras vêm de uma simulação feita com a conta da partida do site, com jogadores inventados.

| Momento | O que faz |
|---|---|
| Até cerca de 2/3 do jogo | Pressão total; contra rival de contra-ataque ou bola longa, Equilibrado |
| Depois, ganhando | Defender |
| Depois, perdendo | Atacar (em pontos corridos, por 2 no fim, Equilibrado para o saldo) |
| Seu time 2 pontos ou mais abaixo | No começo, Defender se o rival ataca (ou se a diferença é de 4 ou mais); no mata-mata empatado, segura |
| Depois, empatando | Atacar; Defender se o empate basta; Equilibrado no mata-mata |
| Rival atacando | Troca para o estilo que rende mais, se você usou **Aplicar no jogo** antes |

Na simulação, o que mais pesou foi a nota do time: cada ponto a mais deu cerca de 5 pontos percentuais de vitórias. Em 11 em campo, 4-4-2 e 4-2-4 renderam mais com notas iguais.

A formação é com a chave **Formação automática**. Se o rival empatar, ela volta para a formação do começo. Antes do jogo ela só mexe se a conferência achar problema (o estilo é medido quando o elenco muda). Depois que ela arruma, o que você trocar na mão fica como está. Quando ela mexe, confira e confirme o **Pronto**.

## Minileilão e trocas com nota escondida

O automático usa a minha classificação no lugar da nota e avisa isso no painel. Só troca quando o nível do que entra é melhor.

## Histórico que ajusta a tática

A extensão guarda o resultado das partidas **só no seu navegador** (até 200) e mostra o saldo no painel. Com a **Tática automática** ligada, ela compara seus resultados por nível de rival (bem mais fraco, mais fraco, parelho, mais forte) e troca a postura do começo quando a atual rende abaixo do esperado. Vale a postura com que a partida começou de verdade. Poucas derrotas já podem mudar o começo, e o efeito nunca foi medido: não há garantia de melhora. Ela aprende só isso: o leilão e as formações não mudam com o histórico.

## Formação por tamanho

Com notas iguais, na simulação renderam mais: **5 em campo:** 1-1-2; **Kings:** 1-2-3 e 2-2-2; **11 em campo:** 4-4-2 e 4-2-4. A extensão pesa isso junto com o encaixe dos seus jogadores. Em 5 e na Kings ela não recua a formação durante a partida.

## Pontos corridos e mata-mata

O painel lê a fase e a tabela e avisa o que o jogo vale. **Posição garantida** ou **sem chance** quer dizer que dá para perder: aí a tática não força. Em pontos corridos, perdendo por 2 no fim, fica Equilibrado para proteger o saldo.

## Rivais no leilão e trocas

- O teto sobe um pouco quando um jogador forte também serve a um rival que ainda pode pagar.
- **Trocas automáticas** (desligada) envia a melhor proposta, uma por rodada de trocas, **oferecendo todo o seu dinheiro**.

## Limites

- Não há promessa de vitória.
- No time de 5, só a leitura de formações e vagas foi conferida no site (Os Maiores).
- O jogo recusou 4-3-3 Ofensivo, Contenção e Equilibrado nos testes; a extensão pula.
- Se o site mudar, a extensão pode parar de funcionar.

## Testes

```
node --test "extensao/test/*.test.js"
node ferramentas/simula.js
```

`ferramentas/simula.js` compara os lances da versão atual com a 0.25 em leilões inventados.

## Licença

Código aberto para usar, mudar e compartilhar de graça. **Proibido vender.** MIT com Commons Clause: veja o arquivo [LICENSE](../LICENSE).

## No celular

Em telas pequenas o painel vira uma barra acima dos botões do jogo, com o teto do jogador e um botão para ligar o automático. Toque na barra para abrir o painel inteiro. No Kiwi Browser, carregue o arquivo `100fzada-celular.zip` da release. Com a tela apagada ou o navegador em segundo plano a extensão para.
