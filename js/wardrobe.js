// 옷 목록. 그림은 outfits.js, 볼깨물기에서 나는 힘(fx)은 sim.js가 맡아요. 모든 게임이 같이 써요.
// 옷은 통신과 저장에서 번호로 쓰니 순서를 바꾸지 말고 뒤에만 더해요. 0번은 원래 옷.
export const OUTFITS = {
  man: [
    { k: '', name: '과잠', fx: '' },
    { k: 'lion', name: '사자 옷', fx: 'dash', tip: '앙! 돌진이 길어져요' },
    { k: 'bunny', name: '토끼 옷', fx: 'fast', tip: '깡충깡충 빨라져요' },
    { k: 'bear', name: '곰 옷', fx: 'tough', tip: '안 미끄러지고 안 어지러워요' },
    { k: 'bird', name: '파랑새 옷', fx: 'fly', tip: '훨훨 날아서 넘어가요' },
    { k: 'leaf', name: '잎사귀 옷', fx: 'hide', tip: '풀숲인 척 잘 안 보여요' },
  ],
  crew: [
    { k: '', name: '빨간 재킷', fx: '' },
    { k: 'ruby', name: '빨간 원피스', fx: 'dash', tip: '쏙! 피하기가 길어져요' },
    { k: 'bowler', name: '까만 모자', fx: 'fast', tip: '또각또각 빨라져요' },
    { k: 'navy', name: '남색 제복', fx: 'tough', tip: '안 미끄러지고 안 갇혀요' },
    { k: 'sky', name: '하늘색 제복', fx: 'fly', tip: '훨훨 날아서 넘어가요' },
    { k: 'crop', name: '뱃살 크롭티', fx: 'belly', tip: '볼록 배로 통! 튕겨내요' },
  ],
};
