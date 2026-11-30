(function () {
  const FIT = { full: 1, near: 0.9, far: 0.5 };
  const MIN_STYLE_FIT = 80;
  const RATING_GAP = 2;
  const PASS_AT = 8;
  const WEAK = 2;
  const PRESS_UNTIL = 0.63;
  const LEAN_LOSS = 1;
  const FINAL_STRETCH = 7 / 8;
  const BID_WINDOW = 4;
  const HOLD_SHARE = { 11: 0.2, other: 0.5 };
  const HOLD_SLOTS = 1;
  const TOP_FACTOR = 2.8;
  const LATE_SHARE = 0.35;
  const EPSILON = 1e-9;

  const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;

  function lineupScore(slots) {
    if (!slots.length) return 0;
    if (slots.some((s) => s.rating === null)) return 100 * mean(slots.map((s) => FIT[s.fit]));
    return mean(slots.map((s) => s.rating));
  }

  const estimateSlots = (slots, estimate) => slots.map((s) => ({ ...s, rating: Math.round(estimate(s.name) * FIT[s.fit]) }));

  function pickBest(results, preferred = null) {
    let best = null;
    for (const r of results) if (!best || r.score > best.score + EPSILON) best = r;
    const tied = results.find((r) => r.formation === preferred && r.score >= best.score - EPSILON);
    return tied ?? best;
  }

  function preferredFormation() {
    return null;
  }

  const OPENING = { 5: '1-1-2', 7: '2-2-2', 11: '4-4-2' };
  const openingFormation = (size) => OPENING[size] ?? null;

  function pickStyle(fits) {
    let style = 'balanced';
    let top = MIN_STYLE_FIT - 1;
    for (const [name, fit] of Object.entries(fits)) {
      if (fit !== null && fit > top) {
        style = name;
        top = fit;
      }
    }
    return style;
  }

  function pickPosture(mine, rival) {
    if (mine === null || rival === null) return 'Equilibrado';
    if (mine - rival >= RATING_GAP - EPSILON) return 'Atacar';
    if (rival - mine >= RATING_GAP - EPSILON) return 'Defender';
    return 'Equilibrado';
  }

  function livePosture({ my, their, minute, duration, stakes, rivalCounter, rivalPosture, edge, start }) {
    const weaker = typeof edge === 'number' && edge <= -WEAK;
    const final = minute >= Math.floor(duration * FINAL_STRETCH + 0.5);
    if (minute < duration * PRESS_UNTIL) {
      if (weaker && /Atacar|Press/i.test(rivalPosture ?? '')) return 'Defender';
      const opening = { pressao: 'Pressão total', equilibrado: 'Equilibrado', defende: 'Defender' }[start]
        ?? (weaker && edge <= -2 * WEAK ? 'Defender' : 'Pressão total');
      return rivalCounter && opening === 'Pressão total' ? 'Equilibrado' : opening;
    }
    if (my > their) return 'Defender';
    if (my < their) {
      return stakes?.need === 'normal' && final && their - my >= 2 ? 'Equilibrado' : 'Atacar';
    }
    if (stakes?.mode === 'ko') return weaker ? 'Defender' : 'Equilibrado';
    if (weaker) return stakes?.need === 'vencer' ? 'Atacar' : 'Equilibrado';
    return stakes?.need === 'empate' ? 'Defender' : 'Atacar';
  }

  function shiftFor({ my, their, minute, duration }) {
    return my > their && minute >= duration * PRESS_UNTIL ? -1 : 0;
  }

  const FORMATION_COST = {
    '4-4-2': 0, '4-2-4 Tudo ou nada': 0, '4-2-3-1': 0.25, '4-3-3 Padrão': 0.3, '4-1-4-1': 0.35, '3-4-3': 0.6,
    '4-3-1-2': 0.65, '5-4-1 Retranca': 0.65, '4-4-2 Losango': 0.7, '5-3-2 Retranca': 1, '3-5-2': 1.1, '3-4-2-1': 1.6,
  };
  const SMALL_COST = {
    5: { '1-1-2': 0, '1-3 Tudo ou nada': 0.25, '1-2-1': 0.35, '2-0-2': 0.4, '2-1-1': 1.4, '3-1 Retranca': 2.6 },
    7: { '1-2-3 Tudo ou nada': 0, '2-2-2': 0.2, '3-1-2': 0.65, '2-3-1': 0.8, '3-2-1': 1.45, '4-1-1 Retranca': 2.4 },
  };
  const formationCost = (name, size) => (size === 11 ? FORMATION_COST[name] ?? 0.5 : SMALL_COST[size]?.[name] ?? 0);

  const ATTACK = { ATA: 1, PE: 1, PD: 1, MEI: 0.6, MC: 0.6, VOL: 0.6, ZAG: 0.25, LE: 0.25, LD: 0.25, DEF: 0.25 };
  const DEFENCE = { ATA: 0.2, PE: 0.2, PD: 0.2, MEI: 0.6, MC: 0.6, VOL: 0.6, ZAG: 1, LE: 1, LD: 1, DEF: 1 };
  const lean = (positions) => positions.reduce((sum, pos) => sum + (ATTACK[pos] ?? 0) - (DEFENCE[pos] ?? 0), 0);

  function pickLean(results, current, direction) {
    const now = results.find((r) => r.formation === current);
    if (!now) return null;
    const gain = (r) => (lean(r.positions) - lean(now.positions)) * direction;
    return results.filter((r) => r.score >= now.score - LEAN_LOSS && (r.odd ?? 0) <= (now.odd ?? 0) && gain(r) > 0.5)
      .sort((x, y) => gain(y) - gain(x) || y.score - x.score)[0] ?? null;
  }

  function counterStyle({ fits, current, rivalAttacking }) {
    const value = (style) => {
      const fit = style === 'balanced' ? 75 : fits[style];
      if (fit === undefined || fit === null) return null;
      const boost = 1 + ((fit - 75) / 100) * 0.9;
      const counter = rivalAttacking && (style === 'counter' || style === 'long-ball') ? 1.12 : 1;
      const mid = style === 'passing' ? boost : 1;
      const share = mid / (mid + 1);
      return ((boost * counter) ** 2.2 * (0.55 + 0.9 * share)) / (0.55 + 0.9 * (1 - share));
    };
    const now = value(current);
    if (now === null) return null;
    let best = null, top = now * 1.03;
    for (const style of ['balanced', ...Object.keys(fits)]) {
      const worth = value(style);
      if (worth !== null && worth > top) {
        best = style;
        top = worth;
      }
    }
    return best;
  }

  function stakes({ label, rows = [] } = {}) {
    if (!label) return null;
    if (!/^Rodada/i.test(label)) return { mode: 'ko' };
    const league = (need) => ({ mode: 'league', need });
    const at = rows.findIndex((row) => row.mine);
    if (at < 0) return league('normal');
    const mine = rows[at];
    const marked = rows.filter((row) => row.qualifies).length;
    const spots = marked || 1;
    const turns = !marked && rows.length <= 4 ? 2 : 1;
    const games = (rows.length - 1) * turns;
    const left = games - mine.played;
    if (left <= 0) return league('normal');
    const others = rows.filter((row) => !row.mine);
    const count = (test) => others.filter(test).length;
    if (count((o) => o.points + 3 * Math.max(0, games - o.played) >= mine.points) < spots) return league('garantido');
    if (count((o) => o.points > mine.points + 3 * left) >= spots) return league('sem-chance');
    if (at >= spots && mine.played > 0 && (left <= 2 || count((o) => o.points > mine.points + 1 + 3 * (left - 1)) >= spots)) return league('vencer');
    if (left === 1 && at < spots && count((o) => o.points + 3 >= mine.points + 1) < spots) return league('empate');
    return league('normal');
  }

  function hiddenWorth({ tier, craque, late, size, positions }) {
    if (tier === 'fraco') return [0, 'Marcado como fraco'];
    if (tier === 'craque') return [3, 'Craque na lista'];
    if (tier === 'bom') return [late ? 1.4 : 0.9, 'Bom jogador na lista'];
    if (craque) return [1.6, 'Craque, com nota escondida'];
    if (tier === 'regular' && late && (size === 5 || (size === 11 && positions?.includes('GOL')))) return [0.8, 'Jogador regular, no fim do leilão'];
    return [0, tier === 'regular' ? 'Jogador regular: o jogo preenche de graça' : 'Fora da lista: guardando dinheiro'];
  }

  const SCALE = { br: [74, 87], eu: [78, 91], kings: [72, 86], maiores: [86, 95] };
  function ratedWorth({ rating, seen, size, league, late, scarce }) {
    const compare = seen.length >= 8;
    const [low, high] = SCALE[league] ?? (size === 7 ? SCALE.kings : [75, 89]);
    const rank = compare
      ? (seen.filter((n) => n < rating).length + seen.filter((n) => n === rating).length / 2) / seen.length
      : Math.min(1, Math.max(0, (rating - low) / (high - low)));
    const reason = (text) => (compare ? `Melhor que ${Math.round(rank * 100)}% dos que já passaram` : text);
    if (rank < (late ? 0.5 : 0.6)) return [0, 'Abaixo da média: guardando dinheiro'];
    const [floor, slope] = size === 7 ? [0.15, 2.7] : [0, 3.5];
    const factor = Math.max(floor + slope * rank ** 3, late ? 1 : 0);
    return [factor, reason(rank >= 0.85 ? 'Nota de craque' : 'Nota boa')];
  }

  function wealth(money, emptySlots, rivals) {
    const buying = rivals.filter((r) => r.money !== null && r.empty > 0);
    if (!buying.length) return 1;
    const theirs = mean(buying.map((r) => r.money / r.empty));
    return theirs > 0 ? Math.min(1.4, Math.max(0.8, money / emptySlots / theirs)) : 1.4;
  }

  const isScarce = ({ lotsSeen, matching, lotsLeft, demand }) => lotsSeen >= 15 && (lotsLeft * matching) / lotsSeen <= demand;

  const CAPS = { 5: [40, 30], 7: [70, 50], 11: [25, 18] };
  function bidCap({ size, positions, money, emptySlots, chances }) {
    const caps = CAPS[size];
    if (!caps) return Infinity;
    return Math.max(caps[positions?.includes('GOL') ? 1 : 0], Math.ceil(money / Math.min(emptySlots, chances)));
  }

  function bidCeiling(lot) {
    const { money, emptySlots, fits, rating, lotsLeft, total, coaches, max, scarce, rivals } = lot;
    if (!fits || emptySlots < 1) return { max: 0, reason: 'Sem vaga para a posição' };
    if (max === null || max < 1) return { max: 0, reason: 'O jogo não permite lance agora' };
    const { positions, needs } = lot;
    if (!positions?.length || !needs?.length || needs.some((pos) => !pos)) return { max: 0, reason: 'Não li a posição: sem lance' };
    if (!positions.some((pos) => needs.includes(pos))) return { max: 0, reason: 'Esperando alguém da posição' };
    const late = lotsLeft <= total * LATE_SHARE;
    let [factor, reason] = rating === null ? hiddenWorth({ ...lot, late }) : ratedWorth({ ...lot, late });
    if (!factor) return { max: 0, reason };
    const size = lot.size ?? emptySlots;
    const keeper = positions.includes('GOL');
    const top = rating === null
      ? lot.tier === 'craque' || (lot.craque && !lot.tier) || (keeper && lot.tier === 'bom')
      : factor >= TOP_FACTOR || keeper;
    if (!top && lotsLeft > total * (HOLD_SHARE[size] ?? HOLD_SHARE.other) && emptySlots <= Math.ceil(size * HOLD_SLOTS)) {
      return { max: 0, reason: 'Guardando vaga para um craque' };
    }
    if (scarce) {
      factor *= 1.5;
      reason += '; posição acabando';
    }
    if (factor >= 2 && rivals.some((r) => r.wants && r.money > (lot.price ?? 0))) {
      factor *= 1.1;
      reason += '; um rival também precisa dele';
    }
    const power = wealth(money, emptySlots, rivals);
    factor *= power;
    if (power > 1.15) reason += '; você tem mais dinheiro que os rivais';
    const chances = Math.max(1, Math.ceil(lotsLeft / coaches));
    if (chances < emptySlots) reason += '; restam poucas chances';
    const value = Math.max(1, Math.floor((money / Math.min(emptySlots, chances)) * factor + EPSILON));
    const cap = bidCap({ size, positions: lot.positions, money, emptySlots, chances });
    if (value > cap && cap < max) reason += '; no limite por jogador';
    return { max: Math.min(max, cap, value), reason };
  }

  const bidWindow = (at) => (Number.isInteger(Number(at)) && at >= 1 && at <= 10 ? Number(at) : BID_WINDOW);

  function shouldBid({ auto, leading, price, ceiling, seconds, at }) {
    return auto === true && leading === false && price !== null
      && seconds !== null && seconds >= 1 && seconds <= bidWindow(at) && price + 1 <= ceiling;
  }

  function shouldPass({ pass, leading, price, ceiling, seconds }) {
    return pass === true && leading === false && price !== null
      && seconds !== null && seconds <= PASS_AT && price + 1 > ceiling;
  }

  function createPacer(gap, now = Date.now, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
    let last = -Infinity;
    return async () => {
      const wait = last + gap - now();
      if (wait > 0) await sleep(wait);
      last = now();
    };
  }

  const NEIGHBORS = {
    GOL: [], ZAG: ['VOL', 'LE', 'LD'], LE: ['PE', 'ZAG'], LD: ['PD', 'ZAG'], VOL: ['MC', 'ZAG'], MC: ['VOL', 'MEI'],
    MEI: ['MC', 'ATA', 'PE', 'PD'], PE: ['LE', 'MEI', 'ATA', 'PD'], PD: ['LD', 'MEI', 'ATA', 'PE'], ATA: ['MEI', 'PE', 'PD'], DEF: [],
  };

  function slotFit(positions, slot, seen = {}, sectors = false) {
    if (positions.includes(slot)) return 'full';
    if (sectors || slot === 'GOL' || positions.includes('GOL')) return 'far';
    return seen[`${positions.join('/')}|${slot}`]
      ?? (positions.some((pos) => NEIGHBORS[slot]?.includes(pos)) ? 'near' : 'far');
  }

  function bestAssignment(players, slots, seen = {}) {
    const n = slots.length;
    if (players.length !== n || n > 11) return null;
    const sectors = slots.includes('DEF');
    const fixed = players.some((p) => p.current === 'GOL');
    const worth = (player, slot) => {
      const keeps = fixed ? player.current === 'GOL' : player.positions.includes('GOL');
      if ((slot === 'GOL') !== keeps) return null;
      return Math.round(player.base * FIT[slotFit(player.positions, slot, seen, sectors)]);
    };
    const penalty = (player, slot) => {
      if (slot === 'GOL' || player.positions.includes(slot)) return 0;
      return player.base * (isCross(player.positions, slot) ? 0.2 : 0.04);
    };
    const best = new Array(1 << n).fill(-Infinity);
    const from = new Array(1 << n);
    best[0] = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      if (best[mask] === -Infinity) continue;
      let k = 0;
      for (let rest = mask; rest; rest &= rest - 1) k++;
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i)) continue;
        const value = worth(players[i], slots[k]);
        if (value === null) continue;
        const total = best[mask] + value - penalty(players[i], slots[k]) + (players[i].current === slots[k] ? 0.001 : 0);
        const next = mask | (1 << i);
        if (total > best[next] + EPSILON) {
          best[next] = total;
          from[next] = { mask, i };
        }
      }
    }
    let mask = (1 << n) - 1;
    if (best[mask] === -Infinity) return null;
    const order = [];
    while (mask) {
      order.unshift(from[mask].i);
      mask = from[mask].mask;
    }
    return {
      names: order.map((i) => players[i].name),
      score: mean(order.map((i, k) => worth(players[i], slots[k]))),
    };
  }

  function worthTrying(slots, i, j, known) {
    const a = slots[i];
    const b = slots[j];
    if (a.pos === 'GOL' || b.pos === 'GOL') return false;
    if (a.fit === 'full' && b.fit === 'full') return false;
    const aThere = known.get(`${a.name}|${b.pos}`);
    const bThere = known.get(`${b.name}|${a.pos}`);
    if (!aThere || !bThere) return true;
    const base = (s) => (s.rating === null ? 100 : s.rating / FIT[s.fit]);
    const now = base(a) * FIT[a.fit] + base(b) * FIT[b.fit];
    const then = base(a) * FIT[aThere] + base(b) * FIT[bThere];
    return then > now + 0.5;
  }

  function parseSlotLabel(label) {
    const [, name, rating] = label.match(/^(.*?)(?:, [A-Z]{2,3})?(?:, nota (\d+))?$/);
    return { name, rating: rating ? Number(rating) : null };
  }

  const ATTACKERS = ['ATA', 'PE', 'PD'];
  const BACK = ['ZAG', 'LE', 'LD', 'DEF'];
  const isCross = (positions, slot) => BACK.includes(slot) && positions.every((p) => ATTACKERS.includes(p) || p === 'MEI')
    && positions.some((p) => ATTACKERS.includes(p));

  function pickSlot({ options, positions, empties }) {
    const keeper = positions.includes('GOL');
    const allowed = options.filter((o) => keeper || o.pos !== 'GOL');
    const natural = allowed.filter((o) => positions.includes(o.pos));
    const straight = allowed.filter((o) => !isCross(positions, o.pos));
    const pool = natural.length ? natural : straight.length ? straight : allowed.length ? allowed : options;
    const holes = (pos) => empties.filter((p) => p === pos).length;
    const order = (pos) => (positions.includes(pos) ? positions.indexOf(pos) : positions.length);
    const [best] = [...pool].sort((x, y) => holes(y.pos) - holes(x.pos) || order(x.pos) - order(y.pos));
    return best ? best.index : null;
  }

  const ROLES = [
    [/goleiro/i, ['GOL']], [/zagueiro/i, ['ZAG', 'DEF']], [/lateral.esquerdo/i, ['LE']], [/lateral.direito/i, ['LD']],
    [/lateral/i, ['LE', 'LD']], [/defensor/i, ['DEF', 'ZAG']], [/volante/i, ['VOL', 'MC']], [/meio|meia/i, ['MEI', 'MC', 'VOL']],
    [/ponta.esquerd/i, ['PE']], [/ponta.direit/i, ['PD']], [/ponta/i, ['PE', 'PD']], [/atacante|centroavante/i, ['ATA']],
  ];
  const slotsFor = (role) => ROLES.find(([pattern]) => pattern.test(role))?.[1] ?? [];

  function marketPick({ round, rounds, money, players, cards }, excluded = new Set()) {
    if (!(money >= 1) || cards.some((c) => c.mine)) return null;
    const amount = Math.max(1, Math.floor(money / Math.max(1, rounds - round + 1)));
    let best = null;
    for (const card of cards) {
      if (card.rating === null || (card.high !== null && card.high >= amount)) continue;
      for (const player of players) {
        if (player.rating === null || !slotsFor(card.role).includes(player.pos)) continue;
        if (excluded.has(`${player.index}|${card.index}`)) continue;
        const gain = card.rating - player.rating;
        if (gain >= 1 && (!best || gain > best.gain)) {
          best = { out: player.index, card: card.index, amount, gain, outName: player.name, cardName: card.name, pos: player.pos };
        }
      }
    }
    return best;
  }

  function guessRatings(data, guess) {
    const lists = [data.cards, data.players, data.mine, ...(data.coaches ?? []).map((c) => c.players)].filter(Boolean);
    if (!guess || lists.some((list) => list.some((item) => item.rating !== null))) return data;
    const fill = (list) => list.map((item) => ({ ...item, rating: guess(item.name) }));
    const by = new Map((data.coaches ?? []).flatMap((c) => c.players).concat(data.mine ?? []).map((p) => [p.name, guess(p.name)]));
    return {
      ...data,
      guessed: true,
      ...(data.cards && { cards: fill(data.cards), players: fill(data.players) }),
      ...(data.mine && { mine: fill(data.mine), coaches: data.coaches.map((c) => ({ ...c, players: fill(c.players) })) }),
      ...(data.incoming && {
        incoming: data.incoming.map((o) => ({ ...o, receiveRating: by.get(o.receive) ?? guess(o.receive), giveRating: by.get(o.give) ?? guess(o.give) })),
      }),
    };
  }

  function tradeIdeas({ money, mine, coaches }, limit = 3) {
    const ideas = [];
    for (const coach of coaches) {
      for (const want of coach.players) {
        for (const give of mine) {
          if (want.pos !== give.pos || want.rating === null || give.rating === null) continue;
          const gain = want.rating - give.rating;
          if (gain >= 1) ideas.push({ coach: coach.name, want: want.name, give: give.name, coins: money ?? 0, gain });
        }
      }
    }
    const seen = new Set();
    return ideas.sort((x, y) => y.gain - x.gain)
      .filter((i) => !seen.has(`${i.coach}|${i.want}`) && seen.add(`${i.coach}|${i.want}`))
      .slice(0, limit);
  }

  function judgeOffer({ receive, lose }) {
    if (receive === null || lose === null) return 'Sem notas para comparar';
    if (receive > lose) return `Vale aceitar: seu time ganha ${receive - lose}`;
    if (receive < lose) return `Melhor recusar: seu time perde ${lose - receive}`;
    return 'Não muda a nota do time';
  }

  const api = { lineupScore, pickBest, pickStyle, pickPosture, livePosture, openingFormation, shiftFor, formationCost, pickLean, counterStyle, stakes, worthTrying, parseSlotLabel, preferredFormation, bidCeiling, shouldBid, shouldPass, pickSlot, slotsFor, marketPick, tradeIdeas, guessRatings, judgeOffer, isScarce, estimateSlots, bidWindow, createPacer, slotFit, bestAssignment, bidCap };
  globalThis.PracadaEngine = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
