const t = require('node:test'), a = require('node:assert');
const H = require('../src/history.js');
const memory = () => { const data = new Map(); return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }; };
const game = (id, my, their, extra = {}) => ({ id, my, their, edge: 0, start: 'pressao', ...extra });

t('guarda cada partida uma vez e continua depois de reabrir', () => {
  const storage = memory();
  const history = H.createHistory(storage);
  a.equal(history.add(game('1', 2, 1)), true);
  a.equal(history.add(game('1', 2, 1)), false);
  history.add(game('2', 1, 5));
  const again = H.createHistory(storage);
  a.deepEqual(H.summary(again.all()), { games: 2, wins: 1, draws: 0, losses: 1, goals: 3, against: 6 });
});
t('sem jogos, vale o começo da simulação', () => {
  a.equal(H.bestStart([], 0), 'pressao');
  a.equal(H.bestStart([], -6), 'defende');
  a.equal(H.bestStart([], null), 'pressao');
});
t('goleadas seguidas fazem trocar o começo, só naquele nível', () => {
  const bad = Array.from({ length: 4 }, (_, i) => game(String(i), 1, 5));
  a.equal(H.bestStart(bad, 0), 'equilibrado');
  a.equal(H.bestStart(bad, 3), 'pressao');
  a.equal(H.bestStart([game('x', 0, 1)], 0), 'pressao');
});

t('começo: só as três posturas de abertura contam', () => {
  a.equal(H.startKey('Pressão total'), 'pressao');
  a.equal(H.startKey('Equilibrado'), 'equilibrado');
  a.equal(H.startKey('Defender'), 'defende');
  a.equal(H.startKey('Atacar'), null);
});
