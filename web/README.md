# 탭인 웹 (MVP)

서울 **농구 매치**를 보고 신청하는 모바일 웹(PWA). 야외 코트 현황 지도와 농구 카드도 있다.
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
| `src/lib/card.ts` | 카드 규칙: 능력치 합 15, 색·별명, 수준 8단계, 1기 번호, 예시 카드 |
| `src/lib/cards.ts` | 카드 저장·불러오기 (Supabase 또는 이 브라우저) |
| `src/lib/regions.data.ts` | 전국 시군구 이름과 대표 좌표 |
| `src/components/PlayerCard.tsx`, `CardBack.tsx` | 카드 앞면·작은 카드·오각형, 뒷면(QR) |
| `/card/new`, `/me`, `/p/{주소}` | 카드 만들기, 내 카드, 받은 카드 |
| `/about` | 탭인 소개 |
| `public/brand/season.jpg`, `play.jpg`, `gym.jpg`, `hands.jpg`, `share.jpg` | Pexels 무료 사진(차례로 5303477, 11831851, 38919355, 7322769, share는 5303477)을 자른 것. 나중에 직접 찍은 사진으로 바꾼다 |
| `/`, `/match/{주소}` | 첫 화면(2주 달력과 매치 목록. `/match`는 여기로 옮겨 준다), 상세와 입금 안내 (`/apply` 신청, `/after` 끝난 뒤 투표와 결과) |
| `/profile` | 시즌 탭: 이번 시즌 승패, 받은 한마디, 플레이 스타일, 뛴 매치 (`/seasons` 지난 시즌, `/info` 내 정보) |
| `/admin` | 매치 관리 (운영자만): 올리기, 입금 확인, 출석·팀, 이긴 팀, 계좌와 체육관 |
| `src/lib/match.ts`, `src/lib/admin.ts` | 매치 불러오기와 글자 규칙, 운영자 함수와 팀 나누기 |
| `/map`, `/courts` | 농구인 지도, 코트 지도 (내 정보에서 들어간다) |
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
   이어서 `supabase/migrations/` 안의 나머지 파일을 **이름 순서대로** 실행한다 (`20270102000000_free_hoop.sql` — 빈 골대 답, `20270103000000_cards.sql` — 농구 카드, `20270104000000_fix_save_card.sql` — 카드 저장 고치기, `20270105000000_matches.sql` — 매치, `20270106000000_praise_and_venue_info.sql` — 칭찬과 체육관 정보). 한 번 실행한 파일은 다시 실행하지 않는다.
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
- 투표는 매치를 끝낸 뒤 24시간. 가장 빛난 사람은 3표부터, 승률은 5번 뛴 뒤부터, 레벨 맞추기는 3번 뛴 뒤부터.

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
