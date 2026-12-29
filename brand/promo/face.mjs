// 탭인 글자로 쓴 말, 림, 상징(림에 걸린 배너)
import fs from "node:fs";
import path from "node:path";

const { glyph, kern } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "src/letters.json"), "utf8"));

/** 우리 글자로 한 줄. (x, y)는 왼쪽 위, h는 글자 키. 색을 섞으려면 말 자리에 [[말, 색], …] */
export function word(say, x, y, h, color, { track = 0 } = {}) {
  const all = Array.isArray(say) ? say.flatMap(([t, c]) => [...t].map((ch) => [ch, c])) : [...say].map((ch) => [ch, color]);
  let at = 0;
  const d = all.map(([ch, c], i) => {
    const [left, w, right, shape] = glyph[ch];
    if (i) at += left + track + (kern[all[i - 1][0] + ch] ?? 0);
    const g = `<path fill="${c}" transform="translate(${at.toFixed(1)})" d="${shape}"/>`;
    at += w + right;
    return g;
  });
  const w = ((at - glyph[all.at(-1)[0]][2]) * h) / 1000;
  return { w, svg: `<g transform="translate(${x} ${y}) scale(${h / 1000})">${d.join("")}</g>` };
}
/** 폭에 꼭 맞는 글자 키 */
export const fit = (say, w) => w / word(say, 0, 0, 1).w;

const ell = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
let uid = 0;
/** 림. 앞이 두껍고 뒤가 얇다. 배너를 감을 수 있게 [뒤에 깔 전체, 앞에 얹을 반쪽]을 준다. a는 가로 반지름 */
export function rim(x, y, a, color, tilt = -12) {
  const up = a * 0.1327;
  const d = ell(x, y, a, a * 0.51) + ell(x, y - up, a * 0.806, a * 0.2755);
  const id = `rim${uid++}`;
  const ring = (clip = "") => `<g transform="rotate(${tilt} ${x} ${y})"><path ${clip} fill="${color}" fill-rule="evenodd" d="${d}"/></g>`;
  return [ring(), `<clipPath id="${id}"><rect x="${x - 2 * a}" y="${y - up}" width="${4 * a}" height="${3 * a}"/></clipPath>${ring(`clip-path="url(#${id})"`)}`];
}
/** 상징의 배너. 끝에 줄 하나. l과 r은 왼쪽 위와 오른쪽 위의 높이 */
export const flag = (l, r) => `M-42 ${l}L42 ${r}V76.7L0 46.7L-42 76.7ZM-42 84.5L0 54.5L42 84.5V95.5L0 65.5L-42 95.5Z`;
/** 상징. 림에 배너가 걸려 T가 된다. (x, y)는 가운데, h는 키 */
export function symbol(x, y, h, ring, cloth) {
  const cy = -46.5;
  return `<g transform="translate(${x} ${y}) scale(${h / 191})"><path fill="${cloth}" d="${flag(-10, -27.8)}"/><path transform="rotate(-12 0 ${cy})" fill="${ring}" fill-rule="evenodd" d="${ell(0, cy, 98, 50)}${ell(0, cy - 13, 79, 27)}"/></g>`;
}
