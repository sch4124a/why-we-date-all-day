// 샵 물건과 차림 규칙. 화면을 모르는 순수 로직이라 게임 규칙(sim.js)이나 컴퓨터 상대도 불러 써요.
// 차림(kit): 한 역할이 한 판에 입고 드는 것 { wear: 옷 이름, props: [소품 이름, …] }. 예산(BUDGET) 안에서만 만들 수 있어요.
// 새 옷은 wardrobe.js에, 새 소품은 아래 PROPS에 한 줄 더하면 샵에 나와요. 서버(SQL)는 고칠 것이 없어요.
import { OUTFITS } from './wardrobe.js';

export const BUDGET = 13; // 모두 같아요. 13이 끝이에요. 더 늘리면 아이템이 승부를 정하는 게임이 돼요 (사용자 결정)
// 포인트가 쌓이는 규칙. 실제로 쌓는 것은 서버(supabase/playroom-shop.sql)라서, 여기는 설명표에 보이는 숫자예요. 서버를 바꾸면 같이 바꿔요
export const EARN = { gift: 100, play: 10, win: 10, duo: 10, day: 300 };
// 친구에게 선물하기. 막는 것은 서버(supabase/playroom-gift.sql)이고, 여기는 화면에 보이는 숫자예요
export const GIFT = { unit: 10, day: 300 };

// k: 산 물건 이름으로 서버에 남으니 한 번 정하면 바꾸지 않아요. 가격은 내리기만 해요
export const PROPS = [
  { k: 'shoes', name: '번개 운동화', price: 100, cost: 4 },
  { k: 'battery', name: '보조배터리', price: 80, cost: 3 },
  { k: 'clover', name: '네잎클로버', price: 0, cost: 3 },
  { k: 'band', name: '반창고', price: 0, cost: 2 },
  { k: 'watch', name: '커플 시계', price: 80, cost: 3 },
  { k: 'pill', name: '감기약', price: 40, cost: -1 }, // 먹으면 예산이 1 늘고 대신 조금 졸려요. 예산이 딱 1 모자랄 때 쓰는 물건이에요 (사용자 요청)
  { k: 'sun', name: '선크림', price: 60, cost: 2 },
  { k: 'hotpack', name: '핫팩', price: 80, cost: 3 },
  { k: 'bag', name: '보부상 가방', price: 120, cost: 4 },
  { k: 'cleats', name: '축구화', price: 90, cost: 3 }, // 아래 네 가지도 사용자 요청
  { k: 'gloves', name: '골키퍼 장갑', price: 90, cost: 3 },
  { k: 'flats', name: '단화', price: 50, cost: 2 },
  { k: 'pad', name: '아이패드', price: 140, cost: 4 },
  { k: 'tag', name: '군번줄', price: 70, cost: 2 }, // 남녀 모두 목에 걸어요 (사용자 요청)
];
// 신발은 한 켤레만 신어요. 다른 신발을 고르면 신던 것과 바꿔 신어요
export const SHOES = ['shoes', 'cleats', 'flats'];
export const barefoot = (props, k) => (SHOES.includes(k) ? props.filter((p) => !SHOES.includes(p)) : props);

// 여자친구 머리 모양 (사용자 요청). 값도 예산도 힘도 없는 꾸미기예요. 차림의 props에 같이 담겨서 모든 게임과 친구 화면에 그대로 전해져요
export const HAIRS = [{ k: '', name: '묶은 머리' }, { k: 'hair-long', name: '푼 생머리' }, { k: 'hair-curl', name: '긴 뽀글 파마' }];
export const hairOf = (props) => HAIRS.find((h) => h.k && props?.includes(h.k))?.k || '';

// ───────────── 게임마다 나는 효과 ─────────────
// 샵의 모든 옷과 소품은 모든 게임에서 효과가 있어야 해요. 하나라도 빠지면 dev/release.mjs가 올리지 못하게 막아요 (gaps).
// 새 게임은 POWER와 SAY와 TIPS에, 새 물건은 게임마다 한 줄씩 더해요.
//
// ACE: 옷장마다 가장 세고 가장 비싼 옷 (사용자 결정). 모든 게임에서 힘을 여러 개 줘서 맨 위에 있게 하고, node dev/wear-balance.mjs로 확인해요
export const ACE = { man: 'sky', girl: 'navy' };
// 힘이 여러 개면 띄어 적고("fast jump"), 규칙에서는 hasPower(힘, 'fast')로 봐요
export const hasPower = (list, k) => !!list && list.split(' ').includes(k);
// POWER: 옷마다 나는 힘의 이름. 게임 규칙(sim.js)과 샵 설명이 이 표 하나를 같이 봐요. 예산을 많이 쓰는 옷은 힘이 두 가지예요 (볼깨물기의 힘은 wardrobe.js의 fx)
export const POWER = {
  fart: { // 기본 옷은 힘이 없고, 예산 2짜리는 한 가지, 더 비싼 옷은 두 가지부터예요
    man: { '': '', red: 'fast', blue: 'quick', green: 'size', yellow: 'gift', purple: 'late', lion: 'quick size', bunny: 'fast quick', bear: 'size gift', bird: 'fast size gift', leaf: 'quick gift', naebok: 'fast quick late', brown: 'fast quick size', army: 'fast size', duke: 'fast size gifts', sky: 'fast quick size gifts' },
    girl: { '': '', dress: 'late', denim: 'fast', knit: 'size', coat: 'size', bear: 'gift', hanbok: 'quick', ruby: 'fast size', bowler: 'quick gift', sky: 'fast quick late', lady: 'fast quick size', black: 'fast size gift', crop: 'quick gifts', navy: 'fast quick size gifts' },
  },
  where: {
    man: { red: 'fast', blue: 'jump', green: 'tough', yellow: 'late', sky: 'fast shrug late', purple: 'cover', lion: 'fast tough', bunny: 'jump late', bear: 'tough shrug', bird: 'fast jump', leaf: 'cover shrug', duke: 'fast tough shrug', naebok: 'fast late', brown: 'fast cover shrug', army: 'tough late' },
    girl: { dress: 'charge', knit: 'hint', denim: 'zip', bear: 'last', hanbok: 'long', coat: 'wave', ruby: 'charge zip', bowler: 'hint last', navy: 'charge zip wave long', sky: 'zip last', crop: 'charge long last', lady: 'charge long', black: 'charge wave' },
  },
  lunch: { // 두 가지뿐이에요: look 외우는 시간, pick 고르는 시간. 숫자는 몇 초인지예요. 하트를 늘리는 힘은 없어요 (누구나 세 번 틀리면 져요, 사용자 결정)
    man: { red: 'pick2', blue: 'look1', green: 'pick2', yellow: 'look1', purple: 'pick3', bear: 'look1 pick2', leaf: 'look1 pick2', lion: 'look3', bunny: 'look2', bird: 'look2 pick2', duke: 'look4 pick2', sky: 'look5 pick3', naebok: 'look2 pick1', brown: 'look3 pick2', army: 'look3 pick1' },
    girl: { dress: 'look1', denim: 'pick2', knit: 'look1', coat: 'pick2', bear: 'pick3', hanbok: 'look1 pick1', ruby: 'look3', bowler: 'look2', sky: 'look2 pick2', crop: 'look4 pick2', navy: 'look5 pick3', lady: 'look3 pick1', black: 'look3 pick2' },
  },
  clean: {
    man: { lion: 'roar', bunny: 'fast', bear: 'tough', bird: 'fly', leaf: 'hide', red: 'early', blue: 'more', green: 'calm', yellow: 'late', sky: 'fast more late', purple: 'brave', duke: 'fast tough late', naebok: 'fast late', brown: 'fast early late', army: 'tough hide' },
    girl: { ruby: 'loud', bowler: 'fast', navy: 'fast more quick', sky: 'fly', crop: 'belly fast late', dress: 'more', denim: 'quick', knit: 'reach', coat: 'early', bear: 'arm', hanbok: 'late', lady: 'fast late', black: 'fast early' },
  },
  wake: {
    man: { lion: 'fast', bunny: 'fast', bear: 'deep', bird: 'fast', leaf: 'thick', red: 'fast', blue: 'thick', green: 'deep', yellow: 'short', sky: 'fast deep thick', purple: 'thick', duke: 'deep thick', naebok: 'deep', brown: 'fast thick', army: 'fast short' },
    girl: { ruby: 'tickle', bowler: 'quick', navy: 'tickle quick more', sky: 'heavy', crop: 'quick more', dress: 'tickle', denim: 'quick', knit: 'early', coat: 'heavy', bear: 'hold', hanbok: 'more', lady: 'tickle heavy', black: 'tickle early' },
  },
  hit: { // 세 가지뿐이에요 (사용자 결정: 이기는 데는 거의 영향이 없게): coin 처음 코인, time 고민할 시간, pick 공개할 카드를 고를 시간. 숫자는 몇 개, 몇 초인지예요
    man: { red: 'time3', blue: 'pick3', green: 'time3', yellow: 'pick3', purple: 'time5', bear: 'time5 pick2', leaf: 'time5 pick2', lion: 'coin1 time3', bunny: 'time10', bird: 'coin1 time5', naebok: 'time10 pick3', brown: 'coin1 time10', army: 'coin1 pick3', duke: 'coin2 time5', sky: 'coin2 time10 pick3' },
    girl: { dress: 'time3', denim: 'pick3', knit: 'time3', coat: 'pick3', bear: 'time5', hanbok: 'time3 pick2', ruby: 'coin1 time3', bowler: 'time10', sky: 'coin1 time5', lady: 'coin1 time10', black: 'coin1 pick5', crop: 'coin2 time5', navy: 'coin2 time10 pick3' },
  },
  bed: { // 벽 쪽이든 바닥 쪽이든 똑같이 좋은 힘만 써요. 예산 2짜리는 한 가지, 더 비싼 옷은 두 가지부터예요
    man: { red: 'push', blue: 'quick', green: 'firm', yellow: 'start', purple: 'late', lion: 'push late', bunny: 'quick start', bear: 'firm hold', leaf: 'hold start', bird: 'push quick', naebok: 'quick firm', brown: 'push start late', army: 'firm late', duke: 'push firm start', sky: 'push quick firm late' },
    girl: { dress: 'push', denim: 'quick', knit: 'start', coat: 'firm', bear: 'hold', hanbok: 'late', ruby: 'push late', bowler: 'quick start', sky: 'quick firm', lady: 'push start late', black: 'push quick start', crop: 'push firm start', navy: 'push quick firm late' },
  },
  peek: { // 같은 힘도 다가갈 때와 몰래 볼 때 하는 일이 달라요. 무엇을 하는지는 peek/js/sim.js, 설명은 아래 PEEK에 있어요. save(한 번 봐주기)가 가장 세요
    man: { red: 'fast', blue: 'time', green: 'hold', yellow: 'head', purple: 'ear', leaf: 'save', bear: 'ear hold', lion: 'fast ear', bunny: 'time fast', bird: 'fast ear head', naebok: 'fast hold', brown: 'fast hold time', army: 'ear head', duke: 'save fast', sky: 'save fast time hold' },
    girl: { dress: 'head', denim: 'fast', knit: 'ear', coat: 'hold', bear: 'ear', hanbok: 'time', ruby: 'fast time', bowler: 'hold time', sky: 'fast ear head', lady: 'fast hold time', black: 'fast ear hold', crop: 'save fast', navy: 'save fast time hold' },
  },
};
const SAY = { // 힘의 이름을 샵에 보이는 한 줄로
  fart: { // 한 사람이 뀌기도 하고 피하기도 해서, 둘 다에 맞는 말로 적어요
    fast: '발이 9% 빨라요', quick: '버튼이 14% 빨리 차요', size: '방구는 크게, 몸은 작게', late: '막판 12초에 발이 빨라요', gift: '왕방구 2번이나 떡 1개로 시작',
    'quick size': '버튼이 빠르고, 방구는 크게 몸은 작게', 'fast quick late': '발과 버튼이 빠르고, 막판엔 더 빨라요', 'size gift': '몸은 작게, 왕방구 2번이나 떡 1개', 'fast size gift': '발이 빠르고, 몸은 작게, 왕방구 2번이나 떡 1개', 'fast size': '발이 빠르고, 방구는 크게 몸은 작게', 'quick gift': '버튼이 빠르고, 왕방구 2번이나 떡 1개', 'fast quick': '발과 버튼이 모두 빨라요',
    'fast quick size': '발과 버튼이 빠르고, 몸은 작게', 'quick gifts': '버튼이 빠르고, 왕방구 4번이나 떡 2개로 시작', 'fast size gifts': '발이 빠르고, 몸은 작게, 왕방구 4번이나 떡 2개', 'fast quick size gifts': '발과 버튼이 빠르고, 몸은 작게, 왕방구 4번이나 떡 2개',
  },
  where: {
    fast: '발이 2% 빨라요', jump: '높이 뛰어 사람도 넘어요', tough: '넘어져도 25% 빨리 일어나요', shrug: '잔소리에 30% 덜 멈춰요', late: '막판 12초에 발이 빨라요', cover: '우산이 1.5초 더 막아 줘요',
    charge: '잔소리가 0.6초 빨리 차요', zip: '잔소리가 30% 빨리 날아요', long: '답장이 60% 길어져요', wave: '큰소리가 4초 빨리 차요', hint: '숨은 곳 하나를 지워 줘요', last: '막판 12초에 잔소리가 빨리 차요',
    'fast tough': '발이 빠르고, 금방 일어나요', 'fast late': '발이 빠르고, 막판 12초에 더 빨라요', 'jump late': '높이 뛰고, 막판 12초에 빨라요', 'tough shrug': '쿵에도 잔소리에도 금방 일어나요', 'fast jump': '발이 빠르고, 높이 뛰어요', 'cover shrug': '우산이 더 막고, 잔소리를 금방 털어요',
    'charge zip': '잔소리가 빨리 차고, 빨리 날아요', 'charge long': '잔소리가 빨리 차고, 답장이 길어요', 'hint last': '한 곳을 지우고, 막판에 빨리 차요', 'zip last': '잔소리가 빠르고, 막판에 빨리 차요',
    'fast tough shrug': '발이 빠르고, 쿵과 잔소리에 금방 일어나요', 'charge long last': '빨리 차고, 답장이 길고, 막판에 더 빨라요',
    'fast cover shrug': '발이 빠르고, 우산이 더 막고, 잔소리를 털어요', 'charge wave': '잔소리도 큰소리도 빨리 차요',
    'tough late': '금방 일어나고, 막판 12초에 빨라요',
    'fast shrug late': '발이 빠르고, 잔소리를 털고, 막판에 더 빨라요', 'charge zip wave long': '잔소리와 큰소리가 빠르고, 답장도 길어요',
  },
  lunch: {
    look1: '외울 시간 1초 더', look2: '외울 시간 2초 더', look3: '외울 시간 3초 더', pick2: '고를 시간 2초 더', pick3: '고를 시간 3초 더',
    'look1 pick1': '외울 시간 1초, 고를 시간 1초 더', 'look1 pick2': '외울 시간 1초, 고를 시간 2초 더', 'look2 pick1': '외울 시간 2초, 고를 시간 1초 더', 'look2 pick2': '외울 시간 2초, 고를 시간 2초 더',
    'look3 pick1': '외울 시간 3초, 고를 시간 1초 더', 'look3 pick2': '외울 시간 3초, 고를 시간 2초 더', 'look4 pick2': '외울 시간 4초, 고를 시간 2초 더', 'look5 pick3': '외울 시간 5초, 고를 시간 3초 더',
  },
  clean: {
    roar: '"치웠어?"를 되받아쳐요', fast: '발이 10% 빨라요', tough: '놀란 시간이 절반이에요', fly: '가구와 빨래를 넘어가요', hide: '가까이 와야만 들켜요', early: '처음 10초에 손이 빨라요', more: '한 번에 하나 더 들어요', calm: '놀란 시간이 30% 짧아요', late: '마지막 10초에 손이 빨라요', brave: '놀란 뒤 2초 더 안 놀라요',
    loud: '"치웠어?"가 25% 넓어요', belly: '날아온 것을 배로 튕겨요', quick: '손이 30% 빨라요', reach: '멀리서도 쏙 넣어요', arm: '멀리서도 줍고 개요',
    'fast tough late': '발이 빠르고, 덜 놀라고, 막판 손도 빨라요', 'belly fast late': '배로 튕기고, 발과 막판 손이 빨라요',
    'tough hide': '위장해서 덜 들키고, 덜 놀라요',
    'fast early late': '발이 빠르고, 처음과 막판 손도 빨라요', 'fast early': '발이 빠르고, 처음 10초에 손도 빨라요',
    'fast more late': '발이 빠르고, 하나 더 들고, 막판 손도 빨라요', 'fast late': '발이 빠르고, 막판 10초에 손도 빨라요', 'fast more quick': '발과 손이 빠르고, 하나 더 들어요',
  },
  wake: {
    fast: '이불이 20% 빨라요', deep: '30% 빨리 다시 잠들어요', thick: '간지럼을 6% 덜 타요', short: '3.5초 덜 막아도 돼요',
    tickle: '간지럼이 8% 세요', quick: '간지럼이 25% 빨리 세져요', early: '10% 깬 채로 시작해요', heavy: '남친 이불이 12% 느려요', hold: '남친이 25% 늦게 잠들어요', more: '4초 더 간지럽혀요',
    'deep thick': '빨리 잠들고, 간지럼을 덜 타요', 'quick more': '빨리 세지고, 4초 더 간지럽혀요', 'tickle heavy': '간지럼이 세고, 이불이 느려요',
    'fast thick': '이불이 빠르고, 간지럼을 덜 타요', 'fast short': '이불이 20% 빠르고, 3.5초 덜 막아요', 'tickle early': '간지럼이 세고, 10% 깬 채로 시작해요',
    'fast deep thick': '이불이 빠르고, 빨리 잠들고, 간지럼을 덜 타요', 'tickle quick more': '세고, 빨리 세지고, 4초 더 간지럽혀요',
  },
  bed: {
    push: '2% 세게 밀어요', quick: '40번마다 한 번 더 밀어요', firm: '2% 덜 밀려요', hold: '밀리고 있을 때 4% 세게 밀어요', start: '자리를 10% 넓게 시작해요', late: '막판 7초에 5% 세게 밀어요',
    'push late': '세게 밀고, 막판 7초에 더 세요', 'quick start': '덤으로 더 밀고, 넓게 시작해요', 'firm hold': '덜 밀리고, 밀리면 더 세져요', 'firm late': '덜 밀리고, 막판 7초에 더 세요', 'hold start': '넓게 시작하고, 밀리면 더 세져요', 'push quick': '세게 밀고, 덤으로 더 밀어요', 'quick firm': '덤으로 더 밀고, 덜 밀려요', 'push firm start': '세게 밀고, 덜 밀리고, 넓게 시작해요',
    'push start late': '세게 밀고, 넓게 시작하고, 막판에 더 세요', 'push quick start': '세게 밀고, 덤으로 밀고, 넓게 시작해요', 'push quick firm late': '세고, 덤으로 밀고, 덜 밀리고, 막판에 더 세요',
  },
};
SAY.hit = Object.fromEntries(Object.values(POWER.hit).flatMap(Object.values).map((e) => { // 'coin2 time5' → '코인 2개 더, 고민 시간 5초 더'
  const L = e.split(' ').map((p) => [p.slice(0, 4), p.slice(4)]).map(([k, n]) => ({ coin: `코인 ${n}개`, time: `고민 시간 ${n}초`, pick: `공개 고르기 ${n}초` })[k] + ' 더');
  return [e, L.length > 1 ? L.join(', ') : e.startsWith('coin') ? L[0] + ' 가지고 시작' : L[0]];
}));
const lay = (game) => Object.fromEntries(['man', 'girl'].flatMap((who) => Object.entries(POWER[game][who]).map(([k, e]) => [`${who}-${k}`, SAY[game][e]])));
// 볼깨물기의 힘은 wardrobe.js의 fx, 몇 초인지는 js/sim.js의 HOLD예요. 숫자를 바꾸면 여기도 같이 바꿔요
// 누구나 깨물기도 하고 피하기도 해서 역할마다 따로 적어요: man은 깨무는 쪽, crew는 피하는 쪽
const BITE = {
  man: { '': '시작하고 2초 동안 쌩 달려요', dash: '두 번 5초씩 돌진이 길어요', fast: '두 번 4초씩 발이 빨라요', tough: '두 번 6초씩 안 미끄러져요', fly: '두 번 2초씩 날아요', hide: '두 번 2초씩 숨어요', ace: '세 번 7초씩 빠르고, 돌진이 길고, 안 미끄러져요', duke: '세 번 7초씩 빠르고, 돌진이 길어요', comfy: '세 번 4초씩 발이 빨라요', belly: '두 번 9초씩 배로 밀고 나가서 빨라요', lady: '두 번 4초씩 빠르고, 돌진이 길어요', coat: '두 번 5초씩 빠르고, 안 미끄러져요', camo: '두 번 2초씩 숨고, 안 미끄러져요' },
  crew: { '': '물린 뒤 0.6초 더 안전해요', dash: '두 번 9초씩 쏙!이 길어요', fast: '두 번 9초씩 발이 빨라요', tough: '두 번 9초씩 안 미끄러져요', fly: '두 번 5초씩 날아요', hide: '두 번 5초씩 숨어요', ace: '세 번 14초씩 빠르고, 쏙!이 길고, 안 미끄러져요', duke: '세 번 11초씩 빠르고, 쏙!이 길어요', comfy: '세 번 7초씩 발이 빨라요', belly: '두 번 8초씩 배로 튕기고, 발이 빨라요', lady: '두 번 6초씩 빠르고, 쏙!이 길어요', coat: '두 번 9초씩 빠르고, 안 미끄러져요', camo: '두 번 6초씩 숨고, 안 미끄러져요' },
};
// 방구 피하기는 같은 힘도 뀔 때와 피할 때 하는 일이 달라요. 시작 전 샵에서는 지금 고른 역할의 말로 보여 줘요 (첫 화면 샵은 SAY.fart). 숫자는 fart/js/sim.js에 있어요
const FART = {
  puff: {
    fast: '발이 9% 빨라요', quick: '방구가 14% 빨리 차요', size: '방구가 8% 커져요', late: '막판 12초에 발이 15% 빨라요', gift: '왕방구 2번으로 시작해요',
    'quick size': '방구가 빨리 차고, 크게 나가요', 'fast quick late': '발과 방구가 빠르고, 막판엔 더 빨라요', 'size gift': '방구가 크고, 왕방구 2번으로 시작', 'fast size gift': '발이 빠르고, 방구가 크고, 왕방구 2번', 'fast size': '발이 빠르고, 방구가 커져요', 'quick gift': '방구가 빨리 차고, 왕방구 2번', 'fast quick': '발이 빠르고, 방구도 빨리 차요',
    'fast quick size': '발이 빠르고, 방구가 빨리 차고 커요', 'quick gifts': '방구가 빨리 차고, 왕방구 4번으로 시작', 'fast size gifts': '발이 빠르고, 방구가 크고, 왕방구 4번', 'fast quick size gifts': '발이 빠르고, 방구가 빨리 차고 크고, 왕방구 4번',
  },
  dodge: {
    fast: '발이 9% 빨라요', quick: '흡!이 15% 빨리 돌아와요', size: '몸이 12% 작아져서 덜 맞아요', late: '막판 12초에 발이 15% 빨라요', gift: '떡 1개가 대신 맞아 줘요',
    'quick size': '흡!이 빨리 돌아오고, 몸이 작아져요', 'fast quick late': '발과 흡!이 빠르고, 막판엔 더 빨라요', 'size gift': '몸이 작고, 떡 1개가 대신 맞아요', 'fast size gift': '발이 빠르고, 몸이 작고, 떡 1개', 'fast size': '발이 빠르고, 몸이 작아져요', 'quick gift': '흡!이 빨리 돌아오고, 떡 1개', 'fast quick': '발이 빠르고, 흡!도 빨리 돌아와요',
    'fast quick size': '발과 흡!이 빠르고, 몸이 작아져요', 'quick gifts': '흡!이 빨리 돌아오고, 떡 2개가 대신 맞아요', 'fast size gifts': '발이 빠르고, 몸이 작고, 떡 2개', 'fast quick size gifts': '발과 흡!이 빠르고, 몸이 작고, 떡 2개',
  },
};
const fartTips = Object.fromEntries(['puff', 'dodge'].flatMap((role) => ['man', 'girl'].flatMap((w) => Object.entries(POWER.fart[w]).filter(([k]) => k).map(([k, e]) => [`${role}:${w}-${k}`, FART[role][e]]))));
// '이상한거 봤어 안봤어'도 역할마다 하는 일이 달라요: sneak은 다가가는 쪽, look은 몰래 보는 쪽. 숫자는 peek/js/sim.js에 있어요
const PEEK = {
  sneak: {
    'man-red': '걸음이 15% 빨라요', 'man-blue': '상대가 첫 쓰레기를 2초 늦게 주워요', 'man-green': '멈추면 초록 칸이 20% 좁아져요', 'man-yellow': '네 걸음 앞에서 시작해요', 'man-purple': '조용해서 가까이 가도 덜 들켜요', 'man-leaf': '화분인 척! 맞아도 한 번은 안 들켜요',
    'man-bear': '푹신한 발이라 덜 들키고, 초록 칸이 좁아요', 'man-lion': '사냥꾼 발이라 빠르고, 덜 들켜요', 'man-bunny': '깡충깡충 빠르고, 첫 쓰레기를 늦게 해요', 'man-bird': '빠르고, 덜 들키고, 네 걸음 앞에서', 'man-naebok': '맨발이라 빠르고, 멈추면 초록 칸이 좁아요', 'man-brown': '빠르고, 초록 칸이 좁고, 첫 쓰레기를 늦게', 'man-army': '낮은 포복! 덜 들키고, 네 걸음 앞에서', 'man-duke': '망토에 숨어 한 번 안 들키고, 빨라요', 'man-sky': '한 번 안 들키고, 빠르고, 초록 칸이 좁아요',
    'girl-dress': '네 걸음 앞에서 시작해요', 'girl-denim': '걸음이 15% 빨라요', 'girl-knit': '조용해서 가까이 가도 덜 들켜요', 'girl-coat': '멈추면 초록 칸이 20% 좁아져요', 'girl-bear': '곰 발바닥이라 가까이 가도 덜 들켜요', 'girl-hanbok': '상대가 첫 쓰레기를 2초 늦게 주워요', 'girl-ruby': '걸음이 빠르고, 첫 쓰레기를 늦게 해요', 'girl-bowler': '탐정처럼 초록 칸이 좁고, 첫 쓰레기를 늦게',
    'girl-sky': '빠르고, 덜 들키고, 네 걸음 앞에서', 'girl-lady': '빠르고, 초록 칸이 좁고, 첫 쓰레기를 늦게', 'girl-black': '어둠에 숨어 빠르고, 덜 들키고, 초록 칸이 좁아요', 'girl-crop': '배달인 척 한 번 안 들키고, 빨라요', 'girl-navy': '한 번 안 들키고, 빠르고, 초록 칸이 좁아요',
  },
  look: {
    'man-red': '쓰레기를 12% 빨리 주워요', 'man-blue': '첫 쓰레기를 2초 일찍 주워요', 'man-green': '손이 안 떨려서 게이지가 10% 느려요', 'man-yellow': '상대가 세 걸음 더 와야 해요', 'man-purple': '가까이 오면 초록 칸이 더 커져요', 'man-leaf': '가시 따끔! 한 번은 튕겨 내요',
    'man-bear': '곰 귀라 가까우면 잘 맞고, 게이지가 느려요', 'man-lion': '귀가 쫑긋! 가까우면 잘 맞고, 빨리 주워요', 'man-bunny': '빨리 줍고, 첫 쓰레기도 일찍 주워요', 'man-bird': '빨리 줍고, 가까우면 잘 맞고, 세 걸음 더 멀리', 'man-naebok': '가벼워서 빨리 줍고, 게이지가 느려요', 'man-brown': '빨리 줍고, 게이지가 느리고, 처음도 일찍', 'man-army': '경계 근무! 가까우면 잘 맞고, 세 걸음 더 멀리', 'man-duke': '위엄으로 한 번 튕겨 내고, 빨리 주워요', 'man-sky': '한 번 튕겨 내고, 빨리 줍고, 게이지가 느려요',
    'girl-dress': '상대가 세 걸음 더 와야 해요', 'girl-denim': '쓰레기를 12% 빨리 주워요', 'girl-knit': '가까이 오면 초록 칸이 더 커져요', 'girl-coat': '손이 안 떨려서 게이지가 10% 느려요', 'girl-bear': '곰 귀라 가까이 오면 초록 칸이 더 커져요', 'girl-hanbok': '첫 쓰레기를 2초 일찍 주워요', 'girl-ruby': '빨리 줍고, 첫 쓰레기도 일찍 주워요', 'girl-bowler': '게이지가 느리고, 첫 쓰레기를 일찍 주워요',
    'girl-sky': '빨리 줍고, 가까우면 잘 맞고, 세 걸음 더 멀리', 'girl-lady': '빨리 줍고, 게이지가 느리고, 처음도 일찍', 'girl-black': '빨리 줍고, 가까우면 잘 맞고, 게이지가 느려요', 'girl-crop': '배로 통! 한 번 튕겨 내고, 빨리 주워요', 'girl-navy': '한 번 튕겨 내고, 빨리 줍고, 게이지가 느려요',
  },
};
const peekTips = Object.fromEntries(Object.entries(PEEK).flatMap(([role, o]) => Object.entries(o).map(([id, text]) => [`${role}:${id}`, text])));
const biteTips = Object.fromEntries(['man', 'crew'].flatMap((role) => ['man', 'crew'].flatMap((w) => OUTFITS[w].slice(1).map((o) => [`${role}:${w === 'man' ? 'man' : 'girl'}-${o.k}`, BITE[role][o.fx]]))));
// TIPS: 샵에서 물건을 누르면 보이는 게임별 설명. 옷은 'man-lion'이나 'girl-navy', 소품은 'shoes', 역할마다 다르면 'man-shoes'와 'girl-shoes'
// 역할과 캐릭터를 따로 고르는데 효과가 역할마다 다르면 roles에 역할 이름을 적고, 옷은 '역할:man-lion', 소품은 '역할:shoes'로 적어요
export const TIPS = {
  bite: {
    name: '볼깨물기',
    note: '45초, 15초 남으면 나요. 세 번은 시작할 때도요',
    roles: ['man', 'crew'],
    ...biteTips,
    shoes: '발이 4% 빨라요', battery: '버튼이 0.3초 빨리 차요', 'man:clover': '돌진한 뒤에 안 지쳐요', 'crew:clover': '물린 뒤 0.5초 더 안전해요', 'man:band': '깨문 뒤 0.5초 빨리 움직여요', 'crew:band': '물린 뒤 0.8초 더 빨리 달려요',
    'man:watch': '깨물 시간이 3초 늘어요', 'crew:watch': '버틸 시간이 3초 줄어요',
    pill: '졸려서 발이 1% 느려요', sun: '난기류, 눈길, 트램에 안 밀려요', hotpack: '막판 15초에 발이 8% 빨라요', 'man:bag': '돌진이 15% 길어요', 'crew:bag': '쏙!이 15% 길어요',
    cleats: '처음 15초에 발이 8% 빨라요', 'man:gloves': '6% 멀리서도 볼을 깨물어요', 'crew:gloves': '볼을 막아서 6% 덜 닿아요', flats: '발이 2% 빨라요', 'man:pad': '시간이 2초 늘고, 버튼도 빨리 차요', 'crew:pad': '시간이 2초 줄고, 버튼도 빨리 차요',
    'man:tag': '돌진이 6% 길어요', 'crew:tag': '쏙!이 6% 길어요',
  },
  where: {
    name: '어디야? 대체 언제와?',
    note: '',
    ...lay('where'),
    'man-shoes': '발이 1% 빨라요', 'girl-shoes': '잔소리가 15% 빨리 날아요', 'man-battery': '숨기에 성공하면 1초 더 쌩!', 'girl-battery': '잔소리가 25% 빨리 차요',
    'man-clover': '들켜도 1초 덜 줄어요', 'girl-clover': '찾으면 1초 더 줄여요', 'man-band': '멈추는 시간이 7% 짧아요', 'girl-band': '큰소리가 1초 빨리 차요', 'man-watch': '약속 시간이 1초 늘어요', 'girl-watch': '약속 시간이 1초 줄어요',
    'man-pill': '졸려서 발이 1% 느려요', 'girl-pill': '졸려서 잔소리가 5% 늦게 차요', 'man-sun': '우산이 0.7초 더 막아 줘요', 'girl-sun': '답장이 20% 길어져요',
    'man-hotpack': '막판 12초에 발이 6% 빨라요', 'girl-hotpack': '막판 12초에 잔소리가 90% 빨리 차요', 'man-bag': '두 번은 부딪혀도 괜찮아요', 'girl-bag': '잔소리 3개와 큰소리를 들고 시작해요',
    'man-cleats': '처음 12초에 발이 6% 빨라요', 'girl-cleats': '처음 12초에 잔소리가 80% 빨리 차요', 'man-gloves': '잔소리 1개를 손으로 쳐내요', 'girl-gloves': '큰소리가 2초 빨리 차요',
    'man-flats': '한 번은 부딪혀도 괜찮아요', 'girl-flats': '잔소리가 8% 빨리 날아요', 'man-pad': '약속 시간이 1초 늘어요', 'girl-pad': '잔소리가 25% 빨리 차고, 답장이 길어요',
    'man-tag': '막판 12초에 발이 4% 빨라요', 'girl-tag': '막판 12초에 잔소리가 50% 빨리 차요',
  },
  fart: {
    name: '방구 피하기',
    note: '',
    ...lay('fart'), ...fartTips,
    'puff:battery': '방구가 7% 빨리 차요', 'dodge:battery': '흡!이 8% 빨리 돌아와요', 'puff:clover': '왕방구 1번으로 시작해요', 'dodge:clover': '처음 3초는 안 맞아요', 'puff:band': '맞힌 뒤에 방구가 빨리 차요', 'dodge:band': '맞은 뒤 0.8초 더 안전해요',
    'puff:watch': '맞힐 시간이 2초 늘어요', 'dodge:watch': '버틸 시간이 2초 줄어요', 'puff:sun': '방구가 3% 커져요', 'dodge:sun': '몸이 5% 작아져요', 'puff:bag': '왕방구 2번으로 시작해요', 'dodge:bag': '떡 1개가 대신 맞아 줘요',
    'puff:gloves': '방구가 6% 빨리 날아가요', 'dodge:gloves': '흡!이 0.2초 길어져요', 'puff:pad': '맞힐 시간이 3초 늘어요', 'dodge:pad': '버틸 시간이 3초 줄어요',
    cleats: '처음 10초에 발이 9% 빨라요', gloves: '방구는 빨리, 흡!은 길게', flats: '발이 2% 빨라요', pad: '시간이 3초 내 편이에요',
    'puff:tag': '방구가 4% 빨리 차요', 'dodge:tag': '흡!이 5% 빨리 돌아와요', tag: '버튼이 4% 빨리 차요',
    shoes: '발이 5% 빨라요', battery: '버튼이 7% 빨리 차요', clover: '왕방구 1번이나 3초 안전', band: '한 번 맞은 뒤에 조금 유리해요', watch: '시간이 2초 내 편이에요',
    pill: '졸려서 발이 2% 느려요', sun: '방구는 3% 크게, 몸은 5% 작게', hotpack: '막판 12초에 발이 7% 빨라요', bag: '왕방구 2번이나 떡 1개로 시작',
  },
  lunch: {
    name: '점심 메뉴 맞히기',
    note: '',
    ...lay('lunch'),
    shoes: '고를 시간 3초 더', battery: '고를 시간 2초 더', clover: '외울 시간 1초 더', band: '고를 시간 1초 더', watch: '외울 시간 1초 더',
    pill: '졸려서 고를 시간 1초 덜', sun: '고를 시간 1초 더', hotpack: '고를 시간 2초 더', bag: '외울 시간 1초, 고를 시간 2초 더',
    cleats: '고를 시간 2초 더', gloves: '외울 시간 1초 더', flats: '고를 시간 1초 더', pad: '외울 시간 2초 더',
    tag: '고를 시간 1초 더',
  },
  clean: {
    name: '치웠어? 안치웠어?',
    note: '',
    ...lay('clean'),
    shoes: '발이 5% 빨라요', battery: '버튼이 조금 빨리 차요', clover: '처음 한 번은 안 놀라요', band: '놀란 시간이 20% 짧아요', 'man-watch': '목표가 1개 줄어요', 'girl-watch': '목표가 1개 늘어요',
    pill: '졸려서 발이 2% 느려요', sun: '놀란 뒤 1초 더 안 놀라요', hotpack: '손이 10% 빨라요', 'man-bag': '방은 3개, 거실은 2개 더 어지르고 시작해요', 'girl-bag': '한 번에 하나 더 들어요',
    cleats: '처음 10초에 발이 12% 빨라요', gloves: '손이 7% 빠르고, 덜 놀라요', flats: '발이 3% 빨라요', 'man-pad': '목표가 1개 줄고, 손이 4% 빨라요', 'girl-pad': '목표가 1개 늘고, 손이 4% 빨라요',
    tag: '놀란 시간이 15% 짧아요',
  },
  wake: {
    name: '일어나 이 뙈지야!',
    note: '',
    ...lay('wake'),
    'man-shoes': '이불이 7% 빨라요', 'girl-shoes': '간지럼이 10% 빨리 세져요', 'man-battery': '15% 빨리 다시 잠들어요', 'girl-battery': '남친이 15% 늦게 잠들어요', 'man-clover': '간지럼이 10% 늦게 세져요', 'girl-clover': '간지럼이 5% 세요',
    'man-band': '간지럼을 5% 덜 타요', 'girl-band': '6% 깬 채로 시작해요', 'man-watch': '1.5초 덜 막아도 돼요', 'girl-watch': '1.5초 더 간지럽혀요',
    'man-pill': '졸려서 이불이 3% 느려요', 'girl-pill': '졸려서 간지럼이 2% 약해요', 'man-sun': '간지럼이 8% 늦게 세져요', 'girl-sun': '남친 이불이 4% 느려요',
    'man-hotpack': '막판 10초에 간지럼을 7% 덜 타요', 'girl-hotpack': '막판 10초에 간지럼이 7% 세요', 'man-bag': '2초 덜 막아도 돼요', 'girl-bag': '2초 더 간지럽혀요',
    'man-cleats': '처음 10초에 이불이 15% 빨라요', 'girl-cleats': '처음 10초에 간지럼이 7% 세요', 'man-gloves': '간지럼을 5% 덜 타요', 'girl-gloves': '간지럼이 3% 세고, 빨리 세져요',
    'man-flats': '이불이 4% 빨라요', 'girl-flats': '간지럼이 6% 빨리 세져요', 'man-pad': '1.5초 덜 막고, 8% 빨리 잠들어요', 'girl-pad': '1.5초 더, 3% 깬 채로 시작해요',
    'man-tag': '8% 빨리 다시 잠들어요', 'girl-tag': '남친이 8% 늦게 잠들어요',
  },
  hit: {
    name: '옷 갈아입기',
    note: '',
    ...lay('hit'),
    shoes: '코인 1개 더 가지고 시작', battery: '고민 시간 5초 더', clover: '공개 고르기 3초 더', band: '고민 시간 3초 더', watch: '고민 시간 5초 더',
    pill: '졸려서 고민 시간 3초 덜', sun: '공개 고르기 2초 더', hotpack: '고민 시간 5초 더', bag: '코인 1개 더, 고민 시간 5초 더',
    cleats: '고민 시간 5초 더', gloves: '공개 고르기 3초 더', flats: '고민 시간 3초 더', pad: '고민 시간 5초, 공개 고르기 3초 더',
    tag: '공개 고르기 2초 더',
  },
  bed: {
    name: '찌부해서 백룸에',
    note: '',
    ...lay('bed'),
    shoes: '2% 세게 밀어요', battery: '60번마다 한 번 더 밀어요', clover: '처음 네 번은 절반만 밀려요', band: '벽과 침대 끝에서 20% 더 버텨요', watch: '처음 5초에 6% 세게 밀어요',
    pill: '졸려서 1% 더 밀려요', sun: '1% 덜 밀려요', hotpack: '막판 7초에 4% 세게 밀어요', bag: '무거워서 2% 덜 밀려요',
    cleats: '처음 5초에 6% 세게 밀어요', gloves: '1.5% 덜 밀려요', flats: '1% 세게 밀어요', pad: '1.5% 세게 밀고, 끝에서 20% 더 버텨요',
    tag: '막판 7초에 3% 세게 밀어요',
  },
  peek: {
    name: '이상한거 봤어 안봤어',
    note: '',
    roles: ['look', 'sneak'],
    ...peekTips,
    'sneak:shoes': '걸음이 10% 빨라요', 'look:shoes': '쓰레기를 8% 빨리 주워요', 'sneak:battery': '상대가 쓰레기를 10% 늦게 주워요', 'look:battery': '쓰레기를 10% 빨리 주워요', 'sneak:clover': '세 걸음 앞에서 시작해요', 'look:clover': '상대가 두 걸음 더 와야 해요',
    'sneak:band': '멈추면 초록 칸이 10% 좁아져요', 'look:band': '초록 칸이 12% 넓어요', 'sneak:watch': '상대가 첫 쓰레기를 2초 늦게 주워요', 'look:watch': '첫 쓰레기를 2초 일찍 주워요', 'sneak:pill': '졸려서 걸음이 5% 느려요', 'look:pill': '졸려서 쓰레기를 4% 늦게 주워요',
    'sneak:sun': '눈부셔서 상대 게이지가 4% 빨라요', 'look:sun': '가까이 오면 초록 칸이 조금 더 커져요', 'sneak:hotpack': '남은 18초부터 20% 빨라요', 'look:hotpack': '남은 18초부터 쓰레기를 20% 빨리', 'sneak:bag': '덧신을 신어서 가까이 가도 덜 들켜요', 'look:bag': '짐을 늘어놔서 세 걸음 더 와야 해요',
    'sneak:cleats': '처음 8초에 20% 빨라요', 'look:cleats': '처음 8초에 쓰레기를 15% 빨리', 'sneak:gloves': '멈추면 초록 칸이 14% 좁아져요', 'look:gloves': '초록 칸이 16% 넓어요',
    'sneak:flats': '조용해서 가까이 가도 조금 덜 들켜요', 'look:flats': '게이지가 7% 느려요', 'sneak:pad': '상대가 첫 쓰레기를 2.5초 늦게 주워요', 'look:pad': '첫 쓰레기를 2.5초 일찍 주워요',
    'sneak:tag': '멈추면 초록 칸이 8% 좁아져요', 'look:tag': '초록 칸이 10% 넓어요',
  },
};
// 효과가 빠진 물건 찾기. games: 확인할 게임 id들. 처음부터 입는 옷('')은 없어도 돼요
export function gaps(games) {
  return games.flatMap((game) => ['man', 'girl'].flatMap((who) => [...wears(who).filter((o) => o.k).map((o) => [o, wearId(who, o.k)]), ...PROPS.map((p) => [p, p.k])]
    .filter(([, id]) => !(TIPS[game]?.roles || ['']).every((r) => tipOf(game, who, id, r))).map(([o]) => `${game}: ${who === 'man' ? '뽀글이' : '여자친구'} ${o.name}`)));
}

// 가장 센 옷(ACE)이 자기 옷장에서 가장 비싼지. 아니면 이름을 돌려줘요
export const cheapAce = () => ['man', 'girl'].filter((who) => { const a = wearOf(who, ACE[who]); return wears(who).some((o) => o !== a && (o.price >= a.price || o.cost > a.cost)); }).map((who) => wearOf(who, ACE[who]).name);

// 역할 이름은 게임마다 달라도 돼요. 'man'이 아니면 모두 여자친구 옷장이에요
export const side = (who) => (who === 'man' ? 'man' : 'girl');
export const wears = (who) => OUTFITS[side(who) === 'man' ? 'man' : 'crew'];
export const wearOf = (who, k) => wears(who).find((o) => o.k === k) || wears(who)[0];
export const propOf = (k) => PROPS.find((p) => p.k === k);
export const wearId = (who, k) => `${side(who)}-${k}`; // 산 옷은 'man-lion'처럼 남아요. 소품은 둘이 같이 쓰니 이름 그대로

export const EMPTY = { wear: '', props: [] };
export const costOf = (who, kit) => wearOf(who, kit.wear).cost + kit.props.reduce((n, k) => n + (propOf(k)?.cost || 0), 0);
export const fits = (who, kit, p, most = BUDGET) => costOf(who, kit) + p.cost <= most && barefoot(kit.props, p.k).length === kit.props.length; // 이 소품을 더 낄 수 있는지: 예산 안이고, 신발은 한 켤레만

// 저장했거나 상대가 보낸 차림을 규칙에 맞게 고쳐요: 모르는 것과 예산을 넘는 것은 빼요. own(물건 id)을 주면 가진 것만 남겨요
export function check(who, kit, own = () => true) {
  const w = wearOf(who, String(kit?.wear || '')), out = { wear: own(wearId(who, w.k)) ? w.k : '', props: [] };
  for (const p of [...PROPS.filter((x) => x.cost < 0), ...PROPS.filter((x) => x.cost >= 0)]) if (Array.isArray(kit?.props) && kit.props.includes(p.k) && own(p.k) && fits(who, out, p)) out.props.push(p.k); // 예산을 늘려 주는 감기약부터 담아야 나머지가 안 빠져요
  const hair = side(who) === 'girl' && Array.isArray(kit?.props) && hairOf(kit.props); if (hair) out.props.push(hair);
  return out;
}
// 컴퓨터 상대의 차림. 힘이 나는 옷이면 fx로 골라 낼 수 있어요
export function randomKit(who, rand = Math.random, ok = () => true) {
  const list = wears(who).filter((o) => o.k && ok(o)), kit = { wear: list[(rand() * list.length) | 0]?.k || '', props: [] };
  const some = PROPS.filter((x) => x.cost > 0).map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), pill = PROPS.find((x) => x.cost < 0);
  for (const p of some) if (fits(who, kit, p)) kit.props.push(p.k);
  const more = some.find((p) => !kit.props.includes(p.k) && fits(who, kit, p, BUDGET - pill.cost)); if (more && rand() < 0.4) kit.props.push(pill.k, more.k); // 감기약은 하나 더 들 수 있을 때만 가끔 먹어요
  kit.props.push(HAIRS[(rand() * HAIRS.length) | 0].k); // 컴퓨터 여자친구는 머리도 그때그때 달라요 (check가 뽀글이 것은 빼요)
  return check(who, kit);
}
// role: 역할마다 효과가 다른 게임(TIPS의 roles)에서 지금 맡은 역할. 안 주면 뽀글이는 첫째, 여자친구는 둘째 역할의 효과예요
export function tipOf(game, who, id, role) {
  const T = TIPS[game] || {}, r = role || T.roles?.[side(who) === 'man' ? 0 : 1];
  return T[`${r}:${id}`] || T[id] || T[`${side(who)}-${id}`] || '';
}
