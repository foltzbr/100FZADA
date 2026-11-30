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
