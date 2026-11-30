// ==UserScript==
// @name            100FZADA
// @name:en         100FZADA
// @name:es         100FZADA
// @namespace       https://github.com/foltzbr/100FZADA
// @version         0.27.0
// @description     Ajudante não oficial do 100pracada: leilão, mercado, escalação e partida. Automáticos desligados por padrão.
// @description:en  Unofficial helper for 100pracada: auction, market, lineup and match. Automations are off by default.
// @description:es  Ayudante no oficial de 100pracada: subasta, mercado, alineación y partido. Automatismos apagados por defecto.
// @author          foltz
// @license         MIT with Commons Clause (no selling); https://github.com/foltzbr/100FZADA/blob/main/LICENSE
// @match           https://100pracada.thefenomeno.com/*
// @icon            https://raw.githubusercontent.com/foltzbr/100FZADA/main/extensao/icons/icon48.png
// @run-at          document-idle
// @grant           none
// @noframes
// @homepageURL     https://github.com/foltzbr/100FZADA
// @supportURL      https://github.com/foltzbr/100FZADA/issues
// ==/UserScript==

(function () {
globalThis.PracadaVersion = '0.27.0';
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
;
(function () {
  const TIMEOUT = 700;
  const REFUSAL = 'Não deu certo';
  const GONE = 'tela mudou';
  const GAP = 350;
  const pace = globalThis.PracadaEngine.createPacer(GAP);
  let expected = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clean = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const myPitch = () => $('.pitch:not(.rival)');

  function screen() {
    if ($('.lot-card')) return 'leilao';
    if ($('.market-table')) return 'minileilao';
    if ($('.market-offers, .market-send') || $$('h3').some((h) => h.textContent.includes('Fazer uma proposta'))) return 'trocas';
    if (!$('.formations') || !myPitch()) return 'outra';
    if ($('.scoreboard')) return 'partida';
    if ($('.cmp-col')) return 'campeonato';
    return $$('h1, h2').some((h) => h.textContent.includes('Escale seus')) ? 'escalacao' : 'outra';
  }

  function guard(name) { expected = name; }
  function ensure() {
    const now = screen();
    const tactical = ['escalacao', 'campeonato', 'partida'].includes(now);
    if (!tactical || (expected && now !== expected)) throw new Error(GONE);
  }

  function waitFor(done) {
    return new Promise((resolve) => {
      if (done()) return resolve(true);
      const finish = (ok) => { observer.disconnect(); clearTimeout(timer); resolve(ok); };
      const observer = new MutationObserver(() => { if (done()) finish(true); });
      const timer = setTimeout(() => finish(done()), TIMEOUT);
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    });
  }

  const slotButtons = () => $$('.slot-wrap button.field-slot', myPitch() || document.createElement('div'));

  function readSlot(button) {
    const label = button.getAttribute('aria-label') || '';
    const tag = clean($('.slot-tag i', button.parentElement));
    const filled = button.classList.contains('filled');
    const { name, rating } = filled ? globalThis.PracadaEngine.parseSlotLabel(label) : { name: '', rating: null };
    const classes = button.classList;
    const fit = classes.contains('near') ? 'near' : classes.contains('off') ? 'far' : 'full';
    const short = button.parentElement.querySelector('.slot-tag em')?.textContent.trim() ?? '';
    return { name, pos: tag, rating, fit, short };
  }

  const readSlots = () => slotButtons().map(readSlot);
  const names = () => readSlots().map((s) => s.name);

  const formationButtons = () => $$('.formations button');
  const formations = () => formationButtons().map(clean);
  const currentFormation = () => clean($('.formations button.selected'));

  async function setFormation(name) {
    ensure();
    if (currentFormation() === name) return;
    const button = formationButtons().find((b) => clean(b) === name);
    if (!button || button.disabled) throw new Error(GONE);
    await pace();
    ensure();
    let rejected = false;
    const watcher = new MutationObserver((changes) => {
      rejected ||= changes.some((c) => [...c.addedNodes, c.type === 'characterData' ? c.target : null]
        .some((n) => n?.textContent.includes(REFUSAL)));
    });
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
    button.click();
    await waitFor(() => rejected || currentFormation() === name);
    watcher.disconnect();
    if (currentFormation() !== name) {
      throw Object.assign(new Error('a formação não mudou'), { refused: true });
    }
  }

  async function openFormation(name) {
    if (screen() !== 'leilao') return false;
    if (slotButtons().some((b) => b.classList.contains('filled'))) return false;
    if (currentFormation() === name) return true;
    const button = formationButtons().find((b) => clean(b) === name);
    if (!button || button.disabled) return false;
    button.click();
    return waitFor(() => currentFormation() === name);
  }

  async function clearSelection() {
    const selected = slotButtons().find((b) => b.classList.contains('selected'));
    if (!selected) return;
    selected.click();
    await waitFor(() => !slotButtons().some((b) => b.classList.contains('selected')));
  }

  async function swap(i, j) {
    ensure();
    const before = names();
    if (i === j || !before[i] || !before[j]) return false;
    await clearSelection();
    await pace();
    ensure();
    slotButtons()[i].click();
    await waitFor(() => slotButtons()[i]?.classList.contains('selected'));
    ensure();
    slotButtons()[j].click();
    const moved = await waitFor(() => {
      const now = names();
      return now[i] === before[j] && now[j] === before[i];
    });
    await clearSelection();
    return moved;
  }

  async function arrange(target) {
    for (let i = 0; i < target.length; i++) {
      const now = names();
      if (now[i] === target[i]) continue;
      const j = now.indexOf(target[i]);
      if (j >= 0) await swap(i, j);
    }
    return names().every((name, i) => name !== '' && name === target[i]);
  }

  const styleSelect = () => $('.style-card select');
  const styleText = () => clean($('.style-card'));
  const currentStyle = () => styleSelect()?.value ?? null;
  const styles = () => [...(styleSelect()?.options ?? [])].map((o) => o.value);
  const styleName = (value) => [...(styleSelect()?.options ?? [])].find((o) => o.value === value)?.text ?? value;

  async function setStyle(value) {
    ensure();
    const select = styleSelect();
    if (!select) throw new Error(GONE);
    if (select.value === value) return;
    await pace();
    ensure();
    const before = styleText();
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (!(await waitFor(() => styleText() !== before && currentStyle() === value))) {
      throw new Error('o estilo não mudou');
    }
  }

  async function styleFit(value) {
    await setStyle(value);
    const match = styleText().match(/Encaixe:\s*(\d+)\s*\/\s*99/);
    return match ? Number(match[1]) : null;
  }

  const currentPosture = () => clean($('.postures button.selected'));

  async function setPosture(name) {
    ensure();
    if (currentPosture() === name) return;
    const button = $$('.postures button').find((b) => clean(b) === name);
    if (!button || button.disabled) throw new Error(GONE);
    await pace();
    ensure();
    button.click();
    if (!(await waitFor(() => currentPosture() === name))) throw new Error('a postura não mudou');
  }

  const columns = () => $$('.cmp-col').map((col) => ({
    mine: /SEU TIME/i.test($('.cmp-head small', col)?.textContent ?? ''),
    name: clean($('.cmp-head b', col)),
    rating: parseFloat($('.rating-sm', col)?.textContent) || null,
  }));

  function rivalRating() {
    if (screen() !== 'escalacao') return columns().find((c) => !c.mine)?.rating ?? null;
    const count = size();
    const ratings = $$('.pitch.rival').map((pitch) => {
      const notes = $$('[aria-label*="nota "]', pitch)
        .map((el) => Number(el.getAttribute('aria-label').match(/nota (\d+)/)?.[1]))
        .filter(Boolean);
      return notes.length === count ? notes.reduce((a, b) => a + b, 0) / count : null;
    }).filter((r) => r !== null);
    return ratings.length ? Math.max(...ratings) : null;
  }

  function rivalSquads() {
    if (screen() === 'escalacao') {
      return $$('.pitch.rival').map((pitch) => $$('[aria-label]', pitch)
        .filter((el) => el.matches('.filled'))
        .map((el) => globalThis.PracadaEngine.parseSlotLabel(el.getAttribute('aria-label')).name));
    }
    return $$('.cmp-col')
      .filter((col) => !/SEU TIME/i.test($('.cmp-head small', col)?.textContent ?? ''))
      .map((col) => $$('.cmp-row .grow', col).map(clean).filter(Boolean));
  }

  const league = () => globalThis.PracadaRanking.leagueOf($('.mode-pill')?.textContent);

  const rosters = new Map();
  async function squadPositions() {
    const key = league() ?? 'sala';
    if (rosters.has(key)) return rosters.get(key);
    const open = $$('header button').find((b) => b.getAttribute('aria-label') === 'Jogadores');
    if (!open || $('.modal')) return new Map();
    open.click();
    const found = new Map();
    if (await waitFor(() => $('.modal .pool-row'))) {
      const twice = new Set();
      for (const row of $$('.modal .pool-row')) {
        const name = $('b', row)?.textContent.trim();
        const positions = ($(':scope > span.muted', row)?.textContent ?? '').split('/').map((p) => p.trim()).filter(Boolean);
        if (found.has(name)) twice.add(name);
        if (name && positions.length) found.set(name, positions);
      }
      twice.forEach((name) => found.delete(name));
      rosters.set(key, found);
    }
    $('.modal-x')?.click();
    await waitFor(() => !$('.modal'));
    return found;
  }

  function live() {
    const minute = parseInt($('.scoreboard .minute.live')?.textContent.match(/(\d+)\s*[′']/)?.[1], 10);
    const mine = columns().find((c) => c.mine)?.name;
    const side = $$('.scoreboard .sb-team b').map(clean).indexOf(mine);
    const goals = $$('.scoreboard .sb-score .digit').map((d) => parseInt(d.textContent, 10));
    if (Number.isNaN(minute) || side < 0 || goals.length !== 2 || goals.some(Number.isNaN)) return null;
    const rivalPosture = $$('.scoreboard .sb-team small').map(clean)[1 - side] ?? '';
    const rivalColumn = $$('.cmp-col').find((col) => !/SEU TIME/i.test($('.cmp-head small', col)?.textContent ?? '')
      && clean($('.cmp-head b', col)) !== mine);
    const rivalCounter = /Contra-ataque|Bola longa/i.test(rivalColumn?.querySelector('p.muted')?.textContent ?? '');
    const teamsShown = columns();
    const mineRating = teamsShown.find((c) => c.mine)?.rating, otherRating = teamsShown.find((c) => !c.mine)?.rating;
    const edge = mineRating && otherRating ? mineRating - otherRating : null;
    return { my: goals[side], their: goals[1 - side], minute, duration: duration(), rivalPosture, rivalCounter, edge };
  }

  function result() {
    if (!/ENCERRADO/i.test($('.scoreboard .minute')?.textContent ?? '')) return null;
    const mine = columns().find((c) => c.mine)?.name;
    const side = $$('.scoreboard .sb-team b').map(clean).indexOf(mine);
    const goals = $$('.scoreboard .sb-score .digit').map((d) => parseInt(d.textContent, 10));
    if (side < 0 || goals.length !== 2 || goals.some(Number.isNaN)) return null;
    return { my: goals[side], their: goals[1 - side], rival: clean($$('.scoreboard .sb-team b')[1 - side]) };
  }

  function competition() {
    const table = $$('table.table').find((t) => t.querySelector('tr.me'));
    const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => {
      const [, points, played] = [...tr.querySelectorAll('td')].map((td) => parseInt(td.textContent, 10));
      return { mine: tr.classList.contains('me'), qualifies: tr.classList.contains('q'), points, played };
    }) : [];
    return { label: clean($('p.round-label')), rows };
  }

  const size = () => slotButtons().length;
  const duration = () => (size() === 7 ? 40 : 90);

  const number = (text) => {
    const found = String(text ?? '').match(/\d+/);
    return found ? Number(found[0]) : null;
  };

  const plusOne = () => $$('.bid-btns button').find((b) => /^\+1(\D|$)/.test(clean(b)));

  function auction() {
    const card = $('.lot-card');
    const name = card ? clean($('.lot-name', card)) : '';
    const me = $('.col-me');
    const pitch = myPitch();
    if (!name || !me || !pitch || !$('.clock b', card)) return null;
    const note = clean($('.price small', card));
    const leader = note.match(/^(.*?) lidera/i)?.[1];
    let leading = null;
    if (/lance inicial/i.test(note)) leading = false;
    else if (/maior lance é seu/i.test(note) || (leader && clean(me).includes(leader))) leading = true;
    else if (leader && clean($('.col-rivals')).includes(leader)) leading = false;
    const lots = clean($('.lot-count')).match(/(\d+) de (\d+)/);
    const plus = plusOne();
    return {
      name,
      league: league(),
      positions: $$('.tags .tag', card).map(clean).filter((t) => /^[A-Z]{2,4}$/.test(t)),
      rating: number($('.badge', card)?.textContent),
      craque: card.classList.contains('craque'),
      price: number(clean($('.price b', card))),
      leading,
      seconds: number($('.clock b', card)?.textContent),
      money: number(clean(me).match(/R\$\s*\d+/)?.[0]),
      emptySlots: $$('.field-slot.empty', pitch).length,
      fits: $$('.field-slot.empty.fit', pitch).length > 0,
      max: number(clean($('.bid-status', card)).match(/até R\$\s*\d+/)?.[0]),
      lotsLeft: lots ? Number(lots[2]) - Number(lots[1]) + 1 : Infinity,
      total: lots ? Number(lots[2]) : Infinity,
      coaches: 1 + $$('.col-rivals .pitch').length,
      size: $$('.slot-wrap button.field-slot', pitch).length,
      needs: emptyPositions(pitch),
      rivals: $$('.col-rivals .pitch').map((rival) => {
        const needs = emptyPositions(rival);
        return { money: cashNear(rival), needs, empty: $$('.field-slot.empty, .slot.empty', rival).length || needs.length };
      }),
      canBid: Boolean(plus && !plus.disabled),
    };
  }

  const emptyPositions = (pitch) => $$('.slot-wrap', pitch)
    .filter((wrap) => $('.empty', wrap))
    .map((wrap) => $('.slot-tag i', wrap)?.textContent.trim() ?? '');

  function cashNear(pitch) {
    for (let box = pitch.parentElement; box && $$('.pitch', box).length === 1; box = box.parentElement) {
      const cash = $('.cash', box);
      if (cash) return number(cash.textContent);
    }
    return null;
  }

  function placement() {
    const card = $('.lot-card');
    const pitch = card ? myPitch() : null;
    if (!pitch) return null;
    const buttons = $$('.slot-wrap button.field-slot', pitch);
    const options = buttons
      .map((button, index) => ({ button, index, pos: clean($('.slot-tag i', button.parentElement)) }))
      .filter(({ button }) => button.classList.contains('empty') && button.classList.contains('available'))
      .map(({ index, pos }) => ({ index, pos }));
    if (!options.length) return null;
    return {
      name: clean($('.lot-name', card)),
      positions: $$('.tags .tag', card).map(clean).filter((t) => /^[A-Z]{2,4}$/.test(t)),
      options,
      empties: buttons.filter((b) => b.classList.contains('empty')).map((b) => clean($('.slot-tag i', b.parentElement))),
    };
  }

  function place(index) {
    const button = placement() ? slotButtons()[index] : null;
    if (!button || !button.classList.contains('available')) return false;
    button.click();
    return true;
  }

  const buttonText = (button) => {
    const small = button.querySelector('small')?.textContent ?? '';
    return { pos: small.trim(), name: button.textContent.replace(small, '').trim() };
  };
  const same = (a, b) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

  function teamPlayers(team) {
    const read = (name, pos, button) => ({
      name: name?.textContent.trim() ?? '',
      pos: pos?.textContent.trim() ?? '',
      rating: number(button?.getAttribute('aria-label')?.match(/nota \d+/)?.[0]),
    });
    return [
      ...$$('.slot-wrap', team).map((w) => read($('.slot-tag em', w), $('.slot-tag i', w), $('button.field-slot', w))),
      ...$$('.squad-row > button', team).map((b) => read($('small', b), $(':scope > i', b), b)),
    ].filter((p) => p.name);
  }
  const teams = () => $$('.market-team').map((team) => ({
    name: clean($('.team-head strong', team)),
    mine: team.classList.contains('mine'),
    money: number(clean($('.team-head .cash', team))),
    players: teamPlayers(team),
  }));

  function market() {
    if (screen() !== 'minileilao') return null;
    const mine = teams().find((t) => t.mine);
    const rounds = clean($$('h2').find((h) => /Rodada/.test(h.textContent))).match(/Rodada (\d+) de (\d+)/);
    if (!mine || !rounds) return null;
    return {
      round: Number(rounds[1]),
      rounds: Number(rounds[2]),
      clock: number($('.market-clock')?.textContent),
      money: mine.money,
      players: $$('.market-out button').map((button, index) => {
        const { name, pos } = buttonText(button);
        return { index, name, pos, rating: mine.players.find((p) => same(p.name, name))?.rating ?? null };
      }),
      cards: $$('.market-card').map((card, index) => {
        const notes = $$(':scope > small', card).map(clean);
        const status = notes.slice(1).join(' ');
        return {
          index,
          name: clean($(':scope > b', card)),
          role: notes[0] ?? '',
          rating: number($('.rating-sm', card)?.textContent),
          high: number(status.match(/R\$\s*\d+/)?.[0]),
          mine: /você lidera/i.test(status),
        };
      }),
    };
  }

  function type(input, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  async function pickChip(button) {
    if (!button || button.disabled) return false;
    if (button.classList.contains('selected')) return true;
    await pace();
    button.click();
    return waitFor(() => button.classList.contains('selected'));
  }

  async function marketBid(out, card, amount) {
    if (screen() !== 'minileilao' || !(await pickChip($$('.market-out button')[out]))) return false;
    const input = $('.market-amount input');
    if (!input) return false;
    type(input, amount);
    const button = () => $('button', $$('.market-card')[card] ?? document.createElement('div'));
    if (!(await waitFor(() => button() && !button().disabled))) return false;
    button().click();
    return waitFor(() => /você lidera/i.test($$('.market-card')[card]?.textContent ?? ''));
  }

  const tradeRow = (label) => $$('.market-out').find((row) => $('span', row)?.textContent.startsWith(label));

  function trades() {
    if (screen() !== 'trocas') return null;
    const all = teams();
    const mine = all.find((t) => t.mine);
    if (!mine) return null;
    const offered = $$('.market-offers li').filter((li) => !li.classList.contains('mine') && $('button', li));
    const incoming = offered.map((li) => {
      const [from, to] = $$('b', li).map(clean);
      const terms = clean(li).match(/dá (.+?) por (.+?)(?: \+ R\$ ?\d+| e |$| Aceitar| Recusar)/);
      if (!terms || !to || !same(to, mine.name)) return null;
      const give = all.find((t) => same(t.name, from ?? ''))?.players.find((p) => same(p.name, terms[1]));
      const lose = mine.players.find((p) => same(p.name, terms[2]));
      return { from, receive: terms[1], give: terms[2], receiveRating: give?.rating ?? null, giveRating: lose?.rating ?? null };
    }).filter(Boolean);
    return {
      money: mine.money,
      mine: mine.players,
      coaches: all.filter((t) => !t.mine),
      incoming,
      canSend: Boolean(tradeRow('Técnico')),
    };
  }

  async function sendOffer({ coach, want, give, coins }) {
    if (screen() !== 'trocas') return false;
    const chip = (label, name) => $$('button', tradeRow(label) ?? document.createElement('div'))
      .find((b) => same(buttonText(b).name, name));
    for (const [label, name] of [['Técnico', coach], ['Quero', want], ['Dou', give]]) {
      if (!(await waitFor(() => chip(label, name) && !chip(label, name).disabled))) return false;
      if (!(await pickChip(chip(label, name)))) return false;
    }
    const input = $('.market-send input');
    const send = $('.market-send button');
    if (!input || !send) return false;
    type(input, coins);
    if (!(await waitFor(() => !send.disabled))) return false;
    send.click();
    return true;
  }

  function pass() {
    const button = screen() === 'leilao' ? $$('.bid-row2 button').find((b) => /^Passar/.test(clean(b))) : null;
    if (!button || button.disabled) return false;
    button.click();
    return true;
  }

  function bidOne() {
    const button = screen() === 'leilao' ? plusOne() : null;
    if (!button || button.disabled) return false;
    button.click();
    return true;
  }

  const dockHeight = () => {
    const dock = $('.dock');
    if (!dock || getComputedStyle(dock).position !== 'fixed') return 0;
    const box = dock.getBoundingClientRect();
    return box.height ? Math.max(0, Math.round(window.innerHeight - box.top)) : 0;
  };

  globalThis.PracadaPage = {
    dockHeight,
    screen, guard, readSlots, formations, currentFormation, setFormation, swap, arrange,
    styles, styleName, currentStyle, setStyle, styleFit, currentPosture, setPosture, pass, rivalRating, live, competition, result, openFormation,
    size, duration, auction, bidOne, placement, place, market, marketBid, trades, sendOffer, styleText, rivalSquads, league, squadPositions,
  };
})();
;
(function () {
  const split = (text) => text.split(';').map((name) => name.trim()).filter(Boolean);

  const SOURCE = {
    br: {
      craque: `Kevin Viveros; Matheus Pereira; Fabrício Bruno; Kaio Jorge; Gerson; Lucas Romero; Memphis Depay; Rodrigo Garro; Josué; Agustín Rossi; Giorgian de Arrascaeta; Jorge Carrascal; Jorginho; Léo Ortiz; Léo Pereira; Lucas Paquetá; Pedro; Samuel Lino; Erick Pulgar; Nicolás de la Cruz; Andreas Pereira; Gustavo Gómez; José Manuel López; Vitor Roque; Joaquín Piquerez; Jhon Arias; Paulo Henrique; Reinaldo; Neymar; Gabriel Barbosa; Luciano Juba; Carlos Vinícius`,
      bom: `Mycael; Juan Felipe Aguirre; Everson; Gustavo Scarpa; Alan Franco; Renan Lodi; Lyanco; Mateo Cassierra; Dudu; Tomás Cuello; Victor Hugo; Maycon; Everton Ribeiro; Jean Lucas; Erick Pulga; Willian José; Rodrigo Nestor; Danilo; Alex Telles; Arthur Cabral; Álvaro Montoro; Hakim Ziyech; Vitinho; Cleiton; Tiago Volpi; Hugo Souza; Breno Bidon; André; Yuri Alberto; Matheuzinho; Matheus Bidu; Jesse Lingard; Pedro Rocha; William; Matheus Henrique; Luis Sinisterra; Jonathan Jesus; Lucas Villalba; Bruno Henrique; Gonzalo Plata; Alex Sandro; Ayrton Lucas; Guillermo Varela; Emerson Royal; Luiz Araújo; Vitão; Saúl Ñíguez; Fábio; Thiago Silva; Jefferson Savarino; Hulk; Germán Cano; John Kennedy; Martinelli; Guilherme Arana; Luciano Acosta; Weverton; Cristian Pavón; Alan Patrick; Sergio Rochet; Alexandro Bernabei; Johan Carbonero; Walter; Carlos Miguel; Marlon Freitas; Murilo; Felipe Anderson; Mauricio; Ramón Sosa; Agustín Giay; Alexander Barboza; Lucas Evangelista; Philippe Coutinho; Gabriel Brazão; Arthur Melo; Rony; Lucas Moura; Jonathan Calleri; Luciano; Marcos Antônio; Damián Bobadilla; Rafael; Léo Jardim; Lucas Piton; Andrés Gómez; Facundo Colidio; Robert Renan; Alan Lescano; Alejo Veliz; Artur; Bernard; Carlos Cuesta; Christian Oliva; Cuiabano; Guillermo Maripán; Gabriel Taliari; Gabriel Bontempo; Hércules; Khellven; Lucas Esquivel; Marlon; Matheus Cunha; Matheus Martins; Nahuel Ferraresi; Rodrigo Castillo; Samuel Xavier; Santiago Sosa; Thiago Mendes; Wendell; Willian Arão; Francis Amuzu; Kevin Serna; Keny Arroyo; Isidro Pitta; Emmanuel Martínez; Cristian Medina; Lucas Arcanjo; Gabriel Paulista; Lucas Veríssimo; Renê; Jajá; Giovanni Augusto; Erick; Igor Formiga; Agustín Canobbio; Lucas Barbosa; Andrew; Carlos Coronel; Cássio; Gabriel Pec`,
      regular: `Breno Lopes; Claudio Spinelli; Fagner; Fred; Juninho Capixaba; Gustavo Henrique; Rafael Tolói; Rodinei; Santos; Ronaldo; Everton; Marcinho; Nonato; Danielzinho; Eduardo; Reinier; Baralhas; Raniele; Evertton Araújo; Luan Peres; Nicolás Acevedo; Lucas Ramon; Igor Vinícius; Gilberto; Gonzalo Escobar; Gabriel Rojas; Gastón Benavídez; Agustín Sant'Anna; João Victor; Sabino; Nuno Moreira; Wallace Yan; Marllon; Julián Millán; Juan Pablo Freytes; Emanuel Brítez; José Luis Rodríguez; Otávio; Léo Vieira; Pedro Rangel; Domingos Duarte; Gabriel Grando; Guido Herrera; Ryan Francisco; Tetê`,
    },
    eu: {
      craque: `Bukayo Saka; David Raya; Declan Rice; Gabriel; Martin Ødegaard; Jan Oblak; Julián Alvarez; Marcos Llorente; Cristian Romero; Lamine Yamal; Pedri; Raphinha; Rodri; Jules Koundé; Harry Kane; Michael Olise; Luis Díaz; Jamal Musiala; Joshua Kimmich; Dayot Upamecano; Cole Palmer; Moisés Caicedo; Emiliano Martínez; Nico Schlotterbeck; Gregor Kobel; Lautaro Martínez; Alessandro Bastoni; Nicolò Barella; Virgil van Dijk; Alisson; Florian Wirtz; Alexander Isak; Dominik Szoboszlai; Erling Haaland; Gianluigi Donnarumma; Rúben Dias; Marc Guéhi; Josko Gvardiol; Bruno Fernandes; Mike Maignan; Kevin De Bruyne; Scott McTominay; Achraf Hakimi; Désiré Doué; Fabián Ruiz; Ferran Torres; João Neves; Khvicha Kvaratskhelia; Marquinhos; Nuno Mendes; Ousmane Dembélé; Vitinha; Willian Pacho; Thibaut Courtois; Jude Bellingham; Kylian Mbappé; Vinicius Junior; Federico Valverde; Marc Cucurella; Diogo Costa; Arda Güler; Adrien Rabiot; Alejandro Grimaldo; Álex Baena; Antoine Semenyo; Christian Pulisic; Fermín López; João Pedro; Marcus Thuram; Morgan Rogers; Patrik Schick; Rayan Cherki; Serhou Guirassy; Vangelis Pavlidis; William Saliba`,
      bom: `Ben White; Bruno Guimarães; Eberechi Eze; Jurriën Timber; Kai Havertz; Martín Zubimendi; Mikel Merino; Noni Madueke; Piero Hincapié; Riccardo Calafiori; Viktor Gyökeres; Ademola Lookman; Alexander Sørloth; Dávid Hancko; Pablo Barrios; Alejandro Balde; Anthony Gordon; Dani Olmo; Frenkie de Jong; Joan García; João Cancelo; Edmond Tapsoba; Alphonso Davies; Jonathan Tah; Min-jae Kim; Konrad Laimer; Manuel Neuer; Serge Gnabry; João Palhinha; Felix Nmecha; Julian Ryerson; Levi Colwill; Maxence Lacroix; Pedro Neto; Reece James; Hakan Çalhanoğlu; Federico Dimarco; Manuel Akanji; Bremer; Kenan Yıldız; Randal Kolo Muani; Pierre Kalulu; Guglielmo Vicario; Alexis Mac Allister; Bradley Barcola; Cody Gakpo; Jeremie Frimpong; Ryan Gravenberch; Ronald Araújo; Elliot Anderson; Enzo Fernández; Iliman Ndiaye; Jérémy Doku; Matheus Nunes; Phil Foden; Bryan Mbeumo; Lisandro Martínez; Matheus Cunha; Luka Modrić; Gonçalo Ramos; Giovanni Di Lorenzo; Frank Anguissa; Stanislav Lobotka; Joelinton; Sven Botman; Lucas Hernández; Aurélien Tchouaméni; Antonio Rüdiger; Bernardo Silva; Dean Huijsen; Eduardo Camavinga; Ibrahima Konaté; Trent Alexander-Arnold; Álvaro Carreras; Sandro Tonali; Pedro Porro; Micky van de Ven; Mohammed Kudus; Omar Marmoush; Brahim Díaz; Jonathan David; Samu Aghehowa; Nick Woltemade; Denzel Dumfries; Morten Hjulmand; Matvey Safonov; Marcus Rashford; Youri Tielemans; Aleix García; Ezri Konsa; Alan Varela; Karim Adeyemi; Moussa Diaby; Marcos Senesi; Harvey Barnes; Ismael Saibari; Matteo Politano; Miguel Gutiérrez; Pepê; Alessandro Buongiorno; Anatoliy Trubin; Éder Militão; Giorgi Mamardashvili; Hugo Ekitiké; Lucas Chevalier; Matthijs de Ligt; Rodrygo; Wojciech Szczęsny`,
      reserva: `Andriy Lunin; Sven Ulreich; Neto; Pietro Terracciano; Martin Dúbravka; Kepa Arrizabalaga; Jonas Urbig; Josep Martínez; Juan Musso; Mark Flekken; Senne Lammens; Dominik Livakovic; Kamil Grabara; Lukas Hornicek; Ivan Provedel`,
      base: 'regular',
    },
    kings: {
      craque: `Kelvin Oliveira; Andreas Vaz; Davi Ilario; Lipão Pinheiro; Leleti Garcia; Luan 'Mestre'; Matheus 'Dedo'`,
      bom: `João Pedro; João Pelegrini; Jefferson 'Gegeu'; Christian Santos; Gabriel Medeiros; Daniel Shiraishi; Luiggi Longo;
        Williams 'Vassoura'; Henrique Wruck; Everton 'Chiclete' Araújo; Lucas 'L7'; Leonardo 'Belletti'; Álex Guti; Carlos 'Ferrão'; Chay Medeiros; Walid Jaadi; Aleix Martí; Dani Liñares; Gerard Nolla`,
      base: 'regular',
    },
    maiores: {
      craque: `Pelé; Diego Maradona; Lionel Messi; Cristiano Ronaldo; Ronaldo; Ronaldinho; Zinédine Zidane; Johan Cruyff;
        Franz Beckenbauer; Alfredo Di Stéfano; Ferenc Puskás; Garrincha; Eusébio; Michel Platini; Marco van Basten; Zico; Romário;
        Thierry Henry; Xavi; Andrés Iniesta; Paolo Maldini; Franco Baresi; Cafu; Roberto Carlos; Lev Yashin; Gianluigi Buffon;
        Iker Casillas; Bobby Moore; Gerd Müller; George Best; Bobby Charlton; Kaká; Rivaldo; Ruud Gullit; Lothar Matthäus;
        Karl-Heinz Rummenigge; Kylian Mbappé; Erling Haaland; Neymar; Luka Modrić; Philipp Lahm; Sergio Ramos; Manuel Neuer; Didi;
        Nilton Santos; Carlos Alberto Torres; Jairzinho; Rivellino; Sócrates; Falcão; Kenny Dalglish; Zlatan Ibrahimović;
        Andriy Shevchenko; Fabio Cannavaro; Alessandro Nesta; Andrea Pirlo; Roberto Baggio; Francesco Totti; Karim Benzema;
        Robert Lewandowski; Samuel Eto'o; Dennis Bergkamp; Peter Schmeichel; Gordon Banks`,
      bom: `Johan Neeskens; Ruud Krol; Cesc Fàbregas; Patrick Vieira; Robin van Persie; Antoine Griezmann; Carles Puyol; Daniel Alves;
        Gerard Piqué; Hristo Stoichkov; Michael Laudrup; Luis Suárez; Sergio Busquets; Ronald Koeman; Arjen Robben; Franck Ribéry;
        Bastian Schweinsteiger; Oliver Kahn; Sepp Maier; Paul Breitner; Juan Román Riquelme; Djalma Santos; Júnior;
        Leônidas da Silva; Zizinho; Domingos da Guia; Gérson; Tostão; Eden Hazard; Didier Drogba; Frank Lampard; John Terry;
        N'Golo Kanté; Petr Cech; Ashley Cole; Javier Zanetti; Gabriel Batistuta; Adriano; Lúcio; Wesley Sneijder; Elías Figueroa;
        Gaetano Scirea; Dino Zoff; Pavel Nedvěd; Alessandro Del Piero; Giorgio Chiellini; Lilian Thuram; Frank Rijkaard; George Weah;
        Marcel Desailly; Gianni Rivera; Raúl; Toni Kroos; Xabi Alonso; Luís Figo; Fernando Hierro; Marcelo; Gareth Bale; Pepe;
        Raphaël Varane; Thibaut Courtois; Casemiro; Claude Makélélé; Hugo Sánchez; Mario Kempes; Daniel Passarella; Roberto Ayala;
        Enzo Francescoli; Wayne Rooney; Steven Gerrard; Mohamed Salah; Virgil van Dijk; Kevin De Bruyne; Sergio Agüero; Yaya Touré;
        David Beckham; Paul Scholes; Rio Ferdinand; Nemanja Vidić; Edwin van der Sar; Eric Cantona; Ryan Giggs; Roy Keane; Rodri;
        Harry Kane; Jude Bellingham; Vinicius Junior; Alisson; Taffarel; Dida; Marcos; Rogério Ceni; Júlio César; Miroslav Klose;
        David Villa; Fernando Torres; Roberto Dinamite; Carlos Valderrama; Gheorghe Hagi; Jay-Jay Okocha; Maicon; Thiago Silva;
        Marquinhos; Juninho Pernambucano; Deco; Achraf Hakimi; Alan Shearer; Andreas Brehme; Bebeto; Careca; Carlos Tevez; Clarence Seedorf; David Silva; David Trezeguet; Davor Šuker;
    Dunga; Edgar Davids; Edinson Cavani; Fabien Barthez; Fernando Redondo; Gary Lineker; Gennaro Gattuso; Giacinto Facchetti; Gianluigi Donnarumma;
    Ian Rush; Jaap Stam; Jan Oblak; Javier Mascherano; Jordi Alba; Jürgen Klinsmann; Just Fontaine; Kevin Keegan; Laurent Blanc; Matthias Sammer;
    Mesut Özil; Michael Ballack; Paolo Rossi; Raí; Ricardo Carvalho; Rudi Völler; Ruud van Nistelrooy; Rúben Dias; Sadio Mané; Stanley Matthews;
    Ederson; Emiliano Martínez; Michael Owen; Andoni Zubizarreta; Gilmar; Bellini; Zito; Vavá; Juan Sebastián Verón; Rui Costa; Mats Hummels;
    Walter Samuel; Walter Zenga; Ubaldo Fillol; Hernán Crespo; Filippo Inzaghi; Christian Vieri; Zagallo; Trent Alexander-Arnold; Kalidou Koulibaly`,
      base: 'regular',
    },
  };

  const key = (name) => String(name ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/gi, 'o').replace(/ł/gi, 'l')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const lists = {};
  const index = {};
  const reserve = {};
  for (const [league, tiers] of Object.entries(SOURCE)) {
    lists[league] = { craque: split(tiers.craque), bom: split(tiers.bom), regular: split(tiers.regular ?? '') };
    reserve[league] = new Set(split(tiers.reserva ?? '').map(key));
    index[league] = new Map(Object.entries(lists[league]).flatMap(([tier, names]) => names.map((name) => [key(name), tier])));
  }

  function tierOf(name, mine = {}, league = null) {
    const full = key(name);
    if (!full) return null;
    if (mine[full]) return mine[full];
    if (index[league]) return index[league].get(full) ?? (reserve[league].has(full) ? null : SOURCE[league].base ?? null);
    const found = new Set(Object.values(index).map((names) => names.get(full)).filter(Boolean));
    return found.size === 1 ? [...found][0] : null;
  }

  function tierOfShort(name, mine = {}, league = null) {
    const full = key(name);
    const listed = index[league];
    if (!full || !listed || mine[full] || listed.has(full) || reserve[league].has(full)) return tierOf(name, mine, league);
    const tokens = full.split(' ');
    const found = new Set();
    for (const [other, tier] of listed) {
      const words = other.split(' ');
      if (tokens.every((t) => (t.length === 1 ? words.some((w) => w.startsWith(t)) : words.includes(t)))) found.add(tier);
    }
    return found.size === 1 ? [...found][0] : tierOf(name, mine, league);
  }

  const LEAGUES = [[/brasileir/i, 'br'], [/europeu/i, 'eu'], [/kings/i, 'kings'], [/maiores/i, 'maiores']];
  const leagueOf = (label) => LEAGUES.find(([pattern]) => pattern.test(label ?? ''))?.[1] ?? null;

  const STRENGTH = { craque: 90, bom: 84, regular: 80, fraco: 70 };
  const strength = (tier) => STRENGTH[tier] ?? 77;

  globalThis.PracadaRanking = { tierOf, tierOfShort, strength, key, lists, leagueOf };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaRanking;
})();
;
(function () {
  const split = (table) => Object.fromEntries(Object.entries(table).map(([name, slots]) => [name, slots.split(' ')]));

  const ELEVEN = split({
    '3-4-2-1': 'GOL ZAG ZAG ZAG LE MC MC LD MEI MEI ATA',
    '3-4-3': 'GOL ZAG ZAG ZAG LE MC MC LD PE ATA PD',
    '3-5-2': 'GOL ZAG ZAG ZAG LE MC VOL MC LD ATA ATA',
    '4-1-4-1': 'GOL LE ZAG ZAG LD VOL PE MC MC PD ATA',
    '4-2-3-1': 'GOL LE ZAG ZAG LD VOL VOL PE MEI PD ATA',
    '4-2-4 Tudo ou nada': 'GOL LE ZAG ZAG LD MC MC PE ATA ATA PD',
    '4-3-1-2': 'GOL LE ZAG ZAG LD MC VOL MC MEI ATA ATA',
    '4-3-3 Padrão': 'GOL LE ZAG ZAG LD MC VOL MC PE ATA PD',
    '4-4-2': 'GOL LE ZAG ZAG LD PE MC MC PD ATA ATA',
    '4-4-2 Losango': 'GOL LE ZAG ZAG LD VOL MC MC MEI ATA ATA',
    '5-3-2 Retranca': 'GOL LE ZAG ZAG ZAG LD MC VOL MC ATA ATA',
    '5-4-1 Retranca': 'GOL LE ZAG ZAG ZAG LD PE MC MC PD ATA',
  });

  const FIVE = split({
    '1-1-2': 'GOL ZAG MC ATA ATA',
    '1-2-1': 'GOL ZAG PE PD ATA',
    '1-3 Tudo ou nada': 'GOL ZAG PE ATA PD',
    '2-0-2': 'GOL ZAG ZAG ATA ATA',
    '2-1-1': 'GOL ZAG ZAG MC ATA',
    '3-1 Retranca': 'GOL LE ZAG LD ATA',
  });

  const SEVEN = Object.fromEntries(['1-2-3 Tudo ou nada', '2-2-2', '2-3-1', '3-1-2', '3-2-1', '4-1-1 Retranca'].map((name) => {
    const [def, mid, att] = name.split(' ')[0].split('-').map(Number);
    return [name, ['GOL', ...Array(def).fill('DEF'), ...Array(mid).fill('MEI'), ...Array(att).fill('ATA')]];
  }));

  const BY_SIZE = { 5: FIVE, 7: SEVEN, 11: ELEVEN };
  const REFUSED = ['4-3-3 Ofensivo', '4-3-3 Contenção', '4-3-3 Equilibrado'];

  const slotsOf = (formation, size, learned = {}) => learned[formation] ?? BY_SIZE[size]?.[formation] ?? null;

  globalThis.PracadaFormations = { slotsOf, REFUSED };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaFormations;
})();
;
(function () {
  const PASS_AFTER_BID = 1500;

  function createAuctioneer(page, marks = () => ({})) {
    const seen = new Map();
    const passed = new Map();
    const sent = new Set();
    const ceilings = new Map();
    const lastBid = new Map();

    function tick(auto, at, place = auto, pass = false) {
      const E = globalThis.PracadaEngine;
      const waiting = page.placement?.();
      if (waiting) return placeWon(waiting, place);
      const lot = page.auction();
      if (!lot) return null;
      if (lot.rating !== null) seen.set(lot.name, lot.rating);
      passed.set(lot.name, lot.positions ?? []);
      const tier = globalThis.PracadaRanking?.tierOf(lot.name, marks(), lot.league) ?? null;
      const readable = lot.money !== null && lot.price !== null && lot.max !== null;
      let advice;
      if (lot.leading === true) {
        advice = { max: ceilings.get(lot.name) ?? 0, reason: 'Você está na frente' };
      } else if (readable) {
        advice = E.bidCeiling({
          ...lot,
          tier,
          scarce: scarce(lot),
          rivals: (lot.rivals ?? []).map((r) => ({ money: r.money, empty: r.empty, wants: (r.needs ?? []).some((pos) => lot.positions.includes(pos)) })),
          seen: [...seen].filter(([name]) => name !== lot.name).map(([, rating]) => rating),
        });
        ceilings.set(lot.name, advice.max);
      } else {
        advice = { max: 0, reason: lot.emptySlots < 1 ? 'Time completo' : 'Não dá para dar lance agora' };
      }
      const key = `${lot.name}|${lot.price}`;
      let bid = false;
      if (lot.canBid && !sent.has(key) && E.shouldBid({ ...lot, auto, at, ceiling: advice.max })) {
        bid = page.bidOne();
        if (bid) {
          sent.add(key);
          lastBid.set(lot.name, Date.now());
        }
      }
      let passedNow = false;
      const mark = `passa|${lot.name}`;
      const justBid = Date.now() - (lastBid.get(lot.name) ?? 0) < PASS_AFTER_BID;
      if (readable && !bid && !justBid && !sent.has(mark) && E.shouldPass({ ...lot, pass, ceiling: advice.max })) {
        passedNow = Boolean(page.pass?.());
        if (passedNow) sent.add(mark);
      }
      return { lot, tier, ceiling: advice.max, reason: advice.reason, bid, passed: sent.has(mark) && lot.leading !== true };
    }

    function scarce(lot) {
      const fits = (positions) => positions.some((pos) => lot.positions.includes(pos));
      if (!lot.needs || !fits(lot.needs)) return false;
      const demand = 1 + (lot.rivals ?? []).filter((r) => fits(r.needs ?? [])).length;
      const matching = [...passed.values()].filter(fits).length;
      return globalThis.PracadaEngine.isScarce({ lotsSeen: passed.size, matching, lotsLeft: lot.lotsLeft, demand });
    }

    function placeWon(waiting, auto) {
      const index = globalThis.PracadaEngine.pickSlot(waiting);
      if (index === null) return null;
      const key = `vaga|${waiting.name}`;
      if (auto && !sent.has(key) && page.place(index)) sent.add(key);
      const { pos } = waiting.options.find((o) => o.index === index);
      return { lot: null, placement: { name: waiting.name, pos, placed: sent.has(key) } };
    }

    function reset() {
      seen.clear();
      passed.clear();
      sent.clear();
      ceilings.clear();
    }

    return { tick, reset };
  }

  globalThis.PracadaAuction = { createAuctioneer };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaAuction;
})();
;
(function () {
  const WINDOW = { from: 2, to: 8 };

  function createMarketer(page, guess = null) {
    const done = new Set();
    let excluded = new Set();
    let round = null;
    let busy = false;

    async function tick(auto) {
      const shown = page.market();
      if (!shown) return null;
      const table = globalThis.PracadaEngine.guessRatings(shown, guess);
      if (table.round !== round) {
        round = table.round;
        excluded = new Set();
      }
      const pick = globalThis.PracadaEngine.marketPick(table, excluded);
      let reason = pick ? '' : 'Nenhuma troca melhora o seu time';
      if (table.cards.some((c) => c.mine)) reason = 'Você lidera um jogador nesta rodada';
      else if (table.cards.every((c) => c.rating === null)) reason = 'Notas escondidas: escolha você';
      let bid = false;
      const inWindow = table.clock !== null && table.clock >= WINDOW.from && table.clock <= WINDOW.to;
      if (auto && pick && inWindow && !busy && !done.has(table.round)) {
        busy = true;
        try {
          bid = await page.marketBid(pick.out, pick.card, pick.amount);
          if (bid) done.add(table.round);
          else excluded.add(`${pick.out}|${pick.card}`);
        } finally {
          busy = false;
        }
      }
      return { table, pick, reason, bid };
    }

    function reset() {
      done.clear();
      excluded = new Set();
      round = null;
    }

    return { tick, reset };
  }

  globalThis.PracadaMarket = { createMarketer };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaMarket;
})();
;
(function () {
  function createTactician() {
    let lastSet = null;
    let heldScore = null;

    function reset() {
      lastSet = null;
      heldScore = null;
    }

    function step({ auto, current, match, base }) {
      if (!auto) {
        reset();
        return null;
      }
      if (!match) return null;
      const score = `${match.my}-${match.their}`;
      if (heldScore !== null) {
        if (score === heldScore) return null;
        reset();
      }
      if (lastSet !== null && current !== lastSet) {
        heldScore = score;
        return null;
      }
      const wanted = globalThis.PracadaEngine.livePosture({ ...match, base });
      lastSet = wanted;
      return wanted === current ? null : wanted;
    }

    return { step, reset, failed: () => { lastSet = null; } };
  }

  globalThis.PracadaTactic = { createTactician };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaTactic;
})();
;
(function () {
  const LINES = [['PE', 'ATA', 'PD'], ['MEI', 'MC', 'VOL'], ['LE', 'ZAG', 'DEF', 'LD'], ['GOL']];
  const MIDDLE = 1;

  function ceilingStatus({ ceiling, price, leading }) {
    if (leading === true) return { tone: 'lead', text: `Você está na frente${price === null ? '' : ` (R$ ${price})`}` };
    if (!ceiling) return { tone: 'idle', text: 'Não vale dar lance' };
    if (price === null) return { tone: 'idle', text: 'Aguardando o preço' };
    return price + 1 <= ceiling
      ? { tone: 'go', text: `Vale cobrir (está R$ ${price})` }
      : { tone: 'stop', text: `Passou do teto (está R$ ${price})` };
  }

  function lineupRows({ names, positions, shorts, previous }) {
    const wide = positions.filter((pos) => pos === 'ATA').length >= 2;
    const lines = wide ? [['ATA'], ['PE', 'MEI', 'MC', 'VOL', 'PD'], LINES[2], LINES[3]] : LINES;
    const rows = lines.map(() => []);
    names.forEach((name, i) => {
      const pos = positions[i];
      const found = lines.findIndex((line) => line.includes(pos));
      rows[found < 0 ? MIDDLE : found].push({
        index: i,
        label: shorts[name] || name,
        pos,
        moved: previous[name] !== undefined && previous[name] !== pos,
      });
    });
    rows.forEach((row, i) => row.sort((x, y) => lines[i].indexOf(x.pos) - lines[i].indexOf(y.pos)));
    return rows.filter((row) => row.length);
  }

  globalThis.PracadaView = { ceilingStatus, lineupRows };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaView;
})();
;
(function () {
  const E = () => globalThis.PracadaEngine;
  const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
  const FIT = { full: 1, near: 0.9, far: 0.5 };

  async function preview(page, { refused = new Set(), estimate = null, layouts = {}, lean = 0 } = {}) {
    const screen = page.screen();
    const known = await page.squadPositions();
    if (page.screen() !== screen) throw new Error('tela mudou');

    const slots = page.readSlots();
    if (!slots.length || slots.some((s) => !s.name) || !page.currentFormation()) throw new Error('o time ainda não carregou');
    const rated = slots.every((s) => s.rating !== null);
    const guess = !rated && estimate ? estimate : null;
    const original = { formation: page.currentFormation(), style: page.currentStyle(), posture: page.currentPosture() };
    const previous = Object.fromEntries(slots.map((s) => [s.name, s.pos]));
    const shorts = Object.fromEntries(slots.map((s) => [s.name, s.short]));
    const players = slots.map((s) => ({
      name: s.name,
      positions: known.get(s.name) ?? (s.fit === 'full' ? [s.pos] : []),
      current: s.pos,
      base: guess ? guess(s.name) : s.rating === null ? 100 : Math.round(s.rating / FIT[s.fit]),
    }));
    const seen = Object.fromEntries(slots.map((s, i) => [`${players[i].positions.join('/')}|${s.pos}`, s.fit]));
    const here = { ...layouts, [original.formation]: slots.map((s) => s.pos) };

    const order = [original.formation, ...page.formations().filter((f) => f !== original.formation)];
    const results = [];
    for (const formation of order) {
      if (refused.has(formation)) continue;
      const positions = globalThis.PracadaFormations.slotsOf(formation, slots.length, here);
      if (!positions) continue;
      const best = E().bestAssignment(players, positions, seen);
      if (best) results.push({ formation, positions, names: best.names, score: best.score });
    }
    if (!results.length) throw new Error('não conheço as vagas dessa formação');

    const squads = guess ? (page.rivalSquads?.() ?? []).filter((squad) => squad.length) : [];
    const guessedRival = squads.length ? Math.max(...squads.map((squad) => mean(squad.map(guess)))) : null;
    const rival = guess ? guessedRival : page.rivalRating();
    const scored = rated || Boolean(guess);
    const preferred = E().preferredFormation({
      size: slots.length, mine: scored ? Math.max(...results.map((r) => r.score)) : null, rival,
    });
    const natural = new Map(players.map((p) => [p.name, p.positions]));
    const weighed = results.map((r) => {
      const odd = r.names.filter((name, i) => !natural.get(name).includes(r.positions[i])).length;
      return { ...r, odd, score: r.score - 0.4 * odd };
    });
    const size = slots.length;
    if (lean && (size === 5 || size === 7)) return null;
    const options = lean && size === 11 ? weighed.filter((r) => r.formation === original.formation || r.formation.startsWith('5-')) : weighed;
    const chosen = lean
      ? E().pickLean(options, original.formation, lean)
      : E().pickBest(weighed.map((r) => ({ ...r, score: r.score - E().formationCost(r.formation, size) })), preferred);
    if (!chosen) return null;
    const best = results.find((r) => r.formation === chosen.formation);
    const view = guess ? E().estimateSlots(slots, guess) : slots;

    let reason;
    if (guess) {
      reason = rival === null
        ? 'Notas escondidas: posições escolhidas pela força estimada'
        : `Força estimada pelo ranking: você ${best.score.toFixed(1)} × rival ${rival.toFixed(1)}`;
    } else if (!rated) reason = 'Notas escondidas: ajustei só as posições; estilo e postura ficam como você escolheu';
    else if (rival === null) reason = 'Sem nota do rival para comparar';
    else reason = `Você ${best.score.toFixed(1)} × rival ${rival.toFixed(1)}`;

    return {
      formation: best.formation,
      names: best.names,
      positions: best.positions,
      previous,
      shorts,
      score: best.score,
      before: E().lineupScore(view),
      style: original.style,
      styleFit: null,
      posture: scored && rival !== null ? E().pickPosture(best.score, rival) : original.posture,
      rival,
      rated,
      estimated: Boolean(guess),
      reason,
    };
  }

  const oddIssues = (slots) => slots.filter((s) => s.name && (s.fit === 'near' || s.fit === 'far')).map((s) => {
    const name = s.short || s.name;
    const text = s.pos === 'GOL'
      ? `Sem goleiro: ${name} está no gol. O jogo não deixa tirar; troque no minileilão.`
      : s.fit === 'far' ? `${name} fora de posição em ${s.pos}` : `${name} improvisado em ${s.pos}`;
    return { text, bad: s.fit === 'far' };
  });

  async function check(page, context = {}) {
    const plan = await preview(page, context);
    const slots = page.readSlots();
    const issues = oddIssues(slots);
    const worth = (score, formation) => score - E().formationCost(formation, slots.length);
    if (worth(plan.score, plan.formation) - worth(plan.before, page.currentFormation()) >= 0.5) {
      issues.push({ text: `Existe escalação melhor: ${plan.formation}`, bad: false });
    }
    return { ok: !issues.length, issues, plan };
  }

  async function line(page, plan) {
    await page.setFormation(plan.formation);
    const queue = new Map();
    plan.positions.forEach((pos, i) => queue.set(pos, [...(queue.get(pos) ?? []), plan.names[i]]));
    return page.arrange(page.readSlots().map((slot) => queue.get(slot.pos)?.shift() ?? ''));
  }

  async function reshape(page, plan) {
    page.guard(page.screen());
    try {
      return await line(page, plan);
    } finally {
      page.guard(null);
    }
  }

  async function apply(page, plan) {
    page.guard(page.screen());
    try {
      const arranged = await line(page, plan);
      await page.setPosture(plan.posture);
      let { style, styleFit } = plan;
      const fits = {};
      if (plan.rated) {
        for (const option of page.styles().filter((s) => s !== 'balanced')) fits[option] = await page.styleFit(option);
        if (Object.values(fits).some((fit) => fit !== null)) {
          style = E().pickStyle(fits);
          styleFit = fits[style] ?? null;
        }
      }
      await page.setStyle(style);
      return { arranged, style, styleFit, fits };
    } finally {
      page.guard(null);
    }
  }

  function createLock() {
    let busy = false;
    return {
      get busy() { return busy; },
      async run(task) {
        if (busy) return;
        busy = true;
        try {
          await task();
        } finally {
          busy = false;
        }
      },
    };
  }

  const forgetPlan = (previous, screen) => ['partida', 'leilao'].includes(previous) && screen !== previous;

  const api = { preview, apply, reshape, createLock, forgetPlan, check, oddIssues };
  if (typeof module !== 'undefined') module.exports = api;
  globalThis.PracadaPanel = api;
})();
;
(function () {
  const ENTRIES = [
    ['Leilão', 'Auction', 'Subasta'], ['Minileilão', 'Mini auction', 'Minisubasta'], ['Trocas', 'Trades', 'Cambios'],
    ['Escalação', 'Lineup', 'Alineación'], ['Pré-jogo', 'Pre-match', 'Previa'], ['Ao vivo', 'Live', 'En vivo'],
    ['Recolher', 'Collapse', 'Plegar'], ['Dar esse lance', 'Place this bid', 'Hacer esta puja'],
    ['Meu time', 'My team', 'Mi equipo'], ['Sugestão', 'Suggestion', 'Sugerencia'],
    ['Analisar', 'Analyze', 'Analizar'], ['Aplicar', 'Apply', 'Aplicar'], ['Aplicar postura', 'Apply mentality', 'Aplicar postura'],
    ['Leilão automático', 'Auto auction', 'Subasta automática'], ['Mercado automático', 'Auto market', 'Mercado automático'],
    ['Tática automática', 'Auto tactics', 'Táctica automática'],
    ['Analisar mexe no time e cancela o seu "Pronto".', 'Analyzing moves your team and cancels your "Ready".', 'Analizar mueve tu equipo y cancela tu "Listo".'],
    ['Estilo de jogo', 'Play style', 'Estilo de juego'], ['Enviar', 'Send', 'Enviar'],
    ['Em destaque: muda de posição', 'Highlighted: changes position', 'Resaltado: cambia de posición'],
    ['Toque em dois jogadores para trocar', 'Tap two players to swap', 'Toca dos jugadores para cambiarlos'],
    ['Atacar', 'Attack', 'Atacar'], ['Equilibrado', 'Balanced', 'Equilibrado'], ['Defender', 'Defend', 'Defender'],
    ['Pressão total', 'All-out press', 'Presión total'],
    ['Jogo equilibrado', 'Balanced play', 'Juego equilibrado'], ['Toque de bola', 'Possession', 'Toque'],
    ['Contra-ataque', 'Counter-attack', 'Contraataque'], ['Bola longa', 'Long ball', 'Balón largo'],
    ['Jogo pelas pontas', 'Wing play', 'Juego por las bandas'], ['Chute de fora', 'Long shots', 'Tiros lejanos'],
    ['LEILÃO', 'AUCTION', 'SUBASTA'], ['MERCADO', 'MARKET', 'MERCADO'], ['TÁTICA', 'TACTICS', 'TÁCTICA'],
    ['tela mudou', 'the screen changed', 'la pantalla cambió'],
    ['a formação não mudou', 'the formation did not change', 'la formación no cambió'],
    ['o estilo não mudou', 'the style did not change', 'el estilo no cambió'],
    ['a postura não mudou', 'the mentality did not change', 'la postura no cambió'],
    ['Esperando o próximo jogador…', 'Waiting for the next player…', 'Esperando al próximo jugador…'],
    ['Sem vaga para a posição', 'No open spot for this position', 'Sin hueco para esa posición'],
    ['O jogo não permite lance agora', 'The game does not allow bids now', 'El juego no permite pujar ahora'],
    ['Marcado como fraco', 'Marked as weak', 'Marcado como flojo'],
    ['Craque na lista', 'Star on the list', 'Crack en la lista'],
    ['Bom jogador na lista', 'Good player on the list', 'Buen jugador en la lista'],
    ['Fora da lista, no fim do leilão', 'Not on the list, auction ending', 'Fuera de la lista, fin de la subasta'],
    ['Fora da lista', 'Not on the list', 'Fuera de la lista'],
    ['Fora da lista: guardando dinheiro', 'Not on the list: saving money', 'Fuera de la lista: guardando dinero'],
    ['Nota de craque', 'Star rating', 'Nota de crack'],
    ['Nota boa', 'Good rating', 'Buena nota'],
    ['Nota média', 'Average rating', 'Nota media'],
    ['Nota baixa, no fim do leilão', 'Low rating, auction ending', 'Nota baja, fin de la subasta'],
    ['Nota baixa', 'Low rating', 'Nota baja'],
    ['Abaixo da média: guardando dinheiro', 'Below average: saving money', 'Bajo la media: guardando dinero'],
    ['Craque', 'Star', 'Crack'],
    ['Bom', 'Good', 'Bueno'],
    ['Fraco', 'Weak', 'Flojo'],
    ['Marque este jogador', 'Tag this player', 'Marca este jugador'],
    ['Notas escondidas: posições escolhidas pela força estimada', 'Hidden ratings: positions chosen by estimated strength', 'Notas ocultas: posiciones elegidas por fuerza estimada'],
    ['Craque, com nota escondida', 'Star player, hidden rating', 'Crack, con nota oculta'],
    ['Você está na frente', 'You are winning the bid', 'Vas ganando la puja'],
    ['Time completo', 'Team is full', 'Equipo completo'],
    ['Não dá para dar lance agora', 'Cannot bid right now', 'No se puede pujar ahora'],
    ['Não vale dar lance', 'Not worth bidding', 'No vale la pena pujar'],
    ['Aguardando o preço', 'Waiting for the price', 'Esperando el precio'],
    ['Nenhuma troca melhora o seu time', 'No swap improves your team', 'Ningún cambio mejora tu equipo'],
    ['Nenhuma troca melhora o seu time agora.', 'No trade improves your team right now.', 'Ningún cambio mejora tu equipo ahora.'],
    ['Você lidera um jogador nesta rodada', 'You lead on a player this round', 'Vas ganando un jugador en esta ronda'],
    ['Notas escondidas: escolha você', 'Hidden ratings: you choose', 'Notas ocultas: elige tú'],
    ['Trocas: você decide, eu mostro as melhores.', 'Trades: you decide, I show the best ones.', 'Cambios: tú decides, yo muestro los mejores.'],
    ['Não consegui enviar a proposta.', 'Could not send the offer.', 'No pude enviar la propuesta.'],
    ['O jogo não aceitou esse lance.', 'The game did not accept that bid.', 'El juego no aceptó esa puja.'],
    ['Sem notas para comparar', 'No ratings to compare', 'Sin notas para comparar'],
    ['Não muda a nota do time', 'Team rating stays the same', 'La nota del equipo no cambia'],
    ['Notas escondidas: ajustei só as posições; estilo e postura ficam como você escolheu',
      'Hidden ratings: only positions adjusted; style and mentality stay as you chose',
      'Notas ocultas: solo ajusté las posiciones; estilo y postura quedan como elegiste'],
    ['Sem nota do rival para comparar', 'No rival rating to compare', 'Sin nota del rival para comparar'],
    ['Não deu tempo de testar todas as opções.', 'No time to test every option.', 'No dio tiempo a probar todas las opciones.'],
    ['Atenção: não consegui devolver o time como estava.', 'Warning: could not restore your team.', 'Atención: no pude dejar el equipo como estaba.'],
    ['Clique em Analisar ou mude o time aqui.', 'Click Analyze or change your team here.', 'Haz clic en Analizar o cambia tu equipo aquí.'],
    ['Calculando a prévia…', 'Building the preview…', 'Calculando la vista previa…'],
    ['Dar lance quando faltar', 'Bid when the clock shows', 'Pujar cuando falten'],
    ['Com 1 s o lance pode chegar tarde.', 'At 1 s the bid may arrive late.', 'Con 1 s la puja puede llegar tarde.'],
    ['Prévia: o jogo só muda quando você clicar em Aplicar.', 'Preview: the game only changes when you click Apply.', 'Vista previa: el juego solo cambia al pulsar Aplicar.'],
    ['O estilo é testado quando você aplicar.', 'The style is tested when you apply.', 'El estilo se prueba al aplicar.'],
    ['Analisar é só uma prévia. Aplicar mexe no time e cancela o seu "Pronto".', 'Analyze is only a preview. Apply moves your team and cancels your "Ready".', 'Analizar es solo una vista previa. Aplicar mueve tu equipo y cancela tu "Listo".'],
    ['não conheço as vagas dessa formação', 'unknown formation layout', 'no conozco los puestos de esa formación'],
    ['Aplicando…', 'Applying…', 'Aplicando…'],
    ['Aplicado. Confira e confirme o Pronto.', 'Applied. Check it and confirm Ready.', 'Aplicado. Revisa y confirma Listo.'],
    ['Apliquei, mas não consegui posicionar todos.', 'Applied, but some players could not be placed.', 'Apliqué, pero no pude colocar a todos.'],
    ['Mudando a formação…', 'Changing formation…', 'Cambiando la formación…'],
    ['Mudando a postura…', 'Changing mentality…', 'Cambiando la postura…'],
    ['Mudando o estilo…', 'Changing style…', 'Cambiando el estilo…'],
    ['Trocando…', 'Swapping…', 'Cambiando…'],
    ['O jogo não aceitou essa troca.', 'The game did not accept that swap.', 'El juego no aceptó ese cambio.'],
    ['Aplicando postura…', 'Applying mentality…', 'Aplicando postura…'],
    ['Dando o lance…', 'Placing the bid…', 'Pujando…'],
    ['Sem partida sua em andamento.', 'You have no match in progress.', 'No tienes partido en juego.'],
    ['{r}; no limite por jogador', '{r}; at the per-player limit', '{r}; en el límite por jugador'],
    ['{r}; posição acabando', '{r}; position running out', '{r}; quedan pocos en la posición'],
    ['{r}; você tem mais dinheiro que os rivais', '{r}; you have more money than rivals', '{r}; tienes más dinero que los rivales'],
    ['Força estimada pelo ranking: você {n} × rival {m}', 'Estimated strength: you {n} × rival {m}', 'Fuerza estimada: tú {n} × rival {m}'],
    ['{form} · força estimada {n}', '{form} · estimated strength {n}', '{form} · fuerza estimada {n}'],
    ['{r}; restam poucas chances', '{r}; few chances left', '{r}; quedan pocas oportunidades'],
    ['Melhor que {n}% dos que já passaram', 'Better than {n}% of those seen', 'Mejor que el {n}% de los vistos'],
    ['Você está na frente (R$ {n})', 'You are winning (R$ {n})', 'Vas ganando (R$ {n})'],
    ['Vale cobrir (está R$ {n})', 'Worth bidding (now R$ {n})', 'Vale la pena pujar (va R$ {n})'],
    ['Passou do teto (está R$ {n})', 'Over your limit (now R$ {n})', 'Pasó tu tope (va R$ {n})'],
    ['{name} colocado em {pos}.', '{name} placed at {pos}.', '{name} colocado en {pos}.'],
    ['Coloque {name} em {pos}.', 'Place {name} at {pos}.', 'Pon a {name} en {pos}.'],
    ['Parei o leilão automático: {e}.', 'Auto auction stopped: {e}.', 'Subasta automática detenida: {e}.'],
    ['Parei o mercado automático: {e}.', 'Auto market stopped: {e}.', 'Mercado automático detenido: {e}.'],
    ['Parei: {e}. Confira o seu time.', 'Stopped: {e}. Check your team.', 'Me detuve: {e}. Revisa tu equipo.'],
    ['Rodada {n} de {m} · {s}s', 'Round {n} of {m} · {s}s', 'Ronda {n} de {m} · {s}s'],
    ['Rodada {n} de {m}', 'Round {n} of {m}', 'Ronda {n} de {m}'],
    ['Entra {name} (+{n})', 'In: {name} (+{n})', 'Entra {name} (+{n})'],
    ['Sai {name} ({pos})', 'Out: {name} ({pos})', 'Sale {name} ({pos})'],
    ['Vale aceitar: seu time ganha {n}', 'Worth accepting: your team gains {n}', 'Vale aceptar: tu equipo gana {n}'],
    ['Melhor recusar: seu time perde {n}', 'Better refuse: your team loses {n}', 'Mejor rechazar: tu equipo pierde {n}'],
    ['{name}: você recebe {a} e dá {b}', '{name}: you get {a} and give {b}', '{name}: recibes {a} y das {b}'],
    ['{name}: pegar {want}', '{name}: get {want}', '{name}: pedir {want}'],
    ['dando {give} + R$ {n} · +{g}', 'giving {give} + R$ {n} · +{g}', 'dando {give} + R$ {n} · +{g}'],
    ['Enviando para {name}…', 'Sending to {name}…', 'Enviando a {name}…'],
    ['Proposta enviada para {name}.', 'Offer sent to {name}.', 'Propuesta enviada a {name}.'],
    ['O jogo recusou {form}. Analise de novo.', 'The game refused {form}. Analyze again.', 'El juego rechazó {form}. Analiza de nuevo.'],
    ['O jogo recusou {form}.', 'The game refused {form}.', 'El juego rechazó {form}.'],
    ['{n}s', '{n}s', '{n}s'],
    ['Tática automática: {p}…', 'Auto tactics: {p}…', 'Táctica automática: {p}…'],
    ['● AUTOMÁTICO LIGADO: {list}', '● AUTO ON: {list}', '● AUTOMÁTICO ACTIVADO: {list}'],
    ['Mata-mata: perder elimina.', 'Knockout: lose and you are out.', 'Eliminatoria: si pierdes, quedas fuera.'],
    ['Precisa vencer: você está atrás e restam poucos jogos.', 'Must win: you are behind with few games left.', 'Hay que ganar: vas atrás y quedan pocos partidos.'],
    ['Empate já garante a sua posição.', 'A draw secures your position.', 'Un empate asegura tu posición.'],
    ['Posição garantida: este jogo você pode perder.', 'Position secured: you can afford to lose this one.', 'Posición asegurada: puedes perder este partido.'],
    ['Sem chance de alcançar: este jogo não muda nada.', 'Out of reach: this game changes nothing.', 'Sin opciones: este partido no cambia nada.'],
    ['Pontos corridos: some pontos. Perdendo por 2 no fim, protejo o saldo.', 'League: collect points. Two down late, I protect goal difference.', 'Liga: suma puntos. Perdiendo por 2 al final, protejo la diferencia de goles.'],
    ['Trocas automáticas', 'Auto trades', 'Cambios automáticos'],
    ['TROCAS', 'TRADES', 'CAMBIOS'],
    ['um rival também precisa dele', 'a rival needs this player too', 'un rival también lo necesita'],
    ['Você ainda precisa de goleiro', 'You still need a goalkeeper', 'Todavía necesitas portero'],
    ['só encaixa improvisado', 'only fits out of position', 'solo encaja improvisado'],
    ['Aplicar no jogo', 'Apply in game', 'Aplicar en el juego'],
    ['Ajustar tática agora', 'Adjust tactics now', 'Ajustar táctica ahora'],
    ['Aplicado no jogo.', 'Applied in game.', 'Aplicado en el juego.'],
    ['Prévia: o jogo ainda não mudou.', 'Preview: the game has not changed yet.', 'Vista previa: el juego aún no cambió.'],
    ['Sem goleiro: {name} está no gol. O jogo não deixa tirar; troque no minileilão.', 'No goalkeeper: {name} is in goal. The game will not let you move him; replace him in the mini auction.', 'Sin portero: {name} está en la portería. El juego no deja sacarlo; cámbialo en la minisubasta.'],
    ['{name} fora de posição em {pos}', '{name} out of position at {pos}', '{name} fuera de posición en {pos}'],
    ['{name} improvisado em {pos}', '{name} makeshift at {pos}', '{name} improvisado en {pos}'],
    ['{s}′ postura {p}', '{s}′ mentality {p}', '{s}′ postura {p}'],
    ['{s}′ estilo {p}', '{s}′ style {p}', '{s}′ estilo {p}'],
    ['{s}′ formação {p}', '{s}′ formation {p}', '{s}′ formación {p}'],
    ['Aplicar no jogo monta o time. Analisar só mostra a ideia.', 'Apply in game sets up the team. Analyze only shows the idea.', 'Aplicar en el juego arma el equipo. Analizar solo muestra la idea.'],
    ['Confira e confirme o Pronto.', 'Check it and confirm Ready.', 'Revisa y confirma Listo.'],
    ['o time ainda não carregou', 'the team has not loaded yet', 'el equipo aún no cargó'],
    ['Colocação automática', 'Auto placement', 'Colocación automática'],
    ['Formação automática', 'Auto formation', 'Formación automática'],
    ['COLOCAÇÃO', 'PLACEMENT', 'COLOCACIÓN'],
    ['FORMAÇÃO', 'FORMATION', 'FORMACIÓN'],
    ['formação {p}', 'formation {p}', 'formación {p}'],
    ['Time conferido', 'Team checked', 'Equipo revisado'],
    ['Ligar auto', 'Auto on', 'Activar auto'],
    ['Parar auto', 'Auto off', 'Parar auto'],
    ['Existe escalação melhor: {p}', 'A better lineup exists: {p}', 'Hay una alineación mejor: {p}'],
    ['Formação automática: {p}. Confira e confirme o Pronto.', 'Auto formation: {p}. Check it and confirm Ready.', 'Formación automática: {p}. Revisa y confirma Listo.'],
    ['Passar automático', 'Auto pass', 'Pasar automático'],
    ['PASSAR', 'PASS', 'PASAR'],
    ['Passei este jogador', 'Passed on this player', 'Pasé este jugador'],
    ['Nível automático: {t}', 'Auto level: {t}', 'Nivel automático: {t}'],
    ['Ajustar', 'Adjust', 'Ajustar'],
    ['Fechar', 'Close', 'Cerrar'],
    ['Regular', 'Average', 'Regular'],
    ['Reserva', 'Backup', 'Suplente'],
    ['Jogador regular', 'Average player', 'Jugador regular'],
    ['Jogador regular, no fim do leilão', 'Average player, auction ending', 'Jugador regular, fin de la subasta'],
    ['Pela minha classificação: a nota está escondida', 'From my own ranking: the rating is hidden', 'Según mi clasificación: la nota está oculta'],
    ['Histórico: {g} jogos · {v}V {e}E {d}D · gols {a}×{b}', 'History: {g} games · {v}W {e}D {d}L · goals {a}×{b}', 'Historial: {g} partidos · {v}G {e}E {d}P · goles {a}×{b}'],
    ['Não li a posição: sem lance', 'Could not read the position: no bid', 'No pude leer la posición: sin puja'],
    ['Esperando alguém da posição', 'Waiting for a natural fit', 'Esperando a alguien de la posición'],
    ['Guardando vaga para um craque', 'Saving a spot for a star', 'Guardando un puesto para un crack'],
    ['Jogador regular: o jogo preenche de graça', 'Average player: the game fills this spot for free', 'Jugador regular: el juego llena el puesto gratis'],
    ['Postura sugerida: {p}', 'Suggested mentality: {p}', 'Postura sugerida: {p}'],
    ['{n} × {m} aos {s}′', '{n} × {m} at {s}′', '{n} × {m} al {s}′'],
    ['Você {n} × rival {m}', 'You {n} × rival {m}', 'Tú {n} × rival {m}'],
    ['{form} · nota {n} (era {m})', '{form} · rating {n} (was {m})', '{form} · nota {n} (era {m})'],
    ['{form} · encaixe {n}%', '{form} · position fit {n}%', '{form} · encaje {n}%'],
    ['{style} ({n}/99) · postura {p}', '{style} ({n}/99) · mentality {p}', '{style} ({n}/99) · postura {p}'],
    ['{style} · postura {p}', '{style} · mentality {p}', '{style} · postura {p}'],
    ['{name} · {pos} · nota escondida', '{name} · {pos} · hidden rating', '{name} · {pos} · nota oculta'],
    ['{name} · {pos} · nota {n}', '{name} · {pos} · rating {n}', '{name} · {pos} · nota {n}'],
    ['{a} · {p} ({n}′)', '{a} · {p} ({n}′)', '{a} · {p} ({n}′)'],
    ['{a} + {b}', '{a} + {b}', '{a} + {b}'],
    ['{form} Tudo ou nada', '{form} All or nothing', '{form} Todo o nada'],
    ['{form} Retranca', '{form} Park the bus', '{form} Cerrojo'],
    ['{form} Padrão', '{form} Standard', '{form} Estándar'],
    ['{form} Ofensivo', '{form} Attacking', '{form} Ofensivo'],
    ['{form} Contenção', '{form} Holding', '{form} Contención'],
    ['{form} Equilibrado', '{form} Balanced', '{form} Equilibrado'],
    ['{form} Losango', '{form} Diamond', '{form} Rombo'],
  ];

  const LANGUAGES = ['pt', 'en', 'es'];
  const TYPES = { n: '[\\d.,]+', m: '[\\d.,]+', s: '[\\d.,]+', g: '\\d+', form: '\\d(?:-\\d)+' };
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const exact = new Map();
  const patterns = [];
  for (const entry of ENTRIES) {
    const parts = entry[0].split(/\{(\w+)\}/);
    if (parts.length === 1) {
      exact.set(entry[0], entry);
      continue;
    }
    const names = parts.filter((_, i) => i % 2);
    const source = parts.map((part, i) => (i % 2 ? `(${TYPES[part] ?? '.+?'})` : escape(part))).join('');
    patterns.push({ regex: new RegExp(`^${source}$`), names, entry });
  }
  const known = new Set(ENTRIES.map(([pt]) => pt));

  function line(text, column) {
    const fixed = exact.get(text);
    if (fixed) return fixed[column];
    for (const { regex, names, entry } of patterns) {
      const found = text.match(regex);
      if (!found) continue;
      const values = Object.fromEntries(names.map((name, i) => [name, line(found[i + 1], column)]));
      return entry[column].replace(/\{(\w+)\}/g, (_, name) => values[name]);
    }
    return text;
  }

  function translate(lang, text) {
    const column = LANGUAGES.indexOf(lang);
    if (column <= 0) return text;
    return String(text).split('\n').map((part) => line(part, column)).join('\n');
  }

  globalThis.PracadaI18n = { translate, has: (key) => known.has(key), languages: LANGUAGES };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaI18n;
})();
;
(function () {
  const KEY = 'fzada.history';
  const LIMIT = 200;
  const WEIGHT = 20;

  const bucket = (edge) => (typeof edge !== 'number' ? 'igual' : edge <= -4 ? 'bem-fraco' : edge <= -2 ? 'fraco' : edge >= 2 ? 'forte' : 'igual');

  const START = {
    'bem-fraco': { defende: 0.9, pressao: 0.82, equilibrado: 0.75 },
    fraco: { pressao: 1.13, equilibrado: 1.02, defende: 1 },
    igual: { pressao: 1.48, equilibrado: 1.38, defende: 1.3 },
    forte: { pressao: 2.05, equilibrado: 1.84, defende: 1.64 },
  };

  const points = ({ my, their }) => (my > their ? 3 : my === their ? 1 : their - my >= 3 ? -0.5 : 0);

  function bestStart(matches, edge) {
    const level = bucket(edge);
    const score = (start) => {
      const mine = matches.filter((m) => m.start === start && bucket(m.edge) === level);
      return (START[level][start] * WEIGHT + mine.reduce((sum, m) => sum + points(m), 0)) / (WEIGHT + mine.length);
    };
    return Object.keys(START[level]).reduce((best, start) => (score(start) > score(best) ? start : best));
  }

  const startKey = (posture) => ({ 'Pressão total': 'pressao', Equilibrado: 'equilibrado', Defender: 'defende' })[posture] ?? null;

  function summary(matches) {
    const count = (test) => matches.filter(test).length;
    return {
      games: matches.length,
      wins: count((m) => m.my > m.their),
      draws: count((m) => m.my === m.their),
      losses: count((m) => m.my < m.their),
      goals: matches.reduce((sum, m) => sum + m.my, 0),
      against: matches.reduce((sum, m) => sum + m.their, 0),
    };
  }

  function createHistory(storage) {
    let matches = [];
    try {
      const saved = JSON.parse(storage.getItem(KEY));
      if (Array.isArray(saved)) matches = saved;
    } catch {  }
    return {
      all: () => matches,
      add(match) {
        if (matches.some((m) => m.id === match.id)) return false;
        matches = [...matches, match].slice(-LIMIT);
        try { storage.setItem(KEY, JSON.stringify(matches)); } catch {  }
        return true;
      },
    };
  }

  globalThis.PracadaHistory = { createHistory, bestStart, summary, bucket, startKey };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaHistory;
})();
;
(function () {
  const AUCTION_GRACE = 5000;
  const LANG_KEY = 'fzada.lang';
  const MARKS_KEY = 'fzada.marks';
  const BID_KEY = 'fzada.bidat';
  const POS_KEY = 'fzada.pos';
  const PHONE = '(max-width: 640px), (pointer: coarse) and (max-height: 500px)';
  const QUICK = { leilao: 'auto', minileilao: 'auto-market' };
  const BID_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const TACTICAL = ['escalacao', 'campeonato', 'partida'];
  const POSTURES = ['Atacar', 'Equilibrado', 'Defender', 'Pressão total'];

  const K = (text, values = {}) => text.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
  const STAKES = {
    ko: K('Mata-mata: perder elimina.'),
    vencer: K('Precisa vencer: você está atrás e restam poucos jogos.'),
    empate: K('Empate já garante a sua posição.'),
    garantido: K('Posição garantida: este jogo você pode perder.'),
    'sem-chance': K('Sem chance de alcançar: este jogo não muda nada.'),
    normal: K('Pontos corridos: some pontos. Perdendo por 2 no fim, protejo o saldo.'),
  };

  const PHASES = {
    leilao: K('Leilão'), minileilao: K('Minileilão'), trocas: K('Trocas'),
    escalacao: K('Escalação'), campeonato: K('Pré-jogo'), partida: K('Ao vivo'),
  };
  const STATIC = {
    'bid-now': K('Dar esse lance'), 'tab-team': K('Meu time'), 'tab-tip': K('Sugestão'),
    analyze: K('Analisar'), apply: K('Aplicar no jogo'), live: K('Ajustar tática agora'), 'label-timing': K('Dar lance quando faltar'),
    'label-auction': K('Leilão automático'), 'label-market': K('Mercado automático'), 'label-tactic': K('Tática automática'), 'label-place': K('Colocação automática'), 'label-pass': K('Passar automático'), 'label-formation': K('Formação automática'), 'label-trade': K('Trocas automáticas'),
    hint: K('Analisar é só uma prévia. Aplicar mexe no time e cancela o seu "Pronto".'),
  };

  const STYLE = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .box { --ink: #0b0c09; --panel: #14160f; --raise: #1f2218; --line: #34382a; --bone: #f2eee1; --mute: #9b9e8c;
      --volt: #d6ff2e; --red: #ff4a2f; --amber: #ffb000; --turf: #11452a;
      position: fixed; left: 12px; bottom: 12px; z-index: 2147483647; width: 336px; max-width: calc(100vw - 24px);
      color: var(--bone); font: 13px/1.35 Bahnschrift, 'Roboto Condensed', 'Arial Narrow', sans-serif;
      filter: drop-shadow(0 18px 30px #000a); }
    .shell { background: var(--panel); border-top: 4px solid var(--volt);
      clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px)); }
    button, select { font: inherit; color: inherit; }
    button { border: 1px solid var(--line); border-radius: 2px; background: transparent; padding: 7px 8px; cursor: pointer;
      text-transform: uppercase; letter-spacing: .04em; font-weight: 700; }
    button:hover:not(:disabled) { border-color: var(--volt); }
    button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--volt); outline-offset: 2px; }
    button:disabled { opacity: .35; cursor: default; }
    button.main { background: var(--volt); border-color: var(--volt); color: var(--ink); }
    button.main:hover:not(:disabled) { background: var(--bone); border-color: var(--bone); }
    button.on { background: var(--volt); border-color: var(--volt); color: var(--ink); }
    p { margin: 0; white-space: pre-line; }

    header { display: flex; align-items: center; gap: 8px; padding: 10px 26px 8px 12px; background: var(--ink); }
    .logo { display: flex; align-items: center; gap: 4px; font-size: 22px; font-weight: 700; font-stretch: condensed; font-style: italic; line-height: 1; }
    .logo b { background: var(--volt); color: var(--ink); padding: 2px 8px 1px 6px; clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%); }
    .langs { display: flex; margin-left: auto; }
    .langs button { border: 0; padding: 3px 5px; font-size: 11px; color: var(--mute); }
    .langs button.on { background: transparent; color: var(--volt); box-shadow: inset 0 -2px 0 var(--volt); }
    .toggle { width: 24px; padding: 0; line-height: 22px; }
    .phase { display: flex; align-items: center; gap: 6px; padding: 5px 12px; background: var(--raise); border-bottom: 1px solid var(--line);
      text-transform: uppercase; letter-spacing: .18em; font-size: 11px; font-weight: 700; color: var(--mute); }
    .phase::before { content: ''; width: 7px; height: 7px; background: var(--volt); transform: rotate(45deg); }
    .box[data-screen="partida"] .phase::before { background: var(--red); animation: blink 1.2s steps(2) infinite; }
    @keyframes blink { to { opacity: .2; } }
    @media (prefers-reduced-motion: reduce) { .phase::before { animation: none !important; } }
    .banner { padding: 6px 12px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: .08em; color: #fff;
      background: repeating-linear-gradient(135deg, #c92d17 0 12px, #a82210 12px 24px); }
    .body { display: flex; flex-direction: column; gap: 9px; padding: 11px 12px; max-height: calc(100vh - 190px); overflow: auto; scrollbar-width: thin; }
    .result:empty { display: none; }
    .result { border-left: 3px solid var(--volt); padding-left: 8px; }
    .result::first-line { font-weight: 700; font-size: 15px; }

    .deal { display: grid; gap: 4px; text-align: center; }
    .price { display: block; padding: 4px 0 0; font-size: 62px; line-height: 1; font-weight: 700; font-stretch: condensed; font-variant-numeric: tabular-nums;
      background: var(--ink); border: 1px solid var(--line); border-bottom: 0; }
    .status { margin-top: -4px; padding: 7px; background: var(--raise); text-transform: uppercase; letter-spacing: .06em; font-weight: 700; }
    .why { color: var(--mute); font-size: 12px; }
    .deal[data-tone="go"] .price { color: var(--volt); } .deal[data-tone="go"] .status { background: var(--volt); color: var(--ink); }
    .deal[data-tone="stop"] .price { color: var(--red); } .deal[data-tone="stop"] .status { background: var(--red); color: var(--ink); }
    .deal[data-tone="lead"] .price { color: var(--amber); } .deal[data-tone="lead"] .status { background: var(--amber); color: var(--ink); }

    .trades { display: grid; gap: 6px; }
    .card { display: flex; align-items: center; gap: 8px; padding: 8px 10px; background: var(--raise); border-left: 3px solid var(--amber); }
    .card p { flex: 1; font-size: 12px; }

    .team { display: grid; gap: 9px; }
    .tabs { display: flex; border-bottom: 1px solid var(--line); }
    .tabs button { flex: 1; border: 0; border-bottom: 3px solid transparent; color: var(--mute); }
    .tabs button.on { background: transparent; color: var(--bone); border-bottom-color: var(--volt); }
    .chips { display: flex; flex-wrap: wrap; gap: 4px; }
    .chips button { padding: 3px 7px; font-size: 11px; text-transform: none; }
    .field { position: relative; display: grid; gap: 8px; padding: 12px 4px 8px; overflow: hidden; border: 2px solid #f2eee14d;
      background: repeating-linear-gradient(90deg, var(--turf) 0 40px, #0e3b24 40px 80px); }
    .field::before { content: ''; position: absolute; left: 0; right: 0; top: 46%; border-top: 2px solid #f2eee130; }
    .field::after { content: ''; position: absolute; left: 50%; top: 46%; width: 66px; height: 66px; margin: -33px; border: 2px solid #f2eee130; border-radius: 50%; }
    .box-top, .box-bottom { position: absolute; left: 28%; right: 28%; height: 30px; border: 2px solid #f2eee130; }
    .box-top { top: -2px; } .box-bottom { bottom: -2px; }
    .line { position: relative; z-index: 1; display: flex; justify-content: center; gap: 4px; }
    .player { flex: 0 1 70px; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 0; border: 0; text-transform: none; letter-spacing: 0; }
    .player:disabled { opacity: 1; }
    .shirt { width: 42px; height: 34px; display: grid; place-items: center; padding-top: 5px; font-size: 12px; font-weight: 700;
      background: var(--bone); color: var(--ink);
      clip-path: polygon(24% 0, 38% 0, 43% 9%, 57% 9%, 62% 0, 76% 0, 100% 22%, 88% 46%, 78% 39%, 78% 100%, 22% 100%, 22% 39%, 12% 46%, 0 22%); }
    .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 5px; font-size: 11px; font-weight: 700; background: #000000b8; }
    .player.near .shirt { background: var(--amber); } .player.far .shirt { background: var(--red); }
    .player.moved .shirt { background: var(--volt); } .player.moved .name { color: var(--volt); }
    .player.picked .shirt { background: var(--volt); transform: scale(1.2); } .player.picked .name { background: var(--volt); color: var(--ink); }
    .player:hover:not(:disabled) .shirt { transform: translateY(-2px); }
    .legend { position: relative; z-index: 1; text-align: center; font-size: 10px; letter-spacing: .04em; color: #f2eee1b0; }
    .postures { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; }
    .postures button { padding: 6px 2px; font-size: 11px; line-height: 1.15; }
    select { width: 100%; padding: 8px; border-radius: 2px; border: 1px solid var(--line); background: var(--ink); }

    .row { display: flex; gap: 6px; }
    .row > button { flex: 1; padding: 10px; font-size: 14px; }
    .switch { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: var(--ink); border: 1px solid var(--line);
      text-transform: uppercase; letter-spacing: .06em; font-weight: 700; font-size: 12px; cursor: pointer; }
    .switch input { appearance: none; position: relative; width: 40px; height: 20px; margin: 0; background: var(--line); border-radius: 2px; cursor: pointer; }
    .switch input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; background: var(--bone); transition: left .12s; }
    .switch input:checked { background: var(--volt); } .switch input:checked::after { left: 23px; background: var(--ink); }
    .marks { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
    .marks p { grid-column: 1 / -1; text-align: center; font-size: 11px; color: var(--mute); }
    .marks .adjust { grid-column: 1 / -1; padding: 3px; font-size: 10px; border: 0; color: var(--mute); }
    .marks button.listed { border-color: var(--volt); color: var(--volt); }
    .timing { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
    .timing p { grid-column: 1 / -1; text-align: center; font-size: 11px; color: var(--mute); }
    .timing .choices { display: contents; }
    .timing button { text-transform: none; letter-spacing: 0; }
    .hint { color: var(--mute); font-size: 11px; text-align: center; }
    .stakes { font-size: 12px; font-weight: 700; text-align: center; padding: 6px 8px; border: 1px solid currentColor; border-radius: 6px; }
    .stakes[hidden] { display: none; }
    footer { padding: 6px 14px 8px 26px; text-align: right; font-size: 11px; letter-spacing: .16em; color: var(--mute); border-top: 1px solid var(--line); }
    .drag { cursor: grab; user-select: none; touch-action: none; }
    .drag:active { cursor: grabbing; }
    .state { padding: 7px 10px; text-align: center; text-transform: uppercase; letter-spacing: .06em; font-weight: 700; font-size: 12px; background: var(--amber); color: var(--ink); }
    .state[data-tone="ok"] { background: var(--volt); }
    .warnings { display: grid; gap: 4px; }
    .warnings p { padding: 6px 8px; font-size: 12px; background: var(--raise); border-left: 3px solid var(--amber); }
    .warnings p.bad { border-left-color: var(--red); }
    .warnings p.ok { border-left-color: var(--volt); }
    .feed { display: grid; gap: 2px; padding: 7px 10px; background: var(--ink); border: 1px solid var(--line); font-size: 12px; color: var(--mute); }
    .row { position: sticky; bottom: -11px; z-index: 3; margin: 0 -2px; padding: 6px 2px; background: var(--panel); }
    .autos { display: flex; flex-wrap: wrap; gap: 6px; }
    .autos .switch { flex: 1 1 140px; gap: 6px; padding: 7px 8px; font-size: 11px; line-height: 1.2; }
    .autos .switch input { flex: none; }
    .mini { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; text-transform: none; letter-spacing: 0; }
    .box.phone { left: 6px; right: 6px; width: auto; max-width: none; font-size: 14px; }
    .box.phone .shell { clip-path: none; }
    .box.phone header { gap: 6px; padding: 6px 8px; }
    .box.phone button { min-height: 40px; }
    .box.phone .logo { font-size: 17px; }
    .box.phone .toggle { width: 44px; margin-left: auto; font-size: 20px; }
    .box.phone .body { max-height: 48vh; overscroll-behavior: contain; }
    .box.phone .drag { cursor: default; touch-action: auto; }
    .box.phone.closed .logo { font-size: 0; }
    .box.phone.closed .logo b { font-size: 17px; }
    .box.phone.closed .langs, .box.phone.closed .phase { display: none; }
    .box.phone footer { padding: 4px 12px; }
    [hidden] { display: none !important; }
  `;

  const HTML = `
    <div class="box" hidden>
      <div class="shell">
        <header class="drag">
          <span class="logo"><b>100</b>FZADA</span>
          <button class="mini" hidden></button>
          <button class="mini-auto" hidden></button>
          <span class="langs" role="group" aria-label="Idioma / Language"></span>
          <button class="toggle" title="Recolher" aria-label="Recolher">–</button>
        </header>
        <div class="phase"></div>
        <p class="banner" role="status" hidden></p>
        <div class="main-area">
          <div class="body">
            <p class="state" role="status" hidden></p>
            <p class="result" aria-live="polite"></p>
            <div class="deal" aria-live="polite" hidden><strong class="price"></strong><p class="status"></p><p class="why"></p></div>
            <div class="marks" hidden></div>
            <div class="timing" hidden><p class="label-timing"></p><div class="choices"></div><p class="warn"></p></div>
            <button class="main bid-now" hidden></button>
            <div class="trades" hidden></div>
            <div class="autos">
              <label class="switch sw-auction"><span class="label-auction"></span><input type="checkbox" class="auto"></label>
              <label class="switch sw-place"><span class="label-place"></span><input type="checkbox" class="auto-place"></label>
              <label class="switch sw-pass"><span class="label-pass"></span><input type="checkbox" class="auto-pass"></label>
              <label class="switch sw-market"><span class="label-market"></span><input type="checkbox" class="auto-market"></label>
              <label class="switch sw-trade"><span class="label-trade"></span><input type="checkbox" class="auto-trade"></label>
              <label class="switch sw-formation"><span class="label-formation"></span><input type="checkbox" class="auto-formation"></label>
              <label class="switch sw-tactic"><span class="label-tactic"></span><input type="checkbox" class="auto-tactic"></label>
            </div>
            <div class="team" hidden>
              <div class="tabs"><button class="tab-team"></button><button class="tab-tip"></button></div>
              <div class="chips"></div>
              <div class="field"></div>
              <div class="postures"></div>
              <select class="style"></select>
            </div>
            <p class="stakes" hidden></p>
            <div class="warnings" hidden></div>
            <div class="row">
              <button class="main analyze"></button>
              <button class="apply"></button>
              <button class="main live"></button>
            </div>
            <div class="feed" hidden></div>
            <p class="record hint" hidden></p>
            <p class="hint"></p>
          </div>
          <footer class="credit">by foltz</footer>
        </div>
      </div>
    </div>`;

  function mount(page) {
    const E = globalThis.PracadaEngine;
    const V = globalThis.PracadaView;
    const I = globalThis.PracadaI18n;
    const { preview, apply, reshape, createLock, forgetPlan, check, oddIssues } = globalThis.PracadaPanel;
    const F = globalThis.PracadaFormations;
    const host = document.createElement('div');
    host.id = 'fzada';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${STYLE}</style>${HTML}`;
    document.body.append(host);

    const el = (name) => root.querySelector(`.${name}`);
    const lock = createLock();
    const compact = Boolean(globalThis.matchMedia?.(PHONE).matches);
    const R = globalThis.PracadaRanking;
    let marks = {};
    try {
      marks = JSON.parse(localStorage.getItem(MARKS_KEY)) ?? {};
    } catch {  }
    const auctioneer = globalThis.PracadaAuction.createAuctioneer(page, () => marks);
    const marketer = globalThis.PracadaMarket.createMarketer(page, (name) => R.strength(R.tierOfShort(name, marks, page.league?.() ?? null)));
    const tactician = globalThis.PracadaTactic.createTactician();
    const H = globalThis.PracadaHistory;
    const history = H.createHistory({ getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) });
    let playingNow = null;
    let room = Date.now();
    let opened = false;
    const refused = new Set(F.REFUSED);
    const layouts = {};
    let bidAt = 4;
    try {
      bidAt = E.bidWindow(localStorage.getItem(BID_KEY));
    } catch {  }
    let plan = null;
    let suggested = null;
    let previous = 'outra';
    let kickoff = null;
    let styleFits = {};
    const shifted = new Set();
    let tradeSent = false;
    let applied = false;
    let editing = false;
    const formed = new Set();
    let checked = null;
    let tries = { key: null, count: 0 };
    let styledRoster = null;
    let gaveUp = null;
    let home = null;
    let defending = false;
    const feed = [];
    let auctionSeenAt = 0;
    let problem = '';
    let tab = 'team';
    let picked = null;
    let marketPickNow = null;
    let lang = 'pt';
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (I.languages.includes(saved)) lang = saved;
    } catch {  }

    const tr = (text) => I.translate(lang, text);
    const write = (name, text) => {
      const shown = tr(text);
      if (el(name).textContent !== shown) el(name).textContent = shown;
    };
    const say = (text) => write('result', text);
    const node = (tag, className, text) => {
      const made = document.createElement(tag);
      if (className) made.className = className;
      if (text !== undefined) made.textContent = text;
      return made;
    };
    const button = (className, text, onClick) => {
      const made = node('button', className, text);
      made.addEventListener('click', onClick);
      return made;
    };
    const drawn = new Map();
    const changed = (name, data) => {
      const key = JSON.stringify(data);
      if (drawn.get(name) === key) return false;
      drawn.set(name, key);
      return true;
    };

    function translateStatic() {
      for (const [name, text] of Object.entries(STATIC)) write(name, text);
      el('toggle').title = tr(K('Recolher'));
      el('toggle').setAttribute('aria-label', tr(K('Recolher')));
      el('style').setAttribute('aria-label', tr(K('Estilo de jogo')));
      for (const choice of el('langs').children) {
        choice.classList.toggle('on', choice.dataset.lang === lang);
        choice.setAttribute('aria-pressed', String(choice.dataset.lang === lang));
      }
    }

    function setLanguage(next) {
      lang = next;
      try { localStorage.setItem(LANG_KEY, next); } catch {  }
      drawn.clear();
      translateStatic();
      refresh();
    }

    const describe = (p) => [
      p.rated
        ? K('{form} · nota {n} (era {m})', { form: p.formation, n: p.score.toFixed(1), m: p.before.toFixed(1) })
        : p.estimated
          ? K('{form} · força estimada {n}', { form: p.formation, n: p.score.toFixed(1) })
          : K('{form} · encaixe {n}%', { form: p.formation, n: p.score.toFixed(0) }),
      p.styleFit === null
        ? K('{style} · postura {p}', { style: page.styleName(p.style), p: p.posture })
        : K('{style} ({n}/99) · postura {p}', { style: page.styleName(p.style), n: p.styleFit, p: p.posture }),
      p.reason,
      p.rated ? K('O estilo é testado quando você aplicar.') : '',
    ].filter(Boolean).join('\n');

    function note(text) {
      feed.unshift(text);
      feed.length = Math.min(feed.length, 4);
    }

    function drawExtras(screen) {
      const tactical = TACTICAL.includes(screen);
      const state = tactical && screen !== 'partida' && plan && !lock.busy;
      el('state').hidden = !state;
      el('state').dataset.tone = applied ? 'ok' : 'wait';
      write('state', state ? (applied ? K('Aplicado no jogo.') : K('Prévia: o jogo ainda não mudou.')) : '');
      el('feed').hidden = screen !== 'partida' || !feed.length;
      if (changed('feed', [feed, lang])) el('feed').replaceChildren(...feed.map((text) => node('p', '', tr(text))));
      if (!tactical || lock.busy) {
        if (!tactical) el('warnings').hidden = true;
        return;
      }
      const before = screen !== 'partida';
      const done = before && checked?.key === checkKey(screen) ? checked : null;
      const loud = before && !el('auto-formation').checked;
      const list = done?.ok
        ? [{ text: K('Time conferido'), look: 'ok' }]
        : (done?.issues ?? oddIssues(page.readSlots())).map((i) => ({ text: i.text, look: i.bad || loud ? 'bad' : '' }));
      el('warnings').hidden = !list.length;
      if (!changed('warnings', [list, lang])) return;
      el('warnings').replaceChildren(...list.map((i) => node('p', i.look, tr(i.text))));
    }

    function movable() {
      const box = el('box');
      if (compact || !box.style) return;
      const put = (x, y) => {
        const left = Math.min(Math.max(0, x), Math.max(0, window.innerWidth - box.offsetWidth));
        const top = Math.min(Math.max(0, y), Math.max(0, window.innerHeight - 60));
        Object.assign(box.style, { left: `${left}px`, top: `${top}px`, bottom: 'auto' });
        return { left, top };
      };
      try {
        const saved = JSON.parse(localStorage.getItem(POS_KEY));
        if (saved) put(saved.left, saved.top);
      } catch {  }
      el('drag').addEventListener('pointerdown', (down) => {
        if (down.target.closest('button')) return;
        const from = box.getBoundingClientRect();
        let last = null;
        const move = (e) => { last = put(from.left + e.clientX - down.clientX, from.top + e.clientY - down.clientY); };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          try { if (last) localStorage.setItem(POS_KEY, JSON.stringify(last)); } catch {  }
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
    }

    function remember() {
      const done = page.result?.();
      if (!done || !playingNow) return;
      const round = page.competition?.().label ?? '';
      history.add({
        id: `${room}|${round}|${done.rival}`, my: done.my, their: done.their, edge: playingNow.edge,
        start: playingNow.tactic ? playingNow.opened ?? null : null, formation: playingNow.formation, league: page.league?.() ?? null,
      });
      playingNow = null;
    }

    function drawHistory(show) {
      const all = history.all();
      el('record').hidden = !show || !all.length;
      if (el('record').hidden) return;
      const s = H.summary(all);
      write('record', K('Histórico: {g} jogos · {v}V {e}E {d}D · gols {a}×{b}', { g: s.games, v: s.wins, e: s.draws, d: s.losses, a: s.goals, b: s.against }));
    }

    function showBanner() {
      const on = [['auto', K('LEILÃO')], ['auto-place', K('COLOCAÇÃO')], ['auto-pass', K('PASSAR')], ['auto-market', K('MERCADO')], ['auto-formation', K('FORMAÇÃO')],
        ['auto-tactic', K('TÁTICA')], ['auto-trade', K('TROCAS')]]
        .filter(([name]) => el(name).checked).map(([, label]) => label);
      el('banner').hidden = !on.length;
      write('banner', on.length ? K('● AUTOMÁTICO LIGADO: {list}', { list: on.join(' + ') }) : '');
    }

    function showDeal(deal) {
      el('deal').hidden = !deal;
      if (!deal) return;
      el('deal').dataset.tone = deal.tone;
      write('price', deal.price);
      write('status', deal.status);
      write('why', deal.why);
    }

    function drawMarks(name, tier) {
      el('marks').hidden = !name;
      if (!name) return;
      const mine = marks[R.key(name)] ?? null;
      if (!changed('marks', [name, tier, mine, lang, editing])) return;
      const choices = [['craque', K('Craque')], ['bom', K('Bom')], ['fraco', K('Fraco')]];
      const level = { craque: K('Craque'), bom: K('Bom'), regular: K('Regular'), fraco: K('Fraco') }[tier] ?? K('Reserva');
      const adjust = button('adjust', tr(editing ? K('Fechar') : K('Ajustar')), () => { editing = !editing; drawn.delete('marks'); refresh(); });
      el('marks').replaceChildren(node('p', '', tr(K('Nível automático: {t}', { t: level }))), ...choices.map(([value, label]) => {
        const look = mine === value ? 'on' : tier === value ? 'listed' : '';
        const made = button(look, tr(label), () => {
          if (mine === value) delete marks[R.key(name)];
          else marks[R.key(name)] = value;
          try { localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); } catch {  }
          auctionTick();
        });
        made.setAttribute('aria-pressed', String(mine === value));
        made.hidden = !editing;
        return made;
      }), adjust);
    }

    function drawTiming(show) {
      el('timing').hidden = !show;
      if (!show || !changed('timing', [bidAt, lang])) return;
      el('choices').replaceChildren(...BID_CHOICES.map((seconds) => {
        const made = button(seconds === bidAt ? 'on' : '', tr(K('{n}s', { n: seconds })), () => {
          bidAt = seconds;
          try { localStorage.setItem(BID_KEY, String(seconds)); } catch {  }
          refresh();
        });
        made.setAttribute('aria-pressed', String(seconds === bidAt));
        return made;
      }));
      write('warn', bidAt === 1 ? K('Com 1 s o lance pode chegar tarde.') : '');
    }

    function auctionTick() {
      if (page.screen() !== 'leilao') return;
      auctionSeenAt = Date.now();
      try {
        if (el('auto').checked && !opened) {
          opened = true;
          const target = E.openingFormation(page.size?.());
          page.openFormation?.(target)?.catch?.(() => {});
        }
        const turn = auctioneer.tick(el('auto').checked, bidAt, el('auto-place').checked, el('auto-pass').checked);
        if (turn?.placement) {
          const { name, pos, placed } = turn.placement;
          showDeal(null);
          drawMarks(null);
          return say(placed ? K('{name} colocado em {pos}.', { name, pos }) : K('Coloque {name} em {pos}.', { name, pos }));
        }
        if (!turn) {
          showDeal(null);
          drawMarks(null);
          return say(K('Esperando o próximo jogador…'));
        }
        const { lot, ceiling, reason } = turn;
        const who = { name: lot.name, pos: lot.positions.join('/'), n: lot.rating };
        say(lot.rating === null ? K('{name} · {pos} · nota escondida', who) : K('{name} · {pos} · nota {n}', who));
        const { tone, text } = V.ceilingStatus({ ceiling, price: lot.price, leading: lot.leading });
        showDeal({ tone, status: turn.passed ? K('Passei este jogador') : text, why: reason, price: ceiling ? `R$ ${ceiling}` : '—' });
        drawMarks(lot.name, turn.tier);
      } catch (error) {
        el('auto').checked = false;
        el('auto-place').checked = false;
        el('auto-pass').checked = false;
        showBanner();
        showDeal(null);
        say(K('Parei o leilão automático: {e}.', { e: error.message }));
      }
    }

    async function marketTick() {
      if (page.screen() !== 'minileilao') return;
      try {
        const turn = await marketer.tick(el('auto-market').checked && !lock.busy);
        if (!turn || page.screen() !== 'minileilao') return;
        const { table, pick, reason } = turn;
        marketPickNow = pick;
        const round = { n: table.round, m: table.rounds, s: table.clock };
        say(table.clock === null ? K('Rodada {n} de {m}', round) : K('Rodada {n} de {m} · {s}s', round));
        showDeal(pick
          ? {
            tone: 'go', price: `R$ ${pick.amount}`,
            status: K('Entra {name} (+{n})', { name: pick.cardName, n: pick.gain }),
            why: K('Sai {name} ({pos})', { name: pick.outName, pos: pick.pos }) + (table.guessed ? `\n${K('Pela minha classificação: a nota está escondida')}` : ''),
          }
          : { tone: 'idle', price: '—', status: reason, why: '' });
        el('bid-now').hidden = !pick;
      } catch (error) {
        el('auto-market').checked = false;
        showBanner();
        say(K('Parei o mercado automático: {e}.', { e: error.message }));
      }
    }

    function drawTrades() {
      const shown = page.trades();
      if (!shown) return;
      const league = page.league?.() ?? null;
      const data = E.guessRatings(shown, (name) => R.strength(R.tierOfShort(name, marks, league)));
      const ideas = data.canSend ? E.tradeIdeas(data) : [];
      if (el('auto-trade').checked && !tradeSent && !lock.busy && ideas.length) {
        tradeSent = true;
        act(K('Enviando para {name}…', { name: ideas[0].coach }), async () => {
          for (const idea of ideas) {
            if (await page.sendOffer(idea)) {
              problem = K('Proposta enviada para {name}.', { name: idea.coach });
              return;
            }
          }
          problem = K('Não consegui enviar a proposta.');
        });
      }
      if (!changed('trades', [ideas, data.incoming, lock.busy, lang])) return;
      const offers = data.incoming.map((offer) => {
        const card = node('div', 'card');
        const verdict = E.judgeOffer({ receive: offer.receiveRating, lose: offer.giveRating });
        const head = K('{name}: você recebe {a} e dá {b}', { name: offer.from, a: offer.receive, b: offer.give });
        card.append(node('p', '', tr(`${head}\n${verdict}`)));
        return card;
      });
      const cards = ideas.map((idea) => {
        const card = node('div', 'card');
        const head = K('{name}: pegar {want}', { name: idea.coach, want: idea.want });
        const terms = K('dando {give} + R$ {n} · +{g}', { give: idea.give, n: idea.coins, g: idea.gain });
        card.append(node('p', '', tr(`${head}\n${terms}`)));
        const send = button('main', tr(K('Enviar')), () => act(K('Enviando para {name}…', { name: idea.coach }), async () => {
          const sent = await page.sendOffer(idea);
          problem = sent ? K('Proposta enviada para {name}.', { name: idea.coach }) : K('Não consegui enviar a proposta.');
        }));
        send.disabled = lock.busy;
        card.append(send);
        return card;
      });
      const empty = !offers.length && !cards.length
        ? [node('p', 'why', tr(K('Nenhuma troca melhora o seu time agora.')))] : [];
      el('trades').replaceChildren(...offers, ...cards, ...empty);
    }

    function drawTeam(screen) {
      const slots = page.readSlots();
      const current = page.currentFormation();
      if (!F.slotsOf(current, slots.length)) layouts[current] = slots.map((s) => s.pos);
      const showTip = tab === 'tip' && plan && screen !== 'partida';
      el('tab-team').classList.toggle('on', !showTip);
      el('tab-tip').classList.toggle('on', Boolean(showTip));
      el('tab-tip').disabled = !plan || screen === 'partida';
      const data = {
        showTip, plan: showTip ? plan : null, slots, picked, lang, busy: lock.busy,
        formations: page.formations().filter((f) => !refused.has(f)),
        formation: page.currentFormation(), posture: page.currentPosture(), style: page.currentStyle(),
      };
      if (!changed('team', data)) return;

      el('chips').hidden = el('postures').hidden = el('style').hidden = showTip;
      el('chips').replaceChildren(...data.formations.map((name) => {
        const chip = button(name === data.formation ? 'on' : '', tr(name), () => act(K('Mudando a formação…'), async () => {
          try {
            await page.setFormation(name);
          } catch (error) {
            if (!error.refused) throw error;
            refused.add(name);
            problem = K('O jogo recusou {form}.', { form: name });
          }
        }));
        chip.disabled = lock.busy;
        return chip;
      }));

      const rows = V.lineupRows(showTip ? plan : {
        names: slots.map((s) => s.name),
        positions: slots.map((s) => s.pos),
        shorts: Object.fromEntries(slots.map((s) => [s.name, s.short])),
        previous: {},
      });
      const lines = rows.map((row) => {
        const line = node('div', 'line');
        line.append(...row.map((player) => {
          const fit = showTip ? 'full' : slots[player.index].fit;
          const marks = ['player', fit, player.moved ? 'moved' : '', !showTip && picked === player.index ? 'picked' : ''];
          const made = button(marks.filter(Boolean).join(' '), undefined, () => choose(player.index));
          const rating = showTip ? null : slots[player.index].rating;
          made.append(node('span', 'shirt', rating === null ? player.pos : String(rating)), node('span', 'name', player.label));
          made.title = `${player.label} · ${player.pos}`;
          made.disabled = showTip || lock.busy;
          return made;
        }));
        return line;
      });
      const legend = showTip ? K('Em destaque: muda de posição') : K('Toque em dois jogadores para trocar');
      el('field').replaceChildren(node('i', 'box-top'), node('i', 'box-bottom'), ...lines, node('p', 'legend', tr(legend)));

      el('postures').replaceChildren(...POSTURES.map((name) => {
        const made = button(name === data.posture ? 'on' : '', tr(name), () => act(K('Mudando a postura…'), () => page.setPosture(name)));
        made.disabled = lock.busy;
        return made;
      }));
      el('style').replaceChildren(...page.styles().map((value) => {
        const option = node('option', '', tr(page.styleName(value)));
        option.value = value;
        return option;
      }));
      el('style').value = data.style;
      el('style').disabled = lock.busy;
    }

    function choose(index) {
      if (picked === null || picked === index) {
        picked = picked === index ? null : index;
        return refresh();
      }
      const first = picked;
      picked = null;
      act(K('Trocando…'), async () => {
        if (!(await page.swap(first, index))) problem = K('O jogo não aceitou essa troca.');
      });
    }

    const stakesNow = () => E.stakes(page.competition?.());
    const guessedEdge = () => {
      const rival = page.rivalSquads?.().find((squad) => squad.length);
      if (!rival) return null;
      const { estimate } = context();
      const mean = (names) => names.reduce((sum, name) => sum + estimate(name), 0) / names.length;
      return mean(page.readSlots().map((slot) => slot.name)) - mean(rival);
    };
    const liveMatch = () => {
      const match = page.live();
      if (!match) return match;
      const edge = match.edge ?? guessedEdge();
      playingNow ??= { edge, start: H.bestStart(history.all(), edge), tactic: el('auto-tactic').checked, formation: page.currentFormation?.() };
      if (!el('auto-tactic').checked) playingNow.tactic = false;
      return { ...match, edge, start: playingNow.start, stakes: stakesNow() };
    };

    function tacticTick() {
      if (lock.busy) return;
      const current = page.currentPosture();
      const match = liveMatch();
      const wanted = tactician.step({ auto: el('auto-tactic').checked, current, match, base: plan?.posture ?? kickoff });
      const opened = (posture) => {
        if (playingNow && match && el('auto-tactic').checked && match.minute < match.duration * 0.63) playingNow.opened ??= H.startKey(posture);
      };
      if (!wanted) {
        opened(current);
        if (el('auto-tactic').checked || el('auto-formation').checked) adjust();
        return;
      }
      const minute = page.live()?.minute;
      act(K('Tática automática: {p}…', { p: wanted }), async () => {
        try {
          await page.setPosture(wanted);
          opened(wanted);
          note(K('{s}′ postura {p}', { s: minute, p: wanted }));
        } catch (error) {
          tactician.failed();
          throw error;
        }
      });
    }

    function adjust(force = false) {
      if (lock.busy) return;
      const match = liveMatch();
      if (!match) return;
      const score = `${match.my}-${match.their}`;
      const style = E.counterStyle({
        fits: styleFits, current: page.currentStyle(), rivalAttacking: /Atacar|Press/i.test(match.rivalPosture ?? ''),
      });
      const styleKey = `estilo|${score}|${style}`;
      if (style && (force || (el('auto-tactic').checked && !shifted.has(styleKey))) && page.styles().includes(style)) {
        shifted.add(styleKey);
        return act(K('Mudando o estilo…'), async () => {
          await page.setStyle(style);
          note(K('{s}′ estilo {p}', { s: match.minute, p: page.styleName(style) }));
        });
      }
      if (!force && !el('auto-formation').checked) return;
      const lean = E.shiftFor(match);
      const back = !lean && defending && home;
      const key = `formacao|${score}|${lean}`;
      if ((!lean && !back) || (!force && shifted.has(key))) return;
      shifted.add(key);
      return act(K('Mudando a formação…'), async () => {
        const only = back ? new Set(page.formations().filter((f) => f !== home)) : refused;
        const next = await preview(page, { ...context(), refused: only, lean });
        if (next) await move(next, match.minute);
        defending = next ? !back : defending;
      });
    }

    async function move(next, minute) {
      try {
        await reshape(page, next);
        note(minute === null ? K('formação {p}', { p: next.formation }) : K('{s}′ formação {p}', { s: minute, p: next.formation }));
      } catch (error) {
        if (!error.refused) throw error;
        refused.add(next.formation);
      }
    }

    const checkKey = (screen) => [screen, page.competition?.().label ?? '', page.currentFormation(), ...page.readSlots().map((slot) => slot.name)].join('|');

    function checkTick(screen) {
      if (lock.busy) return;
      const slots = page.readSlots();
      if (!slots.length || slots.some((slot) => !slot.name)) return;
      const key = checkKey(screen);
      const roster = slots.map((slot) => slot.name).sort().join(',');
      const round = `${screen}|${page.competition?.().label ?? ''}|${roster}`;
      const arranging = el('auto-formation').checked && !formed.has(round);
      const attempt = key + '|' + arranging;
      if (attempt === gaveUp || (!arranging && checked?.key === key)) return;
      let waiting = false;
      lock.run(async () => {
        try {
          const result = await check(page, context());
          tries = { key: null, count: 0 };
          if (!arranging) {
            checked = { key, ...result };
            return;
          }
          page.guard(screen);
          if (result.ok) checked = { key, ...result };
          else {
            checked = null;
            say(K('Mudando a formação…'));
            await move(result.plan, null);
            if (refused.has(result.plan.formation)) return;
            problem = K('Formação automática: {p}. Confira e confirme o Pronto.', { p: page.currentFormation() });
          }
          formed.add(round);
          if (el('auto-tactic').checked && result.plan.rated && styledRoster !== roster) await pickBestStyle(screen, roster);
        } catch (error) {
          tries = { key: attempt, count: tries.key === attempt ? tries.count + 1 : 1 };
          waiting = /não carregou|tela mudou/.test(error.message) && tries.count < 20;
          if (waiting) return;
          gaveUp = attempt;
          checked = { key, ok: false, issues: oddIssues(page.readSlots()) };
          problem = K('Parei: {e}. Confira o seu time.', { e: error.message });
        } finally {
          page.guard(null);
        }
      }).then(() => {
        if (waiting) return;
        drawn.clear();
        refresh();
      });
    }

    async function pickBestStyle(screen, roster) {
      styledRoster = roster;
      const original = page.currentStyle();
      const fits = {};
      try {
        page.guard(screen);
        for (const option of page.styles().filter((s) => s !== 'balanced')) {
          const fit = await page.styleFit?.(option);
          if (fit) fits[option] = fit;
        }
        if (Object.keys(fits).length) styleFits = fits;
        await page.setStyle(Object.keys(fits).length ? E.pickStyle(fits) : original);
      } catch (error) {
        if (page.screen() === screen) await page.setStyle(original).catch(() => {});
      }
    }

    const context = () => {
      const league = page.league?.() ?? null;
      return { refused, layouts, estimate: (name) => R.strength(R.tierOfShort(name, marks, league)) };
    };

    function refresh() {
      render();
      dock();
    }

    function dock() {
      const closed = el('main-area').hidden;
      const quick = compact ? QUICK[page.screen()] : null;
      el('mini').hidden = !(compact && closed);
      el('mini-auto').hidden = !quick;
      if (!compact) return;
      const check = el('warnings').hidden ? null : el('warnings').children[0]?.textContent;
      const line = el('deal').hidden
        ? check || el('result').textContent.split('\n')[0] || el('phase').textContent
        : `${el('price').textContent}  ${el('status').textContent}`;
      if (el('mini').textContent !== line) el('mini').textContent = line;
      if (quick) write('mini-auto', el(quick).checked ? K('Parar auto') : K('Ligar auto'));
      el('box').classList.toggle('closed', closed);
      const box = el('box');
      if (box.style) box.style.bottom = `${(page.dockHeight?.() ?? 0) + 6}px`;
    }

    function setOpen(open) {
      el('main-area').hidden = !open;
      el('toggle').textContent = open ? '–' : '+';
      refresh();
    }

    function render() {
      const screen = page.screen();
      const auction = screen === 'leilao';
      const market = screen === 'minileilao';
      const trading = screen === 'trocas';
      const playing = screen === 'partida';
      const tactical = TACTICAL.includes(screen);

      if (!auction && (screen !== 'outra' || Date.now() - auctionSeenAt > AUCTION_GRACE)) {
        el('auto').checked = false;
        el('auto-place').checked = false;
        el('auto-pass').checked = false;
        if (screen === 'outra') auctioneer.reset();
      }
      if (auction && previous !== 'leilao') {
        el('auto-tactic').checked = false;
        el('auto-formation').checked = false;
        formed.clear();
        el('auto-market').checked = false;
        el('auto-trade').checked = false;
        styleFits = {};
        styledRoster = null;
        checked = null;
        gaveUp = null;
        room = Date.now();
        opened = false;
        marketer.reset();
      }
      if (tactical) el('auto-market').checked = false;

      if (forgetPlan(previous, screen)) {
        plan = null;
        problem = '';
        tab = 'team';
      }
      if (playing && previous !== 'partida') {
        kickoff = page.currentPosture();
        home = page.currentFormation?.() ?? null;
        defending = false;
      }
      if (!playing) {
        tactician.reset();
        shifted.clear();
        playingNow = null;
      } else remember();
      drawHistory(tactical);
      if (!trading) tradeSent = false;
      if (screen === 'leilao') feed.length = 0;
      if (screen === 'outra' && previous !== 'outra' && !lock.busy) {
        plan = null;
        refused.clear();
        F.REFUSED.forEach((name) => refused.add(name));
        problem = '';
      }
      if (screen !== previous) {
        if (previous === 'trocas') problem = '';
        picked = null;
        drawn.clear();
        say('');
      }
      previous = screen;

      el('box').hidden = screen === 'outra';
      el('box').dataset.screen = screen;
      write('phase', PHASES[screen] ?? '');
      el('sw-auction').hidden = el('sw-place').hidden = el('sw-pass').hidden = !auction;
      el('sw-formation').hidden = !tactical;
      el('sw-market').hidden = !market;
      el('sw-tactic').hidden = !(playing || screen === 'campeonato');
      el('sw-trade').hidden = !trading;
      el('team').hidden = !tactical;
      el('trades').hidden = !trading;
      el('row').hidden = !tactical;
      el('analyze').hidden = el('apply').hidden = el('hint').hidden = playing || !tactical;
      el('live').hidden = !playing;
      const stake = playing || screen === 'campeonato' ? stakesNow() : null;
      el('stakes').hidden = !stake;
      write('stakes', stake ? STAKES[stake.need ?? stake.mode] : '');
      el('analyze').disabled = lock.busy;
      el('apply').disabled = lock.busy;
      if (!market) el('bid-now').hidden = true;
      if (!auction && !market) showDeal(null);
      if (!auction) drawMarks(null);
      drawTiming(auction);
      showBanner();

      el('apply').classList.toggle('main', Boolean(plan) && !applied);
      el('analyze').classList.toggle('main', !plan || applied);
      drawExtras(screen);
      if (auction) return auctionTick();
      if (market) return marketTick();
      if (trading) {
        say(problem || K('Trocas: você decide, eu mostro as melhores.'));
        return drawTrades();
      }
      if (!tactical || lock.busy) return;
      drawTeam(screen);
      if (!playing) {
        if (problem) say(problem);
        else say(plan ? describe(plan) : K('Aplicar no jogo monta o time. Analisar só mostra a ideia.'));
        checkTick(screen);
        return;
      }
      const match = liveMatch();
      suggested = match && E.livePosture({ ...match, base: plan?.posture ?? kickoff });
      el('live').disabled = !suggested || lock.busy;
      const status = match
        ? `${K('{n} × {m} aos {s}′', { n: match.my, m: match.their, s: match.minute })}\n${K('Postura sugerida: {p}', { p: suggested })}`
        : K('Sem partida sua em andamento.');
      say([problem, status].filter(Boolean).join('\n'));
      tacticTick();
    }

    async function act(waiting, task) {
      await lock.run(async () => {
        problem = '';
        say(waiting);
        drawn.clear();
        const screen = page.screen();
        try {
          if (TACTICAL.includes(screen)) page.guard(screen);
          await task();
        } catch (error) {
          problem = K('Parei: {e}. Confira o seu time.', { e: error.message });
        } finally {
          page.guard(null);
        }
      });
      drawn.clear();
      refresh();
    }

    function run(waiting, task) {
      lock.run(async () => {
        problem = '';
        say(waiting);
        for (const name of ['analyze', 'apply']) el(name).disabled = true;
        try {
          await task();
        } catch (error) {
          problem = K('Parei: {e}. Confira o seu time.', { e: error.message });
        }
      }).then(() => {
        drawn.clear();
        refresh();
      });
    }

    el('analyze').addEventListener('click', () => run(K('Calculando a prévia…'), async () => {
      plan = null;
      applied = false;
      plan = await preview(page, context());
      tab = 'tip';
    }));
    el('apply').addEventListener('click', () => run(K('Aplicando…'), async () => {
      if (!plan || applied) plan = await preview(page, context());
      applied = false;
      let done;
      try {
        done = await apply(page, plan);
      } catch (error) {
        if (!error.refused) throw error;
        refused.add(plan.formation);
        problem = K('O jogo recusou {form}. Analise de novo.', { form: plan.formation });
        plan = null;
        return;
      }
      plan = { ...plan, style: done.style, styleFit: done.styleFit };
      styleFits = done.fits;
      applied = done.arranged;
      tab = 'team';
      problem = done.arranged ? K('Confira e confirme o Pronto.') : K('Apliquei, mas não consegui posicionar todos.');
    }));
    el('live').addEventListener('click', async () => {
      const wanted = suggested;
      if (wanted && wanted !== page.currentPosture()) await act(K('Aplicando postura…'), () => page.setPosture(wanted));
      await adjust(true);
    });
    el('tab-team').addEventListener('click', () => { tab = 'team'; refresh(); });
    el('tab-tip').addEventListener('click', () => { tab = 'tip'; picked = null; refresh(); });
    el('style').addEventListener('change', () => {
      const value = el('style').value;
      act(K('Mudando o estilo…'), () => page.setStyle(value));
    });
    el('bid-now').addEventListener('click', () => {
      const pick = marketPickNow;
      if (!pick) return;
      act(K('Dando o lance…'), async () => {
        if (!(await page.marketBid(pick.out, pick.card, pick.amount))) problem = K('O jogo não aceitou esse lance.');
      });
    });
    el('auto').addEventListener('change', () => {
      if (el('auto').checked) el('auto-place').checked = el('auto-pass').checked = true;
      refresh();
    });
    for (const name of ['auto-place', 'auto-pass', 'auto-market', 'auto-formation', 'auto-tactic', 'auto-trade']) el(name).addEventListener('change', refresh);
    el('toggle').addEventListener('click', () => setOpen(el('main-area').hidden));
    el('mini').addEventListener('click', () => setOpen(true));
    el('mini-auto').addEventListener('click', () => {
      const quick = QUICK[page.screen()];
      if (!quick) return;
      el(quick).checked = !el(quick).checked;
      if (quick === 'auto') el('auto-place').checked = el('auto-pass').checked = el('auto').checked;
      refresh();
    });
    el('langs').replaceChildren(...I.languages.map((code) => {
      const choice = button('', code.toUpperCase(), () => setLanguage(code));
      choice.dataset.lang = code;
      return choice;
    }));

    const version = globalThis.PracadaVersion ?? globalThis.chrome?.runtime?.getManifest?.().version;
    el('credit').textContent = version ? `by foltz · ${version}` : 'by foltz';

    movable();
    if (compact) {
      el('box').classList.add('phone');
      el('main-area').hidden = true;
      el('toggle').textContent = '+';
    }
    new MutationObserver(() => { auctionTick(); marketTick(); dock(); })
      .observe(document.body, { subtree: true, childList: true, characterData: true });
    translateStatic();
    refresh();
    setInterval(refresh, 500);
  }

  mount(globalThis.PracadaPage);
})();
})();
