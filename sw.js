// 인터넷이 없어도 게임이 열리게, 게임 파일을 휴대폰에 통째로 저장해 두는 일꾼이에요 (사용자 요청: 비행기에서도 하고 싶어요).
// - 페이지는 늘 인터넷에서 먼저 받아요. 그래서 새 버전이 나오면 예전 화면에 갇히지 않아요. 인터넷이 없거나 아주 느릴 때만 저장해 둔 것을 열어요.
// - 새 버전이 올라오면 뒤에서 조용히 새 파일로 바꿔 둬요. 열려 있는 화면은 건드리지 않아요.
// - 파일마다 내용 확인표가 있어서, 옛것과 새것이 섞이거나 덜 받은 채로는 저장이 끝나지 않아요.
// 화면에 보이는 안내는 js/offline.js에 있어요.
/* build:start (dev/release.mjs가 채워요. 손으로 고치지 마세요) */
const V = 'ebad9da238', KEY = 'e037a2441d', FILES = {"index.html":"7bcb908212","style.css":"54d6eae361","bed/index.html":"4cbed4a0c3","bed/style.css":"8529eda847","clean/index.html":"2365f59a12","clean/style.css":"abc812d8d0","fart/index.html":"a2ff720285","fart/style.css":"76dcce3069","hit/index.html":"5a3d41e89c","hit/style.css":"00bddfe3ec","lunch/index.html":"9b434d9d41","lunch/style.css":"031d397bc6","peek/index.html":"6284985d0e","peek/style.css":"620c973ef4","wake/index.html":"b660e10a1e","wake/style.css":"7e940cd43f","where/index.html":"6bda99e1b1","where/style.css":"3e1a0a443b","js/account.js":"1861d924cf","js/ai.js":"02e75e8d2f","js/army.js":"fef2520a89","js/art.js":"09eebc057a","js/audio.js":"d0a32cce07","js/closet.js":"19ce70fa39","js/coats.js":"2c4d1f4f1e","js/config.js":"494855e515","js/gift.js":"53b7cd6ea5","js/goods.js":"7227d4b195","js/hair.js":"edaf96f92c","js/how.js":"2e743aba3b","js/hub.js":"2556b7b5e2","js/main.js":"a742371d40","js/net.js":"91114d1bf8","js/offline.js":"0aed5c4ff1","js/outfits.js":"0228b44190","js/pair.js":"6065ccff02","js/props.js":"19a6b47c56","js/rank.js":"112cb4bf67","js/render.js":"7c92c73f78","js/scenes.js":"024d22f1a4","js/shop.js":"7148d621dd","js/sim.js":"04e769ccee","js/update.js":"72eccc6da5","js/wardrobe.js":"402d4abadb","js/win.js":"b9a070f7cc","bed/js/ai.js":"a5a9ba7526","bed/js/main.js":"f541671afd","bed/js/room.js":"67b954a470","bed/js/sim.js":"94d9402b87","bed/js/sound.js":"e7b9824f83","bed/js/view.js":"0d74805d1b","clean/js/ai.js":"4e1920f8d8","clean/js/main.js":"64444d5e34","clean/js/sim.js":"9fd5adfdb5","clean/js/sound.js":"dc9de25b0b","clean/js/stuff.js":"8eb6ed5d9b","clean/js/view.js":"a80f01d672","fart/js/ai.js":"caab111ebc","fart/js/chars.js":"0df0ae2664","fart/js/data.js":"0e97c8994e","fart/js/food.js":"78e41b9ece","fart/js/main.js":"e0693dceae","fart/js/sim.js":"fe94b50ec0","fart/js/sound.js":"49aae4e80a","fart/js/view.js":"343de20e4b","hit/js/ai.js":"910628907c","hit/js/cards.js":"d8324e57f2","hit/js/main.js":"38539ff3bb","hit/js/net.js":"bea16f5b19","hit/js/sim.js":"1d4e09b251","hit/js/view.js":"c9676ba76e","lunch/js/ai.js":"b7f2e6ef2d","lunch/js/food.js":"30b8e5b6a8","lunch/js/main.js":"0bc51bee47","lunch/js/people.js":"81c2f60762","lunch/js/sim.js":"6a2d9c78f5","lunch/js/view.js":"f08baed5ea","peek/js/ai.js":"46f0da6535","peek/js/main.js":"a3c86e180a","peek/js/people.js":"e33636a7dc","peek/js/room.js":"9df09c75d4","peek/js/sim.js":"eb68f0db71","peek/js/sound.js":"dbe299e38b","peek/js/view.js":"670937d624","wake/js/ai.js":"16153c0920","wake/js/main.js":"74fca6a987","wake/js/room.js":"4d855f7fd9","wake/js/sim.js":"5a15961ede","wake/js/sound.js":"f814beb04f","wake/js/view.js":"aae6d4df47","where/js/ai.js":"805c559770","where/js/art.js":"c45d03ff1b","where/js/audio.js":"e43ddaa5c6","where/js/main.js":"5b3fe873b0","where/js/render.js":"b7cf996393","where/js/sim.js":"c6da32fe33","where/js/world.js":"652a998c96","vendor/supabase-2.121.0.js":"4ec3b7e87b","fonts/jua.woff2":"807732f3a7","img/icon-180.png":"b0e4767bb1","img/icon-192.png":"eff792f35e","manifest.webmanifest":"4883cda052","privacy.html":"c1b31eddb1"};
/* build:end */
const PRE = 'playroom-files:', CACHE = PRE + KEY; // 같은 주소에 다른 앱도 있어서 이름을 따로 써요
const ROOT = new URL('./', self.location.href), at = (f) => new URL(f, ROOT).href;
const sum = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
const mine = async () => (await caches.keys()).filter((k) => k.startsWith(PRE));

// 빠진 파일만 받아서 채워요. 내용이 그대로인 파일은 예전에 저장한 것을 다시 써서 데이터를 아껴요
async function fill() {
  const cache = await caches.open(CACHE), olds = await Promise.all((await mine()).filter((k) => k !== CACHE).map((k) => caches.open(k)));
  const todo = Object.keys(FILES);
  const one = async (f) => {
    if (await cache.match(at(f))) return;
    const keep = async (r) => {
      if (!r?.ok) return false;
      const buf = await r.arrayBuffer();
      if ((await sum(buf)) !== FILES[f]) return false;
      await cache.put(at(f), new Response(buf, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } }));
      return true;
    };
    for (const o of olds) if (await keep(await o.match(at(f)))) return;
    for (const mode of ['default', 'reload']) if (await keep(await fetch(at(`${f}?v=${V}`), { cache: mode, signal: AbortSignal.timeout?.(30000) }))) return;
    throw new Error(`아직 새 파일이 아니에요: ${f}`); // 막 올린 직후에 가끔 있어요. 다음에 이어서 받아요
  };
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(todo.shift()); }));
}

self.addEventListener('install', (e) => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await mine()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// 화면이 "다 저장됐어요?" 하고 물으면 확인하고, 휴대폰이 지운 것이 있으면 다시 채운 뒤 답해요
self.addEventListener('message', (e) => { if (e.data === 'ready?') e.waitUntil(fill().then(() => true, () => false).then((ok) => e.ports[0]?.postMessage(ok))); });

const saved = async (f) => (await caches.open(CACHE)).match(at(f));
async function page(url, f, wait) {
  const copy = await saved(f), stop = new AbortController(), t = copy && setTimeout(() => stop.abort(), wait); // 저장본이 있으면 오래 기다리지 않아요
  try {
    // no-cache: 브라우저가 잠깐 들고 있던 예전 페이지를 쓰지 않고 새 페이지인지 꼭 물어봐요
    const r = await fetch(url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin', signal: stop.signal });
    return copy && !r.ok && r.type !== 'opaqueredirect' ? copy : r;
  } catch (e) { if (copy) return copy; throw e; } finally { clearTimeout(t); }
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== ROOT.origin || !u.pathname.startsWith(ROOT.pathname)) return;
  let f = u.pathname.slice(ROOT.pathname.length);
  if (!f || f.endsWith('/')) f += 'index.html';
  if (!Object.hasOwn(FILES, f)) return; // version.json 같은 나머지는 평소처럼 인터넷으로
  if (q.mode === 'navigate') return e.respondWith(page(q.url, f, u.searchParams.has('u') ? 15000 : 4000)); // u: 새로고침 버튼. 새 버전을 더 오래 기다려요
  const v = u.searchParams.get('v');
  if (v && v !== V) return; // 다른 버전의 화면이 부른 파일은 섞지 않아요
  e.respondWith(saved(f).then((r) => r || fetch(q)));
});
