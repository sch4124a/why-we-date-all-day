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
];

// 여자친구 머리 모양 (사용자 요청). 값도 예산도 힘도 없는 꾸미기예요. 차림의 props에 같이 담겨서 모든 게임과 친구 화면에 그대로 전해져요
export const HAIRS = [{ k: '', name: '묶은 머리' }, { k: 'hair-long', name: '푼 생머리' }, { k: 'hair-curl', name: '푼 뽀글머리' }];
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
  fart: {
    man: { '': 'fast', lion: 'quick', bunny: 'fast', bear: 'long', bird: 'magnet', leaf: 'gift', red: 'fast', blue: 'quick', green: 'long', yellow: 'gift', sky: 'fast quick gifts long magnet', purple: 'quick', duke: 'fast gifts long' },
    girl: { '': 'quick', ruby: 'fast', bowler: 'gift', navy: 'fast quick gifts long magnet', sky: 'fast', crop: 'quick gift magnet', dress: 'magnet', knit: 'long', denim: 'fast', bear: 'gift', hanbok: 'quick', coat: 'long' },
  },
  where: {
    man: { red: 'fast', blue: 'jump', green: 'tough', yellow: 'coffee', sky: 'fast shrug coffee', purple: 'magnet', lion: 'fast tough', bunny: 'jump magnet', bear: 'tough shrug', bird: 'fast jump', leaf: 'magnet shrug', duke: 'fast tough shrug' },
    girl: { dress: 'charge', knit: 'hint', denim: 'zip', bear: 'gift', hanbok: 'long', coat: 'wave', ruby: 'charge zip', bowler: 'hint gift', navy: 'charge zip wave long', sky: 'zip gift', crop: 'charge long gift' },
  },
  lunch: { // 세 가지뿐이에요 (사용자 결정): heart 틀려도 되는 하트, look 외우는 시간, pick 고르는 시간. 숫자는 몇 개, 몇 초인지예요
    man: { red: 'pick2', blue: 'look1', green: 'pick2', yellow: 'look1', purple: 'pick3', bear: 'look1 pick2', leaf: 'look1 pick2', lion: 'heart1', bunny: 'look2', bird: 'look2 pick2', duke: 'heart1 look2', sky: 'heart1 look3 pick3' },
    girl: { dress: 'look1', denim: 'pick2', knit: 'look1', coat: 'pick2', bear: 'pick3', hanbok: 'look1 pick1', ruby: 'heart1', bowler: 'look2', sky: 'look2 pick2', crop: 'heart1 look2', navy: 'heart1 look3 pick3' },
  },
  clean: {
    man: { lion: 'roar', bunny: 'fast', bear: 'tough', bird: 'fly', leaf: 'hide', red: 'early', blue: 'more', green: 'calm', yellow: 'long', sky: 'fast more late', purple: 'magnet', duke: 'fast tough late' },
    girl: { ruby: 'loud', bowler: 'fast', navy: 'fast more quick', sky: 'fly', crop: 'belly fast late', dress: 'more', denim: 'quick', knit: 'reach', coat: 'long', bear: 'magnet', hanbok: 'late' },
  },
  wake: {
    man: { lion: 'fast', bunny: 'fast', bear: 'deep', bird: 'fast', leaf: 'thick', red: 'fast', blue: 'thick', green: 'deep', yellow: 'short', sky: 'fast deep thick', purple: 'thick', duke: 'deep thick' },
    girl: { ruby: 'tickle', bowler: 'quick', navy: 'tickle quick early', sky: 'heavy', crop: 'quick more', dress: 'tickle', denim: 'quick', knit: 'early', coat: 'heavy', bear: 'hold', hanbok: 'more' },
  },
};
const SAY = { // 힘의 이름을 샵에 보이는 한 줄로
  fart: { fast: '발이 빨라요', quick: '버튼이 빨리 차요', long: '아이템이 오래가요', magnet: '아이템을 끌어와요', gift: '선물을 들고 시작해요', 'fast quick gifts long magnet': '다섯 가지 힘이 다 나요 (빠른 발과 버튼, 시작 선물 두 배, 자석, 오래가기)',
    'fast gifts long': '발이 빠르고, 선물을 두 배로 들고 시작하고, 아이템도 오래가요', 'quick gift magnet': '버튼이 빨리 차고, 선물을 들고 시작하고, 아이템도 끌어와요' },
  where: {
    fast: '발이 조금 더 빨라요', jump: '높이 뛰어서 사람도 넘어요', tough: '부딪혀도 금방 일어나요', coffee: '커피 힘이 오래가요', shrug: '잔소리를 들어도 금방 털어요', magnet: '옆줄 아이템도 끌어와요',
    charge: '잔소리가 빨리 충전돼요', zip: '잔소리가 빠르게 날아가요', long: '잔소리를 맞으면 답장이 길어져요', wave: '대체 언제와?!가 자주 차요', gift: '길에 아이템이 자주 떠요', hint: '숨바꼭질에서 한 곳을 지워 줘요',
    'fast tough': '발이 빠르고 금방 일어나요', 'jump magnet': '높이 뛰고 옆줄 아이템도 끌어와요', 'tough shrug': '부딪혀도 잔소리에도 금방 일어나요', 'fast jump': '발이 빠르고 높이 뛰어요', 'magnet shrug': '아이템을 끌어오고 잔소리도 금방 털어요',
    'charge zip': '잔소리가 빨리 차고 빠르게 날아가요', 'hint gift': '한 곳을 지워 주고 아이템도 자주 떠요', 'wave long': '큰소리가 자주 차고 답장도 길어져요', 'zip gift': '잔소리가 빠르고 아이템도 자주 떠요', 'charge long': '잔소리가 빨리 차고 답장도 길어져요',
    'fast tough shrug': '발이 빠르고, 부딪혀도 잔소리에도 금방 일어나요', 'charge long gift': '잔소리가 빨리 차고, 답장이 길어지고, 아이템도 자주 떠요',
    'fast shrug coffee': '발이 빠르고, 잔소리를 금방 털고, 커피 힘도 오래가요', 'charge zip wave long': '잔소리가 빨리 차고, 빠르게 날아가고, 큰소리도 자주 차고, 답장도 길어져요',
  },
  lunch: {
    heart1: '틀려도 되는 하트 1개 더', look1: '외울 시간 1초 더', look2: '외울 시간 2초 더', pick2: '고를 시간 2초 더', pick3: '고를 시간 3초 더',
    'look1 pick1': '외울 시간 1초, 고를 시간 1초 더', 'look1 pick2': '외울 시간 1초, 고를 시간 2초 더', 'look2 pick2': '외울 시간 2초, 고를 시간 2초 더',
    'heart1 look2': '하트 1개 더, 외울 시간 2초 더', 'heart1 look3 pick3': '하트 1개 더, 외울 시간 3초, 고를 시간 3초 더',
  },
  clean: {
    roar: '"치웠어?"에 걸리면 어흥! 되받아쳐요', fast: '발이 빨라요', tough: '깜짝 놀라도 금방 정신 차려요', fly: '가구와 빨래 위를 훨훨 넘어가요', hide: '"치웠어?"가 가까이 와야만 들켜요', early: '처음 10초 동안 손이 빨라요', more: '한 번에 하나 더 들어요', calm: '놀라도 조금 빨리 정신 차려요', long: '아이템 효과가 오래가요', late: '마지막 10초에 손이 빨라져요', magnet: '내 아이템을 끌어와요',
    loud: '"치웠어?"가 더 멀리 들려요', belly: '날아온 것을 배로 통! 튕겨요', quick: '줍고 개는 손이 빨라요', reach: '쓰레기통과 서랍에 멀리서도 넣어요',
    'fast tough late': '발이 빠르고, 놀라도 금방 정신 차리고, 마지막 10초에 손도 빨라져요', 'belly fast late': '날아온 것을 배로 통! 튕기고, 발이 빠르고, 마지막 10초에 손도 빨라져요',
    'fast more late': '발이 빠르고, 한 번에 하나 더 들고, 마지막 10초에 손도 빨라져요', 'fast more quick': '발도 손도 빠르고, 한 번에 하나 더 들어요',
  },
  wake: {
    fast: '이불을 빨리 끌어요', deep: '금방 다시 잠들어요', thick: '간지럼을 덜 타요', short: '조금만 막으면 돼요',
    tickle: '간지럼이 더 세요', quick: '간지럼이 금방 세져요', early: '남친이 조금 깬 채로 시작해요', heavy: '남친 이불이 느려져요', hold: '남친이 다시 잠들기 어려워요', more: '간지럽힐 시간이 더 길어요',
    'deep thick': '금방 다시 잠들고, 간지럼도 덜 타요', 'quick more': '간지럼이 금방 세지고, 간지럽힐 시간도 더 길어요',
    'fast deep thick': '이불이 빠르고, 금방 다시 잠들고, 간지럼도 덜 타요', 'tickle quick early': '간지럼이 세고, 금방 세지고, 남친이 조금 깬 채로 시작해요',
  },
};
const lay = (game) => Object.fromEntries(['man', 'girl'].flatMap((who) => Object.entries(POWER[game][who]).map(([k, e]) => [`${who}-${k}`, SAY[game][e]])));
const biteTips = (who, plain) => Object.fromEntries(OUTFITS[who === 'man' ? 'man' : 'crew'].slice(1).map((o) => [`${who}-${o.k}`, o.tip || plain]));
// TIPS: 샵에서 물건을 누르면 보이는 게임별 설명. 옷은 'man-lion'이나 'girl-navy', 소품은 'shoes', 역할마다 다르면 'man-shoes'와 'girl-shoes'
export const TIPS = {
  bite: {
    name: '볼깨물기',
    note: '동물 옷과 승무원 옷, 하늘 유니폼, 북부대공 롱코트는 45초와 15초가 남았을 때 잠깐 힘이 나요.',
    ...biteTips('man', '시작하자마자 쌩 달려요'), ...biteTips('girl', '물린 뒤에 조금 더 오래 안 물려요'),
    'man-sky': '빠르고, 돌진이 길고, 안 미끄러져요. 시작할 때도 힘이 나고 가장 오래가요', 'girl-navy': '빠르고, 피하기가 길고, 안 미끄러져요. 시작할 때도 힘이 나고 가장 오래가요',
    shoes: '걸음이 조금 빨라져요', battery: '앙!과 쏙!이 조금 빨리 차요', clover: '주운 아이템 효과가 오래가요', band: '어질어질, 미끌에서 빨리 일어나요',
    'man-watch': '깨물 시간이 3초 늘어나요', 'girl-watch': '지킬 시간이 3초 줄어들어요',
  },
  where: {
    name: '어디야? 대체 언제와?',
    note: '예산을 많이 쓰는 옷은 힘이 두세 가지예요.',
    ...lay('where'),
    'man-shoes': '발이 아주 조금 빨라요', 'girl-shoes': '잔소리가 조금 빨리 날아가요', 'man-battery': '커피 힘이 조금 더 가요', 'girl-battery': '잔소리가 조금 빨리 충전돼요',
    'man-clover': '아이템을 조금 멀리서도 주워요', 'girl-clover': '아이템이 조금 자주 와요', 'man-band': '넘어지거나 잔소리를 맞아도 조금 빨리 회복해요', 'girl-band': '꽃다발에 덜 오래 녹아요', 'man-watch': '약속 시간이 1초 늘어요', 'girl-watch': '약속 시간이 1초 줄어요',
  },
  fart: {
    name: '방구 피하기',
    note: '옷마다 작은 효과가 하나씩 있고, 가장 센 옷은 다섯 가지가 다 나요.',
    ...lay('fart'),
    shoes: '발이 조금 빨라요', battery: '뿡!과 흡!이 조금 빨리 차요', clover: '내 아이템이 조금 더 자주 나와요', band: '맞은 뒤 다시 시작할 때 유리해요', watch: '시간이 2초 내 편이에요',
  },
  lunch: {
    name: '점심 메뉴 맞히기',
    note: '',
    ...lay('lunch'),
    shoes: '틀려도 되는 하트 1개 더', battery: '고를 시간 2초 더', clover: '외울 시간 1초 더', band: '고를 시간 1초 더', watch: '외울 시간 1초 더',
  },
  clean: {
    name: '치웠어? 안치웠어?',
    note: '옷마다 힘이 하나씩, 가장 센 옷은 세 가지예요. 방과 거실에서 모두 힘이 나요.',
    ...lay('clean'),
    shoes: '발이 조금 빨라요', battery: '버튼이 조금 빨리 차요', clover: '내 아이템이 조금 더 자주 나와요', band: '깜짝 놀라도 조금 빨리 일어나요', 'man-watch': '목표가 1개 줄어서 이기기 쉬워져요', 'girl-watch': '목표가 1개 늘어서 이기기 쉬워져요',
  },
  wake: {
    name: '일어나 이 뙈지야!',
    note: '',
    ...lay('wake'),
    'man-shoes': '이불을 조금 빨리 끌어요', 'girl-shoes': '간지럼이 조금 금방 세져요', 'man-battery': '조금 빨리 다시 잠들어요', 'girl-battery': '남친이 조금 늦게 다시 잠들어요', 'man-clover': '간지럼이 조금 늦게 세져요', 'girl-clover': '간지럼이 조금 더 세요',
    'man-band': '간지럼을 조금 덜 타요', 'girl-band': '남친이 살짝 깬 채로 시작해요', 'man-watch': '조금 짧게 막아도 돼요', 'girl-watch': '간지럽힐 시간이 조금 길어요',
  },
};
// 효과가 빠진 물건 찾기. games: 확인할 게임 id들. 처음부터 입는 옷('')은 없어도 돼요
export function gaps(games) {
  return games.flatMap((game) => ['man', 'girl'].flatMap((who) => [...wears(who).filter((o) => o.k).map((o) => [o, wearId(who, o.k)]), ...PROPS.map((p) => [p, p.k])]
    .filter(([, id]) => !tipOf(game, who, id)).map(([o]) => `${game}: ${who === 'man' ? '뽀글이' : '여자친구'} ${o.name}`)));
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

// 저장했거나 상대가 보낸 차림을 규칙에 맞게 고쳐요: 모르는 것과 예산을 넘는 것은 빼요. own(물건 id)을 주면 가진 것만 남겨요
export function check(who, kit, own = () => true) {
  const w = wearOf(who, String(kit?.wear || '')), out = { wear: own(wearId(who, w.k)) ? w.k : '', props: [] };
  for (const p of PROPS) if (Array.isArray(kit?.props) && kit.props.includes(p.k) && own(p.k) && costOf(who, out) + p.cost <= BUDGET) out.props.push(p.k);
  const hair = side(who) === 'girl' && Array.isArray(kit?.props) && hairOf(kit.props); if (hair) out.props.push(hair);
  return out;
}
// 컴퓨터 상대의 차림. 힘이 나는 옷이면 fx로 골라 낼 수 있어요
export function randomKit(who, rand = Math.random, ok = () => true) {
  const list = wears(who).filter((o) => o.k && ok(o)), kit = { wear: list[(rand() * list.length) | 0]?.k || '', props: [] };
  for (const p of [...PROPS].map((x) => [rand(), x]).sort((a, b) => a[0] - b[0])) if (costOf(who, kit) + p[1].cost <= BUDGET) kit.props.push(p[1].k);
  kit.props.push(HAIRS[(rand() * HAIRS.length) | 0].k); // 컴퓨터 여자친구는 머리도 그때그때 달라요 (check가 뽀글이 것은 빼요)
  return check(who, kit);
}
export function tipOf(game, who, id) {
  const T = TIPS[game] || {};
  return T[id] || T[`${side(who)}-${id}`] || '';
}
