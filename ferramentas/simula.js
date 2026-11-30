const OLD = require('./base-0.25/src/engine.js');
const NEW = require('../extensao/src/engine.js');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : process.argv[at + 1];
};

const SLOTS = { 5: 'GOL ZAG MC ATA ATA', 7: 'GOL DEF DEF MEI MEI ATA ATA', 11: 'GOL LE ZAG ZAG LD PE MC MC PD ATA ATA' };
const POSITIONS = [['GOL', 11], ['ZAG', 17], ['LE', 8], ['LD', 8], ['VOL', 8], ['MC', 15], ['MEI', 7], ['PE', 8], ['PD', 7], ['ATA', 11]];
const SECOND = { ZAG: ['LD', 'LE', 'VOL'], LE: ['PE', 'ZAG'], LD: ['PD', 'ZAG'], VOL: ['MC'], MC: ['VOL', 'MEI'], MEI: ['MC', 'PE'], PE: ['ATA', 'PD'], PD: ['ATA', 'PE'], ATA: ['PE'] };
const TIERS = { keeper: [['craque', 22], ['bom', 20], ['regular', 23], [null, 35]], line: [['craque', 28], ['bom', 45], ['regular', 27]] };
const KINGS = { positions: [['GOL', 14], ['DEF', 36], ['MEI', 25], ['ATA', 25]], tiers: [['craque', 5], ['bom', 12], ['regular', 83]] };
const PER_COACH = { 5: 7, 7: 10, 11: 14 };
const STRENGTH = { craque: 90, bom: 84, regular: 80 };
const RIVALS = { pacientes: { craque: 2.5, bom: 1.2, regular: 0.4 }, agressivos: { craque: 3.5, bom: 1.8, regular: 0.7 } };

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickWeighted = (rnd, table) => {
  let left = rnd() * table.reduce((sum, [, w]) => sum + w, 0);
  return table.find(([, w]) => (left -= w) < 0)?.[0] ?? table[table.length - 1][0];
};

function makePool(rnd, count, kings) {
  return Array.from({ length: count }, (_, i) => {
    const main = pickWeighted(rnd, kings ? KINGS.positions : POSITIONS);
    const positions = [main];
    if (SECOND[main] && rnd() < 0.45) positions.push(SECOND[main][Math.floor(rnd() * SECOND[main].length)]);
    const tier = pickWeighted(rnd, kings ? KINGS.tiers : main === 'GOL' ? TIERS.keeper : TIERS.line);
    return { name: `J${i}`, positions, tier, strength: (STRENGTH[tier] ?? 76) + (rnd() * 6 - 3) };
  });
}

function room(E, seed, { size, coaches, rivals }) {
  const rnd = random(seed);
  const pool = makePool(rnd, coaches * PER_COACH[size], size === 7);
  const mood = random(seed + 99991);
  const slots = SLOTS[size].split(' ');
  const team = () => ({ money: 100, slots: slots.map((pos) => ({ pos, player: null })) });
  const teams = Array.from({ length: coaches }, team);
  const unsold = [];
  const seen = [];
  const me = teams[0];
  const stats = { improvised: 0, keeperPaid: 0, top: 0 };
  const needs = (t) => t.slots.filter((s) => !s.player).map((s) => s.pos);

  pool.forEach((player, n) => {
    seen.push(player);
    const lotsLeft = pool.length - n;
    const moods = teams.map(() => 0.8 + mood() * 0.4);
    const limits = teams.map((t, i) => {
      const open = needs(t);
      if (!open.length) return 0;
      const max = t.money - (open.length - 1);
      const natural = player.positions.some((p) => open.includes(p));
      if (i > 0) {
        if (!natural) return 0;
        const factor = (RIVALS[rivals][player.tier] ?? 0) * (n < pool.length / 2 ? 0.8 : 1) * moods[i];
        return Math.min(max, Math.floor((t.money / open.length) * factor));
      }
      const fits = open.some((slot) => E.slotFit(player.positions, slot) !== 'far');
      const matching = seen.filter((p) => p.positions.some((x) => player.positions.includes(x))).length;
      const demand = 1 + teams.slice(1).filter((r) => needs(r).some((x) => player.positions.includes(x))).length;
      return E.bidCeiling({
        money: t.money, emptySlots: open.length, fits, rating: null, seen: [], craque: false, tier: player.tier,
        lotsLeft, total: pool.length, coaches, max, size, price: 1, positions: player.positions, needs: open,
        scarce: natural && E.isScarce({ lotsSeen: seen.length, matching, lotsLeft, demand }),
        rivals: teams.slice(1).map((r) => ({ money: r.money, empty: needs(r).length, wants: needs(r).some((x) => player.positions.includes(x)) })),
      }).max;
    });
    const order = limits.map((limit, i) => ({ i, limit, tie: mood() })).filter((o) => o.limit >= 1)
      .sort((x, y) => y.limit - x.limit || x.tie - y.tie);
    if (!order.length) return unsold.push(player);
    const [winner, second] = order;
    const price = Math.min(winner.limit, second ? second.limit + 1 : 1);
    const t = teams[winner.i];
    const options = t.slots.map((s, index) => ({ index, pos: s.pos, empty: !s.player }))
      .filter((s) => s.empty && E.slotFit(player.positions, s.pos) !== 'far');
    const index = E.pickSlot({ options, positions: player.positions, empties: needs(t) });
    t.slots[index].player = player;
    t.money -= price;
    if (winner.i === 0) {
      if (!player.positions.includes(t.slots[index].pos)) stats.improvised++;
      if (t.slots[index].pos === 'GOL') stats.keeperPaid = price;
      stats.top = Math.max(stats.top, price);
    }
  });

  for (const t of teams) {
    for (const slot of t.slots.filter((s) => !s.player)) {
      const fit = unsold.filter((p) => p.positions.includes(slot.pos)).sort((x, y) => x.strength - y.strength);
      const player = fit[Math.floor(fit.length / 2)] ?? { positions: [slot.pos], tier: null, strength: 74 };
      if (fit.length) unsold.splice(unsold.indexOf(player), 1);
      slot.player = player;
    }
  }
  const rate = (t) => t.slots.reduce((sum, s) => sum + s.player.strength * (s.player.positions.includes(s.pos) ? 1 : 0.9), 0) / t.slots.length;
  const others = teams.slice(1).map(rate);
  const keeper = me.slots.find((s) => s.pos === 'GOL').player;
  return {
    edge: rate(me) - others.reduce((a, b) => a + b, 0) / others.length,
    best: rate(me) > Math.max(...others) ? 1 : 0,
    improvised: stats.improvised,
    reserveKeeper: keeper.tier === null ? 1 : 0,
    unused: me.money,
    top: stats.top,
    keeperPaid: stats.keeperPaid,
  };
}

function run(options) {
  const rows = {};
  for (const [label, E] of [['0.25', OLD], ['atual', NEW]]) {
    const total = {};
    for (let seed = 1; seed <= options.rooms; seed++) {
      for (const [key, value] of Object.entries(room(E, seed * 7919, options))) total[key] = (total[key] ?? 0) + value;
    }
    const avg = (key) => total[key] / options.rooms;
    rows[label] = {
      'força vs rivais': +avg('edge').toFixed(2),
      'melhor time %': +(100 * avg('best')).toFixed(1),
      'improvisados': +avg('improvised').toFixed(3),
      'goleiro reserva %': +(100 * avg('reserveKeeper')).toFixed(1),
      'dinheiro parado': +avg('unused').toFixed(1),
      'maior compra': +avg('top').toFixed(1),
      'pago no goleiro': +avg('keeperPaid').toFixed(1),
    };
  }
  return rows;
}

const SCENARIOS = [4, 8].flatMap((coaches) => ['pacientes', 'agressivos'].map((rivals) => ({ coaches, rivals })));

module.exports = { run, room, SCENARIOS };

if (require.main === module) {
  const rooms = Number(arg('salas', 1000));
  const sizes = arg('size') ? [Number(arg('size'))] : [5, 7, 11];
  const coachList = arg('tecnicos') ? [Number(arg('tecnicos'))] : [4, 8];
  const moods = arg('rivais') ? [arg('rivais')] : ['pacientes', 'agressivos'];
  for (const size of sizes) {
    for (const coaches of coachList) {
      for (const rivals of moods) {
        console.log(`\n== ${size} em campo · ${coaches} técnicos · rivais ${rivals} · ${rooms} salas`);
        console.table(run({ size, coaches, rivals, rooms }));
      }
    }
  }
}
