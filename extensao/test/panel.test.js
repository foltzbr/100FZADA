const t = require('node:test'), a = require('node:assert');
require('../src/engine.js');
require('../src/formations.js');
const { preview, apply, reshape, createLock, forgetPlan, check } = require('../src/panel.js');

const SHAPES = { A: ['GOL', 'PE', 'MC'], B: ['GOL', 'MC', 'MEI'] };
const NATURAL = { Gol: ['GOL'], Meia: ['MC', 'MEI'], Ponta: ['PE'] };
const BASE = { Gol: 80, Meia: 90, Ponta: 90 };
const WRITES = ['setFormation', 'swap', 'arrange', 'setStyle', 'styleFit', 'setPosture'];

function fakeGame({ hidden = false, refused: refusedByGame = [] } = {}) {
  const state = { formation: 'A', names: ['Gol', 'Meia', 'Ponta'], style: 'balanced', posture: 'Equilibrado', screen: 'escalacao', writes: [] };
  const fit = (name, pos) => (NATURAL[name].includes(pos) ? 'full' : globalThis.PracadaEngine.slotFit(NATURAL[name], pos));
  const page = {
    state,
    screen: () => state.screen,
    guard() {},
    readSlots: () => state.names.map((name, i) => {
      const pos = SHAPES[state.formation][i];
      const how = fit(name, pos);
      return { name, short: name, pos, fit: how, rating: hidden ? null : Math.round(BASE[name] * { full: 1, near: 0.9, far: 0.5 }[how]) };
    }),
    squadPositions: async () => new Map(Object.entries(NATURAL)),
    formations: () => Object.keys(SHAPES),
    currentFormation: () => state.formation,
    setFormation: async (f) => {
      if (refusedByGame.includes(f)) throw Object.assign(new Error('a formação não mudou'), { refused: true });
      state.formation = f;
    },
    swap: async (i, j) => { [state.names[i], state.names[j]] = [state.names[j], state.names[i]]; return true; },
    arrange: async (target) => { state.names = [...target]; return true; },
    styles: () => ['balanced', 'passing', 'wings'],
    styleName: (v) => v,
    currentStyle: () => state.style,
    setStyle: async (v) => { state.style = v; },
    styleFit: async (v) => { state.style = v; return { passing: 70, wings: 85 }[v]; },
    currentPosture: () => state.posture,
    setPosture: async (p) => { state.posture = p; },
    rivalRating: () => 80,
  };
  for (const name of WRITES) {
    const real = page[name];
    page[name] = (...args) => { state.writes.push(name); return real(...args); };
  }
  return page;
}
const options = (extra = {}) => ({ layouts: { ...SHAPES }, ...extra });
const team = ({ formation, names, style, posture }) => ({ formation, names, style, posture });

t('a prévia não clica em nada no jogo', async () => {
  const game = fakeGame();
  const original = structuredClone(team(game.state));
  await preview(game, options());
  a.deepEqual(game.state.writes, []);
  a.deepEqual(team(game.state), original);
});

t('a prévia acha a melhor arrumação e a postura', async () => {
  const plan = await preview(fakeGame(), options());
  a.equal(plan.score, (80 + 90 + 90) / 3);
  a.equal(plan.formation, 'A');
  a.deepEqual(plan.names, ['Gol', 'Ponta', 'Meia']);
  a.deepEqual(plan.positions, ['GOL', 'PE', 'MC']);
  a.deepEqual(plan.previous, { Gol: 'GOL', Meia: 'PE', Ponta: 'MC' });
  a.equal(plan.posture, 'Atacar');
  a.equal(plan.style, 'balanced');
  a.match(plan.reason, /Você 86\.7 × rival 80\.0/);
});

t('formação sem vagas conhecidas ou recusada fica de fora', async () => {
  const game = fakeGame();
  game.formations = () => ['A', 'Z', 'B'];
  const plan = await preview(game, { layouts: { B: SHAPES.B }, refused: new Set() });
  a.equal(plan.formation, 'A');
  const without = await preview(game, options({ refused: new Set(['A']) }));
  a.equal(without.formation, 'B');
});

t('aplicar deixa a tela igual à sugestão e só então testa o estilo', async () => {
  const game = fakeGame();
  const plan = await preview(game, options());
  const result = await apply(game, plan);
  a.deepEqual(result, { arranged: true, style: 'wings', styleFit: 85, fits: { passing: 70, wings: 85 } });
  a.deepEqual(team(game.state), { formation: 'A', names: ['Gol', 'Ponta', 'Meia'], style: 'wings', posture: 'Atacar' });
});

t('aplicar casa as vagas pela posição, mesmo se o jogo listar em outra ordem', async () => {
  const game = fakeGame();
  const plan = await preview(game, options());
  plan.names = ['Meia', 'Gol', 'Ponta'];
  plan.positions = ['MC', 'GOL', 'PE'];
  await apply(game, plan);
  a.deepEqual(game.state.names, ['Gol', 'Ponta', 'Meia']);
});

t('formação recusada na hora de aplicar: avisa sem mexer no resto', async () => {
  const game = fakeGame({ refused: ['B'] });
  const plan = await preview(game, options({ refused: new Set(['A']) }));
  await a.rejects(apply(game, plan), (error) => error.refused === true);
  a.deepEqual(game.state.writes, ['setFormation']);
});

t('notas escondidas: força estimada, sem testar estilo nem trocar o seu', async () => {
  const game = fakeGame({ hidden: true });
  Object.assign(game.state, { style: 'passing', posture: 'Defender' });
  game.rivalSquads = () => [['x', 'y', 'z']];
  const estimate = (name) => ({ Meia: 90, Ponta: 70 }[name] ?? 77);
  const plan = await preview(game, options({ estimate }));
  a.equal(plan.estimated, true);
  a.equal(plan.score, 79);
  a.deepEqual(plan.names, ['Gol', 'Ponta', 'Meia']);
  a.equal(plan.posture, 'Atacar');
  a.match(plan.reason, /Força estimada pelo ranking: você 79\.0 × rival 77\.0/);
  const result = await apply(game, plan);
  a.equal(result.style, 'passing');
  a.ok(!game.state.writes.includes('styleFit'));
});

t('notas escondidas: sem ver o time rival, mantém a postura', async () => {
  const game = fakeGame({ hidden: true });
  game.state.posture = 'Defender';
  const plan = await preview(game, options({ estimate: () => 80 }));
  a.equal(plan.posture, 'Defender');
  a.doesNotMatch(plan.reason, /NaN|null|undefined/);
});

t('sem nota do rival: mantém a postura que você escolheu', async () => {
  const game = fakeGame();
  game.state.posture = 'Defender';
  game.rivalRating = () => null;
  a.equal((await preview(game, options())).posture, 'Defender');
});

t('sem a lista de jogadores, usa a posição em que cada um está', async () => {
  const game = fakeGame();
  game.squadPositions = async () => new Map();
  const plan = await preview(game, options());
  a.equal(plan.names.length, 3);
  a.deepEqual(game.state.writes, []);
});

t('tela muda durante a prévia: avisa', async () => {
  const game = fakeGame();
  game.squadPositions = async () => { game.state.screen = 'outra'; return new Map(); };
  await a.rejects(preview(game, options()), /tela mudou/);
});

t('Kings: com o mesmo elenco, prefere a formação que rendeu mais na simulação', async () => {
  const game = fakeGame();
  const names = ['g', 'a', 'b', 'c', 'd', 'e', 'f'];
  const slots = ['GOL', 'DEF', 'DEF', 'MEI', 'MEI', 'MEI', 'ATA'];
  game.state.formation = '2-2-2';
  game.formations = () => ['2-2-2', '2-3-1'];
  game.readSlots = () => names.map((name, i) => ({ name, short: name, pos: slots[i], fit: 'full', rating: 80 }));
  game.squadPositions = async () => new Map(names.map((name, i) => [name, [slots[i]]]));
  const plan = await preview(game, { layouts: { '2-2-2': slots, '2-3-1': slots } });
  a.equal(plan.formation, '2-2-2');
});

t('segundo clique é ignorado enquanto há operação', async () => {
  const lock = createLock();
  let release, count = 0;
  const first = lock.run(() => { count++; return new Promise((r) => { release = r; }); });
  await lock.run(async () => { count++; });
  a.equal(count, 1);
  release();
  await first;
  await lock.run(async () => { count++; });
  a.equal(count, 2);
});

t('sugestão antiga some quando a partida ou o leilão terminam', () => {
  a.equal(forgetPlan('partida', 'campeonato'), true);
  a.equal(forgetPlan('partida', 'partida'), false);
  a.equal(forgetPlan('escalacao', 'campeonato'), false);
  a.equal(forgetPlan('leilao', 'escalacao'), true);
  a.equal(forgetPlan('leilao', 'leilao'), false);
});

t('na partida, puxar a formação só mexe na formação e nas vagas', async () => {
  const game = fakeGame();
  Object.assign(game.state, { formation: 'B', screen: 'partida' });
  const plan = await preview(game, options({ lean: 1 }));
  a.equal(plan.formation, 'A');
  await reshape(game, plan);
  a.deepEqual(game.state.writes, ['setFormation', 'arrange']);
});

t('sem formação mais ofensiva que preste, não muda nada', async () => {
  const game = fakeGame();
  a.equal(await preview(game, options({ lean: 1 })), null);
  a.deepEqual(game.state.writes, []);
});

t('time ainda carregando: não monta sugestão', async () => {
  const game = fakeGame();
  const real = game.readSlots;
  game.readSlots = () => real().map((slot, i) => (i === 1 ? { ...slot, name: '' } : slot));
  await a.rejects(preview(game, options()), /não carregou/);
  a.deepEqual(game.state.writes, []);
});

t('conferência: time certo não tem problema e nada é mexido', async () => {
  const game = fakeGame();
  game.state.names = ['Gol', 'Ponta', 'Meia'];
  const got = await check(game, options());
  a.equal(got.ok, true);
  a.deepEqual(got.issues, []);
  a.deepEqual(game.state.writes, []);
});

t('conferência: aponta quem está fora de posição, sem mexer', async () => {
  const game = fakeGame();
  const got = await check(game, options());
  a.equal(got.ok, false);
  a.ok(got.issues.some((i) => i.bad && i.text === 'Ponta fora de posição em MC'));
  a.deepEqual(game.state.writes, []);
});

t('conferência: avisa quando outra formação rende mais', async () => {
  const game = fakeGame();
  const names = ['G', 'Z', 'M', 'A', 'X'];
  const positions = { G: ['GOL'], Z: ['ZAG'], M: ['MC'], A: ['ATA'], X: ['ZAG', 'ATA'] };
  const shapes = { '2-1-1': ['GOL', 'ZAG', 'ZAG', 'MC', 'ATA'], '1-1-2': ['GOL', 'ZAG', 'MC', 'ATA', 'ATA'] };
  game.state.formation = '2-1-1';
  game.formations = () => Object.keys(shapes);
  game.readSlots = () => ['G', 'Z', 'X', 'M', 'A'].map((name, i) => ({ name, short: name, pos: shapes['2-1-1'][i], fit: 'full', rating: 80 }));
  game.squadPositions = async () => new Map(names.map((name) => [name, positions[name]]));
  const got = await check(game);
  a.deepEqual(got.issues.map((i) => i.text), ['Existe escalação melhor: 1-1-2']);
  a.deepEqual(game.state.writes, []);
});
