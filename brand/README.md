# 탭인 로고

폰트 없이 도형으로 그린 로고. i의 점이 농구공이다.

- `profile-dark.png` SNS 프로필 사진
- `profile-white.png` 흰 배경
- `tapin.svg`, `tapin-dark.svg` 크기를 마음대로 바꿔도 깨지지 않는 파일 (인쇄, 현수막). 뒤의 것은 어두운 배경용
- `ti-dark.svg` 브라우저 탭처럼 아주 작은 곳

모양을 고치려면 `make_logo.py`를 고쳐 돌리고 `make_images.js`를 돌린다. `web/src/app/favicon.ico`와 `web/public/brand/share.jpg`는 따로 다시 만들어야 한다.

## 브랜드 보드

`identity` 폴더는 탭인을 어떤 모습으로 보여 줄지 정한 그림이다. 상징은 골대의 림에 배너가 걸린 모양이고, 합치면 T가 된다.

- `board.jpg` 한 장으로 보는 브랜드, `guide.png` 쓰는 방법
- `key-visual.jpg` 3840×2160 대표 그림, `poster-1`부터 `poster-3`까지 2160×2700 슬로건 포스터
- `profile.png` 상징만 넣은 정사각형 그림
- `board-phone.jpg` 폰에서 읽히게 세로로 다시 짠 보드, `share.jpg` 링크를 보내면 뜨는 미리보기 그림
- 위 폴더의 `symbol.svg`, `symbol-dark.svg`, `symbol-orange.svg`는 밝은 바탕, 어두운 바탕, 주황 바탕에 쓰는 상징

슬로건은 세 가지다.

- One game. Your legacy. 탭인을 한 줄로 말할 때
- Play. Record. Evolve. 무엇을 하는 곳인지 보여 줄 때
- Got next? Tap in 픽업에 사람을 부를 때

사진은 흑백으로 쓰고 주황은 배경, 림, 뽑은 번호처럼 중요한 곳에만 쓴다. 사람에게는 림이나 동그라미를 두르지 않는다.

영어 제목은 직접 그린 넓고 둥근 글자(`tapin-font.ttf`)를 쓴다. 한글과 설명 글은 페이퍼로지, 로고는 예전 글자 그대로다. 이 글꼴에는 영어 대문자와 숫자, 기호 몇 개만 있고 소문자를 쳐도 대문자로 나온다. 모양은 `promo/letters.mjs`에서 고치고 `promo/make_font.py`를 돌리면 글꼴 파일과 그림에 쓰는 글자가 같이 바뀐다.

글과 배치는 `promo/identity.mjs`에서 고치고 `node promo/identity.mjs`를 돌린다. 뒤에 `poster-2`처럼 이름을 붙이면 그 그림만 다시 그린다. 보드 두 장과 미리보기 그림은 `web/public/brand`에도 같이 저장돼 소개 페이지에 나온다. 사진은 Pexels 무료 사진(38398238, 15048601, 7513413)에서 다른 상표를 지우고 우리 로고와 번호, 배너를 넣은 것이다. 사진 속 사람은 탭인 참가자가 아니다. 화면 속 이름과 숫자는 예시다.

## 상징 시안

`drafts/t` 폴더는 T를 골대, 림, 네트로 그린 새 상징 시안이다. 아직 고르기 전이라 앱과 다른 그림에는 쓰지 않는다. 모양은 `make.py`에서 고치고, 나란히 보는 그림은 `node --no-warnings sheets.mjs`로 만든다. `1-swish-small.svg`는 앱 아이콘처럼 작은 자리에 쓰는 1번이다.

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
