// 홍보 그림에 쓰는 부품: 색, 글꼴, 로고, 숫자, 손으로 그은 선. 숫자와 원은 앱(web/src/lib)과 같은 코드를 쓴다.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { curve, lineUp, madeUp, place, stroke } from "../../web/src/lib/draw.ts";
import { LOGO_WORD } from "../../web/src/lib/logo.ts";

export const { chromium } = createRequire(import.meta.url)("playwright");
export const C = { ink: "#191F28", orange: "#F08A4B", deep: "#B4531D", t2: "#4E5968", sub: "#6B7684", line: "#E5E8EB", rest: "#D5DADF" };

const HERE = import.meta.dirname;
const read = (f) => fs.readFileSync(path.join(HERE, f));
export const img = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,${read(`src/${f}`).toString("base64")}`;
export const FONT = [["5Medium", 500], ["7Bold", 700], ["8ExtraBold", 800]]
  .map(([n, w]) => `@font-face{font-family:P;font-weight:${w};src:url(data:font/woff2;base64,${read(`../../web/src/app/fonts/Paperlogy-${n}.woff2`).toString("base64")})}`)
  .join("");

/** 앱의 레벨 배너 한 장. 0 루키 2부 … 5 스타터 1부 … 9 엘리트. up을 주면 그만큼 위로 천이 더 길다 (w가 82일 때의 길이) */
export function banner(i, x, y, w, up = 0) {
  const far = 170 + up;
  const net = Array.from({ length: Math.ceil(480 / 13.7) + 2 * Math.ceil(up / 27.4) }, (_, n) => -191.8 + (n - Math.ceil(up / 27.4)) * 13.7);
  return read(`src/banner-${i}.svg`)
    .toString()
    .replaceAll(/id="([^"]+)"/g, `id="b${i}"`)
    .replaceAll(/url\(#([^)]+)\)/g, `url(#b${i})`)
    .replaceAll("M0 0H82V157", `M0 ${-up}H82V157`)
    .replace(/M-191\.8 -7l85 170[^"]*/, net.map((v) => `M${v - up / 2} ${-7 - up}l${far / 2} ${far}M${v + up / 2} ${-7 - up}l${-far / 2} ${far}`).join(""))
    .replace('viewBox="0 0 82 157"', `viewBox="0 ${-up} 82 ${157 + up}"`)
    .replace("<svg", `<svg x="${x}" y="${y}" width="${w}" height="${(w * (157 + up)) / 82}"`);
}
export const thumb = (x, y, w) =>
  `<clipPath id="thumb"><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${w * 0.23}"/></clipPath><g clip-path="url(#thumb)">${read("src/thumb.svg").toString().replace("<svg", `<svg x="${x}" y="${y}" width="${w}" height="${w}"`)}</g>`;

export const logo = (x, y, w, tap, dot = C.orange) => `<g transform="translate(${x} ${y}) scale(${w / LOGO_WORD.w})"><path d="${LOGO_WORD.ink}" fill="${tap}"/><path d="${LOGO_WORD.orange}" fill="${dot}"/></g>`;
/** 우리 숫자. align이 0이면 x가 왼쪽 끝, 0.5면 가운데. y는 세로 가운데 */
export function digits(text, x, y, h, color, align = 0.5) {
  const { from, width, parts } = lineUp(String(text));
  const s = h / 152;
  const one = ({ at, d }) => (d ? `<path d="${d}" transform="translate(${at})" stroke="${color}"/>` : `<circle cx="${at + 16}" cy="133" r="19" fill="${color}"/>`);
  return `<g transform="translate(${x - width * s * align - from * s} ${y - h / 2}) scale(${s})" fill="none" stroke-width="34">${parts.map(one).join("")}</g>`;
}

const mix = (a, b, t) => a + (b - a) * t;
export const bezier = (a, b, c, d, n = 120) =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const u = 1 - t;
    return [0, 1].map((j) => u ** 3 * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t ** 3 * d[j]);
  });
/** 손으로 그린 원의 점들. from도에서 시계 방향으로 sweep도만큼 */
export const loop = (cx, cy, rx, ry, from, sweep, { tilt = -8, grow = 0.05, seed = 1, n = 360 } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const a = ((from + sweep * t) * Math.PI) / 180;
    const q = 1 + grow * (t - 0.5) * 2 + 0.018 * Math.sin(2 * a + seed) + 0.012 * Math.sin(3 * a + seed * 2.1);
    const [x, y, k] = [rx * q * Math.cos(a), ry * q * Math.sin(a), (tilt * Math.PI) / 180];
    return [cx + x * Math.cos(k) - y * Math.sin(k), cy + x * Math.sin(k) + y * Math.cos(k)];
  });
/** 점들을 같은 간격으로 다시 찍는다 */
function even(P, gap) {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const n = Math.max(8, Math.round(L.at(-1) / gap));
  let j = 1;
  return Array.from({ length: n }, (_, k) => {
    const s = (L.at(-1) * k) / (n - 1);
    while (j < P.length - 1 && L[j] < s) j++;
    const f = (s - L[j - 1]) / (L[j] - L[j - 1] || 1);
    return [mix(P[j - 1][0], P[j][0], f), mix(P[j - 1][1], P[j][1], f)];
  });
}
/** 펜으로 그은 선. 굵기 w는 숫자거나, 선을 따라 0에서 1로 가는 t의 함수. head와 tail을 끄면 그 끝은 화면 밖으로 이어진다 */
export function pen(points, color, w, { head = true, tail = true } = {}) {
  const P = even(points, 16);
  const n = P.length;
  const [L, B] = [[], []];
  P.forEach(([x, y], i) => {
    const [a, b, t] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)], i / (n - 1)];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const h = ((typeof w === "function" ? w(t) : w) * (head ? 0.75 + 0.25 * Math.min(1, t / 0.08) : 1) * (tail ? 1 - 0.55 * Math.max(0, (t - 0.86) / 0.14) ** 1.5 : 1) * (1 + 0.07 * Math.sin(t * 13))) / 2;
    L.push([x - (dy / l) * h, y + (dx / l) * h]);
    B.unshift([x + (dy / l) * h, y - (dx / l) * h]);
  });
  const cap = (p, q) => (Math.hypot(p[0] - q[0], p[1] - q[1]) / 2 || 0.1).toFixed(1);
  const [e, s] = [cap(L[n - 1], B[0]), cap(L[0], B[n - 1])];
  const f = (p) => p.map((v) => v.toFixed(1)).join(" ");
  return `<path fill="${color}" d="M${curve(L)}A${e} ${e} 0 0 0 ${f(B[0])}L${curve(B)}A${s} ${s} 0 0 0 ${f(L[0])}Z"/>`;
}

/** 천장에 걸린 평점 배너. 앱의 my.module.css와 같은 모양이고, up만큼 위로 더 길다 */
export function rating(value, x, s, up, { last = false, ring = 0 } = {}) {
  const [w, L] = [42 * s, up + Math.max(48, 48 + (value - 5) * 24) * s];
  const [cloth, ink] = last ? [C.orange, C.ink] : [C.ink, "#fff"];
  const y = L - (ring ? 40.5 : 32.5) * s;
  const v = (d) => (L - d * s).toFixed(1);
  return `<g transform="translate(${x})"><path fill="${cloth}" d="M0 -20H${w}V${L}L${w / 2} ${v(10)}L0 ${L}Z"/><path fill="#fff" d="M0 ${v(9.6)}L${w / 2} ${v(19.6)}L${w} ${v(9.6)}V${v(7)}L${w / 2} ${v(17)}L0 ${v(7)}Z"/>
    ${digits(value.toFixed(1), w / 2, y, 13 * s, ink)}${ring ? `<path fill="${last ? "#fff" : C.orange}" d="${stroke(place(madeUp(ring), w / 2, y, 17.4 * s), 2.6 * s)}"/>` : ""}</g>`;
}

/** 여러 장을 한꺼번에 그려서 저장한다. page: { file, bg, html, svg, photo }. 사진이 큰 장(photo)은 jpg로 저장한다 */
export async function shoot(pages, { w, h, width, dir, css = "" }) {
  const k = w / width;
  const H = h / k;
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const one = async ({ file, bg, html = "", svg = "", photo = false }) => {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<style>${FONT}*{margin:0;box-sizing:border-box}html,body{width:${w}px;height:${h}px;overflow:hidden}
      .pg{position:absolute;inset:0 auto auto 0;width:${width}px;height:${H}px;transform:scale(${k});transform-origin:0 0;overflow:hidden;font-family:P;font-weight:500;color:${C.ink};word-break:keep-all;-webkit-font-smoothing:antialiased}
      .pg>svg{position:absolute;inset:0 auto auto 0;overflow:visible}.a{position:absolute;white-space:nowrap}${css}</style>
      <div class="pg" style="background:${bg}">${html}<svg width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${svg}</svg></div>`);
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    const over = await p.evaluate(() => [...document.querySelectorAll(".a,h1,p")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent));
    if (over.length) console.log(file, "글자가 넘쳐요:", over);
    await p.screenshot({ path: path.join(dir, `${file}.${photo ? "jpg" : "png"}`), ...(photo && { type: "jpeg", quality: 93 }) });
    await p.close();
  };
  await Promise.all(pages.map(one));
  await browser.close();
}
