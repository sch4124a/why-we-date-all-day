// 화면 없이 규칙만 빨리 보는 검사예요 (10초쯤): node dev/check-rules.mjs [게임 id,…]
//   판     컴퓨터끼리 붙여서, 어떤 옷과 소품을 들어도 판이 제때 끝나고 이상한 숫자(NaN)가 안 나오는지
//   효과   샵의 옷과 소품이 하나하나 규칙에서 정말 효과를 내는지 (사용자 결정). 똑같은 판을 맨몸과 나란히 돌려서 끝까지 똑같으면 실패예요. 설명이 빠졌는지는 release가 봐요
//   산 것   이미 공개한 것과 견줘서, 산 옷이 다시 잠기거나 통신에서 다른 옷으로 바뀌지 않는지
//   비밀   옷 갈아입기의 숨긴 카드가 남의 휴대폰으로 나가지 않는지, 저장소에 비밀 키나 개인 메일 주소가 없는지
//   연결   첫 화면의 모든 게임이 내 기록, 샵, 랭킹에 이어져 있는지
// 승률이 반반인지는 균형 검사(dev/*balance*.mjs)가 봐요. 새 게임은 아래 PLAY에 한 줄 더해요. 빠지면 실패로 알려 줘요.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const mul = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let roll = mul(1); Math.random = () => roll(); // 같은 씨앗이면 컴퓨터도 똑같이 움직여요. 게임을 불러오기 전에 바꿔야 해요
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), DT = 1 / 60;
const G = await import('../js/goods.js'), { OUTFITS } = await import('../js/wardrobe.js');
const load = async (id) => { const dir = id === 'bite' ? '../js/' : `../${id}/js/`; return [await import(dir + 'sim.js'), await import(dir + 'ai.js')]; };
const mate = (who) => (who === 'man' ? 'crew' : 'man'), wearsOf = (who) => (who === 'man' ? 'man' : 'girl');

// 게임마다: roles 역할 둘, free 역할과 캐릭터를 따로 고르는지, make(씨앗, {역할: 차림}) → { s, step() }
const stepper = (S, AI, s, [a, b], level) => { const A = new AI(a, level), B = new AI(b, level); return { s, step() { S.stepChar(s, a, A.step(s, DT), DT); S.stepChar(s, b, B.step(s, DT), DT); S.stepRules(s, DT); } }; };
const PLAY = {
  bite: { roles: ['man', 'crew'], free: true, make: (S, { AI }, n, k, lv) => stepper(S, AI, S.newGame(n, S.MAP_KEYS[n % 3], k), ['man', 'crew'], lv) },
  where: { roles: ['man', 'girl'], make: (S, { AI }, n, k, lv) => { const s = S.newGame(n, k.man, k.girl), a = new AI('man', lv), b = new AI('girl', lv); return { s, step() { b.step(s, DT); S.step(s, a.step(s, DT), DT); } }; } },
  fart: { roles: ['puff', 'dodge'], free: true, make: (S, { AI }, n, k, lv) => { const some = (L, c) => L.map((x, i) => L[(i * 3 + n) % L.length]).slice(0, c), eat = { puff: some(Object.keys(S.FOODS), S.PICKS.puff), dodge: some(S.SNACKS, S.PICKS.dodge) }, side = (r) => ({ ...k[r], foods: eat[r], perk: G.POWER.fart[wearsOf(k[r].who)][k[r].wear] || '' }); return stepper(S, AI, S.newGame(n, { puff: side('puff'), dodge: side('dodge') }), ['puff', 'dodge'], lv); } },
  lunch: { roles: ['man', 'crew'], make: (S, { AI }, n, k, lv) => { const s = S.newGame(n, k), a = new AI('man', lv), b = new AI('crew', lv); return { s, step() { a.step(s, DT); b.step(s, DT); S.step(s, DT); } }; } },
  clean: { roles: ['man', 'girl'], make: (S, { AI }, n, k, lv) => stepper(S, AI, S.newGame(n, ['room', 'living'][n % 2], k), ['man', 'girl'], lv) },
  wake: { roles: ['man', 'girl'], make: (S, { AI }, n, k, lv) => stepper(S, AI, S.newGame(n, k), ['man', 'girl'], lv) },
  hit: { roles: ['a', 'b'], free: true, make: (S, { decide }, n, k, lv) => { const s = S.newGame(n, ['a', 'b'].map((r) => ({ ...k[r], cpu: lv }))); return { s, step() { if (s.phase === 'open') s.seats.forEach((x, i) => { if (!x.out && x.op < 0) S.act(s, i, ...decide(s, i, x.cpu)); }); else if (s.phase === 'bet' || s.phase === 'hit') S.act(s, s.turn, ...decide(s, s.turn, s.seats[s.turn].cpu)); S.step(s, 0.5); } }; } },
  bed: { roles: ['wall', 'floor'], free: true, make: (S, { AI }, n, k, lv) => stepper(S, AI, S.newGame(k), ['wall', 'floor'], lv) },
  peek: { roles: ['look', 'sneak'], free: true, make: (S, { AI }, n, k, lv) => stepper(S, AI, S.newGame(n, k), ['sneak', 'look'], lv) },
};
const bad = [], oops = (t) => bad.push(t);
// 상태 안의 숫자를 모두 모은 지문. 옷 번호(base)는 효과가 아니라서 빼요
function print(v, h = 7) { if (typeof v === 'number') return Number.isFinite(v) ? (Math.imul(h, 31) + ((v * 4096) | 0)) | 0 : NaN; if (v && typeof v === 'object') for (const k in v) if (k !== 'base') { h = print(v[k], h); if (h !== h) return h; } return h; }
const MOST = 60 * 60 * 10, EVERY = 6; // 게임 안의 시간으로 10분이 넘으면 끝나지 않는 것으로 봐요

async function rules(id, part) { // part: 'play'는 판, 역할 이름이면 그 역할의 옷과 소품. 나눠서 같이 돌려요
  const P = PLAY[id], [S, A] = await load(id), [ra, rb] = P.roles; let count = 0;
  const make = (n, kits, lv) => { const mine = (roll = mul(n * 131 + 7)), g = P.make(S, A, n, kits, lv); return { s: g.s, step() { roll = mine; g.step(); } }; }; // 두 판을 나란히 돌려도 서로의 운이 섞이지 않게
  const kitsOf = (role, who, kit) => ({ [role]: { who, wear: '', props: [], ...kit }, [role === ra ? rb : ra]: { who: mate(who), wear: '', props: [] } });
  // 1. 판: 세기마다, 아무 차림으로
  if (part === 'play') for (const lv of ['easy', 'normal', 'hard']) for (let n = 1; n <= 4; n++) {
    const pick = mul(n * 17 + lv.length), who = P.free && n % 2 ? 'crew' : 'man', kits = { [ra]: { who, ...G.randomKit(who, pick) }, [rb]: { who: mate(who), ...G.randomKit(mate(who), pick) } }, g = make(n, kits, lv), note = `${id} ${lv} ${n}번째 판 (${JSON.stringify(kits)})`; let i = 0;
    try { for (; g.s.phase !== 'over' && i < MOST; i++) { g.step(); if (i % EVERY === 0 && Number.isNaN(print(g.s))) { oops(`${note}: ${(i * DT).toFixed(1)}초에 이상한 숫자가 나왔어요`); break; } } } catch (e) { oops(`${note}: ${(i * DT).toFixed(1)}초에 멈췄어요. ${e.stack.split('\n').slice(0, 2).join(' ')}`); continue; }
    if (i >= MOST) oops(`${note}: 끝나지 않아요`); else if (g.s.phase === 'over' && !(P.roles.includes(g.s.winner) || (id === 'hit' && g.s.seats[g.s.winner]))) oops(`${note}: 이긴 사람이 없어요 (${g.s.winner})`);
  }
  if (part === 'play') { if (id === 'hit') secret(S, make); if (id === 'bite') leaks(); return 0; }
  // 2. 효과: 같은 씨앗의 맨몸 판과 나란히. 한 번이라도 달라지면 효과가 있는 거예요
  const bare = {}, SEEDS = 40;
  const base = (role, who, n) => (bare[[role, who, n]] ||= { g: make(n, kitsOf(role, who), 'normal'), L: [] }); // 필요한 만큼만 돌려 두고 다음 물건과 견줄 때 다시 써요
  const at = (b, j) => { while (b.L.length <= j && b.g.s.phase !== 'over') { for (let i = 0; i < EVERY && b.g.s.phase !== 'over'; i++) b.g.step(); b.L.push(print(b.g.s)); } return b.L[j]; };
  const works = (role, who, kit, seeds = SEEDS) => { for (let n = 1; n <= seeds; n++) { const b = base(role, who, n), g = make(n, kitsOf(role, who, kit), 'normal'); for (let j = 0; g.s.phase !== 'over' && j * EVERY < MOST; j++) { for (let i = 0; i < EVERY && g.s.phase !== 'over'; i++) g.step(); if (print(g.s) !== at(b, j)) return true; } } return false; };
  for (const who of P.free ? ['man', 'crew'] : [part === ra ? 'man' : 'crew']) {
    if (works(part, who, { props: ['가짜'] }, 2)) oops(`${id} ${part}: 없는 소품을 들어도 판이 달라져요. 규칙에 씨앗(seed) 없는 운이 있거나 이 검사가 고장 났어요`); // 이 검사가 효과 없는 것을 정말 가려내는지
    for (const o of OUTFITS[who].slice(1)) { count++; if (!works(part, who, { wear: o.k })) oops(`${id} ${part}: ${o.name}(${o.k})을 입어도 아무 효과가 없어요`); }
    for (const p of G.PROPS) { count++; if (!works(part, who, { props: [p.k] })) oops(`${id} ${part}: ${p.name}(${p.k})을 들어도 아무 효과가 없어요 (${who})`); }
  }
  return count;
}

// 옷 갈아입기: 다른 휴대폰으로 나가는 view()에 숨긴 카드, 남은 더미, 다음 운(rs)이 들어 있지 않은지. 처음 석 장 가운데 고른 한 장만 보여야 해요 (README의 규칙)
function secret(S, make) {
  for (let n = 1; n <= 6; n++) { const g = make(n, { a: { who: 'man' }, b: { who: 'crew' } }, 'normal'); for (let i = 0; g.s.phase !== 'over' && i < MOST; i++) { g.step(); if (i % 30) continue; const v = S.view(g.s, -1); if ('deck' in v || 'rs' in v) return oops('hit: 남은 카드 더미나 운이 다른 휴대폰으로 나가요'); if (!v.open) for (const x of v.seats) if (x.cards.slice(0, 3).filter((c) => c != null).length > (v.phase === 'open' ? 0 : 1)) return oops(`hit: 숨긴 카드가 다른 휴대폰으로 나가요 (${v.phase})`); } }
}
// 공개 저장소라서, 비밀 키나 개인 메일 주소가 적힌 파일이 있으면 막아요. 값은 화면에 찍지 않아요 (js/config.js의 sb_publishable_ 키는 공개해도 되는 키예요)
function leaks() {
  const SECRET = /sb_secret_\w{6}|eyJhbGciOi[\w-]{10}|gh[pousr]_\w{10}|github_pat_\w{6}|sk-[\w-]{20}|AKIA[0-9A-Z]{8}|-----BEGIN [A-Z ]*PRIVATE KEY|postgres(ql)?:\/\/\S+:\S+@|[\w.+-]+@(gmail|naver|daum|kakao|hanmail|nate)\.\w+/;
  let L = []; try { L = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|html|css|sql|ts|json|md|txt|webmanifest|ya?ml|env)$|\/?\.env/.test(f) && fs.existsSync(path.join(ROOT, f))); } catch { return console.log('  비밀 키   git이 없어서 건너뛰었어요'); }
  for (const f of L) { const m = SECRET.exec(rd(f)); if (m) oops(`${f} ${rd(f).slice(0, m.index).split('\n').length}번째 줄에 비밀 키나 개인 메일 주소로 보이는 글자가 있어요. 공개 저장소라 올리면 안 돼요`); }
}

// 3. 산 것: 이미 공개한 버전(origin/main)과 바로 전 커밋 둘 다와 견줘요. 올린 뒤에는 앞의 것이 지금과 같아서요
async function bought() {
  const url = (t) => 'data:text/javascript,' + encodeURIComponent(t), show = (r, f) => execFileSync('git', ['show', `${r}:${f}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }); let seen = 0;
  for (const r of ['origin/main', 'HEAD~1']) { let w, g; try { w = url(show(r, 'js/wardrobe.js')); g = url(show(r, 'js/goods.js').replace(/'\.\/wardrobe\.js'/, () => JSON.stringify(w))); } catch { continue; } sold({ ...(await import(w)), ...(await import(g)) }); seen++; }
  if (!seen) console.log('  산 것   견줄 예전 버전이 없어서 건너뛰었어요 (git 기록이 얕거나 없어요)');
}
function sold(was) {
  for (const [name, a, b] of [['뽀글이 옷', was.OUTFITS.man, OUTFITS.man], ['여자친구 옷', was.OUTFITS.crew, OUTFITS.crew], ['소품', was.PROPS, G.PROPS]]) a.forEach((o, i) => {
    if (b[i]?.k !== o.k) oops(`${name} ${o.name}(${o.k})의 이름이나 순서가 바뀌었어요. 산 것이 사라지거나 친구에게 다른 옷으로 보여요. 새 물건은 맨 뒤에만 더해요`);
    else if (Math.min(b[i].price, b[i].was ?? Infinity) > Math.min(o.price, o.was ?? Infinity)) oops(`${name} ${o.name}의 가격이 올랐는데 was가 없거나 커요. 이미 산 사람의 옷이 다시 잠겨요 (was: ${Math.min(o.price, o.was ?? Infinity)})`);
  });
  if (G.BUDGET !== was.BUDGET) oops(`예산이 ${was.BUDGET}에서 ${G.BUDGET}(으)로 바뀌었어요 (13으로 정했어요, 사용자 결정)`);
}
// 4. 연결
function wired(hub) {
  const log = rd('js/account.js').split('const GAMES = {')[1].split('\n};')[0]; if (hub.length < 9) oops(`첫 화면의 게임을 ${hub.length}개만 찾았어요`);
  for (const id of hub) {
    if (!new RegExp(`^  ${id}: \\{`, 'm').test(log)) oops(`${id}: js/account.js의 GAMES에 없어서 내 기록과 랭킹에 안 나와요`);
    if (!G.TIPS[id]) oops(`${id}: js/goods.js의 TIPS에 없어서 샵에 안 나와요`);
    if (!PLAY[id]) oops(`${id}: dev/check-rules.mjs의 PLAY에 없어서 규칙을 확인하지 못했어요`);
  }
  if (![...OUTFITS.man, ...OUTFITS.crew, ...G.PROPS].some((o) => o.price > 0 && o.price <= G.EARN.gift)) oops('가입 선물 100포인트로 살 수 있는 물건이 없어요 (사용자 요청)');
}

if (isMainThread) {
  const began = Date.now(), hub = [...rd('js/hub.js').split('export const GAMES')[1].split('\n];')[0].matchAll(/\bid: '(\w+)'/g)].map((m) => m[1]), games = process.argv[2]?.split(',') || hub; let count = 0;
  wired(hub); await bought();
  const jobs = games.filter((id) => PLAY[id]).flatMap((id) => ['play', ...PLAY[id].roles.filter((r) => !(id === 'hit' && r === 'b'))].map((part) => ({ id, part }))); // hit은 자리만 다르고 역할이 없어요
  await Promise.all(Array.from({ length: Math.min(os.availableParallelism(), jobs.length) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url)), go = () => { const j = jobs.shift(); j ? w.postMessage(j) : w.terminate().then(ok); };
    w.on('message', (m) => { count += m.count; bad.push(...m.bad); go(); }); w.on('error', no); go();
  })));
  if (bad.length) { console.error(`✗ 규칙 검사에서 ${bad.length}가지가 걸렸어요\n  ${bad.join('\n  ')}`); process.exit(1); }
  console.log(`✓ 규칙: 게임 ${games.length}개의 판과 옷·소품 효과 ${count}가지, 산 것, 연결 모두 괜찮아요 (${Math.round((Date.now() - began) / 1000)}초)`);
} else parentPort.on('message', async ({ id, part }) => { bad.length = 0; let count = 0; try { count = await rules(id, part); } catch (e) { oops(`${id} ${part}: ${e.stack.split('\n').slice(0, 2).join(' ')}`); } parentPort.postMessage({ count, bad: [...bad] }); });
