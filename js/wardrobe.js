// 옷 목록. 그림은 outfits.js, 볼깨물기에서 나는 힘(fx)은 sim.js, 샵에서 파는 규칙은 goods.js가 맡아요. 모든 게임이 같이 써요.
// 볼깨물기 통신에서 번호로 쓰니 순서를 바꾸지 말고 뒤에만 더해요. 0번은 원래 옷.
//   price: 샵 가격(포인트). 0이면 처음부터 있어요. 이미 산 사람이 있으니 올리지 말고 내리기만 해요
//   cost: 입을 때 쓰는 예산 (goods.js의 BUDGET 안에서)
export const OUTFITS = {
  man: [
    { k: '', name: '과잠', fx: '', price: 0, cost: 0 },
    { k: 'lion', name: '사자 옷', fx: 'dash', tip: '앙!이 멀리 나가요', price: 150, cost: 5 },
    { k: 'bunny', name: '토끼 옷', fx: 'fast', tip: '발이 빨라요', price: 0, cost: 5 },
    { k: 'bear', name: '곰 옷', fx: 'tough', tip: '안 어지럽고 안 미끄러져요', price: 120, cost: 4 },
    { k: 'bird', name: '파랑새 옷', fx: 'fly', tip: '앙!으로 의자도 넘어요', price: 200, cost: 6 },
    { k: 'leaf', name: '잎사귀 옷', fx: 'hide', tip: '멀리서 잘 안 보여요', price: 120, cost: 4 },
    { k: 'red', name: '빨강 유니폼', fx: '', price: 0, cost: 2 },
    { k: 'blue', name: '파랑 유니폼', fx: '', price: 60, cost: 2 },
    { k: 'green', name: '초록 유니폼', fx: '', price: 60, cost: 2 },
    { k: 'yellow', name: '노랑 유니폼', fx: '', price: 60, cost: 2 },
    { k: 'sky', name: '하늘 유니폼', fx: 'ace', tip: '발이 빠르고, 앙!이 멀리 나가고, 안 미끄러져요', price: 300, cost: 7 }, // 뽀글이 옷 중 가장 세고 비싸요 (사용자 결정)
    { k: 'purple', name: '보라 유니폼', fx: '', price: 80, cost: 2 },
  ],
  crew: [
    { k: '', name: '빨간 재킷', fx: '', price: 0, cost: 0 },
    { k: 'ruby', name: '빨간 원피스', fx: 'dash', tip: '쏙!이 멀리 나가요', price: 150, cost: 5 },
    { k: 'bowler', name: '까만 모자', fx: 'fast', tip: '발이 빨라요', price: 0, cost: 5 },
    { k: 'navy', name: '남색 제복', fx: 'ace', tip: '발이 빠르고, 쏙!이 멀리 나가고, 안 미끄러져요', price: 300, cost: 7 }, // 여자친구 옷 중 가장 세고 비싸요 (사용자 결정)
    { k: 'sky', name: '하늘색 제복', fx: 'fly', tip: '쏙!으로 의자도 넘어요', price: 200, cost: 6 },
    { k: 'crop', name: '뱃살 크롭티', fx: 'belly', tip: '첫 한 입은 배로 통! 튕겨요', price: 200, cost: 6 },
    { k: 'dress', name: '분홍 원피스', fx: '', price: 0, cost: 2 },
    { k: 'denim', name: '멜빵바지', fx: '', price: 60, cost: 2 },
    { k: 'knit', name: '니트와 베레모', fx: '', price: 80, cost: 2 },
    { k: 'coat', name: '겨울 코트', fx: '', price: 80, cost: 2 },
    { k: 'bear', name: '곰돌이 후드', fx: '', price: 100, cost: 2 },
    { k: 'hanbok', name: '한복', fx: '', price: 120, cost: 2 },
  ],
};
