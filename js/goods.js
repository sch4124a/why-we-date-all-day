// 샵 물건과 차림 규칙. 화면을 모르는 순수 로직이라 게임 규칙(sim.js)이나 컴퓨터 상대도 불러 써요.
// 차림(kit): 한 역할이 한 판에 입고 드는 것 { wear: 옷 이름, props: [소품 이름, …] }. 예산(BUDGET) 안에서만 만들 수 있어요.
// 새 옷은 wardrobe.js에, 새 소품은 아래 PROPS에 한 줄 더하면 샵에 나와요. 서버(SQL)는 고칠 것이 없어요.
import { OUTFITS } from './wardrobe.js';

export const BUDGET = 10; // 모두 같아요. 오래 한 사람이 무조건 이기지 않게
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
    man: { '': 'fast', lion: 'quick', bunny: 'fast', bear: 'long', bird: 'magnet', leaf: 'gift', red: 'fast', blue: 'quick', green: 'long', yellow: 'gift', sky: 'fast quick gifts long magnet', purple: 'quick' },
    girl: { '': 'quick', ruby: 'fast', bowler: 'gift', navy: 'fast quick gifts long magnet', sky: 'fast', crop: 'magnet', dress: 'magnet', knit: 'long', denim: 'fast', bear: 'gift', hanbok: 'quick', coat: 'long' },
  },
  where: {
    man: { red: 'fast', blue: 'step', green: 'tough', yellow: 'coffee', sky: 'fast shrug', purple: 'magnet', lion: 'fast', bunny: 'step', bear: 'tough', bird: 'fast', leaf: 'shrug' },
    girl: { dress: 'charge', knit: 'hint', denim: 'zip', bear: 'long', hanbok: 'long', coat: 'wave', ruby: 'zip', bowler: 'hint', navy: 'charge zip long', sky: 'charge', crop: 'wave' },
  },
  lunch: { // 아이템 이름과 같은 힘(candy, shut, shade)은 그 아이템을 들고 시작해요
    man: { red: 'start', blue: 'stamina', green: 'rush', yellow: 'candy', sky: 'strong whim shut', purple: 'smooth', lion: 'strong', bunny: 'calm', bear: 'shut', bird: 'whim', leaf: 'veil' },
    girl: { dress: 'tire', denim: 'stamina', knit: 'told', coat: 'gift', bear: 'sure', hanbok: 'firm', ruby: 'candy', bowler: 'detect', navy: 'strong told save', sky: 'stay', crop: 'save' },
  },
  clean: {
    man: { lion: 'roar', bunny: 'fast', bear: 'tough', bird: 'fly', leaf: 'hide', red: 'fast', blue: 'quick', green: 'tough', yellow: 'long', sky: 'fast quick tough', purple: 'magnet' },
    girl: { ruby: 'loud', bowler: 'fast', navy: 'fast loud reach', sky: 'fly', crop: 'reach', dress: 'quick', denim: 'fast', knit: 'reach', coat: 'long', bear: 'magnet', hanbok: 'loud' },
  },
  wake: {
    man: { lion: 'fast', bunny: 'soft', bear: 'deep', bird: 'fast', leaf: 'long', red: 'fast', blue: 'thick', green: 'deep', yellow: 'luck', sky: 'fast deep luck', purple: 'thick' },
    girl: { ruby: 'tickle', bowler: 'slip', navy: 'tickle hold stern', sky: 'early', crop: 'tickle', dress: 'tickle', denim: 'slip', knit: 'early', coat: 'hold', bear: 'early', hanbok: 'stern' },
  },
};
const SAY = { // 힘의 이름을 샵에 보이는 한 줄로
  fart: { fast: '발이 빨라요', quick: '버튼이 빨리 차요', long: '아이템이 오래가요', magnet: '아이템을 끌어와요', gift: '선물을 들고 시작해요', 'fast quick gifts long magnet': '발도 버튼도 빠르고, 선물 두 개에, 아이템도 끌어오고 오래가요' },
  where: {
    fast: '발이 빨라요', step: '줄을 휙휙 바꿔요', tough: '부딪혀도 금방 일어나요', coffee: '커피가 오래가요', shrug: '잔소리를 금방 털어요', magnet: '옆줄 커피도 끌어와요',
    charge: '"어디야?"가 빨리 차요', zip: '잔소리가 빨리 날아가요', long: '잔소리가 오래가요', wave: '"대체 언제와"가 자주 차요', hint: '숨바꼭질에서 한 곳을 지워요',
    'fast shrug': '발이 빠르고, 잔소리도 금방 털어요', 'charge zip long': '잔소리가 빨리 차고, 빨리 날아가고, 오래가요',
  },
  lunch: {
    start: '가게로 끄는 첫 힘이 더 세요', stamina: '힘이 천천히 빠져요', rush: '가게 앞에 있는 시간이 짧아져요', candy: '사탕을 들고 시작해요', shade: '선글라스를 들고 시작해요', smooth: '거짓말을 이어서 해도 덜 떨려요', strong: '끄는 힘이 세요', calm: '표정 관리가 쉬워요', shut: '재료 소진 팻말을 들고 시작해요', whim: '변덕을 한 번 더 부려요', veil: '첫 식은땀은 안 보여요',
    tire: '남친 힘이 빨리 빠져요', told: '변덕을 부리면 뭐가 바뀌었는지 보여요', gift: '남친이 선물을 잡아도 자주 나도 받아요', sure: '한쪽으로 계속 끌면 더 세져요', firm: '남친이 처음 확 끄는 힘을 버텨요', detect: '탐정처럼 거짓말을 잘 잡아요', stay: '가게 앞에서 2초 더 있어요', save: '첫 꽝은 하트가 안 줄어요',
    'strong whim shut': '끄는 힘이 세고, 변덕을 한 번 더 부리고, 재료 소진 팻말도 들고 시작해요', 'strong told save': '끄는 힘이 세고, 변덕을 부리면 뭐가 바뀌었는지 보이고, 첫 꽝은 하트가 안 줄어요',
  },
  clean: {
    fast: '발이 빨라요', quick: '버튼이 빨리 차요', long: '커피 힘이 두 배로 가요', magnet: '커피를 끌어와요', fly: '가구 위로 날아가요',
    roar: '걸리면 어흥! 되받아쳐요', tough: '걸려도 금방 풀려요', hide: '가까이 와야만 걸려요', loud: '"치웠어?"가 멀리 들려요', reach: '멀리서도 쏙! 치워요',
    'fast quick tough': '발도 버튼도 빠르고, 걸려도 금방 풀려요', 'fast loud reach': '발이 빠르고, 멀리서도 들리고 치워요',
  },
  wake: {
    fast: '이불을 빨리 끌어요', long: '이불이 조금 길어요', deep: '1분 40초 더 자고 시작해요', thick: '간지럼을 덜 타요', luck: '맞히면 더 많이 자요', soft: '틀려도 덜 깨요',
    tickle: '간지럼을 더 잘 태워요', slip: '안겨도 금방 빠져나와요', early: '1분 40초 덜 자고 시작해요', hold: '날아간 이불이 늦게 돌아와요', stern: '틀리면 더 많이 깨워요',
    'fast deep luck': '이불이 빠르고, 더 자고 시작하고, 맞히면 더 많이 자요', 'tickle hold stern': '간지럼이 세고, 틀리면 더 많이 깨우고, 이불도 늦게 돌아와요',
  },
};
const lay = (game) => Object.fromEntries(['man', 'girl'].flatMap((who) => Object.entries(POWER[game][who]).map(([k, e]) => [`${who}-${k}`, SAY[game][e]])));
const biteTips = (who, plain) => Object.fromEntries(OUTFITS[who === 'man' ? 'man' : 'crew'].slice(1).map((o) => [`${who}-${o.k}`, o.tip || plain]));
// TIPS: 샵에서 물건을 누르면 보이는 게임별 설명. 옷은 'man-lion'이나 'girl-navy', 소품은 'shoes', 역할마다 다르면 'man-shoes'와 'girl-shoes'
export const TIPS = {
  bite: {
    name: '볼깨물기',
    note: '',
    ...biteTips('man', '시작할 때 쌩 달려요'), ...biteTips('girl', '물린 뒤에 더 오래 숨어요'),
    shoes: '발이 조금 빨라요', battery: '앙!과 쏙!이 조금 빨리 차요', clover: '커피가 조금 더 오래가요', band: '어지러워도 빨리 일어나요',
    'man-watch': '깨물 시간이 3초 늘어나요', 'girl-watch': '지킬 시간이 3초 줄어들어요',
  },
  where: {
    name: '어디야? 대체 언제와?',
    note: '',
    ...lay('where'),
    'man-shoes': '발이 조금 빨라요', 'girl-shoes': '잔소리가 조금 빨리 날아가요', 'man-battery': '커피가 조금 더 오래가요', 'girl-battery': '"어디야?"가 조금 빨리 차요',
    'man-clover': '커피를 조금 멀리서도 주워요', 'girl-clover': '"어디야?"를 하나 더 들고 시작해요', 'man-band': '넘어져도 조금 빨리 일어나요', 'girl-band': '잔소리가 조금 더 오래가요', 'man-watch': '약속 시간이 1초 늘어요', 'girl-watch': '약속 시간이 1초 줄어요',
  },
  fart: {
    name: '방구 피하기',
    note: '',
    ...lay('fart'),
    shoes: '발이 조금 빨라요', battery: '뿡!과 흡!이 조금 빨리 차요', clover: '내 아이템이 조금 더 자주 나와요', band: '맞은 뒤 다시 시작할 때 유리해요', watch: '시간이 2초 내 편이에요',
  },
  lunch: {
    name: '점심 메뉴 맞히기',
    note: '옷마다 힘이 하나씩 있고, 가장 센 옷은 세 가지예요.',
    ...lay('lunch'),
    shoes: '끄는 힘이 조금 세져요', battery: '힘이 조금 천천히 빠져요', clover: '상대가 선물을 먼저 잡아도 가끔 나도 하나 받아요',
    'man-band': '식은땀이 난 다음에는 표정 관리가 쉬워요', 'girl-band': '꽝을 겪은 다음 골목에서 힘이 나요', 'man-watch': '가게 앞에 있는 시간이 조금 짧아져요', 'girl-watch': '가게 앞에 조금 더 오래 있어요',
  },
  clean: {
    name: '치웠어? 안치웠어?',
    note: '',
    ...lay('clean'),
    shoes: '발이 조금 빨라요', battery: '버튼이 조금 빨리 차요', clover: '커피가 조금 더 오래가요', 'man-band': '걸려도 조금 빨리 풀려요', 'girl-band': '남친이 조금 더 오래 얼어요', 'man-watch': '목표가 1개 줄어요', 'girl-watch': '목표가 1개 늘어요',
  },
  wake: {
    name: '일어나 이 뙈지야!',
    note: '',
    ...lay('wake'),
    'man-shoes': '이불을 조금 빨리 끌어요', 'girl-shoes': '안겨도 조금 빨리 빠져나와요', 'man-battery': '고를 시간이 조금 길어요', 'girl-battery': '남친이 고를 시간이 조금 짧아요', 'man-clover': '맞히면 조금 더 자요', 'girl-clover': '틀리면 조금 더 깨워요',
    'man-band': '간지럼을 조금 덜 타요', 'girl-band': '남친이 맞혀도 조금 덜 자요', 'man-watch': '1분 더 자고 시작해요', 'girl-watch': '남친이 1분 덜 자고 시작해요',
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
export const costOf = (who, kit) => wearOf(who, kit.wear).cost + kit.props.reduce((n, k) => n + propOf(k).cost, 0);

// 저장했거나 상대가 보낸 차림을 규칙에 맞게 고쳐요: 모르는 것과 예산을 넘는 것은 빼요. own(물건 id)을 주면 가진 것만 남겨요
export function check(who, kit, own = () => true) {
  const w = wearOf(who, String(kit?.wear || '')), out = { wear: own(wearId(who, w.k)) ? w.k : '', props: [] };
  for (const p of PROPS) if (Array.isArray(kit?.props) && kit.props.includes(p.k) && own(p.k) && costOf(who, out) + p.cost <= BUDGET) out.props.push(p.k);
  return out;
}
// 컴퓨터 상대의 차림. 힘이 나는 옷이면 fx로 골라 낼 수 있어요
export function randomKit(who, rand = Math.random, ok = () => true) {
  const list = wears(who).filter((o) => o.k && ok(o)), kit = { wear: list[(rand() * list.length) | 0]?.k || '', props: [] };
  for (const p of [...PROPS].map((x) => [rand(), x]).sort((a, b) => a[0] - b[0])) if (costOf(who, kit) + p[1].cost <= BUDGET) kit.props.push(p[1].k);
  return check(who, kit);
}
export function tipOf(game, who, id) {
  const T = TIPS[game] || {};
  return T[id] || T[`${side(who)}-${id}`] || '';
}
