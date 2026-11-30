const t = require('node:test'), a = require('node:assert');
require('../src/engine.js');
require('../src/ranking.js');
const { createAuctioneer } = require('../src/auction.js');

function fakeTable(over = {}) {
  const table = {
    bids: 0,
    lot: { name: 'Harry Kane', league: 'eu', positions: ['ATA'], rating: null, craque: false, price: 3, leading: false, seconds: 3,
      money: 70, emptySlots: 7, fits: true, max: 64, lotsLeft: 30, total: 40, coaches: 2, size: 11, canBid: true,
      needs: ['ATA'], rivals: [], ...over },
    auction: () => table.lot,
    bidOne: () => { table.bids++; return true; },
  };
  return table;
}

t('mostra o teto e, com a chave desligada, não dá lance', () => {
  const table = fakeTable();
  const result = createAuctioneer(table).tick(false);
  a.equal(result.ceiling, 25);
  a.equal(result.tier, 'craque');
  a.equal(result.bid, false);
  a.equal(table.bids, 0);
});

t('nota escondida: não dá lance em quem está fora da lista no começo', () => {
  const table = fakeTable({ name: 'Fulano de Tal', league: 'br' });
  const result = createAuctioneer(table).tick(true);
  a.equal(result.ceiling, 0);
  a.equal(table.bids, 0);
});

t('a sua marcação muda o teto na hora', () => {
  const table = fakeTable({ name: 'Fulano de Tal', league: 'br' });
  const marks = {};
  const auctioneer = createAuctioneer(table, () => marks);
  a.equal(auctioneer.tick(false).ceiling, 0);
  marks['fulano de tal'] = 'craque';
  a.equal(auctioneer.tick(false).ceiling, 25);
  marks['fulano de tal'] = 'fraco';
  a.equal(auctioneer.tick(false).ceiling, 0);
});

t('usa a lista da liga da sala', () => {
  const table = fakeTable({ league: 'maiores' });
  a.equal(createAuctioneer(table).tick(false).tier, 'bom');
});

t('só dá o lance no segundo escolhido', () => {
  const table = fakeTable({ seconds: 4 });
  const auctioneer = createAuctioneer(table);
  auctioneer.tick(true, 2);
  a.equal(table.bids, 0);
  table.lot.seconds = 2;
  auctioneer.tick(true, 2);
  a.equal(table.bids, 1);
});

t('um único lance por preço, mesmo com a tela atualizando várias vezes', () => {
  const table = fakeTable();
  const auctioneer = createAuctioneer(table);
  auctioneer.tick(true);
  auctioneer.tick(true);
  a.equal(table.bids, 1);
  table.lot.price = 5;
  auctioneer.tick(true);
  a.equal(table.bids, 2);
});

t('leitura incompleta da mesa: nenhum lance', () => {
  for (const missing of ['money', 'price', 'max', 'seconds', 'leading']) {
    const table = fakeTable({ [missing]: null });
    createAuctioneer(table).tick(true);
    a.equal(table.bids, 0, missing);
  }
});

t('botão desativado, time completo ou sem vaga: nenhum lance', () => {
  for (const over of [{ canBid: false }, { emptySlots: 0 }, { fits: false }]) {
    const table = fakeTable(over);
    createAuctioneer(table).tick(true);
    a.equal(table.bids, 0, JSON.stringify(over));
  }
});

t('compara com as notas já vistas e esquece ao trocar de sala', () => {
  const table = fakeTable({ name: 'A', rating: 70, money: 35 });
  const auctioneer = createAuctioneer(table);
  for (let i = 0; i < 8; i++) {
    Object.assign(table.lot, { name: `P${i}`, rating: 60 + i });
    auctioneer.tick(false);
  }
  Object.assign(table.lot, { name: 'Z', rating: 72 });
  a.equal(auctioneer.tick(false).ceiling, 17);
  auctioneer.reset();
  a.equal(auctioneer.tick(false).ceiling, 0);
});

t('percebe a posição acabando pelos lotes que passaram', () => {
  const table = fakeTable({ name: 'x', positions: ['ATA'], needs: ['GOL', 'ATA'],
    rivals: [{ money: 70, empty: 7, needs: ['GOL'] }] });
  const auctioneer = createAuctioneer(table, () => ({ 'um goleiro': 'craque' }));
  for (let i = 0; i < 19; i++) {
    Object.assign(table.lot, { name: `Atacante ${i}`, positions: ['ATA'] });
    auctioneer.tick(false);
  }
  Object.assign(table.lot, { name: 'Um Goleiro', positions: ['GOL'] });
  const result = auctioneer.tick(false);
  a.match(result.reason, /posição acabando/);
  a.equal(result.ceiling, 18);
});

t('na frente: mantém o teto e avisa, sem dar lance', () => {
  const table = fakeTable();
  const auctioneer = createAuctioneer(table);
  auctioneer.tick(false);
  Object.assign(table.lot, { leading: true, price: 4, max: null, canBid: false });
  const result = auctioneer.tick(true);
  a.equal(result.ceiling, 25);
  a.equal(result.reason, 'Você está na frente');
  a.equal(table.bids, 0);
});

t('sem leilão na tela', () => {
  a.equal(createAuctioneer({ auction: () => null }).tick(true), null);
});

t('colocação separada do lance: desligada só indica, ligada coloca', () => {
  let placed = 0;
  const waiting = { name: 'A', positions: ['ZAG'], options: [{ index: 2, pos: 'ZAG' }], empties: ['ZAG'] };
  const auctioneer = createAuctioneer({ placement: () => waiting, place: () => { placed++; return true; } });
  a.equal(auctioneer.tick(true, 4, false).placement.placed, false);
  a.equal(placed, 0);
  a.equal(auctioneer.tick(false, 4, true).placement.placed, true);
  a.equal(placed, 1);
});

t('passar: só com a chave, depois de uns segundos e acima do teto', () => {
  const E = require('../src/engine.js');
  const base = { pass: true, leading: false, price: 20, ceiling: 10, seconds: 7 };
  a.equal(E.shouldPass(base), true);
  for (const change of [{ pass: false }, { leading: true }, { price: null }, { seconds: 10 }, { seconds: null }, { ceiling: 21 }]) {
    a.equal(E.shouldPass({ ...base, ...change }), false, JSON.stringify(change));
  }
});
t('passar: clica uma vez por jogador e nunca junto com um lance', () => {
  let passes = 0;
  const table = fakeTable({ name: 'Fraco', rating: 60, price: 5, seconds: 6 });
  table.pass = () => { passes++; return true; };
  const auctioneer = createAuctioneer(table);
  a.equal(auctioneer.tick(true, 4, true, false).passed, false);
  a.equal(auctioneer.tick(true, 4, true, true).passed, true);
  auctioneer.tick(true, 4, true, true);
  a.equal(passes, 1);
  Object.assign(table.lot, { name: 'Craque', rating: 95, price: 1, seconds: 3 });
  a.equal(auctioneer.tick(true, 4, true, true).bid, true);
  a.equal(passes, 1);
});

t('passar: não passa logo depois de um lance seu', () => {
  let passes = 0;
  const table = fakeTable({ name: 'Harry Kane', price: 3, seconds: 3 });
  table.pass = () => { passes++; return true; };
  const auctioneer = createAuctioneer(table);
  a.equal(auctioneer.tick(true, 4, true, true).bid, true);
  Object.assign(table.lot, { price: 69 });
  auctioneer.tick(true, 4, true, true);
  a.equal(passes, 0);
});
