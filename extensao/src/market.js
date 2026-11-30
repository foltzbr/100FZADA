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
