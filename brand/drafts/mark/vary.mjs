// 다섯 칸 T의 변주 여섯 개를 svg로 쓴다: node vary.mjs
// 칸, 기울기, 틈은 make.mjs와 똑같고, 모서리와 두 조각이 만나는 선만 다르다
import fs from "node:fs";
import path from "node:path";
import { CELL as C, GAP, TILT } from "./make.mjs";

const k = Math.tan((TILT * Math.PI) / 180), X = 2 * C + GAP; // X는 주황 칸이 시작하는 곳
const at = (x, y) => [x - y * k, y - x * k];
const add = (p, v, t = 1) => [p[0] + v[0] * t, p[1] + v[1] * t], sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1], cross = (p, q) => p[0] * q[1] - p[1] * q[0];
const unit = (v) => [v[0] / Math.hypot(...v), v[1] / Math.hypot(...v)];

// 모든 변주가 1번과 같은 자리에 놓이게 왼쪽 위를 0,0으로 맞춘다
const [x0, y0] = [at(0, C)[0], at(X + C, 0)[1]];
export const SIZE = { w: at(X + C, 0)[0] - x0, h: at(C, 3 * C)[1] - y0 };
const put = (p) => `${(p[0] - x0).toFixed(1)} ${(p[1] - y0).toFixed(1)}`;
const line = (p) => `L${put(p)}`, arc = (r, sweep, p) => `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${put(p)}`;
const close = (parts) => `M${parts.join("").slice(1)}Z`;

/** 꼭짓점 하나를 그대로 두거나, 깎거나(cut: 기울이기 전 길이), 굴린다(round: 반지름) */
function corner(before, p, after, { cut, round } = {}) {
  const a = unit(sub(before, p)), b = unit(sub(after, p));
  if (cut) return line(add(p, a, cut * Math.hypot(1, k))) + line(add(p, b, cut * Math.hypot(1, k)));
  if (!round) return line(p);
  const reach = round / Math.tan(Math.acos(dot(a, b)) / 2);
  return line(add(p, a, reach)) + arc(round, cross(a, b) < 0 ? 1 : 0, add(p, b, reach));
}
const polygon = (points, how = {}) => close(points.map((p, i) => corner(points.at(i - 1), p, points[(i + 1) % points.length], how[i])));

const BLACK = [at(0, 0), at(2 * C, 0), at(2 * C, 3 * C), at(C, 3 * C), at(C, C), at(0, C)], FOOT = 2, INNER = 4;
const ORANGE = [at(X, 0), at(X + C, 0), at(X + C, C), at(X, C)], LOW = 2; // LOW는 주황의 오른쪽 아래
const down = unit(sub(ORANGE[3], ORANGE[0])), left = [-down[1], down[0]], gap = Math.abs(dot(sub(BLACK[1], ORANGE[0]), left));
const cross2 = (p, q, r, s) => add(p, sub(q, p), cross(sub(r, p), sub(s, r)) / cross(sub(q, p), sub(s, r))); // 두 직선이 만나는 점
const onCircle = (o, r, p, q) => { // 직선 p-q가 원과 만나는 두 점
  const d = unit(sub(q, p)), w = sub(p, o), m = dot(w, d), root = Math.sqrt(m * m - dot(w, w) + r * r);
  return [add(p, d, -m - root), add(p, d, -m + root)];
};

/** 톡: 주황의 왼쪽 변이 bulge만큼 둥글게 나오고, 검정은 중심이 같은 원으로 파인다. 그래서 틈이 어디서나 같다 */
function tap(bulge, how) {
  const side = Math.hypot(...sub(ORANGE[3], ORANGE[0])), r = side ** 2 / (8 * bulge) + bulge / 2, R = r + gap;
  const centre = add(add(ORANGE[0], down, side / 2), left, -(r - bulge));
  const top = onCircle(centre, R, BLACK[0], BLACK[1])[0], low = onCircle(centre, R, BLACK[1], BLACK[2])[1];
  const rest = BLACK.slice(2).map((p, i) => corner(i ? BLACK[i + 1] : low, p, BLACK[(i + 3) % 6], how[i + 2]));
  return {
    ink: close([line(BLACK[0]), line(top), arc(R, 0, low), ...rest]),
    point: close([...ORANGE.map(line), arc(r, 1, ORANGE[0])]),
    circles: { x: centre[0] - x0, y: centre[1] - y0, r, R },
  };
}

/** 딱: 톡을 각지게. 주황의 왼쪽이 뾰족하게 나오고 검정은 같은 틈을 두고 파인다 */
function snap(depth, how) {
  const tip = at(X - depth, C / 2);
  const beside = (p, q) => { const d = unit(sub(q, p)), n = d[1] > 0 ? [-d[1], d[0]] : [d[1], -d[0]]; return [add(p, n, gap), add(q, n, gap)]; };
  const upper = beside(ORANGE[0], tip), lower = beside(tip, ORANGE[3]);
  const black = [BLACK[0], cross2(BLACK[0], BLACK[1], ...upper), cross2(...upper, ...lower), cross2(BLACK[1], BLACK[2], ...lower), ...BLACK.slice(2)];
  return { ink: polygon(black, { [INNER + 2]: how[INNER] }), point: polygon([...ORANGE, tip]) };
}

const CUT = { cut: 112 }, SOFT = { round: 120 }, WIDE = { round: 320 }, BALL = { round: 129.1 }; // BALL은 칸에 꼭 맞는 원
export const SIX = {
  "1-tap": tap(48, { [INNER]: SOFT }),
  "2-snap": snap(60, { [INNER]: CUT }),
  "3-cut": { ink: polygon(BLACK, { [INNER]: CUT }), point: polygon(ORANGE, { [LOW]: CUT }) },
  "4-blade": { ink: polygon(BLACK, { [INNER]: CUT, [FOOT]: CUT }), point: polygon(ORANGE, { [LOW]: CUT }) },
  "5-sail": { ink: polygon(BLACK, { [INNER]: SOFT, [FOOT]: WIDE }), point: polygon(ORANGE, { [LOW]: WIDE }) },
  "6-ball": { ink: polygon(BLACK, { [INNER]: SOFT }), point: polygon(ORANGE, { 0: BALL, 2: BALL, 3: BALL }) },
};
export const PLAIN = { ink: polygon(BLACK), point: polygon(ORANGE) };
export const TAP_ONLY = tap(48, {}); // 만드는 순서를 보여 줄 때 쓴다

if (process.argv[1] === import.meta.filename) {
  for (const [name, m] of Object.entries(SIX)) {
    const svg = (ink) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE.w.toFixed(1)} ${SIZE.h.toFixed(1)}"><path fill="${ink}" d="${m.ink}"/><path fill="#F08A4B" d="${m.point}"/></svg>\n`;
    fs.writeFileSync(path.join(import.meta.dirname, `five-${name}.svg`), svg("#191F28"));
  }
}
