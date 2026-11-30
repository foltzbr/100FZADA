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
