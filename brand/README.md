# 탭인 로고

폰트 없이 도형으로 그린 로고. i의 점이 농구공이다.

- `profile-dark.png` SNS 프로필 사진
- `profile-white.png` 흰 배경
- `tapin.svg`, `tapin-dark.svg` 크기를 마음대로 바꿔도 깨지지 않는 파일 (인쇄, 현수막). 뒤의 것은 어두운 배경용
- `ti-dark.svg` 브라우저 탭처럼 아주 작은 곳

모양을 고치려면 `make_logo.py`를 고쳐 돌리고 `make_images.js`를 돌린다. `web/src/app/favicon.ico`와 `web/public/brand/share.jpg`는 따로 다시 만들어야 한다.

`ads` 폴더는 광고 그림이다. `feed`는 1080×1350(쓰레드, 인스타 게시물), `story`는 1080×1920. 1번은 직접 만든 탭인 조끼 그림, 2번과 3번은 Pexels 무료 사진(38255236, 41381558)이다. 4~6번은 실제 앱 화면을 넣은 그림이고, 화면 속 이름과 번호는 예시다.

## 스토어 그림

`store` 폴더는 앱스토어와 구글 플레이에 올리는 그림이다. 순서대로 올린다. 1번의 펜 선이 2번으로, 4번의 배너가 5번으로 이어진다.

- `iphone-6.9` 1320×2868, `iphone-6.3` 1206×2622: 앱스토어 아이폰 화면
- `google-play` 1080×1920: 구글 플레이 휴대폰 화면
- `google-play-wide.jpg` 1024×500: 구글 플레이 대표 그림
- `icon-1024.png` 앱스토어 아이콘, `icon-512.png` 구글 플레이 아이콘

글과 배치는 `promo/store.mjs`에서 고치고 `node store.mjs`를 돌린다(Node 22.18 이상, Playwright 필요). `promo/src`의 `list.png`와 `live-*.png`는 예시 자료를 넣고 찍은 실제 앱 화면이고, `back.jpg`는 Pexels 무료 사진(5303477)에서 `retouch.py`로 유니폼의 다른 상표를 지운 것이다. 화면 속 이름과 숫자는 예시다.
