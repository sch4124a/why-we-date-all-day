// 올리기 직전에 실행: node dev/release.mjs
//   version.json과 index.html의 버전 표시를 새 내용에 맞춰 바꿔요. 바뀐 게 없으면 그대로 둬요.
//   --rules : 두 휴대폰이 주고받는 내용이 달라졌을 때 규칙 번호를 직접 올려요 (sim.js, net.js 변경은 자동).
//   --check : 고치지 않고, 실행을 빠뜨렸으면 실패로 끝나요.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
const MARK = /<!-- build:start[\s\S]*?build:end -->/;

const html = rd('index.html');
if (!MARK.test(html)) throw new Error('index.html에 build:start ~ build:end 표시가 없어요');
let old = {};
try { old = JSON.parse(rd('version.json')); } catch { /* 처음이거나 충돌 표시가 남은 경우 */ }

const mods = fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).map((f) => 'js/' + String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.js')).sort();
const v = sha([html.replace(MARK, ''), rd('style.css'), ...mods.map((f) => f + rd(f))].join('\0'));
const rulesHash = sha(rd('js/sim.js') + rd('js/net.js'));
// 충돌로 version.json이 깨졌으면 index.html에 적힌 번호를 이어받아요
const prev = Math.max(old.rules || 0, ...[...html.matchAll(/rules: (\d+)/g)].map((m) => +m[1]), 1);
const rules = process.argv.includes('--rules') || (old.rulesHash && old.rulesHash !== rulesHash) || (!old.rulesHash && old.rules) ? prev + 1 : prev;

const imports = Object.fromEntries(mods.map((f) => ['./' + f, `./${f}?v=${v}`]));
const block = `<!-- build:start (dev/release.mjs가 채워요. 손으로 고치지 마세요) -->
<script>window.BUILD = { v: '${v}', rules: ${rules} };</script>
<script type="importmap">${JSON.stringify({ imports })}</script>
<link rel="stylesheet" href="style.css?v=${v}">
<script type="module" src="js/main.js?v=${v}"></script>
<!-- build:end -->`;
const nextHtml = html.replace(MARK, block), nextVer = JSON.stringify({ v, rules, rulesHash }) + '\n';
const same = nextHtml === html && fs.existsSync(path.join(ROOT, 'version.json')) && rd('version.json') === nextVer;
if (process.argv.includes('--check')) {
  console.log(same ? `최신이에요 (${v}, 규칙 ${rules})` : 'node dev/release.mjs를 실행한 뒤 올려 주세요');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(path.join(ROOT, 'index.html'), nextHtml);
fs.writeFileSync(path.join(ROOT, 'version.json'), nextVer);
console.log(same ? '바뀐 내용이 없어요' : `버전 ${old.v || '-'} → ${v}, 규칙 ${old.rules || '-'} → ${rules}`);
