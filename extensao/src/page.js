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
