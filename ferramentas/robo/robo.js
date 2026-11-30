const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const [league = 'eu', size = '11', port = '9333', out = path.join(os.tmpdir(), `robo-${league}-${size}.json`)] = process.argv.slice(2);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const base = path.join(__dirname, '../../extensao/');
const LEAGUE = { br: 0, kings: 1, eu: 2, maiores: 3 };
const NAME = { br: 'Futebol Brasileiro', kings: 'Kings League', eu: 'Futebol Europeu', maiores: 'Os Maiores' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect() {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) {
    await sleep(500);
    try {
      tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {  }
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (event) => { const m = JSON.parse(event.data); waiting.get(m.id)?.(m); waiting.delete(m.id); };
  const send = (method, params = {}) => new Promise((resolve) => { waiting.set(++id, resolve); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  return { send, run };
}

const LOGGER = `(() => {
  const P = globalThis.PracadaPage;
  const L = globalThis.__log = { lots: [], wins: [], bids: 0, errors: [] };
  const bid = P.bidOne;
  P.bidOne = () => { L.bids++; return bid(); };
  window.addEventListener('error', (e) => L.errors.push(String(e.message)));
  const had = new Set();
  setInterval(() => {
    try {
      if (P.screen() !== 'leilao') return;
      const root = document.querySelector('#fzada').shadowRoot;
      for (const s of P.readSlots().filter((s) => s.name && !had.has(s.name))) {
        had.add(s.name);
        const lot = [...L.lots].reverse().find((l) => l.name.includes(s.name) || s.name.includes(l.name));
        L.wins.push({ name: s.name, slot: s.pos, fit: s.fit, positions: lot?.positions, paid: lot?.price, ceiling: lot?.ceiling, lot: lot?.n });
      }
      const a = P.auction();
      if (!a) return;
      let rec = L.lots[L.lots.length - 1];
      if (!rec || rec.name !== a.name) {
        rec = { name: a.name, positions: a.positions, needs: a.needs, fits: a.fits, money: a.money, n: a.total - a.lotsLeft + 1, total: a.total, why: '', ceiling: '' };
        L.lots.push(rec);
      }
      rec.price = a.price;
      if (root.querySelector('.result').textContent.includes(a.name) && a.max !== null) {
        rec.why ||= root.querySelector('.deal .why').textContent;
        rec.ceiling ||= root.querySelector('.deal .price').textContent;
      }
    } catch (error) { L.errors.push(error.message); }
  }, 150);
})()`;

const STEP = `(() => {
  const root = document.querySelector('#fzada').shadowRoot;
  const screen = PracadaPage.screen();
  for (const n of ['auto', 'auto-market', 'auto-formation', 'auto-tactic']) {
    const box = root.querySelector('input.' + n);
    if (!box.closest('label').hidden && !root.querySelector('.box').hidden && !box.checked) box.click();
  }
  const warnings = root.querySelector('.warnings');
  return JSON.stringify({
    screen,
    buttons: [...document.querySelectorAll('button')].filter((b) => !b.disabled).map((b) => b.innerText.replace(/\\s+/g, ' ').trim()).filter(Boolean),
    busy: root.querySelector('.analyze').disabled,
    result: root.querySelector('.result').textContent,
    price: root.querySelector('.deal .price').textContent,
    status: root.querySelector('.deal .status').textContent,
    warnings: warnings.hidden ? '' : [...warnings.children].map((p) => p.textContent).join(' | '),
    posture: PracadaPage.currentPosture?.() ?? '', formation: PracadaPage.currentFormation?.() ?? '',
    credit: root.querySelector('.credit').textContent,
    round: document.querySelector('p.round-label')?.innerText ?? '',
    history: JSON.parse(localStorage.getItem('fzada.history') ?? '[]'),
    log: globalThis.__log,
    team: screen === 'escalacao' || screen === 'campeonato' ? PracadaPage.readSlots() : null,
  });
})()`;

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fzada-edge-'));
  const edge = spawn(EDGE, ['--headless=new', '--inprivate', '--disable-sync', '--no-first-run', `--window-size=1400,${process.env.FOTOS ? 1500 : 1000}`,
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'https://100pracada.thefenomeno.com/'], { stdio: 'ignore' });
  const report = { league, size, timeline: [], team: null, history: [], log: null, credit: '' };
  try {
    const page = await connect();
    if (process.env.CELULAR) {
      await page.send('Emulation.setDeviceMetricsOverride', { width: 393, height: 780, deviceScaleFactor: 2, mobile: true });
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await page.send('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36' });
      await page.send('Page.reload');
    }
    await sleep(6000);
    const click = async (text, nth = 0) => {
      const ok = await page.run(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.innerText.replace(/\\s+/g, ' ').trim().startsWith(${JSON.stringify(text)}) && !x.disabled)[${nth}]; b?.click(); return Boolean(b); })()`);
      await sleep(700);
      return ok;
    };
    if (!(await click('Treinar contra bots', LEAGUE[league]))) throw new Error('não achei a sala de treino');
    await sleep(1500);
    await click(NAME[league]);
    if (size !== '7') await click(`${size} em campo`);
    await click('Mata-mata');
    await click('Escondido');
    await page.run(`(() => { const input = document.querySelector('input[placeholder^="ex"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Teste'); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(800);
    if (!(await click('Criar sala'))) throw new Error('não consegui criar a sala');
    await sleep(2500);
    await page.run(`globalThis.PracadaVersion = ${JSON.stringify(JSON.parse(fs.readFileSync(base + 'manifest.json', 'utf8')).version)}; 0`);
    for (const file of JSON.parse(fs.readFileSync(base + 'manifest.json', 'utf8')).content_scripts[0].js) {
      await page.run(fs.readFileSync(base + file, 'utf8') + '\n;0');
    }
    await page.run(LOGGER);
    await click('Estou pronto');
    await sleep(1000);
    if (!(await click('Começar leilão'))) throw new Error('não consegui começar o leilão');
    const taken = new Set();
    const photo = async (name) => {
      if (!process.env.FOTOS || taken.has(name)) return;
      const box = JSON.parse(await page.run(`JSON.stringify(document.querySelector('#fzada').shadowRoot.querySelector('.box').getBoundingClientRect())`));
      if (!box.width) return;
      const { result } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 2 } });
      fs.mkdirSync(process.env.FOTOS, { recursive: true });
      fs.writeFileSync(path.join(process.env.FOTOS, `${name}.png`), Buffer.from(result.data, 'base64'));
      taken.add(name);
    };
    const screens = new Set();
    const full = async (name) => {
      if (!process.env.TELAS || screens.has(name)) return;
      screens.add(name);
      const { result } = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.mkdirSync(process.env.TELAS, { recursive: true });
      fs.writeFileSync(path.join(process.env.TELAS, name + '.png'), Buffer.from(result.data, 'base64'));
    };
    const started = Date.now();
    let last = '';
    while (Date.now() - started < 30 * 60000) {
      await sleep(2000);
      const s = JSON.parse(await page.run(STEP));
      if (s.screen !== 'leilao' || /^R[$]/.test(s.price)) await full(s.screen);
      if (s.screen !== 'leilao') {
        const line = [s.screen, s.round, s.formation, s.posture, s.warnings, s.result.replace(/\n/g, ' / ')].join(' | ');
        const key = [s.screen, s.round, s.formation, s.posture, s.warnings].join('|');
        if (key !== last) { report.timeline.push(`${Math.round((Date.now() - started) / 1000)}s ${line}`); last = key; }
      }
      Object.assign(report, { history: s.history, log: s.log, credit: s.credit || report.credit });
      if (s.team) report.team = s.team;
      if (s.screen === 'leilao' && /^R[$]/.test(s.price) && /Vale cobrir|na frente/.test(s.status)) await photo('painel-leilao');
      if (s.screen === 'escalacao' && /Time conferido/.test(s.warnings)) await photo('painel-escalacao');
      if (s.screen === 'campeonato' && /Time conferido/.test(s.warnings)) await photo('painel-pre-jogo');
      if (s.screen === 'partida' && /aos [3-8][0-9]/.test(s.result)) await photo('painel-partida');
      if (s.screen === 'trocas') await photo('painel-trocas');
      fs.writeFileSync(out, JSON.stringify(report, null, 1));
      if (s.buttons.includes('Ver resultados')) break;
      const wanted = s.screen === 'trocas' ? /^Terminei$/ : /^(Estou pronto|Começar leilão|Começar partida|Começar rodada|Começar|Próxima rodada|Continuar|Jogar)( |$)/;
      if (!s.busy && !['leilao', 'minileilao', 'partida'].includes(s.screen) && s.buttons.some((b) => wanted.test(b))) {
        await sleep(5000);
        await page.run(`[...document.querySelectorAll('button')].find((b) => !b.disabled && ${wanted}.test(b.innerText.replace(/\\s+/g, ' ').trim()))?.click()`);
      }
    }
    await page.send('Browser.close').catch(() => {});
  } catch (error) {
    report.error = error.message;
    fs.writeFileSync(out, JSON.stringify(report, null, 1));
  } finally {
    edge.kill();
  }
  const log = report.log ?? { lots: [], wins: [], errors: [] };
  console.log(`${league} ${size} · ${report.credit} · lotes ${log.lots.length} · lances ${log.bids} · erros ${JSON.stringify([...new Set(log.errors)].slice(0, 5))} ${report.error ?? ''}`);
  console.log('amostra de lotes:', JSON.stringify(log.lots.slice(0, 6).map((l) => [l.name, l.positions, l.needs])));
  for (const w of log.wins) console.log('GANHOU', w.name, '·', w.slot, '·', (w.positions ?? []).join('/'), '·', w.fit, '· R$', w.paid, '· teto', w.ceiling, '· lote', w.lot);
  console.log('time:', (report.team ?? []).map((s) => `${s.name} ${s.pos}${s.fit === 'full' ? '' : ' (' + s.fit + ')'}`).join(', '));
  console.log(report.timeline.join('\n'));
  console.log('histórico:', JSON.stringify(report.history.map((h) => [h.my, h.their, h.start])));
  process.exit(0);
})();
