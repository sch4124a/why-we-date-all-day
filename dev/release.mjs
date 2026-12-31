// 올리기 직전에 실행: node dev/release.mjs
//   version.json과 index.html의 버전 표시를 새 내용에 맞춰 바꿔요. 바뀐 게 없으면 그대로 둬요.
//   --rules, --rules=bite, --rules=where : 두 휴대폰이 주고받는 내용이 달라졌을 때 규칙 번호를 직접 올려요 (sim.js, net.js 변경은 자동).
//   --same-rules : sim.js나 net.js를 고쳤지만 예전 버전과 같이 놀아도 괜찮을 때 번호를 그대로 둬요.
//   --check : 고치지 않고, 실행을 빠뜨렸으면 실패로 끝나요.
//   마지막에 자동 검사(TESTS)를 돌려요. 2분쯤 걸리고, 하나라도 실패하면 실패로 끝나니 올리지 말고 고쳐요. 같은 내용으로 이미 통과했으면 건너뛰어요.
//   --no-test : 검사 없이 버전만 바꿔요 (여러 번 고치는 중간에만). 올리기 직전에는 이것 없이 한 번 더 실행해요.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { cheapAce, gaps } from '../js/goods.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// 윈도우에서 예전에 받은 폴더는 줄바꿈이 CRLF로 남아 있을 수 있어요. 올라가는 것은 늘 LF라서 LF로 바꿔 읽고, 고쳐 쓸 때 파일도 LF로 맞춰요
const raw = (f) => fs.readFileSync(path.join(ROOT, f)), crlf = (f) => /\.(m?js|css|html|svg|json|webmanifest|txt|sql|md)$/.test(f) && raw(f).includes('\r\n');
const read = (f) => (crlf(f) ? Buffer.from(raw(f).toString('utf8').replaceAll('\r\n', '\n')) : raw(f)), rd = (f) => read(f).toString('utf8');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
const MARK = /<!-- build:start[\s\S]*?build:end -->/;

const has = (f) => fs.existsSync(path.join(ROOT, f));
const list = (dir) => (has(dir) ? fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map((f) => dir + '/' + String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.js')).sort() : []);

// 페이지: 루트(볼깨물기와 첫 화면) + build 표시가 있는 하위 폴더의 게임들
const games = fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() && has(d.name + '/index.html') && MARK.test(rd(d.name + '/index.html'))).map((d) => d.name).sort();
const pages = ['', ...games].map((id) => ({ id, dir: id ? id + '/' : '', html: rd((id ? id + '/' : '') + 'index.html') }));
// 샵의 모든 옷과 소품은 모든 게임에서 효과가 있어야 해요 (사용자 결정)
const miss = gaps(pages.map((p) => p.id || 'bite'));
if (miss.length) { console.error(`효과가 빠진 물건이 있어서 올릴 수 없어요. js/goods.js의 POWER, SAY, TIPS를 채우고 게임 규칙에도 넣어 주세요.\n  ${miss.join('\n  ')}`); process.exit(1); }
if (cheapAce().length) { console.error(`${cheapAce().join(', ')}은 자기 옷장에서 가장 비싸야 해요 (사용자 결정). js/wardrobe.js의 가격을 확인해 주세요.`); process.exit(1); }
if (!MARK.test(pages[0].html)) throw new Error('index.html에 build:start ~ build:end 표시가 없어요');
let old = {};
try { old = JSON.parse(rd('version.json')); } catch { /* 처음이거나 충돌 표시가 남은 경우 */ }

const shared = list('js');
const all = [...shared, ...games.flatMap((id) => list(id + '/js'))];
const v = sha([...pages.flatMap((p) => [p.html.replace(MARK, ''), has(p.dir + 'style.css') ? rd(p.dir + 'style.css') : '']), ...all.map((f) => f + rd(f))].join('\0'));

// 규칙 번호는 게임마다 따로. 주고받는 내용이 바뀐 게임만 올라가요
const only = (process.argv.find((a) => a.startsWith('--rules')) || '').split('=')[1]; // --rules=where 처럼 한 게임만
function rulesOf(p) {
  const was = p.id ? old.games?.[p.id] || {} : old;
  const files = ['js/net.js', ...(p.id ? [p.dir + 'js/sim.js', p.dir + 'js/net.js'] : ['js/sim.js'])].filter(has);
  const rulesHash = sha(files.map(rd).join(''));
  // 충돌로 version.json이 깨졌으면 페이지에 적힌 번호를 이어받아요
  const prev = Math.max(was.rules || 0, ...[...p.html.matchAll(/rules: (\d+)/g)].map((m) => +m[1]), 1);
  const force = process.argv.some((a) => a.startsWith('--rules')) && (only === undefined || only === (p.id || 'bite'));
  const bump = force || (was.rulesHash && was.rulesHash !== rulesHash && !process.argv.includes('--same-rules'));
  return { rules: bump ? prev + 1 : prev, rulesHash };
}
const out = {}, ver = { v };
for (const p of pages) {
  const r = rulesOf(p), up = p.id ? '../' : './';
  const imports = Object.fromEntries([...shared.map((f) => up + f), ...(p.id ? list(p.id + '/js').map((f) => './' + f.slice(p.dir.length)) : [])].map((f) => [f, `${f}?v=${v}`]));
  const block = `<!-- build:start (dev/release.mjs가 채워요. 손으로 고치지 마세요) -->
<script>window.BUILD = { v: '${v}', rules: ${r.rules} };</script>
<script type="importmap">${JSON.stringify({ imports })}</script>
<link rel="stylesheet" href="style.css?v=${v}">
<script type="module" src="js/main.js?v=${v}"></script>
<!-- build:end -->`;
  out[p.dir + 'index.html'] = p.html.replace(MARK, () => block);
  if (p.id) (ver.games ||= {})[p.id] = r; else Object.assign(ver, r);
}
out['version.json'] = JSON.stringify(ver) + '\n';

// 오프라인용 저장 목록 (sw.js): 게임을 여는 데 필요한 파일과 내용 확인표. 새 게임과 새 js 파일도 알아서 들어가요
const SW = /\/\* build:start[\s\S]*?build:end \*\//;
const vendor = [...new Set(all.flatMap((f) => [...rd(f).matchAll(/vendor\/[\w.-]+\.js/g)].map((m) => m[0])))]; // 지금 쓰는 것만
const assets = [...pages.flatMap((p) => [p.dir + 'index.html', p.dir + 'style.css']), ...all, ...vendor, ...fs.readdirSync(path.join(ROOT, 'fonts')).filter((f) => f.endsWith('.woff2')).map((f) => 'fonts/' + f), 'img/icon-180.png', 'img/icon-192.png', 'manifest.webmanifest', 'privacy.html'].filter(has);
const files = Object.fromEntries(assets.map((f) => [f, sha(out[f] ?? read(f))]));
if (!SW.test(rd('sw.js'))) throw new Error('sw.js에 build:start ~ build:end 표시가 없어요');
out['sw.js'] = rd('sw.js').replace(SW, () => `/* build:start (dev/release.mjs가 채워요. 손으로 고치지 마세요) */
const V = '${v}', KEY = '${sha(JSON.stringify(files))}', FILES = ${JSON.stringify(files)};
/* build:end */`);
const same = Object.entries(out).every(([f, s]) => has(f) && rd(f) === s);
if (process.argv.includes('--check')) {
  console.log(same ? `최신이에요 (${v})` : 'node dev/release.mjs를 실행한 뒤 올려 주세요');
  process.exit(same ? 0 : 1);
}
for (const [f, t] of Object.entries(out)) fs.writeFileSync(path.join(ROOT, f), t);
for (const f of Object.keys(files)) if (crlf(f)) fs.writeFileSync(path.join(ROOT, f), read(f));
console.log(same ? '바뀐 내용이 없어요' : `버전 ${old.v || '-'} → ${v}, 규칙 bite ${ver.rules}${games.map((id) => `, ${id} ${ver.games[id].rules}`).join('')}`);

// 올려도 되는지 자동 검사. 새 검사를 만들면 여기에 한 줄 더해요
const TESTS = ['dev/check-rules.mjs', 'dev/check-play.mjs'];
const done = path.join(os.tmpdir(), `why-we-date-ok-${sha([...Object.keys(files), 'sw.js', ...TESTS].map((f) => sha(raw(f))).join())}`); // 이 내용으로 통과한 적이 있으면 이 파일이 있어요
if (process.argv.includes('--no-test')) console.log('검사는 하지 않았어요. 올리기 전에 --no-test 없이 한 번 더 실행해 주세요');
else if (fs.existsSync(done)) console.log('이미 검사를 통과한 내용이에요');
else { // 서로 상관없는 검사라 같이 돌려요
  const fail = (await Promise.all(TESTS.map((f) => new Promise((ok) => { spawn(process.execPath, [path.join(ROOT, f)], { stdio: 'inherit' }).on('exit', (code) => ok(code === 0 ? '' : f)); })))).filter(Boolean);
  if (fail.length) { console.error(`\n✗ 아직 올리면 안 돼요: ${fail.join(', ')}`); process.exitCode = 1; } else { fs.writeFileSync(done, ''); console.log('\n✓ 올려도 돼요'); }
}
