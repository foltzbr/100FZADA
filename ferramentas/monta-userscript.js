const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'extensao/manifest.json'), 'utf8'));
const REPO = 'https://github.com/foltzbr/100FZADA';
const NL = '\n';

const header = [
  ['name', '100FZADA'],
  ['name:en', '100FZADA'],
  ['name:es', '100FZADA'],
  ['namespace', REPO],
  ['version', manifest.version],
  ['description', 'Ajudante não oficial do 100pracada: leilão, mercado, escalação e partida. Automáticos desligados por padrão.'],
  ['description:en', 'Unofficial helper for 100pracada: auction, market, lineup and match. Automations are off by default.'],
  ['description:es', 'Ayudante no oficial de 100pracada: subasta, mercado, alineación y partido. Automatismos apagados por defecto.'],
  ['author', 'foltz'],
  ['license', 'MIT with Commons Clause (no selling); ' + REPO + '/blob/main/LICENSE'],
  ['match', manifest.content_scripts[0].matches[0]],
  ['icon', REPO.replace('github.com', 'raw.githubusercontent.com') + '/main/extensao/icons/icon48.png'],
  ['run-at', 'document-idle'],
  ['grant', 'none'],
  ['noframes', ''],
  ['homepageURL', REPO],
  ['supportURL', REPO + '/issues'],
];

const files = manifest.content_scripts[0].js.filter((file) => file !== 'src/update.js');
const read = (file) => fs.readFileSync(path.join(root, 'extensao', file), 'utf8').split('\r').join('').trim();
const body = files.map(read).join(`${NL};${NL}`);

const script = [
  '// ==UserScript==',
  ...header.map(([key, value]) => `// @${key.padEnd(16)}${value}`.trimEnd()),
  '// ==/UserScript==',
  '',
  '(function () {',
  `globalThis.PracadaVersion = '${manifest.version}';`,
  body,
  '})();',
  '',
].join(NL);

const out = path.join(root, 'userscript/100fzada.user.js');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, script);
console.log(out, script.length, 'bytes');
