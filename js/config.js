// 2명 접속에 쓰는 Supabase 연결 정보. 전용 프로젝트로 옮길 때는 이 파일만 바꾸면 돼요.
// 이 프로젝트(my-girl, 예전 이름 flight-tracker)는 다른 앱과 같이 쓰고 있어요.
// 게임은 아래 접두사로 시작하는 Realtime Broadcast 채널만 쓰고, 테이블은 만들지도 읽지도 않아요.
export const SUPABASE_URL = 'https://xrervjabrpfirhlydwes.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Y_iFMmXapalmnv4K7Z8mjw_5dD1zdXU'; // 공개용 키 (비밀 키 아님)
export const CHANNEL_PREFIX = 'cheekbite:room:';
export const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
