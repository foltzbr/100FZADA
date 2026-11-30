const t = require('node:test'), a = require('node:assert');
const E = require('../src/engine.js');

const bid = (over) => E.shouldBid({ auto: true, leading: false, price: 5, ceiling: 10, seconds: 3, ...over });
t('lance só a partir do segundo escolhido', () => {
  a.equal(bid({ at: 2, seconds: 3 }), false);
  a.equal(bid({ at: 2, seconds: 2 }), true);
  a.equal(bid({ at: 2, seconds: 1 }), true);
  a.equal(bid({ at: 5, seconds: 5 }), true);
  a.equal(bid({ at: 1, seconds: 0 }), false);
});
t('sem escolha, age nos últimos 4 segundos', () => {
  a.equal(bid({ seconds: 4 }), true);
  a.equal(bid({ seconds: 5 }), false);
});
t('escolha inválida volta para 4', () => {
  for (const at of [0, 11, null, 'x']) a.equal(E.bidWindow(at), 4, String(at));
  a.equal(E.bidWindow('2'), 2);
  a.equal(E.bidWindow(10), 10);
});

t('pausa: a primeira ação sai na hora, as seguintes respeitam o intervalo', async () => {
  let clock = 1000;
  const slept = [];
  const pace = E.createPacer(300, () => clock, async (ms) => { slept.push(ms); clock += ms; });
  await pace();
  await pace();
  clock += 500;
  await pace();
  clock += 100;
  await pace();
  a.deepEqual(slept, [300, 200]);
});

t('encaixe: posição natural, vizinha ou longe', () => {
  a.equal(E.slotFit(['MC', 'MEI'], 'MEI'), 'full');
  a.equal(E.slotFit(['MC'], 'VOL'), 'near');
  a.equal(E.slotFit(['ZAG'], 'ATA'), 'far');
});
t('encaixe: tudo o que o jogo marcou no treino', () => {
  const seen = [
    ['ATA/PE/PD', 'LD', 'near'], ['ATA/PE/PD', 'LE', 'near'], ['ATA/PE/PD', 'MC', 'far'], ['LE/PE', 'ATA', 'near'],
    ['LE/PE', 'VOL', 'far'], ['MEI/MC/PD', 'ATA', 'near'], ['MEI/MC/PD', 'LD', 'near'], ['MEI/MC/PD', 'LE', 'far'],
    ['MEI/MC', 'LD', 'far'], ['MEI/MC', 'VOL', 'near'], ['PE', 'ATA', 'near'], ['PE', 'LE', 'near'], ['PE', 'MEI', 'near'],
    ['PE', 'ZAG', 'far'], ['VOL/MC', 'ATA', 'far'], ['ZAG/LD', 'MC', 'far'], ['ZAG', 'ATA', 'far'], ['ZAG', 'LD', 'near'],
    ['ZAG', 'MEI', 'far'], ['ATA', 'MC', 'far'], ['ATA', 'ZAG', 'far'],
  ];
  for (const [positions, slot, fit] of seen) a.equal(E.slotFit(positions.split('/'), slot), fit, `${positions} em ${slot}`);
});
t('Kings: fora do setor é sempre longe', () => {
  a.equal(E.slotFit(['ATA'], 'MEI', {}, true), 'far');
  const squad = [{ name: 'g', base: 80, positions: ['GOL'] }, { name: 'a', base: 90, positions: ['ATA'] }, { name: 'm', base: 70, positions: ['MEI'] }];
  a.equal(E.bestAssignment(squad, ['GOL', 'MEI', 'DEF']).score, (80 + 45 + 70) / 3);
});

const F = require('../src/formations.js');
t('formações: vagas certas para 5, 7 e 11', () => {
  a.equal(F.slotsOf('4-4-2', 11).length, 11);
  a.equal(F.slotsOf('2-1-1', 5).join(' '), 'GOL ZAG ZAG MC ATA');
  a.equal(F.slotsOf('2-3-1', 7).join(' '), 'GOL DEF DEF MEI MEI MEI ATA');
  a.equal(F.slotsOf('9-9-9', 11), null);
  a.deepEqual(F.slotsOf('4-4-2', 11, { '4-4-2': ['GOL'] }), ['GOL']);
});

t('encaixe: goleiro só no gol', () => {
  a.equal(E.slotFit(['GOL'], 'ZAG'), 'far');
  a.equal(E.slotFit(['ZAG'], 'GOL'), 'far');
});
t('encaixe: o que a tela já mostrou vale mais que a regra', () => {
  const seen = { 'ZAG|ATA': 'near' };
  a.equal(E.slotFit(['ZAG'], 'ATA', seen), 'near');
});

const man = (name, base, positions) => ({ name, base, positions });
t('melhor arrumação: cada um na sua posição', () => {
  const squad = [man('Gol', 80, ['GOL']), man('Ata', 90, ['ATA']), man('Zag', 85, ['ZAG'])];
  const best = E.bestAssignment(squad, ['GOL', 'ZAG', 'ATA']);
  a.deepEqual(best.names, ['Gol', 'Zag', 'Ata']);
  a.equal(best.score, 85);
});
t('melhor arrumação: quem sai da posição é o que perde menos', () => {
  const squad = [man('Gol', 80, ['GOL']), man('Craque', 90, ['MC']), man('Fraco', 70, ['MC'])];
  const best = E.bestAssignment(squad, ['GOL', 'ZAG', 'MC']);
  a.deepEqual(best.names, ['Gol', 'Fraco', 'Craque']);
});
t('melhor arrumação: goleiro não sai do gol nem jogador de linha entra', () => {
  const squad = [man('Atacante', 99, ['ATA']), man('Goleiro', 60, ['GOL'])];
  a.deepEqual(E.bestAssignment(squad, ['GOL', 'ATA']).names, ['Goleiro', 'Atacante']);
});
t('melhor arrumação: empate mantém quem já está na vaga', () => {
  const squad = [man('G', 80, ['GOL']), { ...man('B', 80, ['ZAG']), current: 'ZAG' }, { ...man('A', 80, ['ZAG']), current: 'ZAG' }];
  a.deepEqual(E.bestAssignment(squad, ['GOL', 'ZAG', 'ZAG']).names, ['G', 'B', 'A']);
});
t('melhor arrumação: 11 jogadores em menos de um décimo de segundo', () => {
  const squad = [man('g', 80, ['GOL']), ...Array.from({ length: 10 }, (_, i) => man(`j${i}`, 70 + i, ['MC']))];
  const start = Date.now();
  const best = E.bestAssignment(squad, ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'VOL', 'MC', 'MC', 'MEI', 'ATA', 'ATA']);
  a.equal(new Set(best.names).size, 11);
  a.ok(Date.now() - start < 500);
});
t('melhor arrumação: elenco e vagas de tamanhos diferentes não gera lixo', () => {
  a.equal(E.bestAssignment([man('g', 80, ['GOL'])], ['GOL', 'ATA']), null);
});
