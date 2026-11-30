const t = require('node:test'), a = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function background(diskVersion) {
  let listener, reloads = 0;
  const chrome = { runtime: {
    onMessage: { addListener: (f) => { listener = f; } }, getURL: (f) => f,
    getManifest: () => ({ version: '1.0.0' }), reload: () => { reloads++; },
  } };
  const fetch = async () => ({ json: async () => ({ version: diskVersion }) });
  vm.runInNewContext(read('src/background.js'), { chrome, fetch, setTimeout });
  const ask = () => new Promise((resolve) => listener('conferir-versao', {}, resolve));
  return { ask, reloads: () => reloads };
}
const pause = () => new Promise((resolve) => setTimeout(resolve, 450));

t('só recarrega quando a versão da pasta muda', async () => {
  const same = background('1.0.0');
  a.equal((await same.ask()).reload, false);
  const newer = background('1.0.1');
  a.equal((await newer.ask()).reload, true);
  await pause();
  a.deepEqual([same.reloads(), newer.reloads()], [0, 1]);
});

t('dentro de uma sala a página nem pergunta', () => {
  let asked = 0, check;
  const run = (labels) => vm.runInNewContext(read('src/update.js'), {
    chrome: { runtime: { sendMessage: () => { asked++; } } },
    document: { querySelectorAll: () => labels.map((textContent) => ({ textContent })) },
    setInterval: () => 1, clearInterval() {}, setTimeout: (f) => { check = f; },
  });
  run(['Sair', 'Atacar']);
  check();
  a.equal(asked, 0);
  run(['Treinar contra bots']);
  check();
  a.equal(asked, 1);
});
