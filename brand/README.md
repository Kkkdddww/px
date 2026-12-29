# 탭인 로고

폰트 없이 도형으로 그린 로고. i의 점이 농구공이다.

- `profile-dark.png` SNS 프로필 사진
- `profile-white.png` 흰 배경
- `tapin.svg`, `tapin-dark.svg` 크기를 마음대로 바꿔도 깨지지 않는 파일 (인쇄, 현수막). 뒤의 것은 어두운 배경용
- `ti-dark.svg` 브라우저 탭처럼 아주 작은 곳

모양을 고치려면 `make_logo.py`를 고쳐 돌리고 `make_images.js`를 돌린다. `web/src/app/favicon.ico`와 `web/public/brand/share.jpg`는 따로 다시 만들어야 한다.

## 인스타 그림

`insta` 폴더는 인스타그램과 쓰레드에 올리는 그림이다. 번호가 올리는 순서다. 그림마다 손으로 그린 동그라미가 가장 중요한 곳 하나를 짚는다.

- 게시물 1080×1350. `2-swipe`는 여섯 장을 넘겨 보는 게시물이고, 1번의 선이 2번으로 이어진다
- `story` 1080×1920. 2번의 동그라미는 질문 스티커, 5번의 제목 아래는 링크 스티커를 붙일 자리다
- `captions.txt` 같이 올릴 글

글과 배치는 `promo/insta.mjs`에서 고치고 `node insta.mjs`를 돌린다. 프로필에서는 양옆이 34px씩 잘리니 글자를 그 안쪽에 둔다. `promo/src/vests.jpg`는 직접 만든 탭인 조끼 그림에서 앞 조끼가 2번이 되게 숫자를 바꾸고 아래로 늘린 것이다. 그림 속 숫자는 예시다.

`ads` 폴더는 먼저 만든 광고 그림이다. `feed`는 1080×1350, `story`는 1080×1920. 2번은 Pexels 무료 사진(38255236)이고, 5번과 6번은 실제 앱 화면을 넣은 그림이다. 화면 속 이름과 번호는 예시다.

## 스토어 그림

`store` 폴더는 앱스토어와 구글 플레이에 올리는 그림이다. 순서대로 올린다. 1번의 펜 선이 2번으로, 4번의 배너가 5번으로 이어진다.

- `iphone-6.9` 1320×2868, `iphone-6.3` 1206×2622: 앱스토어 아이폰 화면
- `google-play` 1080×1920: 구글 플레이 휴대폰 화면
- `google-play-wide.jpg` 1024×500: 구글 플레이 대표 그림
- `icon-1024.png` 앱스토어 아이콘, `icon-512.png` 구글 플레이 아이콘

글과 배치는 `promo/store.mjs`에서 고치고 `node store.mjs`를 돌린다(Node 22.18 이상, Playwright 필요). 인스타 그림과 같이 쓰는 부품은 `promo/kit.mjs`에 있다. `promo/src`의 `list.png`와 `live-*.png`는 예시 자료를 넣고 찍은 실제 앱 화면이고, `back.jpg`는 Pexels 무료 사진(5303477)에서 `retouch.py`로 유니폼의 다른 상표를 지운 것이다. 화면 속 이름과 숫자는 예시다.
