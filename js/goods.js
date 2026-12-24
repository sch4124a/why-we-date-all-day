// 샵 물건과 차림 규칙. 화면을 모르는 순수 로직이라 게임 규칙(sim.js)이나 컴퓨터 상대도 불러 써요.
// 차림(kit): 한 역할이 한 판에 입고 드는 것 { wear: 옷 이름, props: [소품 이름, …] }. 예산(BUDGET) 안에서만 만들 수 있어요.
// 새 옷은 wardrobe.js에, 새 소품은 아래 PROPS에 한 줄 더하면 샵에 나와요. 서버(SQL)는 고칠 것이 없어요.
import { OUTFITS } from './wardrobe.js';

export const BUDGET = 10; // 모두 같아요. 오래 한 사람이 무조건 이기지 않게

// k: 산 물건 이름으로 서버에 남으니 한 번 정하면 바꾸지 않아요. 가격은 내리기만 해요
export const PROPS = [
  { k: 'shoes', name: '번개 운동화', price: 100, cost: 4 },
  { k: 'battery', name: '보조배터리', price: 80, cost: 3 },
  { k: 'clover', name: '네잎클로버', price: 0, cost: 3 },
  { k: 'band', name: '반창고', price: 0, cost: 2 },
  { k: 'watch', name: '커플 시계', price: 80, cost: 3 },
];

// 게임마다 나는 효과 한 줄. 게임 id 아래에 물건 id로 적어요. 적지 않은 물건은 그 게임에서 모양만 바뀌어요.
// 옷은 'man-lion'이나 'girl-navy'처럼, 소품은 'shoes'처럼 적고, 역할마다 다르면 'man-shoes', 'girl-shoes'로 나눠요
const wearTips = (who, plain) => Object.fromEntries(OUTFITS[who === 'man' ? 'man' : 'crew'].slice(1).map((o) => [`${who}-${o.k}`, o.tip || plain]));
export const TIPS = {
  bite: {
    name: '볼깨물기',
    note: '동물 옷과 승무원 옷은 45초와 15초가 남았을 때 잠깐 힘이 나요.',
    ...wearTips('man', '시작하자마자 쌩 달려요'), ...wearTips('girl', '물린 뒤에 조금 더 오래 안 물려요'),
    shoes: '걸음이 조금 빨라져요', battery: '앙!과 쏙!이 조금 빨리 차요', clover: '주운 아이템 효과가 오래가요', band: '어질어질, 미끌에서 빨리 일어나요',
    'man-watch': '깨물 시간이 3초 늘어나요', 'girl-watch': '지킬 시간이 3초 줄어들어요',
  },
};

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
