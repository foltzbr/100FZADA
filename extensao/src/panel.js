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
