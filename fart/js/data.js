// 이름과 설명. 숫자로 된 규칙은 sim.js에 있어요.
import { POWER, side } from '../../js/goods.js';

export const NAME = { man: '뽀글이', crew: '승무원' };
export const ROLE = { puff: '방구 뀌기', dodge: '방구 피하기' };
export const other = (r) => ({ man: 'crew', crew: 'man', puff: 'dodge', dodge: 'puff' })[r];

export const FOOD = {
  potato: ['고구마', '느릿느릿 커다란 왕방구'],
  beans: ['콩', '뽕뽕뽕! 세 갈래 방구'],
  egg: ['삶은 달걀', '바닥에 한참 남는 방구'],
  soda: ['사이다', '톡 쏘는 총알 방구'],
  tteok: ['떡볶이', '화끈하게 꼬불꼬불 방구'],
  milk: ['우유', '벽에 통통 튕기는 방구'],
  pizza: ['피자', '날아가다 세 조각 방구'],
  stew: ['청국장', '소리 없이 따라가는 방구'],
};
export const SNACK = {
  coffee: ['아이스커피', '발이 빨라져요'],
  mochi: ['찹쌀떡', '한 번은 떡이 대신 맞아요'],
  mint: ['박하사탕', '흡! 버튼이 빨리 돌아와요'],
  yogurt: ['요구르트', '흡! 숨을 더 오래 참아요'],
  salad: ['샐러드', '몸이 가벼워 덜 맞아요'],
  plum: ['매실차', '곁에 온 방구가 느려져요'],
  cotton: ['솜사탕', '아이템이 졸졸 따라와요'],
  bungeo: ['붕어빵', '아이템 효과가 오래가요'],
};
export const ITEM = {
  coffee: '발이 빨라졌어요!', mochi: '찹쌀떡이 지켜 줘요!', pin: '빨래집게! 냄새가 안 나요', fan: '선풍기로 싹 날렸어요!',
  gogu: '군고구마! 왕방구 충전', chili: '고추! 배가 부글부글',
};
// 옷마다 나는 효과 (sim.js의 PERKS). 표와 샵 설명은 js/goods.js에 있어요
export const perkOf = (who, id) => POWER.fart[side(who)][id] || POWER.fart[side(who)][''];
