// 탭인 상징 "톡". 모양은 여기 한 곳에서만 고친다
// 상징 svg, 앱 아이콘, 브라우저 탭 아이콘, 스토어 아이콘, 프로필 그림을 모두 새로 쓴다: node --no-warnings brand/symbol.mjs
import fs from "node:fs";
import path from "node:path";
import { C, chromium } from "./promo/kit.mjs";

const CELL = 280; // 칸 하나. T는 다섯 칸이고 검정이 네 칸, 주황이 한 칸이다
const GAP = 50; // 두 조각 사이
const LEAN = Math.tan((13 * Math.PI) / 180); // 세로는 오른쪽으로, 가로는 위로 같은 각도만큼 기운다
const PUSH = 48; // 주황이 검정을 누르고 들어온 깊이
const INNER = 120; // 검정 안쪽 모서리의 반지름

const at = (x, y) => [x - y * LEAN, y - x * LEAN];
const go = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const way = (p, q) => sub(q, p).map((v) => v / Math.hypot(...sub(q, p)));
/** p에서 q쪽으로 그은 직선이 원과 만나는 두 점 */
const cross = (p, q, o, r) => {
  const d = way(p, q), w = sub(p, o), m = dot(w, d), half = Math.sqrt(m * m - dot(w, w) + r * r);
  return [go(p, d, -m - half), go(p, d, -m + half)];
};

/** 주황의 왼쪽은 원의 일부이고, 검정은 중심이 같은 더 큰 원으로 파인다. 그래서 틈이 어디서나 같다 */
function draw(gap = GAP) {
  const X = 2 * CELL + gap;
  const [start, corner, foot, heel, inner, arm] = [at(0, 0), at(2 * CELL, 0), at(2 * CELL, 3 * CELL), at(CELL, 3 * CELL), at(CELL, CELL), at(0, CELL)];
  const [a, b, c, d] = [at(X, 0), at(X + CELL, 0), at(X + CELL, CELL), at(X, CELL)];
  const down = way(a, d), out = [-down[1], down[0]], side = Math.hypot(...sub(d, a));
  const r = side ** 2 / (8 * PUSH) + PUSH / 2, R = r + Math.abs(dot(sub(corner, a), out));
  const o = go(go(a, down, side / 2), out, PUSH - r);
  const top = cross(start, corner, o, R)[0], low = cross(corner, foot, o, R)[1];
  const reach = INNER / Math.tan(Math.acos(dot(way(inner, heel), way(inner, arm))) / 2);
  const [x0, y0] = [arm[0], b[1]];
  const f = (p) => `${(p[0] - x0).toFixed(1)} ${(p[1] - y0).toFixed(1)}`;
  return {
    w: b[0] - x0,
    h: heel[1] - y0,
    ink: `M${f(start)}L${f(top)}A${R.toFixed(1)} ${R.toFixed(1)} 0 0 0 ${f(low)}L${f(foot)}L${f(heel)}L${f(go(inner, way(inner, heel), reach))}A${INNER} ${INNER} 0 0 0 ${f(go(inner, way(inner, arm), reach))}L${f(arm)}Z`,
    point: `M${f(a)}L${f(b)}L${f(c)}L${f(d)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${f(a)}Z`,
  };
}

export const SYMBOL = draw();
/** 상징. (x, y)는 가운데, h는 키. 무게가 왼쪽 위에 있어서 그 절반만큼 오른쪽 아래로 옮겨야 눈에 가운데로 보인다 */
export const symbol = (x, y, h, ink, point, m = SYMBOL) =>
  `<g transform="translate(${(x + (0.025 - m.w / m.h / 2) * h).toFixed(2)} ${(y - 0.466 * h).toFixed(2)}) scale(${(h / m.h).toFixed(5)})"><path fill="${ink}" d="${m.ink}"/><path fill="${point}" d="${m.point}"/></g>`;

if (process.argv[1] === import.meta.filename) {
  const W = "#fff", [DARK, LIGHT] = [[C.ink, W, C.orange], [W, C.ink, C.orange]];
  const to = (file) => path.join(import.meta.dirname, file);
  // 상징만: 밝은 바탕, 어두운 바탕, 주황 바탕, 한 색으로만 찍을 때
  for (const [name, ink, point] of [["symbol", C.ink, C.orange], ["symbol-dark", W, C.orange], ["symbol-orange", C.ink, W], ["symbol-mono", C.ink, C.ink]])
    fs.writeFileSync(to(`${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SYMBOL.w.toFixed(1)} ${SYMBOL.h.toFixed(1)}"><path fill="${ink}" d="${SYMBOL.ink}"/><path fill="${point}" d="${SYMBOL.point}"/></svg>\n`);

  const browser = await chromium.launch();
  /** 네모 바탕에 상징 하나. k는 상징의 키가 한 변에서 차지하는 비율. 0.57이면 안드로이드가 동그랗게 잘라도 다 보인다 */
  const tile = async (size, [bg, ink, point], { k = 0.57, round = 0, m } = {}) => {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>*{margin:0}svg{display:block}</style><svg width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" rx="${round}" fill="${bg}"/>${symbol(50, 50, 100 * k, ink, point, m)}</svg>`);
    return p.screenshot({ omitBackground: round > 0 });
  };
  const icons = [["../web/public/icon-512.png", 512], ["../web/public/icon-192.png", 192], ["../web/src/app/apple-icon.png", 180], ["store/icon-1024.png", 1024], ["store/icon-512.png", 512], ["profile-dark.png", 1080], ["profile-white.png", 1080, LIGHT]];
  await Promise.all(icons.map(async ([file, size, look = DARK]) => fs.writeFileSync(to(file), await tile(size, look))));

  // 브라우저 탭 아이콘. 작은 크기에서 두 조각이 붙어 보이지 않게 틈을 넓힌다
  const wide = draw(80), sizes = [16, 32, 48, 256];
  const pngs = await Promise.all(sizes.map((size) => tile(size, DARK, size < 256 ? { k: 0.76, round: 22, m: wide } : { k: 0.66, round: 22 })));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  sizes.forEach((size, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size % 256, e);
    head.writeUInt8(size % 256, e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(pngs[i].length, e + 8);
    head.writeUInt32LE(head.length + pngs.slice(0, i).reduce((sum, png) => sum + png.length, 0), e + 12);
  });
  fs.writeFileSync(to("../web/src/app/favicon.ico"), Buffer.concat([head, ...pngs]));
  await browser.close();
}
