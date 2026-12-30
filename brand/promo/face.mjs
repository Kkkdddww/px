// 탭인 글자로 쓴 말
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
