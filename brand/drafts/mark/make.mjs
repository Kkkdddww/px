// 규칙으로 그린 상징 시안 세 개를 svg로 쓴다. 모양은 여기서 고친다: node make.mjs
import fs from "node:fs";
import path from "node:path";

const INK = "#191F28", ORANGE = "#F08A4B", WHITE = "#fff";
export const TILT = 13; // 기둥은 오른쪽으로, 가로획은 위로. 각도는 이것 하나만 쓴다
export const GAP = 50; // 조각 사이 틈도 하나만 쓴다
const rad = (TILT * Math.PI) / 180, k = Math.tan(rad);

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const lean = ([x, y]) => [x - y * k, y - x * k];

/** 기울인 다각형들을 왼쪽 위 0,0에 맞춘다. ink와 point는 꼭짓점 목록의 목록이고, at은 기울이기 전 점이 어디로 갔는지 알려 준다 */
function shape(ink, point) {
  const [a, b] = [ink, point].map((list) => list.map((p) => p.map(lean)));
  const all = [...a, ...b].flat(), x0 = Math.min(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1]));
  const d = (list) => list.map((p) => `M${p.map(([x, y]) => `${(x - x0).toFixed(1)} ${(y - y0).toFixed(1)}`).join("L")}Z`).join("");
  const at = (x, y) => [lean([x, y])[0] - x0, lean([x, y])[1] - y0];
  return { ink: d(a), point: d(b), at, w: Math.max(...all.map((p) => p[0])) - x0, h: Math.max(...all.map((p) => p[1])) - y0 };
}

/** 1 다섯 칸 T. 똑같은 칸 다섯 개로 만든 T. 넷은 한 덩어리, 하나만 주황 */
export const CELL = 280;
export const five = shape(
  [[[0, 0], [2 * CELL, 0], [2 * CELL, 3 * CELL], [CELL, 3 * CELL], [CELL, CELL], [0, CELL]]],
  [rect(2 * CELL + GAP, 0, CELL, CELL)],
);

/** 3 세 줄 T. 천장에 걸린 배너 세 장, 가운데가 가장 길다 */
export const three = shape([rect(0, 0, 260, 310), rect(620, 0, 260, 310)], [rect(310, 0, 260, 840)]);

/** 2 의자 t. 기둥과 바닥이 의자처럼 이어지고 가로획이 그 위에 앉는다. 모서리는 기울인 뒤에 원으로 굴린다 */
export const seat = (() => {
  const stem = 310, floor = 280, arm = 280, width = 780, height = 960, R = 400, r = R - stem, lift = 100, out = 50;
  const at = (x, y) => [x + (height - y) * k, y], up = [Math.sin(rad), -Math.cos(rad)];
  const cut = (q) => q / Math.tan((Math.PI / 2 - rad) / 2); // 모서리에서 원이 닿는 곳까지
  const along = (p, q) => [p[0] + up[0] * q, p[1] + up[1] * q];
  const o = at(0, height), i = at(stem, height - floor), x0 = o[0] + cut(R) - R; // 바깥 원의 가장 왼쪽
  const f = ([x, y]) => `${(x - x0).toFixed(1)} ${y.toFixed(1)}`;
  const y1 = height - floor - lift, y0 = y1 - arm, x1 = stem + GAP, x2 = width + out;
  return {
    ink: `M${f(at(0, 0))}L${f(at(stem, 0))}L${f(along(i, cut(r)))}A${r} ${r} 0 0 0 ${f([i[0] + cut(r), i[1]])}L${f(at(width, height - floor))}L${f(at(width, height))}L${f([o[0] + cut(R), height])}A${R} ${R} 0 0 1 ${f(along(o, cut(R)))}Z`,
    point: `M${[at(x1, y0), at(x2, y0), at(x2, y1), at(x1, y1)].map(f).join("L")}Z`,
    w: at(x2, y0)[0] - x0,
    h: height,
  };
})();

const svg = (m, ink, point) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w.toFixed(1)} ${m.h.toFixed(1)}"><path fill="${ink}" d="${m.ink}"/><path fill="${point}" d="${m.point}"/></svg>\n`;

if (process.argv[1] === import.meta.filename) {
  const write = (name, ...a) => fs.writeFileSync(path.join(import.meta.dirname, `${name}.svg`), svg(...a));
  for (const [name, m] of [["1-five", five], ["2-seat", seat], ["3-three", three]]) write(name, m, INK, ORANGE);
  write("1-five-dark", five, WHITE, ORANGE);
  write("1-five-mono", five, INK, INK);
}
