const t = require('node:test'), a = require('node:assert');
const V = require('../src/view.js');

const status = (over) => V.ceilingStatus({ ceiling: 21, price: 14, leading: false, ...over });

t('verde enquanto ainda vale cobrir', () => {
  a.deepEqual(status({}), { tone: 'go', text: 'Vale cobrir (está R$ 14)' });
  a.equal(status({ price: 20 }).tone, 'go');
});
t('vermelho quando o próximo lance passa do teto', () => {
  a.deepEqual(status({ price: 21 }), { tone: 'stop', text: 'Passou do teto (está R$ 21)' });
});
t('na frente tem aviso próprio', () => {
  a.deepEqual(status({ leading: true, price: 30 }), { tone: 'lead', text: 'Você está na frente (R$ 30)' });
});
t('sem teto ou sem preço: neutro, sem inventar número', () => {
  a.deepEqual(status({ ceiling: 0 }), { tone: 'idle', text: 'Não vale dar lance' });
  a.deepEqual(status({ price: null }), { tone: 'idle', text: 'Aguardando o preço' });
});

const rows = V.lineupRows({
  names: ['Pope', 'Torres', 'Dias', 'Mendes', 'Wirtz', 'Haaland', 'Doué'],
  positions: ['GOL', 'LD', 'ZAG', 'LE', 'MEI', 'ATA', 'PE'],
  shorts: { Haaland: 'Erling' },
  previous: { Pope: 'GOL', Torres: 'LD', Dias: 'ZAG', Mendes: 'LE', Wirtz: 'MC', Haaland: 'ATA', Doué: 'PD' },
});

t('campo do ataque ao gol, da esquerda para a direita', () => {
  a.deepEqual(rows.map((row) => row.map((p) => p.pos)), [['PE', 'ATA'], ['MEI'], ['LE', 'ZAG', 'LD'], ['GOL']]);
});
t('marca só quem mudou de posição e usa o nome curto', () => {
  const all = rows.flat();
  a.deepEqual(all.filter((p) => p.moved).map((p) => p.label), ['Doué', 'Wirtz']);
  a.equal(all.find((p) => p.pos === 'ATA').label, 'Erling');
});
t('Kings: DEF fica na defesa e linha vazia some', () => {
  const kings = V.lineupRows({ names: ['g', 'd'], positions: ['GOL', 'DEF'], shorts: {}, previous: {} });
  a.deepEqual(kings.map((row) => row.map((p) => p.pos)), [['DEF'], ['GOL']]);
  a.equal(kings.flat().some((p) => p.moved), false);
});

t('cada jogador do campo sabe a sua vaga', () => {
  a.deepEqual(rows.flat().map((p) => p.index), [6, 5, 4, 3, 2, 1, 0]);
});

t('com dois atacantes, os pontas descem para a linha do meio', () => {
  const four = V.lineupRows({ names: ['a', 'b', 'c', 'd', 'e', 'f'], positions: ['PD', 'ATA', 'MC', 'ATA', 'PE', 'MC'], shorts: {}, previous: {} });
  a.deepEqual(four.map((row) => row.map((p) => p.pos)), [['ATA', 'ATA'], ['PE', 'MC', 'MC', 'PD']]);
});
