const t = require('node:test'), a = require('node:assert');
const E = require('../src/engine.js');
const { createTactician } = require('../src/tactic.js');
const { createMarketer } = require('../src/market.js');
const { createAuctioneer } = require('../src/auction.js');

const match = (my, their, minute) => ({ my, their, minute, duration: 90 });
const step = (tactician, current, m, auto = true) => tactician.step({ auto, current, match: m, base: 'Equilibrado' });

t('tática: muda a postura conforme o placar', () => {
  const x = createTactician();
  a.equal(step(x, 'Equilibrado', match(0, 0, 10)), 'Pressão total');
  a.equal(step(x, 'Pressão total', match(0, 1, 60)), 'Atacar');
  a.equal(step(x, 'Atacar', match(0, 1, 61)), null);
  a.equal(step(x, 'Atacar', match(1, 0, 80)), 'Defender');
});
t('tática: desligada ou sem partida não faz nada', () => {
  const x = createTactician();
  a.equal(step(x, 'Equilibrado', match(0, 1, 20), false), null);
  a.equal(step(x, 'Equilibrado', null), null);
});
t('tática: mudança sua na mão vale até o próximo gol', () => {
  const x = createTactician();
  a.equal(step(x, 'Equilibrado', match(0, 1, 60)), 'Atacar');
  a.equal(step(x, 'Defender', match(0, 1, 65)), null);
  a.equal(step(x, 'Defender', match(0, 1, 85)), null);
  a.equal(step(x, 'Defender', match(0, 2, 86)), 'Atacar');
});
t('tática: se a troca falhar, tenta de novo', () => {
  const x = createTactician();
  a.equal(step(x, 'Equilibrado', match(0, 1, 60)), 'Atacar');
  x.failed();
  a.equal(step(x, 'Equilibrado', match(0, 1, 61)), 'Atacar');
});

const option = (index, pos) => ({ index, pos });
t('vaga: prefere a posição do jogador com mais buracos', () => {
  const options = [option(3, 'MEI'), option(4, 'MEI'), option(6, 'ATA')];
  a.equal(E.pickSlot({ options, positions: ['ATA', 'MEI'], empties: ['GOL', 'MEI', 'MEI', 'ATA'] }), 3);
});
t('vaga: empate segue a primeira posição do jogador', () => {
  const options = [option(3, 'MEI'), option(6, 'ATA')];
  a.equal(E.pickSlot({ options, positions: ['ATA', 'MEI'], empties: ['MEI', 'ATA'] }), 6);
});
t('vaga: posição natural vence vaga vizinha; sem opção devolve null', () => {
  const options = [option(2, 'VOL'), option(5, 'MC')];
  a.equal(E.pickSlot({ options, positions: ['MC'], empties: ['VOL', 'VOL', 'MC'] }), 5);
  a.equal(E.pickSlot({ options: [], positions: ['MC'], empties: [] }), null);
});

t('leilão: com o automático coloca uma vez; sem ele só indica', () => {
  const placed = [];
  const page = {
    placement: () => ({ name: 'Portuga', positions: ['MEI'], options: [option(3, 'MEI')], empties: ['MEI'] }),
    place: (i) => { placed.push(i); return true; },
    auction: () => null,
  };
  const auctioneer = createAuctioneer(page);
  a.deepEqual(auctioneer.tick(false).placement, { name: 'Portuga', pos: 'MEI', placed: false });
  a.equal(placed.length, 0);
  a.equal(auctioneer.tick(true).placement.placed, true);
  auctioneer.tick(true);
  a.deepEqual(placed, [3]);
});

const base = () => ({
  round: 1, rounds: 3, clock: 6, money: 90,
  players: [{ index: 0, name: 'Gol', pos: 'GOL', rating: 80 }, { index: 1, name: 'Zag', pos: 'DEF', rating: 72 }, { index: 2, name: 'Ata', pos: 'ATA', rating: 79 }],
  cards: [
    { index: 0, name: 'Novo Def', role: 'Defensor', rating: 82, high: null, mine: false },
    { index: 1, name: 'Novo Ata', role: 'Atacante', rating: 81, high: null, mine: false },
  ],
});

t('mercado: troca pelo maior ganho, dividindo o dinheiro pelas rodadas', () => {
  const pick = E.marketPick(base());
  a.deepEqual([pick.out, pick.card, pick.amount, pick.gain], [1, 0, 30, 10]);
  a.equal(E.marketPick({ ...base(), round: 3 }).amount, 90);
});
t('mercado: cobre o lance atual só se couber na rodada', () => {
  const table = base();
  table.cards[0].high = 30;
  a.equal(E.marketPick(table).card, 1);
});
t('mercado: sem melhora, já liderando ou sem dinheiro não indica nada', () => {
  const worse = base(); worse.cards.forEach((c) => { c.rating = 60; });
  a.equal(E.marketPick(worse), null);
  const mine = base(); mine.cards[1].mine = true;
  a.equal(E.marketPick(mine), null);
  a.equal(E.marketPick({ ...base(), money: 0 }), null);
});
t('mercado: nota escondida ou posição desconhecida são ignoradas', () => {
  const table = base();
  table.cards = [{ index: 0, name: '?', role: 'Defensor', rating: null, high: null, mine: false },
    { index: 1, name: 'x', role: 'Massagista', rating: 99, high: null, mine: false }];
  a.equal(E.marketPick(table), null);
});
t('mercado: posições do futebol de 11', () => {
  a.deepEqual(E.slotsFor('Lateral-esquerdo'), ['LE']);
  a.deepEqual(E.slotsFor('Zagueiro'), ['ZAG', 'DEF']);
  a.deepEqual(E.slotsFor('Centroavante'), ['ATA']);
  a.deepEqual(E.slotsFor('Massagista'), []);
});

function fakeMarket({ refuse = [] } = {}) {
  const state = { table: base(), bids: [] };
  state.market = () => state.table;
  state.marketBid = async (out, card, amount) => {
    if (refuse.includes(card)) return false;
    state.bids.push([out, card, amount]);
    return true;
  };
  return state;
}

t('mercado automático: um lance por rodada, só no fim do relógio', async () => {
  const page = fakeMarket();
  const marketer = createMarketer(page);
  page.table.clock = 15;
  await marketer.tick(true);
  a.equal(page.bids.length, 0);
  page.table.clock = 6;
  await marketer.tick(true);
  await marketer.tick(true);
  a.deepEqual(page.bids, [[1, 0, 30]]);
  page.table.round = 2;
  await marketer.tick(true);
  a.equal(page.bids.length, 2);
});
t('mercado desligado só aconselha', async () => {
  const page = fakeMarket();
  const result = await createMarketer(page).tick(false);
  a.equal(result.pick.cardName, 'Novo Def');
  a.equal(page.bids.length, 0);
});
t('mercado: se o jogo recusar a troca, tenta a próxima', async () => {
  const page = fakeMarket({ refuse: [0] });
  const marketer = createMarketer(page);
  await marketer.tick(true);
  await marketer.tick(true);
  a.deepEqual(page.bids, [[2, 1, 30]]);
});

const man = (name, pos, rating) => ({ name, pos, rating });
const trade = () => ({
  money: 40,
  mine: [man('Meu Mei', 'MEI', 74), man('Meu Def', 'DEF', 80)],
  coaches: [
    { name: 'Ana', players: [man('Craque', 'MEI', 84), man('Pior', 'DEF', 70)] },
    { name: 'Beto', players: [man('Médio', 'MEI', 77), man('Outro', 'ATA', 90)] },
  ],
});

t('trocas: sugere as que melhoram, na mesma posição, com todo o dinheiro', () => {
  a.deepEqual(E.tradeIdeas(trade()), [
    { coach: 'Ana', want: 'Craque', give: 'Meu Mei', coins: 40, gain: 10 },
    { coach: 'Beto', want: 'Médio', give: 'Meu Mei', coins: 40, gain: 3 },
  ]);
});
t('trocas: no máximo três e nada com nota escondida', () => {
  const many = trade();
  many.coaches[0].players = [1, 2, 3, 4, 5].map((n) => man(`P${n}`, 'MEI', 74 + n));
  a.deepEqual(E.tradeIdeas(many).map((i) => i.gain), [5, 4, 3]);
  const hidden = trade();
  hidden.mine.forEach((p) => { p.rating = null; });
  a.deepEqual(E.tradeIdeas(hidden), []);
});
t('trocas: avalia proposta recebida', () => {
  a.equal(E.judgeOffer({ receive: 82, lose: 78 }), 'Vale aceitar: seu time ganha 4');
  a.equal(E.judgeOffer({ receive: 75, lose: 78 }), 'Melhor recusar: seu time perde 3');
  a.equal(E.judgeOffer({ receive: 78, lose: 78 }), 'Não muda a nota do time');
  a.equal(E.judgeOffer({ receive: null, lose: 78 }), 'Sem notas para comparar');
});
