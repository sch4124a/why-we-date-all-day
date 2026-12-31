// 아홉 게임을 진짜 브라우저(크롬)로 열어 사람처럼 눌러 보는 검사예요: node dev/check-play.mjs [게임 id,…] [look|solo|duo|direct|stale|offline]
//   look     창마다 ✕와 버튼이 휴대폰 화면 네 크기와 PC 화면에서 스크롤 없이 다 보이고 눌리는지 (첫 화면은 카드 아홉 개까지)
//   solo     혼자 한 판을 끝까지: 시작되고, 움직이고, 결과가 나오고, 기록이 꼭 한 줄 남는지
//   duo      두 휴대폰이 방에서 만나기: 한 명만 준비하면 시작하지 않고, 둘 다 누르면 시작하고, 두 화면의 승부가 같은지, 역할 바꾸기, 한 판 더,
//            옷 갈아입기는 세 명이 같이, 하던 중에 친구가 새로고침하면 컴퓨터가 이어받고 다시 만나지는지까지
//   direct   duo와 같은데 두 휴대폰을 직접 이어서 (duo는 직접 연결이 안 되는 통신망처럼 중계 서버로만). 접속 코드를 같이 쓰니 게임을 고르지 않으면 하나만 봐요. 세 번째 사람이 못 들어오는 것도 여기서 봐요
//   stale    휴대폰에 저장된 값이 깨졌거나 없어진 옷이 적혀 있어도 시작되는지
//   offline  한 번 연 뒤 서버를 꺼도 모든 게임이 열리는지
// 그동안 난 오류(콘솔, 못 찾은 파일, 조용히 삼킨 통신 오류)와 밖으로 나간 연결도 모두 실패로 쳐요. 실제 서버(Supabase)에는 닿지 않아요.
// 새 게임은 hub.js의 GAMES에서 저절로 들어와요. 판을 빨리 끝내는 방법이 다르면 아래 END에, 시작 전에 할 일이 있으면 PREP에 한 줄 더해요.
// 외부 패키지 없이 Node 22와 크롬만 있으면 돼요. 크롬을 못 찾으면 CHROME=/경로/chrome 으로 알려 주세요.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const free = (n) => new Promise((ok) => { const s = net.createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true))).listen(n); });
let PORT = 8200; while (!(await free(PORT)) || !(await free(PORT + 1))) PORT += 2; // 개발 서버(8123)를 켜 둔 채로도, 여러 개를 같이 돌려도 돼요
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = `http://localhost:${PORT}/`, RT = `?rt=http://localhost:${PORT + 1}&nop2p`;
const TESTS = ['look', 'solo', 'duo', 'direct', 'stale', 'offline'], args = process.argv.slice(2);
const ALL = [...fs.readFileSync(path.join(ROOT, 'js/hub.js'), 'utf8').split('export const GAMES')[1].split('\n];')[0].matchAll(/\bid: '(\w+)'/g)].map((m) => m[1]);
const picked = (args.find((a) => !TESTS.includes(a)) || '').split(',').filter(Boolean), games = picked.length ? picked : ALL, tests = args.filter((a) => TESTS.includes(a)), on = (t) => !tests.length || tests.includes(t);
if (!ALL.length || games.some((g) => !ALL.includes(g))) { console.error(`모르는 게임이에요: ${games}. 있는 게임: ${ALL}`); process.exit(2); }
const SIZES = [[390, 844], [390, 664], [320, 454], [844, 340], [1280, 800]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 판을 빨리 끝내기. 이 휴대폰에서 부르는 글자라서 게임 안의 값(window.__t)만 써요. 시간이 있는 게임은 시간을 거의 다 쓰게 해요
const END = {
  '*': 'const s = __t.game.s; if (s.time > 0.4) s.time = 0.4',
  lunch: "const s = __t.game.s; if (s.phase === 'look') s.pt = Math.min(s.pt, 0.3); if (s.phase === 'pick' && s.turn === __t.game.me) __t.choose(s.deck.findIndex((k, i) => !s.open[i] && k === 'boom'))", // 꽝을 골라 바로 져요
  hit: "const G = __t.G, s = G.s; if (G.host && /^(open|bet|hit)$/.test(s.phase)) { s.cap = s.level; for (const x of s.seats) x.coins = 0; } const b = document.querySelector('#cards button:not(:disabled), #acts .mint:not(:disabled), #acts .pink:not(:disabled)') || document.querySelector(s.phase === 'show' ? '#acts button' : '#none'); if (G.cut) document.querySelector('#skip').click(); else b?.click()", // 모두 코인을 다 건 것으로 해서, 비기지 않으면 한 라운드에 끝나요
};
// 시작 버튼을 누르기 전에 할 일. 방구 피하기는 음식을 안 고르면 시작되지 않아야 해요 (사용자 요청)
const PREP = { fart: async (p, start) => { await p.click(start); await wait(400); if ((await p.screen()) === 'play') throw new Error('음식을 안 골랐는데 시작됐어요'); await p.click('.screen:not([hidden]) .prep button:last-child'); await p.click('#random'); await p.click('#eat'); } };

// ───────────── 크롬 다루기 (CDP) ─────────────
function chromePath() {
  const has = (f) => f && fs.existsSync(f), dirs = (process.env.PATH || '').split(path.delimiter);
  const known = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].map((k) => process.env[k] && path.join(process.env[k], 'Google/Chrome/Application/chrome.exe'))];
  return [process.env.CHROME, ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'].flatMap((n) => dirs.map((d) => path.join(d, n))), ...known].find(has);
}
class Chrome {
  async open() {
    const bin = chromePath(); if (!bin) throw new Error('크롬을 찾지 못했어요. CHROME=/경로/chrome 으로 알려 주세요');
    this.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-play-'));
    const flags = ['--headless=new', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost', '--proxy-server=direct://', '--remote-debugging-port=0', `--user-data-dir=${this.dir}`];
    if (process.getuid?.() === 0) flags.push('--no-sandbox'); // 컨테이너의 root에서만
    this.proc = spawn(bin, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    const url = await new Promise((yes, no) => { let t = ''; const late = setTimeout(() => no(new Error('크롬이 20초 안에 켜지지 않았어요')), 20000), ok = (v) => { clearTimeout(late); yes(v); }; this.proc.stderr.on('data', (d) => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); this.proc.on('exit', () => no(new Error('크롬이 켜지지 않았어요\n' + t.slice(-600)))); });
    this.ws = new WebSocket(url); this.n = 0; this.calls = new Map(); this.pages = new Map();
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = no; });
    this.ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const c = this.calls.get(m.id); this.calls.delete(m.id); m.error ? c?.[1](new Error(m.error.message)) : c?.[0](m.result); } else this.pages.get(m.sessionId)?.heard(m.method, m.params); };
    return this;
  }
  send(method, params = {}, sessionId) { const id = ++this.n; return new Promise((ok, no) => { this.calls.set(id, [ok, no]); this.ws.send(JSON.stringify({ id, method, params, sessionId })); }); }
  async page(name, url, size = SIZES[1]) { // 페이지마다 저장 공간이 따로인 새 휴대폰
    const { browserContextId } = await this.send('Target.createBrowserContext'), { targetId } = await this.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true }), p = new Page(this, sessionId, browserContextId, name); this.pages.set(sessionId, p);
    for (const d of ['Page', 'Runtime', 'Network', 'Log', 'Debugger']) await p.cdp(`${d}.enable`);
    await p.cdp('Debugger.setPauseOnExceptions', { state: 'all' }); await p.cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await p.cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    await p.size(size); if (url) await p.go(url); return p;
  }
  close() { this.ws?.close(); this.proc?.kill(); setTimeout(() => { try { fs.rmSync(this.dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* 윈도우에서 아직 잡고 있으면 임시 폴더에 남겨 둬요 */ } }, 500); }
}
class Page {
  constructor(c, id, ctx, name) { Object.assign(this, { c, id, ctx, name, bad: [], quiet: false }); }
  cdp(m, a) { return this.c.send(m, a, this.id); }
  oops(t) { if (!this.quiet && !this.bad.includes(t)) this.bad.push(t); }
  heard(k, v) {
    if (k === 'Debugger.paused') { // 통신에서 난 오류는 게임이 끊기지 않게 삼키게 되어 있어서, 여기서만 보여요
      const f = v.callFrames.map((x) => x.functionName), at = v.callFrames[0]; if (v.reason === 'exception' && f.some((n) => /^(onMsg|msg|recv)$/.test(n))) this.oops(`통신 처리 중 오류: ${v.data?.description?.split('\n')[0]} (${at.functionName || '?'} ${at.url.split('/').slice(3).join('/').split('?')[0]}:${at.location.lineNumber + 1})`);
      this.cdp('Debugger.resume').catch(() => {});
    }
    if (k === 'Runtime.exceptionThrown') this.oops(`오류: ${v.exceptionDetails.exception?.description?.split('\n').slice(0, 2).join(' ') || v.exceptionDetails.text}`);
    if (k === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(v.type)) this.oops(`콘솔: ${v.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (k === 'Network.requestWillBeSent' && /^(https?|wss?):/.test(v.request.url) && !/^\w+:\/\/localhost[:/]/.test(v.request.url)) this.oops(`밖으로 나간 연결: ${v.request.url.slice(0, 90)}`);
    if (k === 'Network.responseReceived' && v.response.status >= 400) this.oops(`못 받은 파일 ${v.response.status}: ${v.response.url}`);
  }
  async run(code) { const r = await this.cdp('Runtime.evaluate', { expression: `(() => { ${code} })()`, returnByValue: true, awaitPromise: true, userGesture: true }); if (r.exceptionDetails) throw new Error(`${this.name}: ${r.exceptionDetails.exception?.description?.split('\n')[0]}`); return r.result.value; }
  async until(what, code, ms = 9000) { const end = Date.now() + ms; for (;;) { if (await this.run(code)) return; if (Date.now() > end) throw new Error(`${this.name}: ${ms / 1000}초 안에 안 됐어요: ${what} (지금 화면 ${await this.screen()})`); await wait(80); } }
  async go(url) { await this.cdp('Page.navigate', { url }); await this.until(`${url} 열기`, 'return document.readyState === "complete" && !!document.body.dataset.screen', 15000); }
  screen() { return this.run('return document.body.dataset.screen'); }
  async size([width, height]) { await this.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }); }
  async at(sel) { return this.run(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null`); }
  async touch(x, y, x2 = x, y2 = y, ms = 40) {
    const go = (type, X, Y) => this.cdp('Input.dispatchTouchEvent', { type, touchPoints: X == null ? [] : [{ x: X, y: Y }] });
    await go('touchStart', x, y); if (x !== x2 || y !== y2) for (let i = 1; i <= 5; i++) await go('touchMove', x + ((x2 - x) * i) / 5, y + ((y2 - y) * i) / 5); await wait(ms); await go('touchEnd');
  }
  async still(sel) { for (let a, n = 0; ; n++) { const b = await this.at(sel); if (!b || n > 40 || (a && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 0.5)) return b; a = b; await wait(50); } } // 창이 톡 튀어나오는 동안 재면 엉뚱한 곳을 눌러요. 멈춘 뒤의 자리
  async click(sel) { // 손가락으로 톡. 화면이 바빠서 늦게 눌리기도 하니 바로 그 버튼이 눌렸는지 보고 넘어가요
    for (let n = 0; n < 3; n++) {
      const p = await this.still(sel); if (!p) throw new Error(`${this.name}: 누를 버튼이 안 보여요: ${sel} (화면 ${await this.screen()})`);
      await this.run(`if (!window.__ck) addEventListener('click', (e) => { if (e.target.closest?.(__ck.sel)) __ck.n++; }, true); window.__ck = { sel: ${JSON.stringify(sel)}, n: 0 }`); await this.touch(p.x, p.y);
      for (let i = 0; i < 20; i++) { await wait(40); if (await this.run('return __ck.n')) return; }
    }
    throw new Error(`${this.name}: 세 번 눌러도 반응이 없어요: ${sel}`);
  }
  async shot() { const f = path.join(os.tmpdir(), `check-${this.name.replace(/\s+/g, '-')}.png`), { data } = await this.cdp('Page.captureScreenshot'); fs.writeFileSync(f, data, 'base64'); return f; }
  close() { this.quiet = true; this.c.pages.delete(this.id); return this.c.send('Target.disposeBrowserContext', { browserContextId: this.ctx }).catch(() => {}); }
}

// ───────────── 확인하는 것 ─────────────
// 열린 창의 ✕와 아래쪽 버튼이 화면 안에 다 있고, 다른 것에 가려지지 않았는지. 스크롤되는 가운데(.bd)는 빼요
const HIDDEN = `const W = innerWidth, H = innerHeight, box = document.querySelector('.screen:not([hidden])') || document.body, name = (b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 14) || b.className;
  return [...box.querySelectorAll('button')].filter((b) => !b.closest('.bd') && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').flatMap((b) => { const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1 ? ['화면 밖: ' + name(b)] : top && (b.contains(top) || top.contains(b) && top !== box) ? [] : ['가려짐: ' + name(b)]; })`;
async function looks(p, where) { for (const size of SIZES) { await p.size(size); await wait(130); for (const t of await p.run(HIDDEN)) p.oops(`${where} ${size.join('x')} 버튼이 ${t}`); } await p.size(SIZES[1]); await wait(100); }
const home = (id) => (id === 'bite' ? SITE : `${SITE}${id}/`), state = (id) => (id === 'hit' ? '__t.G' : '__t.game');
const plays = (p) => p.run("return JSON.parse(localStorage.getItem('playroom:plays') || '[]')");
const title = async (p, id) => { if (id === 'bite') await p.click('#games button'); await p.until('게임 시작 화면', "return document.body.dataset.screen === 'title'"); };
async function finish(id, list) { // 두 휴대폰이면 둘 다에서 끝내요
  const end = Date.now() + 40000, over = (p) => p.run("return document.body.dataset.screen === 'result'");
  for (;;) { const done = await Promise.all(list.map(over)); if (done.every(Boolean)) return; if (Date.now() > end) throw new Error(`${list[0].name}: 40초가 지나도 결과 화면이 안 나와요 (${await Promise.all(list.map((p) => p.screen()))})`); for (const [i, p] of list.entries()) if (!done[i]) await p.run(`if (document.body.dataset.screen === 'play' && ${state(id)}) { ${END[id] || END['*']} }`); await wait(150); }
}
function one(id, list, duo) { // 기록이 꼭 한 줄, 맞는 모양으로 남았는지 (모양이 틀리면 서버가 조용히 버려요)
  const [r] = list, ok = (v, most) => Number.isFinite(v) && v >= 0 && v <= most;
  if (list.length !== 1) return `기록이 한 줄이 아니라 ${list.length}줄이에요`;
  return r.game === id && r.duo === duo && /^[a-z]{1,12}$/.test(r.role) && (r.map == null || /^[a-z0-9]{1,12}$/.test(r.map)) && (duo ? r.level == null : /^(easy|normal|hard)$/.test(r.level)) && typeof r.won === 'boolean' && ok(r.score, 1e6) && ok(r.secs, 3600) ? '' : `기록의 모양이 틀려요: ${JSON.stringify(r)}`;
}
const hook = (o, fn, keys) => `const o = ${o}, was = o.${fn}; o.${fn} = function (m) { for (const k of '${keys}'.split(' ')) if (k in m) console.error("메시지 '" + m.t + "'의 '" + k + "'는 접속 코드(net.js)가 쓰는 이름이라, 중계로 보내면 덮여서 사라져요"); return was.call(this, m); }`;
const Test = {
  async look(id, open) {
    const p = await open('', home(id));
    if (id === 'bite') for (const size of SIZES) { // 첫 화면: 카드가 스크롤 없이 모두 보여야 해요 (사용자 요청)
      await p.size(size); await wait(150); const out = await p.run("const H = innerHeight, L = [...document.querySelectorAll('#games button')]; return { n: L.length, out: L.filter((b) => { const r = b.getBoundingClientRect(); return r.top < 0 || r.bottom > H || r.left < 0 || r.right > innerWidth; }).length }");
      if (out.n !== ALL.length || out.out) p.oops(`첫 화면 ${size.join('x')}: 카드 ${out.n}개 중 ${out.out}개가 화면 밖이에요`); for (const t of await p.run(HIDDEN)) p.oops(`첫 화면 ${size.join('x')} 버튼이 ${t}`);
    }
    await p.size(SIZES[1]); await title(p, id); await looks(p, '시작 화면');
    for (const s of ['help', 'duo', 'solo']) { await p.click(`#title [data-go=${s}]`); await looks(p, `${s} 창`); await p.click(`#${s} .x`); if ((await p.screen()) !== 'title') p.oops(`${s} 창의 ✕를 눌러도 시작 화면으로 안 돌아가요`); }
  },
  async solo(id, open) {
    const p = await open('', home(id)); await title(p, id); await p.click('#title [data-go=solo]');
    await PREP[id]?.(p, '#solo-start'); await p.click('#solo-start'); await p.until('시작', "return document.body.dataset.screen === 'play'"); await wait(3600); await looks(p, '게임 중');
    const snap = `return JSON.stringify(${state(id)}.s)`, a = await p.run(snap); for (let i = 0; i < 6; i++) { await p.touch(120 + i * 25, 420, 260 - i * 25, 380 + i * 12, 60); const at = await p.at('#skill:not([hidden]), #push, #btn-jump'); if (at) await p.touch(at.x, at.y); }
    if (a === (await p.run(snap))) p.oops('시작했는데 게임이 멈춰 있어요');
    await p.click('#btn-menu'); await looks(p, '쉬기 창'); await p.click('#resume'); await finish(id, [p]); await looks(p, '결과 창');
    const why = one(id, await plays(p), false); if (why) p.oops(why);
    await p.click('#again'); await p.until('한 판 더', "return document.body.dataset.screen === 'play'");
  },
  async duo(id, open, rt = RT, during) {
    const a = await open('방장', home(id) + rt); await title(a, id); await a.click('#title [data-go=duo]'); await a.click('#duo-make'); await a.until('방 만들기', "return /^\\d{5}$/.test(document.querySelector('#room-code').textContent)");
    const code = await a.run("return document.querySelector('#room-code').textContent"), b = await open('친구', `${home(id)}${rt}#${code}`), both = [a, b], start = '#lobby-start';
    if (id === 'hit') both.push(await open('셋째', `${home(id)}${rt}#${code}`)); // 여럿이 하는 게임은 세 명으로
    for (const p of both) await p.until('둘이 만나기', `return document.body.dataset.screen === 'lobby' && !document.querySelector('${start}').hidden`, 15000);
    if (id === 'hit') for (const p of both) await p.until('셋이 서로 만나기', 'return __t.R.party.all.size === 2');
    for (const p of both) await p.run(id === 'hit' ? hook('__t.R.party', 'relay', 'f n') : hook('__t.duo.room', 'send', 'f to')); // 게임이 적은 값이 보낸 사람 이름표에 덮이지 않는지
    await looks(a, '대기실'); for (const p of both) await PREP[id]?.(p, start); const chose = id === 'fart' && (await Promise.all(both.map((p) => p.run('return String(__t.foods[__t.duo.role])'))));
    for (const p of both.slice(0, -1)) await p.click(start); await wait(1500); for (const p of both) if ((await p.screen()) !== 'lobby') p.oops('한 명이 아직 준비하지 않았는데 시작됐어요');
    await both.at(-1).click(start); for (const p of both) await p.until('둘 다 준비하면 시작', "return document.body.dataset.screen === 'play'"); if (chose) for (const [i, p] of both.entries()) { const [me, foe] = await p.run('const { s, role } = __t.game; return [s[role], s[role === "puff" ? "dodge" : "puff"]].map((c) => String(c.foods))'); if (me !== chose[i] || foe !== chose[1 - i]) p.oops(`고른 음식이 달라졌어요: 나 ${chose[i]} → ${me}, 친구 ${chose[1 - i]} → ${foe}`); }
    await wait(3800); if (rt !== RT) for (const p of both) if (!(await p.run('return __t.duo.room.p2p'))) p.oops('두 휴대폰이 직접 이어지지 않았어요');
    await during?.(code); await finish(id, both);
    await wait(500); const logs = await Promise.all(both.map(plays)); logs.forEach((l, i) => { const why = one(id, l, true); if (why) both[i].oops(why); });
    if (logs.flat().filter((r) => r.won).length !== 1) a.oops(`두 휴대폰의 승부가 달라요: ${JSON.stringify(logs)}`);
    if (id !== 'hit') { // 역할이 없는 게임만 빼고
      const role = (p) => p.run('return __t.duo.role'), was = await role(a); if (was === (await role(b))) a.oops('두 사람의 역할이 같아요');
      await a.click('#res-swap'); await wait(700); const now = [await role(a), await role(b)]; if (now[0] === was || now[0] === now[1]) a.oops(`역할 바꾸기가 안 맞아요: ${was} → ${now}`);
      for (const p of both) if (!(await p.run("const e = document.querySelector('#pn'); return !!e && !e.hidden"))) p.oops('바뀐 역할 카드가 안 떠요');
    }
    for (const p of both) await PREP[id]?.(p, '#again'); for (const p of both) await p.click('#again'); for (const p of both) await p.until('한 판 더', "return document.body.dataset.screen === 'play'", 12000);
    await wait(3800); if (id === 'hit') await b.close(); else await b.cdp('Page.navigate', { url: 'about:blank' });
    const stay = both.filter((p) => p !== b); await finish(id, stay); await wait(300); for (const p of stay) { const n = (await plays(p)).length; if (n !== 2) p.oops(`친구가 나간 판까지 두 판인데 기록이 ${n}줄이에요`); }
    if (id === 'hit') return;
    await b.go(`${home(id)}${rt}#${code}`); for (const p of both) await p.until('나갔던 친구를 다시 만나기', 'return !!__t.duo?.peer', 12000);
    await a.click('#res-home'); await b.until('친구가 나간 것 알기', 'return !__t.duo?.peer', 8000);
  },
  async direct(id, open) {
    await Test.duo(id, open, RT.replace('&nop2p', ''), async (code) => { const c = await open('셋째', `${home(id)}${RT}#${code}`); await c.until('이미 두 명인 방이라고 알려 주기', "return __t.duo?.status === 'full'"); await c.close(); });
  },
  async stale(id, open) { // 저장된 값마다 엉뚱한 것이 들어 있던 휴대폰. 로그인(auth)은 supabase-js가 스스로 다루는 값이라 빼요
    for (const junk of ['{"x', '"없는값"', '-7', '[]', '{"wear":"없는옷","props":["없는소품"],"role":"없는역할","who":"없는사람"}']) {
      const p = await open('', ''); await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `const S = Storage.prototype, { getItem, setItem, removeItem } = S, mine = new Set(); S.getItem = function (k) { return mine.has(k) || !/^(cheekbite|playroom):(?!auth)/.test(k) ? getItem.call(this, k) : ${JSON.stringify(junk)}; }; S.setItem = function (k, v) { mine.add(k); setItem.call(this, k, v); }; S.removeItem = function (k) { mine.add(k); removeItem.call(this, k); };` });
      await p.go(home(id)); await title(p, id); await p.click('#title [data-go=solo]'); await PREP[id]?.(p, '#solo-start'); await p.click('#solo-start');
      await p.until(`저장값이 ${junk}일 때 시작`, "return document.body.dataset.screen === 'play'"); await wait(400); await p.close(); // 한꺼번에 열어 두면 메모리가 모자라요
    }
  },
};

// ───────────── 돌리기 ─────────────
const serve = () => new Promise((ok, no) => { const s = spawn(process.execPath, [path.join(ROOT, 'dev/serve.mjs')], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORT } }); let e = ''; s.stderr.on('data', (d) => { e += d; }); s.stdout.once('data', () => setTimeout(ok, 200, s)); s.on('exit', () => no(new Error('개발 서버가 안 떠요\n' + e.slice(0, 300)))); });
const began = Date.now(), server = await serve(), chrome = await new Chrome().open().catch((e) => { server.kill(); console.error(e.message); process.exit(2); });
let bad = 0;
async function attempt(kind, id, test) {
  const pages = [], open = async (who, url) => { const p = await chrome.page(`${id} ${kind}${who && ' ' + who}`, url); pages.push(p); return p; }; let fail = '';
  try { await test(id, open); } catch (e) { fail = e.message; }
  const L = [fail, ...pages.flatMap((p) => p.bad.map((t) => (pages.length > 1 ? `${p.name.split(' ').pop()}: ` : '') + t))].filter(Boolean);
  console.log(`${L.length ? '✗' : '✓'} ${id.padEnd(5)} ${kind}`); for (const t of L) console.log('    ' + t);
  if (L.length) { bad++; for (const p of pages) await p.shot().then((f) => console.log('    화면 그림: ' + f), () => {}); }
  for (const p of pages) await p.close();
}
const jobs = ['look', 'solo', 'duo', 'direct', 'stale'].filter(on).flatMap((t) => (t === 'direct' && !picked.length ? ['bite'] : games.filter((id) => t !== 'direct' || id !== 'hit')).map((id) => () => attempt(t, id, Test[t])));
await Promise.all(Array.from({ length: Math.min(6, Math.ceil(os.availableParallelism() * 1.5)) }, async () => { while (jobs.length) await jobs.shift()(); }));
if (on('offline')) await attempt('offline', 'all', async (_, open) => { // 맨 마지막: 서버를 끄니까요
  if (spawnSync(process.execPath, [path.join(ROOT, 'dev/release.mjs'), '--check']).status) throw new Error('저장 목록이 옛것이에요. node dev/release.mjs를 먼저 실행해 주세요');
  const p = await open('', SITE + '?sw'); await p.until('비행기 모드 저장', "return navigator.serviceWorker.ready.then((r) => !!r.active && !!navigator.serviceWorker.controller)", 30000);
  server.kill(); await wait(300); p.quiet = true; // 서버가 없으니 못 받는 것은 당연해요. 열리는지만 봐요
  for (const id of ALL) { await p.go(id === 'bite' ? SITE + 'index.html' : home(id)).catch(() => { throw new Error(`인터넷이 없으면 ${id}가 안 열려요`); }); if (!(await p.run('return !!window.__t'))) throw new Error(`인터넷이 없으면 ${id}가 시작되지 않아요`); }
});
chrome.close(); server.kill();
console.log(bad ? `\n${bad}가지가 실패했어요 (${Math.round((Date.now() - began) / 1000)}초)` : `\n모두 괜찮아요 (${Math.round((Date.now() - began) / 1000)}초)`);
process.exitCode = bad ? 1 : 0;
