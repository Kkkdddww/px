# 탭인 웹 (MVP)

**농구 픽업게임**을 보고 신청하고, 뛰고 나면 기록이 남는 모바일 웹(PWA). 야외 코트 현황 지도와 농구 카드도 있다.
코드와 DB에서는 픽업을 매치(match)라고 부른다. 평점, 레벨, 원픽, 매니저가 하는 일의 규칙: `../docs/tapin-level-system.md`
단계별 계획: `../docs/tapin-platform-roadmap.md` (지금 1단계)
코트 지도 기획: `../docs/tapin-mvp-core.md` · 화면: `../docs/tapin-screens.md`, `../design/tapin-mockup.html` · 일정: `../docs/tapin-launch-plan.md`

## 바로 실행 (샘플 모드)

환경 변수 없이도 샘플 코트 5곳과 간이 지도로 뜬다.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 상태 규칙 테스트
```

## 구조

| 경로 | 내용 |
|---|---|
| `src/lib/status.ts` | 게임 상태 규칙 (인원·골대 수 → 슛 / 1명 더 / 게임 중 / 대기, 신선도 30·90분) |
| `src/lib/courts.ts` | 코트 + 현황 불러오기 (Supabase 또는 샘플) |
| `src/lib/supabase.ts` | Supabase 클라이언트, 익명 로그인 |
| `src/lib/card.ts` | 카드 규칙: 능력치 합 15, 색·별명, 레벨 10단계, 1기 번호, 예시 카드 |
| `src/lib/cards.ts` | 카드 저장·불러오기 (Supabase 또는 이 브라우저) |
| `src/lib/regions.data.ts` | 전국 시군구 이름과 대표 좌표 |
| `src/components/PlayerCard.tsx`, `CardBack.tsx` | 카드 앞면·작은 카드·오각형, 뒷면(QR) |
| `/card/new`, `/me`, `/p/{주소}` | 카드 만들기, 내 카드, 받은 카드 |
| `/about` | 탭인 소개 |
| `public/brand/season.jpg`, `play.jpg`, `gym.jpg`, `hands.jpg`, `share.jpg` | Pexels 무료 사진(차례로 5303477, 11831851, 38919355, 7322769, share는 5303477)을 자른 것. 나중에 직접 찍은 사진으로 바꾼다 |
| `/`, `/match/{주소}` | 첫 화면(막대에 걸린 일주일, 지역, 그날의 픽업. 첫 픽업을 올리기 전에는 뛰고 싶은 때와 곳을 고르는 화면. `/match`는 여기로 옮겨 준다), 상세와 입금 안내 (`/apply` 신청, `/after` 끝난 뒤 원픽 뽑기, 한마디, 결과) |
| `/profile` | MY 탭: 레벨 배너, 평점 그래프, 원픽 그림, 받은 한마디, 메뉴 (`/level` 레벨이 움직인 길, `/seasons` 지난 픽업) |
| `/level` | 레벨 안내 (로그인하지 않아도 보인다) |
| `/manager/{열쇠}` | 매니저의 기록지. 운영자가 보낸 링크로 로그인 없이 연다. 시작 3시간 전부터 30시간 뒤까지 열리고, 운영자는 언제든 연다. 인터넷이 끊겨도 폰에 적어 뒀다가 다시 보낸다 |
| `/admin` | 매치 관리 (운영자만): 올리기, 입금 확인, 매니저 링크, 기록 고치기, 레벨이 바뀔 사람 확인, 계좌와 체육관 (`/early` 사전등록한 사람) |
| `src/lib/match.ts`, `src/lib/admin.ts` | 매치 불러오기와 글자 규칙, 운영자 함수와 보낼 문자 |
| `src/lib/week.ts` | 첫 화면의 날짜 배너, 지역 고르기, 먼저 보여 줄 날 |
| `src/lib/holidays.ts` | 달력에 빨갛게 적는 공휴일. **지금은 2027년까지만 있다.** 다음 해 월력요항이 나오는 여름마다 한 해를 더하고, 임시공휴일이 생기면 한 줄을 더한다 |
| `src/lib/engine.ts` | 평점, 칸, 레벨 계산. DB는 결과만 담고 계산은 여기서만 한다 |
| `src/lib/manager.ts`, `src/lib/keeper.ts` | 기록지: 팀과 번호, 경기 순서, 누른 것과 동그라미 / 폰과 DB에 저장 |
| `src/lib/records.ts`, `src/lib/road.ts`, `src/lib/my.ts` | DB의 기록을 엔진에 넣기, 레벨이 움직인 까닭, MY에 쓰는 글 |
| `src/lib/draw.ts`, `src/lib/poster.ts` | 손으로 그린 원 다듬기, 원픽 그림 만들기 |
| `/map`, `/courts` | 농구인 지도(MY 메뉴에서 들어간다), 코트 지도 |
| `/about`, `/faq`, `/refund`, `/terms`, `/privacy` | 소개, 자주 묻는 질문, 환불 규칙, 이용약관(초안), 개인정보. 맨 아래 링크와 사업자 정보는 `src/components/SiteFooter.tsx` |
| `/og/card/{주소}` | 카톡 미리보기 그림 (`home`은 카드 만들기 화면용) |
| `/og/story/{주소}` | 스토리용 세로 이미지 1080×1920 |
| `src/components/Entrance.tsx` | 선수 입장 연출 (처음 만들었을 때 `/me?new=1`) |
| `src/components/Home.tsx` | 코트 지도(`/courts`): 필터, 핀, 하단 카드 |
| `src/components/CourtMap.tsx` | 카카오맵 (키 없으면 간이 지도) |
| `src/lib/geo.ts`, `src/lib/tapin.ts` | 탭인 시 위치 1회 받기, 서버 `tapin()` 호출 (현장 확인은 서버가 판정, 좌표 저장 안 함) |
| `src/app/c/[slug]` | 코트 주소 `/c/{코트}` — 공유 링크, (선택) QR은 `?k={비밀 키}`로 GPS 생략 |
| `supabase/migrations` | 테이블, 보안 규칙(RLS), `tapin()`(GPS·QR 판정, 가중치, 도배 제한), `court_live()`(가중 중앙값, 확인 수) |
| `supabase/seed.sql` | 샘플 코트 (실제 코트 아님) |

상태 기준: 0명 비어 있음 · 1~3명 슛 · **4~5명 1명 더** · 6명~(골대 수 × 10명) 게임 중 · 그 이상 대기.

## 실제 서비스 연결

### 1. Supabase
1. supabase.com에서 프로젝트 생성 (리전: Northeast Asia (Seoul)).
2. SQL Editor에서 `supabase/migrations/20270101000000_init.sql` 실행. 샘플이 필요하면 `supabase/seed.sql`도.
   이어서 `supabase/migrations/` 안의 나머지 파일을 **이름 순서대로** 하나씩 실행한다. 무엇을 만드는지는 파일 첫 줄에 적혀 있다. 한 번 실행한 파일은 다시 실행하지 않는다. 마지막 파일(`20270114000000_records.sql` — 매니저 기록, 평점, 원픽)은 두 번 실행해도 괜찮다.
   새 파일이 생기면 **SQL을 먼저 실행하고 앱을 나중에 올린다.** 거꾸로 해도 손님 화면은 열리지만, 매니저 링크는 만들 수 없다.
3. **Authentication > Sign In / Providers > Anonymous Sign-Ins 켜기** (가입 없이 쓰는 데 필요).
4. Project Settings > API의 URL과 anon key를 `.env.local`에 넣는다 (`.env.example` 참고).

#### 운영자 만들기
1. Authentication > Users > **Add user > Create new user**에서 이메일과 비밀번호를 넣고 **Auto Confirm User**를 켠다. 비밀번호는 다른 곳에서 쓰지 않는 긴 것으로.
2. SQL Editor에서 `insert into admins select id from auth.users where email = '넣은 이메일';`
3. `gotapin.kr/admin`에서 로그인하고 **계좌와 체육관**부터 넣는다. 계좌가 없으면 참가비가 있는 매치를 올릴 수 없다.

#### 매치 규칙
- 신청하면 그날 밤 12시까지 자리를 맡아 둔다. 밤 9시 뒤에 신청하면 다음 날 낮 12시까지. "보냈어요"를 누르면 운영자가 확인할 때까지 남는다.
- 정한 인원(처음 값 8명)이 입금하기 전에는 코트를 결제하지 않는다. 결제한 뒤 확정한다.
- 매치를 취소하거나 돈을 낸 사람이 빠지면 "돌려줄 돈"에 남는다. 송금은 직접 하고 "돌려줬어요"를 누른다.
- 문자는 자동으로 나가지 않는다. 운영자 화면에서 문구와 번호를 복사해 보낸다.
- 픽업 날: 매치 화면의 "매니저 링크"를 매니저에게 보낸다. 매니저가 온 사람을 누르고, 경기를 적고, 끝내면 평점과 결과가 나온다. 기록이 틀렸으면 "기록 고치기"에서 고친다. 그날 평점부터 레벨까지 다시 계산된다.
- 원픽과 한마디는 끝낸 뒤 24시간. 원 셋부터 원픽이고, 매니저의 원은 둘로 친다.
- 첫 레벨은 세 번째에 나오고, 빨라도 여섯 번째에 바뀐다. 처음 열 번의 픽업은 바뀔 사람을 운영자가 확인한다. 끝난 매치를 열면 "레벨이 바뀔 사람"이 나온다. 열 번이 지나면 `src/lib/records.ts`의 `CONFIRM`을 `false`로 바꾼다.

### 2. 카카오맵
1. developers.kakao.com > 애플리케이션 추가.
2. 플랫폼 > Web에 `http://localhost:3000`과 배포 도메인 등록.
3. 앱 키 > JavaScript 키를 `NEXT_PUBLIC_KAKAO_MAP_KEY`에 넣는다.

### 3. Vercel 배포
1. vercel.com에서 이 GitHub 저장소를 Import.
2. **Root Directory를 `web`으로** 지정.
3. Environment Variables에 위 세 값 입력 → Deploy.
4. 받은 `*.vercel.app` 주소를 카카오 플랫폼 Web 도메인에도 추가.

## 알아둘 것

- 이 Next.js 버전은 Cache Components가 켜져 있다. 현재 시각(`new Date()`)이나 동적 주소 값은 Suspense 안이나 `useEffect`에서 읽어야 빌드가 된다. 자세한 건 `AGENTS.md`.
- 탭인 기록(`checkins`)은 직접 읽을 수 없고 `court_live()`로 코트 단위로만 나온다. 그래서 실시간 반영(4주차)은 테이블 구독이 아니라 Realtime Broadcast나 주기적 새로고침으로 한다.
- SQL 함수 안에서도 `update`·`delete`에는 꼭 `where`를 붙인다. Supabase가 앱에서 온 요청에서 `where` 없는 것을 막는다.
- 농구 카드 테이블(`cards`)은 직접 읽고 쓸 수 없고 함수로만 다룬다. 5명이 안 되는 동네는 인원수만 나간다.
- 카드는 익명 계정에 묶여서 **만든 브라우저에서만** 고치고 지울 수 있다. 카카오 로그인을 붙이면 풀린다.
- 문제 있는 카드 숨기기 (SQL Editor): `update cards set hidden = true where slug = '카드 주소 끝 12글자';`
- 익명 로그인은 같은 인터넷(IP)에서 한 시간에 만들 수 있는 수에 제한이 있다. 체육관 와이파이로 여럿이 만들 때는 Authentication > Rate Limits를 확인한다.
- 폰트 Paperlogy는 OFL 라이선스 (`src/app/fonts/OFL.txt`).
- 체크인 확인 방식과 신뢰도 규칙은 `../docs/tapin-checkin-trust.md`. GPS가 주력이고 QR은 선택, 최종 목표는 비콘(네이티브 앱 이후).
- QR을 붙일 코트의 주소는 SQL Editor에서 확인한다 (키는 앱에서 읽을 수 없게 잠겨 있다):
  `select c.slug, 'https://gotapin.kr/c/' || c.slug || '?k=' || s.qr_key from courts c join court_secrets s on s.court_id = c.id;`
  키가 퍼지면 `update court_secrets set qr_key = substr(replace(gen_random_uuid()::text,'-',''),1,16) where court_id = ...;` 후 스티커 교체.
