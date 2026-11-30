const t = require('node:test'), a = require('node:assert'), E = require('../src/engine.js');
const s = (rating, fit = 'full') => ({ name: 'x', pos: 'MC', rating, fit });

t('rótulo da vaga com nota', () => a.deepEqual(
  E.parseSlotLabel('Vanja Milinković-Savić, GOL, nota 83'), { name: 'Vanja Milinković-Savić', rating: 83 }));
t('rótulo da vaga em sala com notas escondidas é só o nome', () => a.deepEqual(
  E.parseSlotLabel('Guglielmo Vicario'), { name: 'Guglielmo Vicario', rating: null }));
t('rótulo com posição e sem nota', () => a.deepEqual(
  E.parseSlotLabel('Ronald Araújo, ZAG'), { name: 'Ronald Araújo', rating: null }));

const p = (name, pos, rating, fit = 'full') => ({ name, pos, rating, fit });

t('não troca dois na posição', () => a.equal(
  E.worthTrying([p('A', 'MC', 80), p('B', 'PE', 82)], 0, 1, new Map()), false));
t('não troca o goleiro', () => a.equal(
  E.worthTrying([p('A', 'GOL', 80), p('B', 'PE', 82, 'near')], 0, 1, new Map()), false));
t('tenta quando há alguém fora e o destino é desconhecido', () => a.equal(
  E.worthTrying([p('A', 'MC', 80), p('B', 'PE', 72, 'near')], 0, 1, new Map()), true));
t('pula troca que já se sabe ser pior', () => a.equal(
  E.worthTrying([p('A', 'MC', 80), p('B', 'PE', 72, 'near')], 0, 1, new Map([['A|PE', 'far'], ['B|MC', 'full']])), false));
t('tenta troca que já se sabe ser melhor', () => a.equal(
  E.worthTrying([p('A', 'MC', 72, 'near'), p('B', 'PE', 72, 'near')], 0, 1, new Map([['A|PE', 'full'], ['B|MC', 'full']])), true));
t('nota é a média',() => a.equal(E.lineupScore([s(80), s(90)]), 85));
t('notas escondidas usam encaixe', () => a.equal(E.lineupScore([s(null), s(null, 'far')]), 75));
t('lista vazia vale 0', () => a.equal(E.lineupScore([]), 0));
t('melhor resultado, empate fica o primeiro', () => a.equal(
  E.pickBest([{ formation: 'a', score: 80 }, { formation: 'b', score: 83 }, { formation: 'c', score: 83 }]).formation, 'b'));
t('sem resultados', () => a.equal(E.pickBest([]), null));
t('estilo a partir de 80', () => a.equal(E.pickStyle({ passing: 75, wings: 80 }), 'wings'));
t('encaixes baixos ou ausentes', () => a.equal(E.pickStyle({ passing: 79, wings: null }), 'balanced'));
t('postura pela diferença', () => {
  a.equal(E.pickPosture(85, 83), 'Atacar');
  a.equal(E.pickPosture(81, 83), 'Defender');
  a.equal(E.pickPosture(82, 83), 'Equilibrado');
  a.equal(E.pickPosture(null, 83), 'Equilibrado');
});
t('ao vivo no futebol de 11', () => {
  const live = (my, their, minute, rivalCounter) => E.livePosture({ my, their, minute, duration: 90, rivalCounter });
  a.equal(live(0, 0, 10), 'Pressão total');
  a.equal(live(0, 1, 10, true), 'Equilibrado');
  a.equal(live(1, 0, 57), 'Defender');
  a.equal(live(0, 1, 85), 'Atacar');
  a.equal(live(1, 1, 60), 'Atacar');
});
t('ao vivo na Kings: pressão só no começo', () => {
  const live = (my, their, minute) => E.livePosture({ my, their, minute, duration: 40 });
  a.equal(live(1, 0, 10), 'Pressão total');
  a.equal(live(1, 0, 26), 'Defender');
  a.equal(live(0, 1, 35), 'Atacar');
});
t('formação só muda para segurar vantagem', () => {
  const at = (my, their, minute) => E.shiftFor({ my, their, minute, duration: 90 });
  a.deepEqual([at(0, 1, 65), at(1, 0, 30), at(1, 0, 60), at(1, 1, 85)], [0, 0, -1, 0]);
  const results = [
    { formation: 'meio', positions: ['ZAG', 'MC', 'ATA'], score: 80 },
    { formation: 'ataque', positions: ['ZAG', 'ATA', 'ATA'], score: 79.5 },
    { formation: 'ruim', positions: ['ATA', 'ATA', 'ATA'], score: 60 },
  ];
  a.equal(E.pickLean(results, 'meio', 1).formation, 'ataque');
  a.equal(E.pickLean(results, 'meio', -1), null);
});
t('estilo contra quem ataca', () => {
  const fits = { counter: 80, passing: 82 };
  a.equal(E.counterStyle({ fits, current: 'passing', rivalAttacking: true }), 'counter');
  a.equal(E.counterStyle({ fits, current: 'passing', rivalAttacking: false }), null);
  a.equal(E.counterStyle({ fits: {}, current: 'passing', rivalAttacking: true }), null);
});
t('formação: sem preferência fixa, vale o custo medido por tamanho', () => {
  a.equal(E.preferredFormation({ size: 7, mine: 80, rival: 82 }), null);
  a.ok(E.formationCost('1-1-2', 5) < E.formationCost('2-1-1', 5));
  a.ok(E.formationCost('1-2-3 Tudo ou nada', 7) < E.formationCost('3-2-1', 7));
  a.equal(E.formationCost('qualquer', 3), 0);
});
t('empate no topo escolhe a preferida, mas nunca uma pior', () => {
  const list = [{ formation: '2-2-2', score: 80 }, { formation: '2-3-1', score: 80 }, { formation: '3-2-1', score: 79 }];
  a.equal(E.pickBest(list, '2-3-1').formation, '2-3-1');
  a.equal(E.pickBest(list, '3-2-1').formation, '2-2-2');
});

const lot = (over) => E.bidCeiling({ money: 70, emptySlots: 7, fits: true, rating: null, seen: [], craque: false, tier: null,
  lotsLeft: 30, total: 40, coaches: 2, max: 64, size: 11, scarce: false, rivals: [], positions: ['ATA'], needs: ['ATA'], ...over });

t('teto: sem vaga ou sem lance permitido é zero', () => {
  a.equal(lot({ tier: 'craque', fits: false }).max, 0);
  a.equal(lot({ tier: 'craque', emptySlots: 0 }).max, 0);
  a.equal(lot({ tier: 'craque', max: null }).max, 0);
});

t('escondida: no começo não compra quem está fora da lista', () => {
  a.equal(lot({}).max, 0);
  a.match(lot({}).reason, /guardando dinheiro/);
});
t('escondida: no começo só craque; depois da metade os bons entram', () => {
  a.equal(lot({ tier: 'craque' }).max, 25);
  a.ok(lot({ craque: true }).max > 0);
  a.equal(lot({ tier: 'fraco', craque: true }).max, 0);
  a.equal(lot({ tier: 'bom' }).max, 0);
  a.match(lot({ tier: 'bom' }).reason, /Guardando vaga/);
  a.ok(lot({ tier: 'bom', lotsLeft: 8 }).max > 0);
  a.equal(lot({ tier: 'bom', lotsLeft: 12 }).max, 0);
  a.ok(lot({ tier: 'bom', size: 5, lotsLeft: 12 }).max > 0);
  a.equal(lot({ tier: 'regular', lotsLeft: 18 }).max, 0);
  a.equal(lot({ lotsLeft: 12 }).max, 0);
});

t('à mostra: abaixo da média nunca; no começo só os melhores', () => {
  a.equal(lot({ rating: 76 }).max, 0);
  a.equal(lot({ rating: 76, lotsLeft: 12 }).max, 0);
  a.equal(lot({ rating: 85 }).max, 0);
  a.ok(lot({ rating: 85, lotsLeft: 8 }).max > 0);
  a.ok(lot({ rating: 88 }).max >= 25);
});
t('à mostra: com 8 notas vistas, compara com elas', () => {
  const seen = [70, 71, 72, 73, 74, 75, 76, 77];
  a.equal(lot({ money: 35, rating: 80, seen }).max, 17);
  a.equal(lot({ rating: 71, seen }).max, 0);
});
t('à mostra: cada liga tem a sua escala de notas', () => {
  a.equal(lot({ rating: 86, league: 'maiores' }).max, 0);
  a.ok(lot({ rating: 95, league: 'maiores' }).max > 0);
  a.ok(lot({ rating: 91, league: 'eu' }).max > 0);
  a.equal(lot({ rating: 76, league: 'eu' }).max, 0);
});

t('posição acabando aumenta o teto de quem vale a pena', () => {
  a.ok(lot({ money: 35, tier: 'craque', scarce: true }).max > lot({ money: 35, tier: 'craque' }).max);
  a.match(lot({ tier: 'craque', scarce: true }).reason, /posição acabando/);
  a.equal(lot({ scarce: true }).max, 0);
});
t('compara o seu dinheiro com o dos rivais', () => {
  a.equal(lot({ money: 35, tier: 'craque', rivals: [{ money: 20, empty: 7 }] }).max, 21);
  a.equal(lot({ money: 35, tier: 'craque', rivals: [{ money: 100, empty: 2 }] }).max, 12);
  a.equal(lot({ money: 35, tier: 'craque', rivals: [{ money: 100, empty: 0 }, { money: null, empty: 3 }] }).max, 15);
});
t('teto sobe quando restam poucas chances de gastar o dinheiro', () => {
  a.equal(lot({ tier: 'craque', lotsLeft: 4 }).max, 35);
  a.equal(lot({ tier: 'craque', max: 6 }).max, 6);
  a.equal(lot({ tier: 'craque', money: 7 }).max, 3);
});

t('posição acabando: poucos para chegar e muita gente precisando', () => {
  a.equal(E.isScarce({ lotsSeen: 20, matching: 2, lotsLeft: 30, demand: 4 }), true);
  a.equal(E.isScarce({ lotsSeen: 20, matching: 2, lotsLeft: 30, demand: 2 }), false);
  a.equal(E.isScarce({ lotsSeen: 10, matching: 1, lotsLeft: 30, demand: 9 }), false);
});

const bid = (over) => E.shouldBid({ auto: true, leading: false, price: 5, ceiling: 10, seconds: 3, ...over });
t('lance só quando tudo permite', () => {
  a.equal(bid({}), true);
  a.equal(bid({ price: 9 }), true);
  a.equal(bid({ price: 10 }), false);
  a.equal(bid({ auto: false }), false);
  a.equal(bid({ leading: true }), false);
  a.equal(bid({ leading: null }), false);
  a.equal(bid({ seconds: 5 }), false);
  a.equal(bid({ seconds: 0 }), false);
  a.equal(bid({ seconds: null }), false);
  a.equal(bid({ price: null }), false);
});

t('o que o jogo vale: mata-mata e pontos corridos', () => {
  const row = (points, played, mine = false) => ({ points, played, mine, qualifies: false });
  const need = (rows) => E.stakes({ label: 'Rodada 5', rows }).need;
  a.equal(E.stakes({ label: '' }), null);
  a.equal(E.stakes({ label: 'Semifinal' }).mode, 'ko');
  a.equal(need([row(0, 0, true), row(0, 0)]), 'normal');
  a.equal(need([row(15, 5, true), row(3, 5), row(3, 5), row(3, 5)]), 'garantido');
  a.equal(need([row(15, 5), row(3, 5, true), row(1, 5), row(1, 5)]), 'sem-chance');
  a.equal(need([row(10, 5), row(8, 5, true), row(4, 5), row(1, 5)]), 'vencer');
  a.equal(need([row(13, 5, true), row(10, 5), row(1, 5), row(1, 5)]), 'empate');
});
t('postura muda conforme o que o jogo vale', () => {
  const live = (my, their, minute, stakes) => E.livePosture({ my, their, minute, duration: 90, stakes });
  a.equal(live(0, 1, 70, { mode: 'ko' }), 'Atacar');
  a.equal(live(1, 1, 85, { mode: 'ko' }), 'Equilibrado');
  a.equal(live(1, 1, 85, { mode: 'league', need: 'vencer' }), 'Atacar');
  a.equal(live(1, 1, 85, { mode: 'league', need: 'empate' }), 'Defender');
  a.equal(live(0, 2, 85, { mode: 'league', need: 'normal' }), 'Equilibrado');
});

t('leilão: com vaga na posição dele, disputa', () => a.ok(lot({ tier: 'craque', positions: ['PE'], needs: ['PE'] }).max > 0));
t('sem leitura não há lance', () => {
  for (const over of [{ positions: [] }, { needs: [] }, { needs: ['ATA', ''] }]) {
    const got = lot({ tier: 'craque', ...over });
    a.equal(got.max, 0, JSON.stringify(over));
    a.match(got.reason, /Não li a posição/);
  }
});
t('nunca improvisado, nem no último lote', () => {
  for (const lotsLeft of [30, 12, 1]) a.equal(lot({ tier: 'craque', positions: ['PE'], needs: ['MEI'], lotsLeft }).max, 0);
});
t('Kings: setor igual à vaga compra', () => a.ok(lot({ tier: 'craque', size: 7, positions: ['DEF'], needs: ['DEF', 'ATA'] }).max > 0));
t('goleiro bom é disputado desde o começo', () => a.equal(lot({ tier: 'bom', positions: ['GOL'], needs: ['GOL'] }).max, 9));
t('à mostra: goleiro acima do corte não espera a metade', () => {
  a.equal(lot({ rating: 85 }).max, 0);
  a.ok(lot({ rating: 85, positions: ['GOL'], needs: ['GOL'] }).max > 0);
});
t('escondida: no fim do time de 5, bom com folga e regular por pouco', () => {
  const five = { size: 5, money: 50, emptySlots: 5 };
  a.equal(lot({ ...five, tier: 'regular', lotsLeft: 22 }).max, 0);
  a.equal(lot({ ...five, tier: 'regular', lotsLeft: 12 }).max, 8);
  a.equal(lot({ ...five, tier: 'bom', lotsLeft: 12 }).max, 14);
  a.equal(lot({ ...five, tier: 'fraco', lotsLeft: 12 }).max, 0);
  a.equal(lot({ ...five, lotsLeft: 12 }).max, 0);
});
t('escondida: no 11, regular só no gol (o jogo dá de graça jogador melhor na linha)', () => {
  a.equal(lot({ tier: 'regular', lotsLeft: 8 }).max, 0);
  a.ok(lot({ tier: 'regular', lotsLeft: 8, positions: ['GOL'], needs: ['GOL'] }).max > 0);
  a.equal(lot({ tier: 'bom', lotsLeft: 8 }).max, 24);
});
t('sala grande: não fecha o time comprando mediano nem improvisado no começo', () => {
  const room = { money: 100, emptySlots: 11, lotsLeft: 100, total: 112, coaches: 8, max: 90 };
  for (const over of [{ tier: 'bom' }, { tier: 'regular' }, { positions: ['GOL'], needs: ['GOL'] }, { tier: 'craque', positions: ['PE'], needs: ['LE'] }]) {
    a.equal(lot({ ...room, ...over }).max, 0, JSON.stringify(over));
  }
  const star = lot({ ...room, tier: 'craque' }).max;
  a.ok(star >= 20 && star <= 40, String(star));
});
t('vaga: atacante evita a defesa e jogador de linha nunca vai para o gol', () => {
  const options = [{ index: 0, pos: 'GOL' }, { index: 1, pos: 'LE' }, { index: 7, pos: 'MEI' }];
  a.equal(E.pickSlot({ options, positions: ['PE'], empties: ['GOL', 'LE', 'MEI'] }), 7);
});
t('prévia: quem está no gol fica; ponta não vira lateral por pouca coisa', () => {
  const man = (name, base, positions, current) => ({ name, base, positions, current });
  const players = [man('Linha', 90, ['MC'], 'GOL'), man('Goleiro', 80, ['GOL'], 'MC')];
  a.deepEqual(E.bestAssignment(players, ['GOL', 'MC']).names, ['Linha', 'Goleiro']);
  const wing = [man('G', 80, ['GOL'], 'GOL'), man('Ponta', 90, ['PE'], 'LE'), man('Lateral', 80, ['LE'], 'PE')];
  a.deepEqual(E.bestAssignment(wing, ['GOL', 'PE', 'LE']).names, ['G', 'Ponta', 'Lateral']);
});

t('mais fraco: não pressiona quem ataca nem quem é bem melhor', () => {
  const live = (over) => E.livePosture({ my: 0, their: 0, minute: 10, duration: 90, rivalPosture: 'Equilibrado', ...over });
  a.equal(live({ edge: -3 }), 'Pressão total');
  a.equal(live({ edge: -3, rivalPosture: 'Pressão total' }), 'Defender');
  a.equal(live({ edge: -5 }), 'Defender');
  a.equal(live({ edge: 3, rivalPosture: 'Atacar' }), 'Pressão total');
  a.equal(live({ edge: null }), 'Pressão total');
  a.equal(live({ edge: -3, minute: 80, stakes: { mode: 'ko' } }), 'Defender');
});
t('notas escondidas: estima só quando nenhuma nota aparece', () => {
  const guess = (name) => (name === 'Craque' ? 90 : 77);
  const table = { cards: [{ name: 'Craque', role: 'Zagueiro', rating: null }], players: [{ name: 'Comum', pos: 'ZAG', rating: null }] };
  const out = E.guessRatings(table, guess);
  a.deepEqual([out.guessed, out.cards[0].rating, out.players[0].rating], [true, 90, 77]);
  const rated = { cards: [{ name: 'Craque', rating: 80 }], players: [] };
  a.equal(E.guessRatings(rated, guess), rated);
});

t('teto por jogador: vale por sala e cai no goleiro', () => {
  const five = { size: 5, money: 100, emptySlots: 5, tier: 'craque', max: 96 };
  a.equal(lot(five).max, 40);
  a.equal(lot({ ...five, positions: ['GOL'], needs: ['GOL'] }).max, 30);
  a.match(lot(five).reason, /limite por jogador/);
});
t('teto por jogador: some na última vaga e respeita o máximo do jogo', () => {
  a.equal(lot({ size: 5, money: 60, emptySlots: 1, tier: 'craque', max: 60 }).max, 60);
  a.equal(lot({ tier: 'craque', max: 6 }).max, 6);
});
t('Kings: teto folgado e nenhum regular no fim', () => {
  const kings = { size: 7, money: 100, emptySlots: 7, positions: ['ATA'], needs: ['ATA'] };
  a.equal(lot({ ...kings, tier: 'craque', max: 94 }).max, 42);
  a.equal(lot({ ...kings, tier: 'craque', money: 100, emptySlots: 2, max: 99, lotsLeft: 40, total: 40 }).max, 70);
  a.equal(lot({ ...kings, tier: 'regular', lotsLeft: 8 }).max, 0);
});
