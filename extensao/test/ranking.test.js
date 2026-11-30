const t = require('node:test'), a = require('node:assert');
const R = require('../src/ranking.js');

t('craques conhecidos, com ou sem acento', () => {
  a.equal(R.tierOf('Harry Kane', {}, 'eu'), 'craque');
  a.equal(R.tierOf('Gustavo Gomez', {}, 'br'), 'craque');
  a.equal(R.tierOf('Kelvin Oliveira', {}, 'kings'), 'craque');
  a.equal(R.tierOf('Pelé', {}, 'maiores'), 'craque');
});
t('só o nome inteiro conta', () => {
  a.equal(R.tierOf('Rodri', {}, 'eu'), 'craque');
  a.equal(R.tierOf('Rodrigo Nestor', {}, 'br'), 'bom');
  a.equal(R.tierOf('Pedro', {}, 'br'), 'craque');
  a.equal(R.tierOf('Pedro Porro', {}, 'eu'), 'bom');
  a.equal(R.tierOf('Pedro Morisco', {}, 'br'), null);
});
t('a liga da sala manda quando o nome se repete', () => {
  a.equal(R.tierOf('João Pedro', {}, 'eu'), 'craque');
  a.equal(R.tierOf('Ronaldo', {}, 'maiores'), 'craque');
  a.equal(R.tierOf('Ronaldo', {}, 'br'), 'regular');
  a.equal(R.tierOf('Rodri', {}, 'maiores'), 'bom');
});
t('sem saber a liga, só vale quando as listas concordam', () => {
  a.equal(R.tierOf('Pelé'), 'craque');
  a.equal(R.tierOf('Rodri'), null);
});
t('sem destaque: reserva no Brasileirão, regular nas ligas fortes', () => {
  a.equal(R.tierOf('Fulano de Tal', {}, 'br'), null);
  a.equal(R.tierOf('Fulano de Tal', {}, 'eu'), 'regular');
  a.equal(R.tierOf('Andriy Lunin', {}, 'eu'), null);
  a.equal(R.tierOf('Walid Jaadi', {}, 'kings'), 'bom');
});
t('a sua marcação vale mais que a lista', () => {
  const mine = {};
  mine[R.key('Harry Kane')] = 'fraco';
  mine[R.key('Fulano de Tal')] = 'craque';
  a.equal(R.tierOf('Harry Kane', mine, 'eu'), 'fraco');
  a.equal(R.tierOf('FULANO DE TAL', mine, 'br'), 'craque');
});
t('lê a liga escrita no topo da sala', () => {
  a.equal(R.leagueOf('Futebol Brasileiro'), 'br');
  a.equal(R.leagueOf('Futebol Europeu'), 'eu');
  a.equal(R.leagueOf('Kings League'), 'kings');
  a.equal(R.leagueOf('Os Maiores'), 'maiores');
  a.equal(R.leagueOf(''), null);
});
t('força estimada segue o nível', () => {
  a.ok(R.strength('craque') > R.strength('bom'));
  a.ok(R.strength('bom') > R.strength(null));
  a.ok(R.strength(null) > R.strength('fraco'));
});
t('em cada liga, nenhum nome repetido nem nos dois níveis', () => {
  for (const [league, { craque, bom }] of Object.entries(R.lists)) {
    const keys = [...craque, ...bom].map(R.key);
    a.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], league);
  }
});

t('nome curto vale quando só um nível combina', () => {
  a.equal(R.tierOfShort('Bidu', {}, 'br'), R.tierOf('Matheus Bidu', {}, 'br'));
  a.equal(R.tierOfShort('Fulano', {}, 'br'), null);
});
