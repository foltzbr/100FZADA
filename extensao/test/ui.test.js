const t = require('node:test'), a = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

function element(tag = 'div', className = '') {
  const listeners = {};
  const node = {
    tag, className, textContent: '', hidden: false, disabled: false, checked: false, value: '', title: '', dataset: {}, children: [],
    classList: { toggle() {}, add() {} },
    setAttribute() {},
    addEventListener(type, handler) { listeners[type] = handler; },
    append(...made) { node.children.push(...made); },
    replaceChildren(...made) { node.children = made; },
    click() { listeners.click?.(); },
    change() { listeners.change?.(); },
  };
  return node;
}

function load(page, extra = {}) {
  const found = new Map();
  let html = '';
  const root = {
    set innerHTML(text) { html = text; },
    querySelector(selector) {
      const name = selector.slice(1);
      if (!new RegExp(`class="[^"]*(?<=["\\s])${name}(?=["\\s])`).test(html)) return null;
      if (!found.has(name)) found.set(name, element('div', name));
      return found.get(name);
    },
  };
  const store = new Map();
  const context = {
    console,
    PracadaPage: page,
    document: { body: element('body'), createElement: (tag) => Object.assign(element(tag), { attachShadow: () => root }) },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    MutationObserver: class { observe() {} },
    setInterval() {},
    setTimeout, clearTimeout,
  };
  Object.assign(context, extra);
  context.globalThis = context;
  vm.createContext(context);
  const dir = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  for (const file of manifest.content_scripts[0].js.filter((f) => f !== 'src/page.js')) {
    vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), context, { filename: file });
  }
  return { el: (name) => found.get(name), store, page };
}

const lot = {
  name: 'Fulano de Tal', positions: ['ZAG'], rating: null, craque: false, price: 1, leading: false, seconds: 8, money: 100,
  emptySlots: 11, fits: true, max: 90, lotsLeft: 196, total: 224, coaches: 16, size: 11, canBid: true, needs: ['ZAG'], rivals: [],
};

t('painel no leilão: mostra o teto e a marcação muda na hora', () => {
  const ui = load({ screen: () => 'leilao', placement: () => null, auction: () => lot, bidOne: () => true });
  a.equal(ui.el('price').textContent, '—');
  a.match(ui.el('why').textContent, /Fora da lista/);
  const [, craque] = ui.el('marks').children;
  a.equal(craque.textContent, 'Craque');
  craque.click();
  a.match(ui.el('price').textContent, /^R\$ \d+$/);
  a.match(ui.el('why').textContent, /Craque na lista/);
  a.equal(ui.store.get('fzada.marks'), '{"fulano de tal":"craque"}');
});

t('painel no leilão: o tempo escolhido é salvo e passa a valer', () => {
  let bids = 0;
  const table = { ...lot, name: 'Harry Kane', league: 'eu', seconds: 4 };
  const ui = load({ screen: () => 'leilao', placement: () => null, auction: () => table, bidOne: () => { bids++; return true; } });
  const two = ui.el('choices').children[1];
  a.equal(two.textContent, '2s');
  two.click();
  a.equal(ui.store.get('fzada.bidat'), '2');
  ui.el('auto').checked = true;
  ui.el('choices').children[1].click();
  a.equal(bids, 0);
  table.seconds = 2;
  ui.el('choices').children[1].click();
  a.equal(bids, 1);
});

t('painel na escalação: desenha o time sem erro', () => {
  const slots = ['GOL', 'ZAG'].map((pos, i) => ({ name: `J${i}`, short: `J${i}`, pos, rating: null, fit: 'full' }));
  const ui = load({
    screen: () => 'escalacao', guard() {}, readSlots: () => slots, formations: () => ['4-4-2'], currentFormation: () => '4-4-2',
    currentPosture: () => 'Equilibrado', currentStyle: () => 'balanced', styles: () => ['balanced'], styleName: () => 'Jogo equilibrado',
  });
  a.equal(ui.el('analyze').textContent, 'Analisar');
  a.ok(ui.el('field').children.length > 2);
});

t('trocas automáticas: desligadas não enviam; ligadas enviam uma só', async () => {
  const sent = [];
  const data = {
    canSend: true, incoming: [], money: 30, mine: [{ name: 'Meu', pos: 'ZAG', rating: 70 }],
    coaches: [{ name: 'Rival', players: [{ name: 'Alvo', pos: 'ZAG', rating: 80 }] }],
  };
  const ui = load({ screen: () => 'trocas', guard() {}, trades: () => data, sendOffer: async (idea) => { sent.push(idea.want); return true; } });
  a.equal(sent.length, 0);
  ui.el('auto-trade').checked = true;
  ui.el('auto-trade').change();
  await new Promise((resolve) => setTimeout(resolve, 20));
  ui.el('auto-trade').change();
  await new Promise((resolve) => setTimeout(resolve, 20));
  a.deepEqual(sent, ['Alvo']);
});

const pause = () => new Promise((resolve) => setTimeout(resolve, 30));

t('ligar o leilão automático liga a colocação', () => {
  const ui = load({ screen: () => 'leilao', placement: () => null, auction: () => lot, bidOne: () => true });
  ui.el('auto').checked = true;
  ui.el('auto').change();
  a.equal(ui.el('auto-place').checked, true);
});

t('formação automática: monta uma vez no pré-jogo e não repete', async () => {
  const state = { formation: '2-1-1', moves: 0 };
  const names = ['G', 'Z', 'M', 'A', 'B'];
  const positions = { G: ['GOL'], Z: ['ZAG'], M: ['MC'], A: ['ATA'], B: ['ATA'] };
  const shape = { '2-1-1': ['GOL', 'ZAG', 'ZAG', 'MC', 'ATA'], '1-1-2': ['GOL', 'ZAG', 'MC', 'ATA', 'ATA'] };
  const ui = load({
    screen: () => 'escalacao', guard() {}, competition: () => ({ label: '', rows: [] }),
    readSlots: () => shape[state.formation].map((pos, i) => ({ name: names[i], short: names[i], pos, rating: 80, fit: positions[names[i]].includes(pos) ? 'full' : 'far' })),
    formations: () => Object.keys(shape), currentFormation: () => state.formation,
    setFormation: async (f) => { state.formation = f; state.moves++; }, arrange: async () => true, squadPositions: async () => new Map(Object.entries(positions)),
    currentPosture: () => 'Equilibrado', currentStyle: () => 'balanced', styles: () => ['balanced'], styleName: () => 'Jogo equilibrado', rivalRating: () => 80,
  });
  await pause();
  a.equal(state.moves, 0);
  ui.el('auto-formation').checked = true;
  ui.el('auto-formation').change();
  await pause();
  ui.el('auto-formation').change();
  await pause();
  a.equal(state.formation, '1-1-2');
  a.equal(state.moves, 1);
});

t('trocas automáticas: se o jogo recusar uma, tenta a próxima', async () => {
  const tried = [];
  const player = (name, rating) => ({ name, pos: 'ZAG', rating });
  const data = { canSend: true, incoming: [], money: 30, mine: [player('Meu', 70)], coaches: [{ name: 'Rival', players: [player('Primeiro', 90), player('Segundo', 80)] }] };
  const ui = load({ screen: () => 'trocas', guard() {}, trades: () => data, sendOffer: async (idea) => { tried.push(idea.want); return idea.want === 'Segundo'; } });
  ui.el('auto-trade').checked = true;
  ui.el('auto-trade').change();
  await pause();
  a.deepEqual(tried, ['Primeiro', 'Segundo']);
});

t('leilão automático: escolhe a formação de abertura uma vez, conforme o tamanho', () => {
  const asked = [];
  const ui = load({ screen: () => 'leilao', placement: () => null, auction: () => lot, bidOne: () => true, size: () => 5, openFormation: async (f) => { asked.push(f); return true; } });
  a.equal(asked.length, 0);
  ui.el('auto').checked = true;
  ui.el('auto').change();
  ui.el('auto').change();
  a.deepEqual(asked, ['1-1-2']);
});

t('histórico: grava a postura com que a partida começou', async () => {
  const state = { screen: 'campeonato', done: null };
  const ui = load({
    screen: () => state.screen, guard() {}, competition: () => ({ label: 'Final', rows: [] }), league: () => 'eu',
    readSlots: () => [{ name: 'G', short: 'G', pos: 'GOL', rating: 80, fit: 'full' }], formations: () => ['1-1-2'], currentFormation: () => '1-1-2',
    currentPosture: () => 'Equilibrado', currentStyle: () => 'balanced', styles: () => ['balanced'], styleName: () => 'Jogo equilibrado',
    live: () => ({ my: 0, their: 0, minute: 0, duration: 90, rivalCounter: true, rivalPosture: '', edge: 0 }), result: () => state.done,
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
  ui.el('auto-tactic').checked = true;
  state.screen = 'partida';
  ui.el('auto-tactic').change();
  state.done = { my: 2, their: 1, rival: 'Bot' };
  ui.el('auto-tactic').change();
  const [saved] = JSON.parse(ui.store.get('fzada.history'));
  a.equal(saved.start, 'equilibrado');
});

function lineup(over = {}) {
  const state = { formation: '1-1-2', names: ['G', 'Z', 'M', 'A', 'B'], moves: 0, ...over };
  const positions = { G: ['GOL'], Z: ['ZAG'], M: ['MC'], A: ['ATA'], B: ['ATA'], N: ['ZAG'] };
  const shape = { '2-1-1': ['GOL', 'ZAG', 'ZAG', 'MC', 'ATA'], '1-1-2': ['GOL', 'ZAG', 'MC', 'ATA', 'ATA'] };
  const ui = load({
    screen: () => 'escalacao', guard() {}, competition: () => ({ label: '', rows: [] }),
    readSlots: () => shape[state.formation].map((pos, i) => {
      const name = state.names[i];
      return { name, short: name, pos, rating: 80, fit: !name || positions[name].includes(pos) ? 'full' : 'far' };
    }),
    formations: () => Object.keys(shape), currentFormation: () => state.formation,
    setFormation: async (f) => { state.formation = f; },
    arrange: async (target) => { state.names = [...target]; state.moves++; return true; },
    squadPositions: async () => new Map(Object.entries(positions)),
    currentPosture: () => 'Equilibrado', currentStyle: () => 'balanced', styles: () => ['balanced'], styleName: () => 'Jogo equilibrado', rivalRating: () => 80,
  });
  const warnings = () => ui.el('warnings').children.map((c) => [c.textContent, c.className]);
  const turnOn = async () => { ui.el('auto-formation').checked = true; ui.el('auto-formation').change(); await pause(); };
  const redraw = async () => { ui.el('auto-formation').change(); await pause(); };
  return { ui, state, warnings, turnOn, redraw };
}

t('conferência: time certo mostra "Time conferido" e não mexe', async () => {
  const game = lineup();
  await pause();
  await game.turnOn();
  a.deepEqual(game.warnings(), [['Time conferido', 'ok']]);
  a.equal(game.state.moves, 0);
});

t('conferência: com a formação automática desligada avisa em destaque e não mexe', async () => {
  const game = lineup({ names: ['G', 'A', 'M', 'Z', 'B'] });
  await pause();
  a.ok(game.warnings().length >= 2);
  a.ok(game.warnings().every(([, look]) => look === 'bad'));
  a.equal(game.state.moves, 0);
});

t('conferência: troca na mão depois de arrumado não é desfeita', async () => {
  const game = lineup({ names: ['G', 'A', 'M', 'Z', 'B'] });
  await pause();
  await game.turnOn();
  a.equal(game.state.moves, 1);
  game.state.names = ['G', 'A', 'M', 'Z', 'B'];
  await game.redraw();
  await game.redraw();
  a.equal(game.state.moves, 1);
  a.ok(game.warnings().some(([text]) => /fora de posição/.test(text)));
});

t('conferência: elenco novo (troca) é arrumado de novo', async () => {
  const game = lineup({ names: ['G', 'A', 'M', 'Z', 'B'] });
  await pause();
  await game.turnOn();
  game.state.names = ['G', 'A', 'M', 'N', 'B'];
  await game.redraw();
  a.equal(game.state.moves, 2);
  a.deepEqual(game.warnings(), [['Time conferido', 'ok']]);
});

t('conferência: time carregando não vira erro e é conferido depois', async () => {
  const game = lineup({ names: ['G', '', 'M', 'A', 'B'] });
  await pause();
  a.doesNotMatch(game.ui.el('result').textContent, /Parei/);
  game.state.names = ['G', 'Z', 'M', 'A', 'B'];
  await game.redraw();
  a.deepEqual(game.warnings(), [['Time conferido', 'ok']]);
});

t('conferência: tela que não responde não entra em repetição sem fim', async () => {
  const game = lineup();
  await pause();
  const page = game.ui.page;
  let calls = 0;
  page.squadPositions = async () => { calls++; throw new Error('tela mudou'); };
  game.state.names = ['G', 'Z', 'M', 'B', 'A'];
  await game.redraw();
  a.equal(calls, 1);
  a.doesNotMatch(game.ui.el('result').textContent, /Parei/);
});

t('rodapé: mostra a versão que está rodando', () => {
  const page = { screen: () => 'outra', readSlots: () => [] };
  a.equal(load(page).el('credit').textContent, 'by foltz');
  a.equal(load(page, { chrome: { runtime: { getManifest: () => ({ version: '9.9.9' }) } } }).el('credit').textContent, 'by foltz · 9.9.9');
  a.equal(load(page, { PracadaVersion: '1.2.3' }).el('credit').textContent, 'by foltz · 1.2.3');
});

async function styled(game, fits = null) {
  const page = game.ui.page;
  const seen = { style: 'balanced', measured: 0 };
  page.styles = () => ['balanced', 'passing', 'wings'];
  page.currentStyle = () => seen.style;
  page.setStyle = async (v) => { seen.style = v; };
  page.styleFit = async (v) => { seen.measured++; seen.style = v; return fits?.[v] ?? null; };
  game.ui.el('auto-tactic').checked = true;
  await game.turnOn();
  return seen;
}

t('conferência: sem encaixe legível, o estilo volta ao que era e é medido uma vez só', async () => {
  const game = lineup();
  await pause();
  const seen = await styled(game);
  a.equal(seen.style, 'balanced');
  a.equal(seen.measured, 2);
  game.ui.page.competition = () => ({ label: 'Final', rows: [] });
  await game.redraw();
  a.equal(seen.measured, 2);
  a.deepEqual(game.warnings(), [['Time conferido', 'ok']]);
});

t('conferência: com nota escondida não mexe no estilo', async () => {
  const game = lineup();
  const read = game.ui.page.readSlots;
  game.ui.page.readSlots = () => read().map((slot) => ({ ...slot, rating: null }));
  await pause();
  const seen = await styled(game);
  a.equal(seen.measured, 0);
});

t('conferência: erro com a chave desligada não impede arrumar depois', async () => {
  const game = lineup({ names: ['G', 'A', 'M', 'Z', 'B'] });
  const real = game.ui.page.squadPositions;
  game.ui.page.squadPositions = async () => { throw new Error('falhou'); };
  game.state.names = ['G', 'B', 'M', 'A', 'Z'];
  await game.redraw();
  await pause();
  game.ui.page.squadPositions = real;
  await game.turnOn();
  a.equal(game.state.moves, 1);
});

t('conferência: arrumação interrompida é tentada de novo', async () => {
  const game = lineup({ names: ['G', 'A', 'M', 'Z', 'B'] });
  await pause();
  const real = game.ui.page.arrange;
  let first = true;
  game.ui.page.arrange = async (target) => {
    if (first) { first = false; throw new Error('tela mudou'); }
    return real(target);
  };
  await game.turnOn();
  await game.redraw();
  a.equal(game.state.moves, 1);
});

const phone = { matchMedia: () => ({ matches: true }) };
const table = { screen: () => 'leilao', placement: () => null, auction: () => ({ ...lot, name: 'Harry Kane', league: 'eu' }), bidOne: () => true, dockHeight: () => 121 };

t('computador: o painel abre como antes, sem a barra do celular', () => {
  const ui = load(table);
  a.equal(ui.el('main-area').hidden, false);
  a.equal(ui.el('mini').hidden, true);
  a.equal(ui.el('mini-auto').hidden, true);
});

t('celular: começa recolhido e a barra mostra o teto', () => {
  const ui = load(table, phone);
  a.equal(ui.el('main-area').hidden, true);
  a.equal(ui.el('mini').hidden, false);
  a.match(ui.el('mini').textContent, /^R\$ \d+ {2}Vale cobrir/);
});

t('celular: tocar na barra abre o painel e o botão recolhe de novo', () => {
  const ui = load(table, phone);
  ui.el('mini').click();
  a.equal(ui.el('main-area').hidden, false);
  a.equal(ui.el('mini').hidden, true);
  ui.el('toggle').click();
  a.equal(ui.el('main-area').hidden, true);
});

t('celular: o botão da barra liga e desliga o leilão automático inteiro', () => {
  const ui = load(table, phone);
  a.equal(ui.el('mini-auto').textContent, 'Ligar auto');
  ui.el('mini-auto').click();
  a.deepEqual(['auto', 'auto-place', 'auto-pass'].map((n) => ui.el(n).checked), [true, true, true]);
  a.equal(ui.el('mini-auto').textContent, 'Parar auto');
  ui.el('mini-auto').click();
  a.deepEqual(['auto', 'auto-place', 'auto-pass'].map((n) => ui.el(n).checked), [false, false, false]);
});

t('celular: a barra fica acima dos botões de lance do jogo', () => {
  const ui = load(table, phone);
  ui.el('box').style = {};
  ui.el('mini').click();
  a.equal(ui.el('box').style.bottom, '127px');
});

t('celular: antes do jogo a barra mostra o resultado da conferência', async () => {
  const slots = [{ name: 'G', short: 'G', pos: 'GOL', rating: 80, fit: 'full' }];
  const ui = load({
    screen: () => 'escalacao', guard() {}, readSlots: () => slots, formations: () => ['1-1-2'], currentFormation: () => '1-1-2',
    currentPosture: () => 'Equilibrado', currentStyle: () => 'balanced', styles: () => ['balanced'], styleName: () => 'Jogo equilibrado',
    squadPositions: async () => new Map([['G', ['GOL']]]), rivalRating: () => 80,
  }, phone);
  await pause();
  ui.el('toggle').click();
  ui.el('toggle').click();
  a.equal(ui.el('mini').textContent, 'Time conferido');
});
