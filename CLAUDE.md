# '오래 사귀는 이유를 맞춰봐' 작업 규칙

뽀글이와 승무원 커플의 미니게임 모음이에요. 첫 화면에서 게임을 고르고, 게임마다 자리가 따로 있어요.

## 구조

| 게임 | id | 자리 |
|---|---|---|
| 첫 화면 (게임 고르기) | | `js/hub.js`, `index.html`의 `#hub` |
| 볼깨물기 게임 | `bite` | 루트의 `index.html`, `style.css`, `js/` (이미 보낸 방 링크 `/#12345`가 열려야 해서 루트에 그대로 둬요) |
| 어디야? 대체 언제와? | `where` | `where/` 폴더 (별도 페이지) |
| 방구 피하기 | `fart` | `fart/` 폴더 (별도 페이지) |
| 변덕쟁이 남자친구의 점심 메뉴를 맞춰라 | `lunch` | `lunch/` 폴더 (별도 페이지) |
| 치웠어? 안치웠어? | `clean` | `clean/` 폴더 (별도 페이지) |
| 일어나 이 뙈지야! | `wake` | `wake/` 폴더 (별도 페이지) |

- **새 게임은 새 폴더에 별도 페이지로 만들어요.** `<id>/index.html`(안에 `<!-- build:start -->`, `<!-- build:end -->` 표시), `<id>/style.css`, `<id>/js/main.js`가 기본이고, 규칙과 접속 코드가 있으면 `<id>/js/sim.js`, `<id>/js/net.js`로 이름 지어요. 그래야 release가 규칙 번호를 알아서 올려요. 첫 화면으로 돌아가는 링크(`../`)도 넣어요.
- 첫 화면 카드는 `js/hub.js`의 `GAMES`에 한 줄 더하면 생겨요. 아직 만드는 중이면 `ready: false`로 둬요.
- 같이 쓰는 파일: `js/art.js`(캐릭터 그림), `js/wardrobe.js`(옷 목록), `js/outfits.js`와 `js/closet.js`(옷 그림), `js/props.js`(소품 그림), `js/goods.js`(샵 물건과 예산 규칙), `js/shop.js`(샵 화면), `js/audio.js`, `js/account.js`(로그인과 기록), `js/rank.js`(랭킹), `js/net.js`의 `Room`, `js/update.js`(새 버전 안내), `js/config.js`, `fonts/`. 여기를 바꾸면 모든 게임에 영향이 있으니, 한 게임에만 필요한 것은 그 게임 폴더에 둬요.
- 옷과 소품은 `drawMan(g, { wear: 'lion', props: ['shoes'] })`, `drawCrew(g, { wear: 'navy' })`처럼 이름(k)으로 입혀요. 옷 목록과 볼깨물기 아이템(`sim.js`의 `KINDS`)은 통신에서 번호로 쓰니 순서를 바꾸지 말고 뒤에만 더해요.
- 루트의 `js/main.js`, `sim.js`, `ai.js`, `render.js`는 볼깨물기 전용이에요. 다른 게임에서 불러 쓰지 않아요.
- 2명 접속은 `new Room(code, cb, '<id>')`로 게임 id를 넘겨요. 채널이 나뉘어서 방 번호가 같아도 섞이지 않아요. 볼깨물기만 id 없이 불러요.
- 기록이나 저장값에도 위의 게임 id를 써요.

## 로그인과 기록

로그인은 선택이에요. 안 해도 모든 게임을 할 수 있고, 로그인하면 **모든 게임의 기록이 한 계정에** 남아요 (사용자 요청). 그래서 새 게임을 만들 때 아래 연결을 꼭 넣어요. 서버나 SQL은 고칠 것이 없어요.

1. 한 판이 끝나 결과를 보여 줄 때 **한 번만** 불러요. 로그인 전이면 휴대폰에 적어 뒀다가 로그인할 때 같이 넣어요.
   ```js
   import * as Account from '../../js/account.js';
   // 결과 카드에 <button class="link" id="res-log"></button> 한 줄
   $('#res-log').disabled = duo; // 둘이 할 때는 눌러서 방을 벗어나지 않게 글자로만
   $('#res-log').onclick = () => Account.open('fart');
   Account.note({ game: 'fart', duo, role: 'run', level: duo ? null : 'normal', map: 'park', won, score, secs }, $('#res-log'));
   ```
   - `game`: 위 표의 게임 id. `role`: 역할 id. 둘 다 영어 소문자 1~12자이고, 한 번 정하면 바꾸지 않아요.
   - `level`(컴퓨터 세기)과 `map`: 영어 소문자와 숫자 1~12자. 없으면 `null`.
   - `won`: 이 휴대폰 사람이 이겼는지. `score`: 0~1000000, `secs`: 0~3600. 형식이 틀린 판은 조용히 버려져요.
   - 둘이 하면 각자 휴대폰에서 자기 결과를 불러요.
2. `js/account.js`의 `GAMES`에 한 묶음을 더해요. 내 기록 창에 탭이 생겨요. `roles`에 적은 역할마다 `best` 한 줄이 꼭 있어야 해요.
   ```js
   fart: { name: '방구 피하기', roles: { run: '피하는 쪽' }, level: { normal: '보통맛 컴퓨터' }, best: { run: (t) => `최고 ${t?.best_score || 0}점` } },
   ```
   `t`에는 `games, wins, duo_games, duo_wins, clean_wins(점수 0으로 이긴 판), best_secs(이긴 판 중 가장 빠른 시간), best_score, streak, best_streak`가 있어요.
3. 시험은 로그인하지 않은 채로 한 판 끝내서 `localStorage`의 `playroom:plays`에 한 줄이 생기는지 보면 돼요. 실제 서버로 시험했다면 '계정 지우기'로 꼭 지워요.

- 로그인 버튼은 첫 화면에만 있어요. 게임 페이지에도 두고 싶으면 `Account.mount(자리)`를 써요.
- **업데이트해도 로그인과 기록이 그대로 남아야 해요 (사용자 요청).** 휴대폰에 저장하는 이름 `playroom:…`과 게임 id, 역할 id를 바꾸지 않아요. 기록은 서버에 있어서 게임 파일을 새로 올려도 지워지지 않아요.
- 한 계정으로 남자와 여자 캐릭터를 모두 해요 (사용자 요청). 계정에 역할을 묶지 말고, 기록은 `role`로만 나눠요.
- '이 기기에서 로그인 유지'를 끄면 `sessionStorage`에 둬서 창을 닫을 때 로그아웃돼요. 로그인했는지는 `Account.signedIn()`으로 봐요.
- 닉네임은 다른 사람이 지은 글자라 `innerHTML`로 넣지 않아요. 같은 주소에 다른 앱도 있어요.
- DB는 `playroom` 스키마 하나만 써요 (`supabase/playroom.sql`, `playroom-shop.sql`, `playroom-rank.sql` 순서). 다른 앱의 스키마와 `auth` 설정은 건드리지 않아요. 표를 바꿔야 하면 사용자가 SQL Editor에서 직접 Run 해요.
- 가입할 때는 아이디(영어, 숫자 4~16자), 비밀번호, 닉네임만 받아요. 구글과 카카오 로그인은 넣지 않아요 (사용자 결정). 아이디는 겹칠 수 없고 닉네임은 겹쳐도 돼요.
- 가입과 계정 지우기는 Edge Function `playroom`(`supabase/functions/playroom/`)이 해요. 비밀 키는 저장소에 올리지 않아요.

## 랭킹

전체 합산과 게임별 랭킹이에요 (사용자 요청). 이긴 판마다 트로피를 받고(순한맛 1, 보통맛 2, 매운맛 3, 친구와 3), 많은 순서로 줄을 세워요. 개수가 같으면 승률이 높은 쪽이 위예요. 샵 포인트와는 따로예요.

- **새 게임은 위의 기록 연결만 하면 랭킹에도 저절로 들어가요.** `js/account.js`의 `GAMES`를 보고 탭이 생기고, 트로피는 `Account.note`로 남긴 판을 서버가 세요. 대신 `level`은 꼭 `easy`, `normal`, `hard`로 적어요. 다른 이름은 1개로 쳐요.
- 화면은 `js/rank.js`, 서버는 `supabase/playroom-rank.sql`(여러 번 실행해도 괜찮아요). 트로피 개수를 바꾸면 두 곳을 같이 바꿔요.
- 랭킹은 로그인 전에도 볼 수 있어요. 다른 사람 것은 닉네임, 승수, 트로피, 시상대 옷만 나가요. 아이디와 계정 번호는 내보내지 않아요. 더 보여 주려면 `privacy.html`도 고쳐요.
- 시험용 계정을 만들었으면 꼭 지워요. 남겨 두면 랭킹에 보여요.

## 아이템 샵과 포인트

샵은 **모든 게임이 같이** 써요 (사용자 결정). 로그인하고 게임하면 쌓이는 포인트로 옷과 소품을 사고, 한 판은 모두 같은 예산(`BUDGET` 10) 안에서 가진 것을 조합해요. 로그인 전에는 가격이 0인 물건으로 놀아요. 산 물건은 모든 게임에서 쓰고 **효과만 게임마다 달라요**. 새 게임을 만들 때 아래 연결을 꼭 넣어요. 서버나 SQL은 고칠 것이 없어요.

차림 하나는 `{ wear: 'lion', props: ['shoes', 'clover'] }`이고 역할마다 하나예요. 역할 이름이 `'man'`이면 뽀글이 옷장, 그 밖(`'crew'`, `'girl'`)이면 여자친구 옷장이에요.

1. 시작 카드와 대기실에 빈 `<div class="fit"></div>`를 두고 붙여요. 누르면 샵 창이 열리고, 저장과 구매는 샵이 알아서 해요.
   ```js
   import * as Shop from '../../js/shop.js';
   const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: 'fart', who: () => 지금_내_캐릭터 }));
   // 내 캐릭터가 바뀌면 syncFits를 다시 불러요
   ```
2. 판을 시작할 때 `Shop.kit('man')`으로 내 차림을 받아 규칙(`sim.js`)과 그림에 넘겨요. 컴퓨터 상대는 `Shop.randomKit('crew')`.
3. 둘이 할 때는 차림을 통째로 보내고, 받은 쪽은 `Shop.check('man', 받은_차림)`으로 고쳐서 써요 (모르는 물건과 예산을 넘는 것을 빼요). `Shop.watch(() => …)`는 차림이 바뀔 때 불러 줘요. 판을 시작할 때는 방장이 정한 두 차림을 같이 보내야 두 휴대폰이 똑같아요.
4. **샵의 모든 옷과 소품이 그 게임에서도 효과를 내게 해요 (사용자 결정).** `js/goods.js`의 `POWER`에 옷마다 힘의 이름을, `SAY`에 그 힘의 설명을, `TIPS`에 소품 설명을 게임 id로 적고, 규칙(`sim.js`)은 `POWER.<id>`를 읽어서 실제로 효과를 내요. 설명은 샵 창에 그대로 보여요. 하나라도 빠지면 `node dev/release.mjs`가 어떤 물건이 빠졌는지 알려 주고 멈춰요.
5. 포인트는 `Account.note`로 기록을 남기면 서버가 알아서 쌓아요 (끝까지 하면 10, 이기면 10 더, 둘이 하면 10 더, 하루 300까지). 가입하면 선물 100포인트를 한 번 받아요 (사용자 요청: 간단한 것 하나는 바로 살 수 있게). 그러니 100포인트 아래인 물건을 늘 남겨 둬요.
   - 사람이 보는 설명표는 `Shop.guide()`이고 숫자는 `js/goods.js`의 `EARN`이에요. 서버 규칙을 바꾸면 여기도 같이 바꿔요.

- **새 옷이나 소품을 더할 때는 모든 게임에 효과를 한 줄씩 넣어요.** 빠지면 release가 막아요. 설명만 적지 말고 규칙에도 꼭 넣어요.
- 샵 목록은 가진 것(내 옷장, 예산으로 입기)과 없는 것(포인트로 사기)으로 나누고, 산 것은 내 옷장 맨 뒤에 와요 (사용자 요청). 보이는 순서는 `js/shop.js`의 `arrange()`가 정하고 옷 목록의 순서는 그대로예요.
- 새 옷: `js/wardrobe.js`의 `OUTFITS` 끝에 한 줄, 그림은 `outfits.js`나 `closet.js`. 새 소품: `js/goods.js`의 `PROPS`에 한 줄, 그림은 `props.js`. 통신에서 번호로 쓰니 뒤에만 더해요.
- 산 물건은 이름(`man-lion`, `shoes`)과 낸 값으로 서버에 남아요. 이름은 바꾸지 말고, **가격은 내리기만 해요.** 올리면 이미 산 사람 것이 다시 잠겨요.
- 한 게임에서만 쓰는 것(방구 피하기의 음식처럼)은 샵에 넣지 않고 그 게임 안에 둬요.
- **뽀글이의 하늘 유니폼(`sky`)과 여자친구의 남색 제복(`navy`)이 모든 게임에서 가장 세고 가장 비싸야 해요 (사용자 결정).** `js/goods.js`의 `ACE`예요. 새 게임에서도 `POWER`에 힘을 여러 개(`'fast more late'`) 주고, 규칙은 `hasPower`로 봐요. 옷 상자나 길에서는 나오지 않아요. `node dev/wear-balance.mjs`로 두 옷(★)이 맨 위인지 보고, 새 게임은 그 파일의 `GAMES`에도 더해요. 새 옷은 300포인트보다 싸게 해요 (어기면 release가 막아요). 샵 화면에 별표 같은 표시는 붙이지 않아요. 가격만 보면 알 수 있어요 (사용자 요청).
- 다른 효과는 작게 만들고 컴퓨터끼리 붙여 균형을 봐요. 오래 한 사람이 무조건 이기면 안 돼요.

## 창 (시작 카드, 대기실, 결과, 게임 방법 등)

모든 창은 **오른쪽 위의 ✕와 아래쪽 큰 버튼이 스크롤 없이 늘 보여야 해요 (사용자 요청).** `js/win.js`가 틀을 맡고, `account.js`를 부르면 같이 들어와요. 새 창도 같은 모양으로 만들어요.

```html
<section id="help" class="screen sheet" hidden>
  <div class="card win">
    <header><h2>제목</h2><button class="x" data-go="title" aria-label="닫기"></button></header>
    <div class="bd">길어질 수 있는 내용. 여기만 스크롤돼요</div>
    <footer><button class="btn pink" data-go="title">알겠어요</button></footer>
  </div>
</section>
```

- ✕가 다른 버튼과 같은 일을 하면 `data-click="#lobby-leave"`처럼 적어요. "뒤로" 같은 작은 글자 링크는 만들지 않아요.
- 글자를 적는 창은 키보드 위에 남은 자리에 맞춰 줄어들어요. 390x664, 320x454, 가로 844x340에서 버튼이 다 보이는지 확인해요.

## 올리기

- `main`에 올리면 1~2분 뒤 https://sch4124a.github.io/why-we-date-all-day/ 에 바로 공개돼요. 여러 작업이 같은 `main`에 올리니, 올리기 전에 `git pull --rebase`로 최신 내용을 받아요.
- **올리기 직전에 꼭 `node dev/release.mjs`를 실행하고 같이 커밋해요.** 이걸로 버전이 바뀌어야 플레이 중인 사람에게 "새 버전이 나왔어요" 안내가 뜨고, 예전 파일과 새 파일이 섞이지 않아요. 새 js 파일도 알아서 잡아요. `node dev/release.mjs --check`로 확인할 수 있어요.
- `index.html`들의 build 구역이나 `version.json`에서 충돌이 나면 아무 쪽이나 고른 뒤 release를 다시 실행해요.
- **플레이 중인 사람을 끊지 않아요.** 자동 새로고침은 넣지 않고, 새로고침은 사람이 누를 때만 해요 (사용자 요청).
- **오른쪽 아래에 새로고침 버튼이 늘 있어요 (사용자 요청).** 평소에는 흐리고, 새 버전이 올라오면 노랗게 켜져요. 모양과 동작은 `js/update.js`에만 있어요. 새 게임은 `index.html`에 `<div id="update" role="status"><span>새 버전이 나왔어요!</span><button>새로고침</button></div>` 한 줄을 넣고 `watchUpdates(…)`를 부르면 돼요. 버튼은 `data-screen`이 `hub`나 `title`일 때 보이고 `play`, `menu`, `pick`에서는 숨어요. 이 화면들의 아래쪽 56px은 버튼 자리로 비워 둬요.
- 규칙 번호(`rules`)가 다른 두 사람은 한 방에서 만나도 시작하지 않고 새로고침 안내를 봐요. `sim.js`나 `net.js`가 바뀌면 자동으로 올라가요. 번호는 게임마다 따로예요. `main.js`에서 주고받는 메시지(`t: 'lob'`, `'start'`, `'s'` 등)의 형식이나 뜻을 바꿨다면 `node dev/release.mjs --rules=bite`처럼 게임 id를 붙여 올려요.
- `vendor/`의 예전 버전 파일은 지우지 않아요. 열어 둔 예전 화면이 나중에 불러올 수 있어요.
- Supabase는 다른 앱과 같이 쓰는 프로젝트예요. 채널 이름은 `cheekbite:`로 시작하게 해요.
- 커밋 이메일은 GitHub noreply 주소를 써요. 공개 저장소예요.
- 핵심은 귀여움이에요. 실제 로고나 캐릭터 원본은 쓰지 않아요.
