const t = require('node:test'), a = require('node:assert');
const E = require('../src/engine.js');
const V = require('../src/view.js');
const I = require('../src/i18n.js');

const en = (s) => I.translate('en', s), es = (s) => I.translate('es', s);

t('português sai igual', () => a.equal(I.translate('pt', 'Analisar'), 'Analisar'));
t('textos fixos', () => {
  a.equal(en('Analisar'), 'Analyze');
  a.equal(es('Aplicar postura'), 'Aplicar postura');
  a.equal(en('Meu time'), 'My team');
  a.equal(es('Leilão automático'), 'Subasta automática');
});
t('textos com valores no meio mantêm nomes e números', () => {
  a.equal(en('Coloque Portuga em MEI.'), 'Place Portuga at MEI.');
  a.equal(es('Vale cobrir (está R$ 14)'), 'Vale la pena pujar (va R$ 14)');
  a.equal(en('dando Torres + R$ 60 · +4'), 'giving Torres + R$ 60 · +4');
});
t('valores que são termos do jogo também são traduzidos', () => {
  a.equal(en('Postura sugerida: Pressão total'), 'Suggested mentality: All-out press');
  a.equal(es('Parei: a formação não mudou. Confira o seu time.'), 'Me detuve: la formación no cambió. Revisa tu equipo.');
  a.equal(en('4-3-3 Padrão'), '4-3-3 Standard');
});
t('várias linhas e frase com complemento', () => {
  a.equal(en('Sem nota do rival para comparar\nMeu time'), 'No rival rating to compare\nMy team');
  a.equal(en('Craque na lista; posição acabando; restam poucas chances'), 'Star on the list; position running out; few chances left');
});
t('nome desconhecido fica como está', () => a.equal(en('Williams Vassoura'), 'Williams Vassoura'));

t('todas as frases das decisões estão traduzidas', () => {
  const lot = (over) => E.bidCeiling({ money: 70, emptySlots: 7, fits: true, rating: null, seen: [], craque: false, tier: null,
    lotsLeft: 30, total: 40, coaches: 2, max: 64, size: 11, scarce: false, rivals: [], positions: ['ATA'], needs: ['ATA'], ...over }).reason;
  const seen = [70, 71, 72, 73, 74, 75, 76, 77];
  const phrases = [
    ...[{}, { fits: false }, { max: null }, { craque: true }, { tier: 'craque' }, { tier: 'bom' }, { tier: 'fraco' },
      { lotsLeft: 12 }, { scarce: true }, { rating: 88 }, { rating: 85 }, { rating: 83 }, { rating: 70 }, { rating: 70, lotsLeft: 2 },
      { rating: 70, scarce: true }, { rating: 90, seen }, { tier: 'craque', scarce: true, lotsLeft: 2, rivals: [{ money: 5, empty: 5 }] },
      { tier: 'craque', size: 5, money: 100, emptySlots: 5, max: 96 }, { positions: [] }, { positions: ['PE'] },
      { tier: 'regular', size: 5, lotsLeft: 12 }].map(lot),
    'Notas escondidas: posições escolhidas pela força estimada', 'Força estimada pelo ranking: você 80.0 × rival 79.0',
    ...[[82, 78], [75, 78], [78, 78], [null, 78]].map(([receive, lose]) => E.judgeOffer({ receive, lose })),
    ...[{ ceiling: 20, price: 5 }, { ceiling: 20, price: 25 }, { ceiling: 0, price: 5 }, { ceiling: 20, price: null },
      { ceiling: 20, price: 5, leading: true }, { ceiling: 20, price: null, leading: true }].map((c) => V.ceilingStatus(c).text),
    'Você está na frente', 'Time completo', 'Não dá para dar lance agora', 'Nenhuma troca melhora o seu time',
    'Você lidera um jogador nesta rodada', 'Notas escondidas: escolha você',
    'Notas escondidas: ajustei só as posições; estilo e postura ficam como você escolheu', 'Você 84.4 × rival 83.2',
    'Time conferido', 'Existe escalação melhor: 4-4-2', 'Fulano fora de posição em ZAG', 'Fulano improvisado em ZAG',
    'tela mudou', 'não conheço as vagas dessa formação', 'a formação não mudou', 'o estilo não mudou', 'a postura não mudou',
  ];
  for (const phrase of phrases) {
    a.notEqual(en(phrase), phrase, `en: ${phrase}`);
    a.notEqual(es(phrase), phrase, `es: ${phrase}`);
  }
});

t('todos os textos do painel estão no dicionário', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/ui.js'), 'utf8');
  const used = [...source.matchAll(/\bK\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
  a.ok(used.length > 40, `só ${used.length} textos marcados`);
  const missing = used.filter((key) => !I.has(key));
  a.deepEqual(missing, []);
});
