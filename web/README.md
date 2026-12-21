# 탭인 웹 (MVP)

야외 농구 코트에 **지금 가면 게임이 되는지** 보여주는 모바일 웹(PWA).
기획: `../docs/tapin-mvp-core.md` · 화면: `../docs/tapin-screens.md`, `../design/tapin-mockup.html` · 일정: `../docs/tapin-launch-plan.md`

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
| `src/components/Home.tsx` | 홈 지도: 필터, 핀, 하단 카드 |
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
   이어서 `supabase/migrations/` 안의 나머지 파일을 **이름 순서대로** 실행한다 (예: `20270102000000_free_hoop.sql` — 빈 골대 답). 한 번 실행한 파일은 다시 실행하지 않는다.
3. **Authentication > Sign In / Providers > Anonymous Sign-Ins 켜기** (가입 없이 쓰는 데 필요).
4. Project Settings > API의 URL과 anon key를 `.env.local`에 넣는다 (`.env.example` 참고).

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
- 폰트 Paperlogy는 OFL 라이선스 (`src/app/fonts/OFL.txt`).
- 체크인 확인 방식과 신뢰도 규칙은 `../docs/tapin-checkin-trust.md`. GPS가 주력이고 QR은 선택, 최종 목표는 비콘(네이티브 앱 이후).
- QR을 붙일 코트의 주소는 SQL Editor에서 확인한다 (키는 앱에서 읽을 수 없게 잠겨 있다):
  `select c.slug, 'https://gotapin.kr/c/' || c.slug || '?k=' || s.qr_key from courts c join court_secrets s on s.court_id = c.id;`
  키가 퍼지면 `update court_secrets set qr_key = substr(replace(gen_random_uuid()::text,'-',''),1,16) where court_id = ...;` 후 스티커 교체.
