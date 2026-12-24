// 이름과 설명. 숫자로 된 규칙은 sim.js에 있어요.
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
export const PERK = { fast: '발이 빨라요', quick: '버튼이 빨리 차요', long: '아이템이 오래가요', magnet: '아이템을 끌어와요', gift: '선물을 들고 시작해요' };
// [id, 이름, 효과]
export const WEAR = {
  man: [
    ['', '과잠', 'fast'], ['lion', '사자 옷', 'quick'], ['bunny', '토끼 옷', 'fast'], ['bear', '곰 옷', 'long'], ['bird', '파랑새 옷', 'magnet'], ['leaf', '잎사귀 옷', 'gift'],
    ['red', '빨강 유니폼', 'fast'], ['blue', '파랑 유니폼', 'quick'], ['green', '초록 유니폼', 'long'], ['yellow', '노랑 유니폼', 'gift'], ['sky', '하늘 유니폼', 'magnet'], ['purple', '보라 유니폼', 'quick'],
  ],
  crew: [
    ['', '빨간 재킷', 'quick'], ['ruby', '빨간 원피스', 'fast'], ['bowler', '까만 모자', 'gift'], ['navy', '남색 제복', 'long'], ['sky', '하늘색 제복', 'fast'], ['crop', '뱃살 크롭티', 'magnet'],
    ['dress', '분홍 원피스', 'magnet'], ['knit', '니트와 베레모', 'long'], ['denim', '멜빵바지', 'fast'], ['bear', '곰돌이 후드', 'gift'], ['hanbok', '한복', 'quick'], ['coat', '겨울 코트', 'long'],
  ],
};
export const wearOf = (who, id) => WEAR[who].find((w) => w[0] === id) || WEAR[who][0];
