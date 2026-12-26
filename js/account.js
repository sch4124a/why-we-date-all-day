// 로그인과 내 기록. 모든 게임이 같이 써요. 로그인은 선택이라, 안 해도 게임은 똑같이 돼요.
// 끝난 판은 먼저 휴대폰에 적어 두고, 로그인되어 있으면 서버로 보내요. 나중에 로그인해도 밀린 판이 같이 들어가요.
//
//   import * as Account from './account.js';
//   Account.mount(자리)            로그인 / 내 기록 버튼을 그 자리에 넣어요
//   Account.note({ game, duo, role, level, map, won, score, secs }, 글자줄)   한 판이 끝날 때 불러요
//     game: 게임 id, role: 역할 id (둘 다 영어 소문자 1~12자), level과 map은 영어 소문자와 숫자 1~12자이고 없어도 돼요
//     score: 점수(숫자, 볼깨물기는 물린 횟수), secs: 걸린 시간(초)
//     글자줄(선택)에는 "로그인하면 기록이 남아요"나 "지금 3연승!" 같은 한마디를 적어 줘요
//   Account.open('bite')           내 기록 창 열기 (로그인 전이면 로그인 창)
//   Account.on((me) => …)          로그인이 바뀌거나 서버에서 새 값을 받을 때마다 불러 줘요. me는 마지막으로 받은 내 정보, 로그아웃이면 null
//   Account.signedIn()             로그인해 둔 휴대폰인지
//   await Account.refresh('bite')  밀린 판을 보내고 내 정보를 새로 받아요. 로그인 전이면 null
//   await Account.call('playroom_…', { … })   로그인한 채로 서버 함수 부르기. 로그인 전이면 'login' 오류
//   await Account.ask('playroom_…', { … })    로그인 전에도 되는 서버 함수 부르기 (랭킹). 밀린 판이 있으면 먼저 보내요
//   Account.games()                내 기록과 랭킹에 나오는 게임 [{ id, name }]
import * as CFG from './config.js';
import { EARN } from './goods.js';
import { offline } from './offline.js';
import './win.js'; // 창의 공통 틀: 닫기와 아래 버튼은 늘 보이고 가운데만 스크롤돼요

const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem('playroom:' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('playroom:' + k) : localStorage.setItem('playroom:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
// 로그인 정보를 두는 곳. '로그인 유지'면 이 기기에 계속 두고, 끄면 이 창을 닫을 때 사라져요
const mem = new Map(); // 저장을 막아 둔 브라우저에서는 이 화면이 열려 있는 동안만
const once = (on) => { try { if (on == null) return sessionStorage.getItem('playroom:once') === '1'; on ? sessionStorage.setItem('playroom:once', '1') : sessionStorage.removeItem('playroom:once'); } catch { /* 무시 */ } return !!on; };
const jar = {
  getItem(k) { try { return sessionStorage.getItem(k) ?? localStorage.getItem(k) ?? mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  setItem(k, v) {
    try { if (once()) sessionStorage.setItem(k, v); else { localStorage.setItem(k, v); sessionStorage.removeItem(k); } mem.delete(k); } catch { mem.set(k, v); }
  },
  // 이 창 것부터 지워요. 유지를 끈 예전 탭이 뒤에서 풀리면서, 다른 탭에서 유지해 둔 로그인까지 지우지 않게
  removeItem(k) { mem.delete(k); try { (sessionStorage.getItem(k) != null ? sessionStorage : localStorage).removeItem(k); } catch { /* 무시 */ } },
};
const AUTH = 'playroom:auth'; // 바꾸면 모두 다시 로그인해야 하니 그대로 둬요
// 아이폰은 홈 화면 아이콘, 사파리, 크롬, 다른 앱 안의 창이 저장 공간을 따로 써서 로그인도 여는 곳마다 한 번씩 해야 해요
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const icon = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// 로그인이 풀렸다고 할 때 서버 기록에서 이유를 찾게 연결할 때 붙이는 꼬리표. 창 종류와 로그인 유지 여부만 있고 누구인지는 없어요
//   hidden: 개인정보 보호 탭인지,  seen: new(이 창에서 로그인한 적 없음), out(직접 로그아웃함), yes(로그인한 적 있음. 이 상태로 비밀번호를 다시 넣었다면 풀린 거예요)
const trace = (url, o) => { // 부를 때마다 지금 상태로 적어요
  const headers = new Headers(o?.headers);
  headers.set('X-Client-Info', `playroom; window=${icon ? 'icon' : 'tab'}; hidden=${hidden ? 'yes' : 'no'}; seen=${!ls.get('been') ? 'new' : ls.get('out') ? 'out' : 'yes'}; keep=${once() ? 'no' : 'yes'}`);
  return fetch(url, { ...o, headers });
};
// 아이폰의 개인정보 보호 탭은 탭을 닫거나 사파리가 꺼지면 저장한 것이 모두 사라져서, 로그인 유지를 켜도 풀려요. 그 탭에서만 막히는 저장 두 가지를 해 보고 알아내요
let hidden = false, peekP = null;
const peek = () => (peekP ||= Promise.all([
  new Promise((ok) => {
    try {
      const no = (e) => ok(/preparing Blob|not yet supported/.test(e?.message)), r = indexedDB.open('playroom-peek', 1);
      r.onerror = r.onblocked = () => ok(false);
      r.onupgradeneeded = () => { try { const q = r.result.createObjectStore('t', { autoIncrement: true }).put(new Blob(['a'])); q.onsuccess = () => ok(false); q.onerror = (e) => { e.preventDefault(); no(q.error); }; } catch (e) { no(e); } };
      r.onsuccess = () => { r.result.close(); ok(false); indexedDB.deleteDatabase('playroom-peek'); };
    } catch { ok(false); }
  }),
  navigator.storage?.getDirectory ? navigator.storage.getDirectory().then(() => false, (e) => /unknown transient reason/.test(e?.message)) : false,
]).then((a) => { hidden = a.includes(true); if (hidden && box && !box.hidden) warn(); }));
const KEEP = 300, ONCE = 30; // 로그인 전이거나 인터넷이 없을 때 휴대폰이 기억하는 판 수 (긴 비행도 넉넉하게), 서버가 한 번에 받는 판 수
// 내 기록 창과 랭킹 창에 보이는 게임들. 새 게임은 여기에 한 묶음 더하면 두 창에 탭이 생겨요 (서버는 고칠 것이 없어요).
//   roles: 역할 id와 이름, level: 컴퓨터 이름, best: 역할마다 한 줄 자랑 (t는 그 역할의 누적 기록, 없으면 undefined)
//   t에 들어 있는 값: games, wins, duo_games, duo_wins, clean_wins(점수 0으로 이긴 판), best_secs, best_score, streak, best_streak
const GAMES = {
  bite: {
    name: '볼깨물기', roles: { man: '깨무는 쪽', crew: '피하는 쪽' }, // 역할 id는 그대로 두고 이름만 바꿨어요. 누구나 두 역할을 다 해요
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { man: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '첫 승 도전!'), crew: (t) => (t?.clean_wins ? `완벽 방어 ${t.clean_wins}번` : '완벽 방어 도전!') },
  },
  where: {
    name: '어디야?', roles: { man: '뽀글이', girl: '여자친구' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { man: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '첫 도착 도전!'), girl: (t) => (t?.best_score ? `잔소리 ${t.best_score}번 명중` : '잔소리 명중 도전!') },
  },
  fart: {
    name: '방구 피하기', roles: { puff: '뀌기', dodge: '피하기' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { puff: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '첫 승 도전!'), dodge: (t) => (t?.best_score ? `최고 ${t.best_score}개 피함` : '첫 방구 피하기 도전!') },
  },
  lunch: {
    name: '점심 메뉴', roles: { crew: '여자친구', man: '남자친구' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { crew: (t) => (t?.best_streak ? `최고 ${+t.best_streak}연승` : '첫 승 도전!'), man: (t) => (t?.best_streak ? `최고 ${+t.best_streak}연승` : '첫 승 도전!') }, // 예전 규칙의 점수와 시간이 섞여 있어서 연승만 보여 줘요
  },
  clean: {
    name: '치웠어?', roles: { man: '뽀글이', girl: '여자친구' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { man: (t) => (t?.best_score ? `한 판에 ${+t.best_score}개 어지름` : '첫 어지르기 도전!'), girl: (t) => (t?.best_score ? `한 판에 ${+t.best_score}개 치움` : '첫 청소 도전!') },
  },
  wake: {
    name: '뙈지야!', roles: { man: '뽀글이', girl: '여자친구' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { man: (t) => (t?.best_streak ? `${t.best_streak}번 연달아 더 자기 성공` : '더 자기 도전!'), girl: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '첫 깨우기 도전!') },
  },
  hit: { // 점수는 한 라운드에 가장 많이 가져온 코인
    name: '옷 갈아입기', roles: { man: '뽀글이', crew: '여자친구' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { man: (t) => (t?.best_score ? `한 번에 코인 ${+t.best_score}개` : '첫 코인 도전!'), crew: (t) => (t?.best_score ? `한 번에 코인 ${+t.best_score}개` : '첫 코인 도전!') },
  },
  bed: {
    name: '찌부 백룸', roles: { wall: '벽 쪽', floor: '바닥 쪽' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { wall: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '침대 독차지 도전!'), floor: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '침대 독차지 도전!') },
  },
  peek: {
    name: '봤어 안봤어', roles: { look: '몰래 보기', sneak: '다가가기' },
    level: { easy: '순한맛 컴퓨터', normal: '보통맛 컴퓨터', hard: '매운맛 컴퓨터' },
    best: { look: (t) => (t?.best_streak ? `최고 ${+t.best_streak}연속 시치미` : '첫 시치미 도전!'), sneak: (t) => (t?.best_secs != null ? `가장 빨리 ${+t.best_secs}초` : '첫 뒤통수 톡 도전!') },
  },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let user = null, joining = !ls.get('been'), busy = false, tab = GAMES[ls.get('last')] ? ls.get('last') : 'bite'; // tab: 마지막으로 한 게임부터 보여요
const mine = {}; // 게임마다 서버에서 받아 온 내 기록
const slots = [], fans = new Set();
let latest = null; // 마지막으로 받은 내 정보
const tellAll = () => { for (const f of fans) try { f(latest); } catch (e) { console.error(e); } };

// ───────────── Supabase 연결 ─────────────
let sbP = null;
async function supa() {
  if (offline()) throw new Error('load'); // 비행기 모드에서는 기다리지 않고 바로 알려요
  const sb = await link();
  if (!user && jar.getItem(AUTH)) setUser((await sb.auth.getSession()).data.session?.user || null); // 인터넷이 없을 때 열어서 아직 확인을 못 했던 경우
  return sb;
}
function link() {
  return (sbP ||= (async () => {
    if (!window.supabase?.createClient) {
      await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = new URL('../vendor/supabase-2.121.0.js', import.meta.url).href;
        s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); };
        document.head.append(s);
      });
    }
    // 같은 주소를 쓰는 다른 앱과 섞이지 않게 저장 이름을 따로 써요
    const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
      auth: { storage: jar, storageKey: AUTH, detectSessionInUrl: false }, global: { fetch: trace },
    });
    sb.auth.onAuthStateChange((_e, s) => setUser(s?.user || null));
    const { data } = await sb.auth.getSession();
    setUser(data.session?.user || null);
    return sb;
  })().catch((e) => { sbP = null; throw e; }));
}
function setUser(u) {
  const changed = user?.id !== u?.id;
  user = u;
  if (changed) { latest = null; for (const k in mine) delete mine[k]; }
  for (const b of slots) b.textContent = label();
  if (changed) tellAll();
}
async function rpc(name, args) {
  const { data, error } = await (await supa()).rpc(name, args);
  if (error) throw error;
  return data;
}
async function desk(body, token) { // 가입 창구 (supabase/functions/playroom)
  const r = await fetch(`${CFG.SUPABASE_URL}/functions/v1/playroom`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', apikey: CFG.SUPABASE_KEY, ...(token && { authorization: `Bearer ${token}` }) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.err || 'server');
}
// 아이디를 로그인용 주소로 바꿔요. 창구 함수의 mailOf와 똑같아야 해요
async function mailOf(id) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id.toLowerCase()));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40) + '@player.playroom.invalid';
}

// ───────────── 기록 남기기 ─────────────
const waiting = () => ls.get('plays') || [];
let line_ = Promise.resolve();
function flush(game) { // 밀린 판을 보내고 내 기록을 받아 와요. 한 번에 하나씩
  const run = async () => {
    let n = 0, q = waiting().slice(0, ONCE);
    do {
      mine[game] = q.length ? await rpc('playroom_save', { plays: q, game }) : await rpc('playroom_me', { game });
      if (q.length) { const sent = new Set(q.map((g) => g.id)); ls.set('plays', waiting().filter((g) => !sent.has(g.id))); }
      n += q.length; q = waiting().slice(0, ONCE);
    } while (q.length);
    latest = mine[game]; tellAll();
    return n;
  };
  return (line_ = line_.then(run, run));
}
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

export function note(g, line) {
  const r = (v) => Math.round((v || 0) * 10) / 10;
  ls.set('plays', [...waiting(), { ...g, id: uuid(), at: new Date().toISOString(), score: r(g.score), secs: r(g.secs) }].slice(-KEEP));
  if (GAMES[g.game]) ls.set('last', tab = g.game);
  const tell = (t) => { if (line) line.textContent = t; };
  tell('');
  if (!signedIn()) return tell(g.duo ? '첫 화면에서 로그인하면 기록과 포인트가 쌓여요' : '로그인하면 기록과 포인트가 쌓여요');
  if (offline()) return tell('인터넷이 연결되면 기록에 남길게요');
  tell('기록에 남기는 중…');
  const had = ls.get('wallet')?.points; // 마지막으로 본 포인트 (shop.js가 적어 둬요)
  supa().then(() => {
    if (!user) return tell(signedIn() ? '인터넷이 연결되면 기록에 남길게요' : '다시 로그인하면 기록이 남아요');
    return flush(g.game).then(() => {
      const n = mine[g.game].tally.all?.streak || 0;
      const got = mine[g.game].wallet?.points - had; // 샵이 아직 없으면 NaN
      tell([got > 0 && `+${got}포인트!`, g.won && n > 1 && `지금 ${n}연승이에요`].filter(Boolean).join(' ') || '기록에 남겼어요');
    });
  }).catch(() => tell('인터넷이 연결되면 기록에 남길게요'));
}

export const login = () => user?.user_metadata?.login || ''; // 내 아이디. 화면에 보여 주는 데만 써요
export function nick() { // 내 닉네임. 여럿이 하는 게임에서 누가 누구인지 보여 줄 때 써요. 로그인 전이면 빈 글자
  try { return String((user || JSON.parse(jar.getItem(AUTH))?.user)?.user_metadata?.name || '').slice(0, 10); } catch { return ''; }
}
export const keep = (wallet) => { if (latest) latest.wallet = wallet; }; // 샵이 받은 새 지갑. 나중에 기록을 다시 알릴 때 예전 포인트로 돌아가지 않게
export const signedIn = () => !!(user || jar.getItem(AUTH));
export function on(fn) { fans.add(fn); fn(latest); return () => fans.delete(fn); }
export async function refresh(game = tab) {
  if (!signedIn()) return null;
  await supa();
  if (!user) return null;
  await flush(game);
  return latest;
}
export async function call(name, args) {
  if (signedIn()) await supa();
  if (!user) throw new Error('login');
  return rpc(name, args);
}
export async function ask(name, args) {
  await supa();
  if (user && waiting().length) await flush(tab).catch(() => {});
  return rpc(name, args);
}
export const games = () => Object.entries(GAMES).map(([id, g]) => ({ id, name: g.name }));

// ───────────── 내 기록 창 ─────────────
const CSS = `
#ac { position: fixed; inset: 0; z-index: 7; display: flex; justify-content: center; align-items: center; overflow: hidden; background: rgba(90, 52, 54, .36); color: #5a3436;
  padding: calc(16px + env(safe-area-inset-top, 0px)) 20px calc(20px + env(safe-area-inset-bottom, 0px)); font: 17px/1.45 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#ac[hidden], #ac [hidden] { display: none !important; }
#ac * { box-sizing: border-box; margin: 0; }
#ac .c { width: min(100%, 360px); margin: auto; text-align: center; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); }
#ac h2 { font-size: 26px; font-weight: 400; line-height: 1.25; overflow-wrap: anywhere; }
#ac button:where(:not(.x)) { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; min-height: 44px; touch-action: manipulation; }
#ac button:focus-visible, #ac input:focus-visible { outline: 3px solid #2f6fd6; outline-offset: 2px; }
#ac button:disabled { opacity: .55; }
#ac .b { width: 100%; font-size: 20px; padding: 10px 14px; border: 3.5px solid #5a3436; border-radius: 22px; background: #ff7d8c; color: #fff; box-shadow: inset 0 -5px 0 #e25a6d, 0 4px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); }
#ac .b:active { transform: translateY(3px); box-shadow: inset 0 -3px 0 #e25a6d, 0 1px 0 #5a3436; }
#ac .pair { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 10px; }
#ac .b.rank { background: #59c3b5; box-shadow: inset 0 -5px 0 #3a9d92, 0 4px 0 #5a3436; }
#ac .b.rank:active { box-shadow: inset 0 -3px 0 #3a9d92, 0 1px 0 #5a3436; }
#ac form, #ac .out, #ac .in { display: grid; gap: 10px; }
#ac .in { gap: 12px; }
#ac .seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border: 3px solid #5a3436; border-radius: 18px; overflow: hidden; background: #fff; }
#ac .seg [aria-checked=true] { background: #ffe27a; }
#ac .games { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; border: 0; border-radius: 0; background: none; overflow: visible; }
#ac .games button { flex: 1 1 auto; padding: 4px 12px; font-size: 16px; border: 3px solid #5a3436; border-radius: 16px; background: #fff; }
#ac input { width: 100%; min-width: 0; font: 20px Jua, sans-serif; color: #5a3436; background: #fff; border: 3px solid #5a3436; border-radius: 18px; padding: 10px 14px; user-select: text; -webkit-user-select: text; }
#ac input::placeholder { color: #a08a7c; }
#ac .tip { font-size: 15px; }
#ac .idrow { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px 10px; }
#ac .idrow span { display: flex; gap: 8px; } #ac .idrow button { min-height: 40px; padding: 2px 12px 4px; font-size: 15px; background: #fff; border: 3px solid #5a3436; border-radius: 15px; }
#ac .b.no { background: #fff; color: #5a3436; text-shadow: none; box-shadow: inset 0 -5px 0 #f1e2cf, 0 4px 0 #5a3436; }
#ac .b.no:active { box-shadow: inset 0 -3px 0 #f1e2cf, 0 1px 0 #5a3436; }
#ac .keep { display: flex; width: fit-content; max-width: 100%; margin: 0 auto; justify-content: center; align-items: center; gap: 9px; min-height: 44px; cursor: pointer; -webkit-tap-highlight-color: transparent; }
#ac .keep input { appearance: none; -webkit-appearance: none; flex: none; width: 28px; height: 28px; padding: 0; border-radius: 10px; display: grid; place-items: center; cursor: pointer; }
#ac .keep input:checked { background: #59c3b5; }
#ac .keep:has(input:not(:checked)) { color: #b3283f; }
#ac .keep input:checked::after { content: ''; width: 7px; height: 13px; margin-top: -4px; border: solid #fff; border-width: 0 4px 4px 0; border-radius: 2px; transform: rotate(45deg); }
#ac .say:empty { display: none; }
#ac .say.bad, #ac .wait.bad { color: #b3283f; }
#ac .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
#ac .two > div { padding: 9px 6px; border: 3px solid #f3dcc0; border-radius: 20px; background: #fff; display: grid; }
#ac .two b, #ac .three b { font-weight: 400; font-size: 21px; }
#ac small { font-size: 14px; }
#ac .three { display: grid; grid-template-columns: repeat(3, 1fr); background: #fff0f1; border-radius: 20px; padding: 8px 4px; }
#ac .three span { display: grid; }
#ac ul { list-style: none; padding: 0; display: grid; gap: 5px; text-align: left; font-size: 16px; }
#ac li { display: grid; grid-template-columns: auto 1fr auto; gap: 9px; align-items: center; }
#ac li b { font-weight: 400; width: 28px; text-align: center; border-radius: 9px; background: #e9dfd4; }
#ac li b.w { background: #ffd0d6; color: #a3223a; }
#ac li.none { display: block; text-align: center; }
#ac .foot { display: flex; justify-content: center; gap: 6px 18px; flex-wrap: wrap; }
#ac .foot button, #ac .foot a { font-size: 15px; color: inherit; text-decoration: underline; text-underline-offset: 4px; min-height: 40px; line-height: 40px; padding: 0 4px; }
@media (max-height: 620px) { #ac h2 { font-size: 22px; } #ac .b { font-size: 18px; } }
`;
const HTML = `
<div class="c win" role="dialog" aria-modal="true" aria-labelledby="ac-t">
  <header><h2 id="ac-t"></h2><button type="button" class="x" aria-label="닫기"></button></header>
  <div class="bd">
    <div class="out">
      <p class="wait"></p>
      <form id="ac-f">
        <div class="seg" role="radiogroup" aria-label="가입하거나 로그인하기">
          <button type="button" role="radio" data-join="1">처음이에요</button><button type="button" role="radio" data-join="">로그인</button>
        </div>
        <input name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="16" placeholder="아이디 (영어, 숫자)" aria-label="아이디, 영어와 숫자로 네 글자에서 열여섯 글자">
        <input name="password" type="password" maxlength="72" placeholder="비밀번호 (8자 이상)" aria-label="비밀번호, 여덟 글자 이상">
        <input name="nickname" autocomplete="nickname" spellcheck="false" maxlength="10" placeholder="닉네임 (랭킹에 보여요)" aria-label="닉네임, 한 글자에서 열 글자. 랭킹에 보여요">
        <p class="tip">꼭 기억해 주세요. 잊으면 다시 찾을 수 없어요.</p>
        <label class="keep"><input type="checkbox" checked><span>이 기기에서 로그인 유지</span></label>
      </form>
    </div>
    <div class="in" hidden>
      <div class="idrow"><p class="tip uid"></p><span><button type="button" class="renick">닉네임 바꾸기</button><button type="button" class="gift">포인트 선물하기</button></span></div>
      <div class="idrow off" hidden><p class="tip">창을 닫으면 로그아웃돼요</p><span><button type="button">로그인 유지하기</button></span></div>
      <div class="seg games" role="radiogroup" aria-label="게임 고르기"></div>
      <div class="two"></div>
      <div class="three"></div>
      <ul></ul>
    </div>
    <form class="nick" id="ac-n" hidden>
      <input name="newnick" autocomplete="off" spellcheck="false" maxlength="10" placeholder="새 닉네임 (1~10자)" aria-label="새 닉네임, 한 글자에서 열 글자">
      <p class="tip">랭킹에도 새 닉네임으로 보여요. 아이디와 기록은 그대로예요.</p>
    </form>
    <div class="foot"><button type="button" class="logout">로그아웃</button><button type="button" class="drop">계정 지우기</button><a target="_blank" rel="noopener">개인정보 안내</a></div>
  </div>
  <footer>
    <p class="say" role="status" aria-live="polite"></p>
    <button class="b go" form="ac-f"></button>
    <div class="pair" hidden><button type="button" class="b rank">랭킹 보기</button><button type="button" class="b ok">좋아요</button></div>
    <div class="pair nick" hidden><button type="button" class="b no">취소</button><button class="b" form="ac-n">바꾸기</button></div>
  </footer>
</div>`;
let box = null;
const $ = (s) => box.querySelector(s), $$ = (s) => [...box.querySelectorAll(s)];
function build() {
  if (box) return;
  document.head.append(el('style', '', CSS));
  box = el('section'); box.id = 'ac'; box.hidden = true; box.innerHTML = HTML; // 정해진 틀만 넣어요. 이름은 항상 textContent로
  document.body.append(box);
  $('a').href = new URL('../privacy.html', import.meta.url).href;
  $('form').onsubmit = submit; $('.keep input').onchange = kept;
  for (const b of $$('[data-join]')) b.onclick = () => { joining = !!b.dataset.join; paint(); };
  for (const g in GAMES) { const b = el('button', '', GAMES[g].name); b.type = 'button'; b.role = 'radio'; b.dataset.game = g; b.onclick = () => load(g); $('.games').append(b); }
  $('.games').hidden = Object.keys(GAMES).length < 2;
  $('.rank').onclick = () => import('./rank.js').then((R) => R.open(tab), () => say('인터넷 연결을 확인해 주세요.', true));
  $('.logout').onclick = logout; $('.drop').onclick = drop;
  $('.off button').onclick = () => { const v = jar.getItem(AUTH); once(false); if (v) jar.setItem(AUTH, v); stay(); paint(); say(mem.has(AUTH) ? FORGET : '이제 다시 로그인하지 않아도 돼요!', mem.has(AUTH)); };
  $('.renick').onclick = () => { renaming = true; paint(); $('[name=newnick]').value = mine[tab]?.name || ''; $('[name=newnick]').focus(); };
  $('.gift').onclick = () => import('./gift.js').then((G) => G.open(), () => say('인터넷 연결을 확인해 주세요.', true));
  $('.no').onclick = () => { renaming = false; paint(); }; $('#ac-n').onsubmit = rename;
  $('.x').onclick = close;
  $('.ok').onclick = () => { close(); if (fresh) import('./shop.js').then((m) => m.open()); }; // 막 가입했으면 선물 포인트로 하나 골라 보게
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && !busy) close(); });
}
// 자판을 내리려고 빈 곳을 누르다가 체크가 풀리면 모르고 지나가기 쉬워서, 글자를 누를 때만 바뀌고 꺼지면 글자로도 알려 줘요
function kept() { $('.keep span').textContent = $('.keep input').checked ? '이 기기에서 로그인 유지' : '창을 닫으면 로그아웃돼요'; }
let back = null;
let fresh = false; // 방금 가입했는지
let renaming = false; // 닉네임을 바꾸는 중인지
function close() { box.hidden = true; back?.focus?.(); }
const label = () => (signedIn() ? '내 기록' : '로그인');
export function mount(place) {
  const b = el('button', place.dataset.button || 'btn mini', label()); b.type = 'button';
  b.onclick = () => open(place.dataset.game || tab);
  slots.push(b); place.replaceChildren(b);
}
export function open(game = tab) {
  build(); if (apple) peek(); $('.keep input').checked = true; kept(); fresh = renaming = false; back = document.activeElement; tab = GAMES[game] ? game : 'bite'; box.hidden = false; paint();
  if (signedIn()) load(game);
}
async function load(game) {
  tab = game; paint();
  try { await supa(); if (user) await flush(game); else if (signedIn()) throw new Error('load'); } catch { if (tab === game) { paint(); say('인터넷 연결을 확인해 주세요. 기록은 휴대폰에 잘 있어요.', true); } return; }
  if (tab === game) paint();
}
function say(msg, bad) { const p = $('.say'); p.textContent = msg; p.classList.toggle('bad', !!bad); }
function wait(on) { busy = on; for (const b of $$('button, input')) b.disabled = on; }

function warn() { // 개인정보 보호 탭이면 로그인하기 전에도, 한 뒤에도 알려 줘요
  if (!hidden) return;
  $('.wait').textContent = '지금은 개인정보 보호 탭이에요. 탭을 닫으면 로그인이 풀리니 일반 탭에서 열어 주세요.'; $('.wait').classList.add('bad');
  $('.off').hidden = false; $('.off p').textContent = '개인정보 보호 탭이라 닫으면 로그아웃돼요'; $('.off button').hidden = true;
}
function paint() {
  const inn = signedIn(), n = waiting().length; // 인터넷이 없어서 확인을 못 했을 뿐이면 로그인 창을 보이지 않아요
  $('.in').hidden = !inn; $('.out').hidden = inn; $('.pair').hidden = !inn; $('.go').hidden = inn; $('.logout').hidden = $('.drop').hidden = !inn;
  say(''); armed = 0; $('.drop').textContent = '계정 지우기'; $('.ok').textContent = fresh ? '샵에서 하나 고르기' : '좋아요'; $('.rank').hidden = !!fresh;
  renaming &&= inn; for (const e of $$('.nick')) e.hidden = !renaming;
  if (renaming) { $('.in').hidden = $('.pair').hidden = $('.foot').hidden = true; $('#ac-t').textContent = '닉네임 바꾸기'; return; }
  $('.foot').hidden = false;
  if (!inn) {
    $('#ac-t').textContent = '기록 남기기';
    $('.wait').classList.remove('bad'); $('.wait').textContent = (joining ? `가입하면 ${EARN.gift}포인트를 선물로 드려요. 샵에서 하나 살 수 있어요.` : '') + (!joining && apple ? (icon ? '홈 화면 아이콘은 로그인이 따로예요. 여기서 한 번만 하면 돼요.' : '사파리, 크롬, 홈 화면 아이콘은 로그인이 따로예요. 늘 같은 곳에서 열어 주세요.') : n ? ` 이 휴대폰에서 한 ${n}판도 같이 넣어 드려요.` : joining ? '' : '한 계정에 두 캐릭터 기록이 모두 남아요.');
    for (const b of $$('[data-join]')) b.setAttribute('aria-checked', !!b.dataset.join === joining);
    $('form .tip').hidden = $('[name=nickname]').hidden = !joining; $('.go').textContent = joining ? '가입하고 시작' : '로그인';
    $('[name=password]').autocomplete = joining ? 'new-password' : 'current-password'; warn();
    return;
  }
  const me = mine[tab], G = GAMES[tab], T = me?.tally || {};
  $('#ac-t').textContent = me ? `${me.name}의 기록` : offline() ? '내 기록' : '기록을 가져오는 중…';
  const login = user?.user_metadata?.login;
  $('.off').hidden = !once(); warn(); $('.uid').hidden = !login; $('.uid').textContent = `아이디 ${login}`; $('.renick').hidden = !me; $('.gift').hidden = me?.wallet?.can == null;
  for (const b of $$('[data-game]')) b.setAttribute('aria-checked', b.dataset.game === tab);
  const wins = (a, b) => (me ? `${a || 0}판 ${b || 0}승` : '…');
  $('.two').hidden = !Object.keys(G.roles).length;
  $('.two').replaceChildren(...Object.entries(G.roles).map(([r, name]) => {
    const d = el('div'); d.append(el('small', '', name), el('b', '', wins(T[r]?.games, T[r]?.wins)), el('small', '', me ? G.best[r](T[r]) : '…')); return d;
  }));
  $('.three').replaceChildren(...[['지금 연승', T.all?.streak || 0], ['최고 연승', T.all?.best_streak || 0], ['친구와', wins(T.all?.duo_games, T.all?.duo_wins)]].map(([k, v]) => {
    const s = el('span'); s.append(el('small', '', k), el('b', '', me ? v : '…')); return s;
  }));
  $('ul').replaceChildren(...(me?.recent || []).slice(0, 5).map((g) => {
    const li = el('li'), role = G.roles[g.role];
    li.append(el('b', g.won ? 'w' : '', g.won ? '승' : '패'), el('span', '', `${role ? withRo(role) + ' ' : ''}${g.duo ? '친구와' : `${G.level[g.level] || '컴퓨터'}와`}`), el('small', '', day(g.at)));
    return li;
  }));
  if (me && !me.recent.length) $('ul').append(el('li', 'none', '한 판 하고 오면 여기에 남아요.'));
}
// '뽀글이로', '승무원으로'처럼 받침에 맞춰요
function withRo(w) { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c > 0 && c !== 8 ? '으로' : '로'); }
function day(at) {
  const d = new Date(at), n = new Date(), k = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const ago = Math.round((k(n) - k(d)) / 864e5);
  return ago <= 0 ? '오늘' : ago === 1 ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

// ───────────── 아이디로 가입하고 로그인하기 ─────────────
const WHY = {
  id: '아이디는 영어와 숫자로 4~16자예요.',
  name: '닉네임은 한글, 영어, 숫자로 1~10자예요.',
  password: '비밀번호는 8자 이상으로 해 주세요.',
  taken: '이미 있는 아이디예요. 다른 아이디는 어때요?',
  slow: '지금 가입이 몰렸어요. 조금 뒤에 다시 해 주세요.',
  invalid_credentials: '아이디나 비밀번호가 달라요.',
  over_request_rate_limit: '너무 여러 번 했어요. 조금 뒤에 다시 해 주세요.',
};
const FORGET = '이 창은 로그인을 기억하지 못해요. 사파리나 크롬에서 직접 열어 주세요.'; // 저장이 막혔거나 가득 찬 창
const NICK = /^[\p{L}\p{N}_ ]{1,10}$/u;
const oops = (x) => WHY[x.code] || WHY[x.message] || (x instanceof TypeError || x.message === 'load' || x.name === 'AuthRetryableFetchError' ? '인터넷 연결을 확인해 주세요.' : '잘 안 됐어요. 잠시 뒤에 다시 해 주세요.');
async function submit(e) {
  e.preventDefault();
  if (busy) return;
  const passIn = $('[name=password]'), text = (k) => $(`[name=${k}]`).value.normalize('NFC').trim();
  const id = text('username').toLowerCase(), name = text('nickname'), password = passIn.value;
  if (!/^[a-z0-9_]{4,16}$/.test(id)) return say(WHY.id, true);
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return say(WHY.password, true);
  if (joining && !NICK.test(name)) return say(WHY.name, true);
  wait(true); say(joining ? '가입하는 중…' : '로그인하는 중…'); once(!$('.keep input').checked);
  try {
    const sb = await supa();
    if (joining) await desk({ op: 'join', id, name, password });
    const { error } = await sb.auth.signInWithPassword({ email: await mailOf(id), password });
    if (error) throw error;
    passIn.value = ''; document.activeElement?.blur?.();
    await welcome();
  } catch (x) {
    wait(false);
    say(oops(x), true);
  }
}
// 오래 안 와도 브라우저가 저장한 것을 지우지 않게 부탁해 둬요 (파이어폭스는 허락 창이 떠서 빼요)
function stay() { if (!once() && !/Firefox\//.test(navigator.userAgent)) try { navigator.storage?.persist?.().catch(() => {}); } catch { /* 무시 */ } }
async function welcome() {
  if (once()) try { localStorage.removeItem(AUTH); } catch { /* 무시 */ } // 유지하지 않기로 했으니 전에 유지해 둔 로그인도 지워요
  ls.set('been', 1); ls.set('out', null); fresh = joining; joining = false; stay();
  let n = 0, ok = true;
  try { n = await flush(tab); } catch { ok = false; /* 기록은 휴대폰에 남아 있으니 다음에 보내요 */ }
  wait(false); paint();
  if (mem.has(AUTH)) return say(FORGET, true);
  if (hidden) return say('로그인했어요. 이 탭을 닫으면 풀리니, 다음에는 일반 탭에서 로그인해 주세요.', true);
  say(!ok ? '로그인했어요. 기록은 잠시 뒤에 다시 열어 주세요.' : fresh ? `반가워요! 가입 선물 ${EARN.gift}포인트를 받았어요.${n ? ` 이 휴대폰에서 한 ${n}판도 넣었어요.` : ''}` : n ? `반가워요! 이 휴대폰에서 한 ${n}판을 넣었어요.` : '반가워요!');
}

// 닉네임은 계정 정보의 name에 있어요. 내 기록과 랭킹이 모두 그 값을 읽어서 여기만 바꾸면 돼요
async function rename(e) {
  e.preventDefault();
  if (busy) return;
  const name = $('[name=newnick]').value.normalize('NFC').trim();
  if (!NICK.test(name)) return say(WHY.name, true);
  wait(true); say('바꾸는 중…');
  try {
    const { error } = await (await supa()).auth.updateUser({ data: { name } });
    if (error) throw error;
    for (const k in mine) mine[k].name = name;
    renaming = false; document.activeElement?.blur?.(); wait(false); paint(); say('닉네임을 바꿨어요!'); tellAll();
  } catch (x) { wait(false); say(oops(x), true); }
}

// ───────────── 나가기 ─────────────
let armed = 0;
async function logout() {
  fresh = false;
  wait(true);
  try { await (await supa()).auth.signOut({ scope: 'local' }); } catch { /* 아래에서 이 휴대폰의 로그인을 지워요 */ }
  jar.removeItem(AUTH); jar.removeItem(AUTH); once(false); ls.set('out', 1); setUser(null); wait(false); paint();
}
async function drop() {
  if (Date.now() - armed > 6000) { armed = Date.now(); $('.drop').textContent = '한 번 더 누르면 기록까지 지워져요'; return; }
  wait(true); say('지우는 중…');
  try {
    const { data } = await (await supa()).auth.getSession();
    await desk({ op: 'leave' }, data.session?.access_token);
    ls.set('plays', null); ls.set('been', null); joining = true;
    await logout();
    say('계정과 기록을 모두 지웠어요.');
  } catch { wait(false); say('지우지 못했어요. 잠시 뒤에 다시 해 주세요.', true); }
}

// 로그인해 둔 휴대폰이면 미리 연결하고, 밀린 판이 있으면 보내요
const late = () => setTimeout(() => { if (signedIn()) supa().then(() => user && waiting().length && flush(tab)).catch(() => {}); }, 1500);
if (jar.getItem(AUTH)) { stay(); late(); }
addEventListener('online', late); // 비행기에서 내려 인터넷이 돌아오면 그동안 한 판을 보내요
