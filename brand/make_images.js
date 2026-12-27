// 로고 SVG로 프로필 사진과 앱 아이콘을 만든다. 먼저 make_logo.py를 돌린다. 이 폴더에서 node make_images.js (Playwright 필요)
const { chromium } = require("playwright");
const fs = require("fs");
const web = __dirname + "/../web/";
const read = (f) => fs.readFileSync(__dirname + "/" + f, "utf8");
// [파일, 크기, 로고, 배경, 너비에서 로고가 차지하는 비율]
const LIST = [
  [__dirname + "/profile-dark.png", 1080, "tapin-dark.svg", "#191F28", 0.74],
  [__dirname + "/profile-white.png", 1080, "tapin.svg", "#FFFFFF", 0.74],
  [web + "public/icon-512.png", 512, "tapin-dark.svg", "#191F28", 0.78],
  [web + "public/icon-192.png", 192, "tapin-dark.svg", "#191F28", 0.78],
  [web + "src/app/apple-icon.png", 180, "tapin-dark.svg", "#191F28", 0.78],
  ...[16, 32, 48, 256].map((s) => [`${__dirname}/fav-${s}.png`, s, "ti-dark.svg", "#191F28", 0.5]),
];
(async () => {
  const b = await chromium.launch();
  for (const [file, size, logo, bg, fill] of LIST) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>*{margin:0}body{background:${bg};height:100vh;display:grid;place-items:center}svg{display:block;width:${size * fill}px}</style>${read(logo)}`);
    await p.screenshot({ path: file });
    await p.close();
  }
  await b.close();
})();
