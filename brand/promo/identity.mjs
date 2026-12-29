// 브랜드 보드, 대표 그림, 슬로건 포스터, 사용 규칙, 사이트에 올리는 그림을 그린다
// node --no-warnings brand/promo/identity.mjs [이름…] [--small]
import fs from "node:fs";
import path from "node:path";
import { C, chromium, digits, FONT, img, logo, loop, pen } from "./kit.mjs";
import { fit, flag, rim, symbol, word } from "./face.mjs";

const OUT = path.join(import.meta.dirname, "../identity");
const WEB = path.join(import.meta.dirname, "../../web/public/brand");
const L = { ...C, paper: "#ECEFF2", mid: "#8B95A1" };
const W = "#fff";
const pics = {};
const photo = (f) => (pics[f] ??= f.endsWith("webp") ? img(f).replace("image/jpeg", "image/webp") : img(f));
const image = (f, x, y, w, h, keep = "xMidYMid slice") => `<image href="${photo(f)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${keep}"/>`;
const rect = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const text = (t, x, y, size, fill, { weight = 700, anchor = "start", gap = -0.02 } = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${gap * size}">${t}</text>`;
/** 천장에서 내려온 배너 천 */
const cloth = (x, w, len, tail, fill, top = 0) => `<path fill="${fill}" d="M${x} ${top}H${x + w}V${len}L${x + w / 2} ${len - tail}L${x} ${len}Z"/>`;
/** 배너 안에 세로로 눕힌 말. end가 글자가 끝나는 높이 */
const down = (t, x, w, end, h, fill) => { const s = word(t, 0, 0, h, fill); return `<g transform="translate(${x + (w + h) / 2} ${end - s.w}) rotate(90)">${s.svg}</g>`; };
/** 여러 줄로 쌓은 말 */
const stack = (lines, x, y, cap, lead, fill) => lines.map((t, i) => word(t, x, y + i * (cap + lead), cap, fill).svg).join("");
/** 첫 슬로건을 왼쪽 위와 왼쪽 아래에 나눠 둔다. m은 여백 */
const split = (h, m, cap, lead) => stack(["ONE", "GAME."], m, m, cap, lead, C.ink) + stack(["YOUR", "LEGACY."], m, h - m - 2 * cap - lead, cap, lead, C.ink);
/** ONE GAME. YOUR LEGACY. 주황 바탕에 흑백 선수. 사람 키 ph */
const legacy = (w, h, { ph, px, py }, type = "") => rect(0, 0, w, h, C.orange) + image("hero.webp", px, py, ph * 0.8, ph) + type;
/** PLAY. RECORD. EVOLVE. 갈수록 길어지는 배너 세 장, 마지막 배너는 림에 걸려 우리 상징이 된다 */
function evolve(w, h, { m, gap, len, tail, cap, end, ring }) {
  const b = (w - 2 * m - 2 * gap) / 3;
  const x = [0, 1, 2].map((i) => m + i * (b + gap));
  const tone = [[L.rest, C.ink], [L.sub, W], [C.ink, W]];
  const [back, front] = rim(x[2] + b / 2, ring.y, b * ring.a, C.orange);
  const one = (i) => cloth(x[i], b, len[i], tail, tone[i][0]) + down(["PLAY.", "RECORD.", "EVOLVE."][i], x[i], b, len[i] - tail - end, cap, tone[i][1]);
  return rect(0, 0, w, h, L.paper) + one(0) + one(1) + back + one(2) + front;
}
/** GOT NEXT? TAP IN. 흑백 사진에서 림만 주황. 마지막 IN은 로고처럼 주황 */
const TAP = [["TAP ", W], ["IN", C.orange]];
const next = (w, h, view, type) =>
  `<defs><linearGradient id="nx" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#0D1116" stop-opacity="0"/><stop offset=".9" stop-color="#0D1116"/></linearGradient></defs>${rect(0, 0, w, h, "#0D1116")}${image("layup.jpg", ...view)}${rect(0, 0, w, h, "url(#nx)")}${type}`;

const tile = (x, y, w, h, g) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
const U = 300;
const at = (cx, cy, cw, ch, f) => tile(cx * U, cy * U, cw * U, ch * U, f(cw * U, ch * U));

/** 사용법. 상징, 로고, 사진, 색, 글자, 슬로건을 어떻게 쓰는지 폰에서 읽히게 세로로 */
function guide(w) {
  const M = 130;
  const T = w / 3;
  const dim = "#AEB6BF";
  let y = 0;
  const part = (h, g) => { const t = tile(0, y, w, h, g(h)); y += h; return t; };
  const head = (t, s, c = C.ink, sc = L.sub) => text(t, M, 190, 88, c, { weight: 800 }) + text(s, M, 272, 50, sc, { weight: 500 });
  const mid = (t, x, y, size, c, weight = 500) => text(t, x, y, size, c, { weight, anchor: "middle" });
  const sign = (t, x, y) => mid(t, x, y, 130, dim);
  return [
    part(1060, (h) => {
      const cy = 620;
      return rect(0, 0, w, h, C.ink) + head("림에 배너가 걸리면 탭인이에요", "합치면 T, 탭인의 첫 글자예요", W, dim) +
        rim(400, cy, 230, C.orange)[0] + sign("+", 775, cy + 40) +
        `<g transform="translate(1075 ${cy - 47}) scale(2.38)"><path fill="#fff" d="${flag(-55.7, -55.7)}"/></g>` + sign("=", 1375, cy + 40) + symbol(1710, cy, 470, C.orange, W) +
        mid("골대의 림", 400, 950, 50, dim) + mid("기록이 걸리는 배너", 1075, 950, 50, dim) + mid("탭인", 1710, 950, 50, W, 700);
    }),
    part(560, (h) => [[C.ink, W, C.orange], [C.orange, C.ink, W], [W, C.ink, C.orange]].map(([bg, a, b], i) => rect(i * T, 0, T + 1, h, bg) + logo(i * T + (T - 420) / 2, h / 2 - 82, 420, a, b)).join("") + rect(0, 0, w, 3, "#2A313B")),
    part(420, (h) => rect(0, 0, w, h, W) + head("로고는 이 세 바탕에만 올려요", "좁은 자리에는 상징만 써요") + `<circle cx="${w - 270}" cy="200" r="140" fill="${C.ink}"/>` + symbol(w - 270, 203, 176, C.orange, W)),
    part(1330, (h) => {
      const top = 400, ph = h - top;
      const cap = (t, i, c) => text(t, i * T + 50, top + 100, 56, c, { weight: 800 });
      const six = [1, 2, 3, 4, 5, 6].map((n) => digits(n, T * 0.32 + ((n - 1) % 2) * T * 0.36, 220 + Math.floor((n - 1) / 2) * 235, 160, n === 4 ? C.ink : "#C9D0D7")).join("");
      return rect(0, 0, w, h, L.paper) + head("사진은 흑백, 주황은 중요한 곳에만", "배경이나 림, 뽑은 번호처럼 눈이 먼저 갈 곳이에요") +
        tile(0, top, T, ph, legacy(T, ph, { ph: 1010, px: -56, py: 105 })) + cap("배경에", 0, C.ink) +
        tile(T, top, T, ph, next(T, ph, [-210, 0, 1010, 1518], "")) + cap("림에", 1, W) +
        tile(2 * T, top, T, ph, rect(0, 0, T, ph, W) + six + pen(loop(T * 0.68, 455, 122, 116, -112, 384, { tilt: -8, seed: 2 }), C.orange, 17)) + cap("번호에", 2, C.ink);
    }),
    part(720, (h) => {
      const col = [["잉크", "#191F28", "25, 31, 40", C.ink, W, 620], ["주황", "#F08A4B", "240, 138, 75", C.orange, C.ink, 620], ["밝은 회색", "#ECEFF2", "236, 239, 242", L.paper, C.ink, 490], ["흰색", "#FFFFFF", "255, 255, 255", W, C.ink, 430]];
      let x = 0;
      return col.map(([n, hex, rgb, bg, c, cw]) => { const g = rect(x, 0, cw + 1, h, bg) + text(n, x + 50, 110, 60, c, { weight: 800 }) + text(hex, x + 50, h - 122, 50, c, { weight: 700, gap: 0 }) + text(rgb, x + 50, h - 54, 46, c, { weight: 500, gap: 0 }); x += cw; return g; }).join("");
    }),
    part(880, (h) => rect(0, 0, w, h, W) + ["ABCDEFGHIJKLM", "NOPQRSTUVWXYZ", "0123456789?!"].map((t, i) => word(t, M, 120 + i * 172, 116, C.ink, { track: 50 }).svg).join("") + text("영어 제목은 탭인 글자", M, 716, 66, C.ink, { weight: 800 }) + text("한글과 설명 글은 페이퍼로지", M, 792, 50, L.sub, { weight: 500 })),
    part(1290, (h) => {
      const cap = fit("ONE GAME. YOUR LEGACY.", w - 2 * M);
      const row = (t, y, ko, when) => word(t, M, y, cap, W).svg + text(ko, M, y + 192, 56, W, { weight: 700 }) + text(when, M, y + 264, 50, dim, { weight: 500 });
      return rect(0, 0, w, h, C.ink) + row("ONE GAME. YOUR LEGACY.", 130, "한 경기 한 경기가 내 기록이 돼요", "탭인을 한 줄로 말할 때") + row("PLAY. RECORD. EVOLVE.", 520, "뛰고, 기록하고, 올라가요", "무엇을 하는 곳인지 보여 줄 때") +
        row([["GOT NEXT? ", W], ...TAP], 910, "다음 판 뛸 사람? 탭인", "픽업에 사람을 부를 때");
    }),
  ].join("");
}

// 보드의 칸들. 가로판과 폰용 세로판이 같이 쓴다
const T = {
  legacy: (w, h) => legacy(w, h, { ph: 1500, px: 640, py: 160 }, split(h, 90, 136, 34)),
  symbol: (w, h) => rect(0, 0, w, h, C.ink) + symbol(w / 2, h / 2, 500, C.orange, W),
  logo: (w, h) => rect(0, 0, w, h, W) + logo((w - 520) / 2, (h - 203) / 2, 520, C.ink),
  next: (w, h) => next(w, h, [-22, -30, 944, 1419], stack(["GOT NEXT?", TAP], 70, h - 280, fit("GOT NEXT?", 760), 24, W)),
  evolve: (w, h) => evolve(w, h, { m: 62, gap: 38, len: [540, 800, 1100], tail: 60, cap: 96, end: 46, ring: { y: 262, a: 0.72 } }),
  gym: () => image("gym.jpg", -412, -96, 2438, 1625),
};

const PAGES = {
  "key-visual": [3840, 2160, (w, h) => legacy(w, h, { ph: 2500, px: 1890, py: 60 }, split(h, 190, 304, 72) + logo(w - 490, 190, 300, C.ink, W))],
  "poster-1": [2160, 2700, (w, h) => legacy(w, h, { ph: 2700, px: 0, py: 520 }, word("ONE GAME.", 130, 130, fit("ONE GAME.", 1900), C.ink).svg + word("YOUR LEGACY.", 130, 420, fit("YOUR LEGACY.", 1900), C.ink).svg)],
  "poster-2": [2160, 2700, (w, h) => evolve(w, h, { m: 150, gap: 90, len: [1230, 1790, 2470], tail: 140, cap: 225, end: 100, ring: { y: 560, a: 0.72 } }) + logo(150, 2392, 330, C.ink)],
  "poster-3": [2160, 2700, (w, h) => next(w, h, [0, -130, 2160, 3246], stack(["GOT", "NEXT?", TAP], 130, 130, 152, 36, W) + logo(150, 2392, 330, W))],
  profile: [1080, 1080, (w, h) => rect(0, 0, w, h, C.ink) + symbol(w / 2, h / 2 + 8, 590, C.orange, W)],
  guide: [2160, 6260, guide],
  board: [3600, 2700, () => [
    at(0, 0, 6, 5, T.legacy),
    at(6, 0, 3, 3, T.symbol),
    at(6, 3, 3, 2, T.logo),
    at(9, 0, 3, 5, T.next),
    at(0, 5, 3, 4, T.evolve),
    at(3, 5, 6, 2.5, T.gym),
    at(3, 7.5, 3, 1.5, type),
    at(6, 7.5, 3, 1.5, palette),
    at(9, 5, 3, 4, phone),
  ].join("")],
  // 폰에서 읽히게 세로로 다시 짠 보드
  "board-phone": [1800, 5400, () => [
    at(0, 0, 3, 3, T.symbol), at(0, 3, 3, 2, T.logo), at(3, 0, 3, 5, T.next),
    at(0, 5, 6, 5, T.legacy),
    at(0, 10, 3, 4, T.evolve), at(3, 10, 3, 4, phone),
    at(0, 14, 6, 2.5, T.gym),
    at(0, 16.5, 3, 1.5, type), at(3, 16.5, 3, 1.5, palette),
  ].join("")],
  // 링크를 보내면 뜨는 미리보기 그림
  share: [1200, 630, (w, h) => legacy(w, h, { ph: 730, px: 616, py: 16 }, split(h, 56, 88, 21) + logo(w - 56 - 100, 56, 100, C.ink, W))],
};

function type(w, h) {
  const rows = ["ABCDEFGHIJKLM", "NOPQRSTUVWXYZ", "0123456789?!"];
  return rect(0, 0, w, h, W) + rows.map((t, i) => word(t, 60, 64 + i * 90, 54, C.ink, { track: 28 }).svg).join("") + text("한 자리로 시작해, 한 시즌이 돼요", 60, 394, 42, C.ink, { weight: 800 });
}
function palette(w, h) {
  const col = [[C.ink, W, "#191F28"], [C.orange, C.ink, "#F08A4B"], [L.paper, C.ink, "#ECEFF2"], [W, C.ink, "#FFFFFF"]];
  const ws = [360, 260, 150, 130];
  let x = 0;
  return col.map(([c, t, n], i) => { const g = rect(x, 0, ws[i] + 1, h, c) + `<g transform="translate(${x + 34} ${h - 40}) rotate(-90)">${text(n, 0, 26, 38, t, { weight: 700, gap: 0 })}</g>`; x += ws[i]; return g; }).join("");
}
function phone(w, h) {
  const [pw, x, y] = [560, 170, 120];
  const ph = pw * 2.05;
  return rect(0, 0, w, h, C.orange) + text("화면 속 이름과 숫자는 예시예요", w / 2, 72, 30, C.ink, { weight: 500, anchor: "middle" }) + rect(x, y, pw, ph, C.ink, 'rx="84"') + `<clipPath id="ph"><rect x="${x + 16}" y="${y + 16}" width="${pw - 32}" height="${ph - 32}" rx="70"/></clipPath><g clip-path="url(#ph)">${rect(x, y, pw, ph, W)}${image("my.png", x + 16, y + 16, pw - 32, (pw - 32) * 2.182, "xMidYMin meet")}</g>`;
}

const PHOTO = ["board", "board-phone", "key-visual", "poster-1", "poster-3", "share"];
const SITE = { board: "board.jpg", "board-phone": "board-phone.jpg", share: "share.jpg" }; // 사이트에도 두는 그림
const small = process.argv.includes("--small");
const names = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dir = small ? process.env.PREVIEW : OUT;
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
await Promise.all(
  Object.entries(PAGES).filter(([n]) => !names.length || names.includes(n)).map(async ([name, [w, h, draw]]) => {
    const k = small ? 0.5 : 1;
    const p = await browser.newPage({ viewport: { width: w * k, height: h * k } });
    await p.setContent(`<style>${FONT}*{margin:0}body{width:${w * k}px;height:${h * k}px;overflow:hidden}svg{display:block;font-family:P;-webkit-font-smoothing:antialiased}</style><svg width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${draw(w, h)}</svg>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    await p.screenshot(small || !PHOTO.includes(name) ? { path: path.join(dir, `${name}.png`) } : { path: path.join(dir, `${name}.jpg`), type: "jpeg", quality: 95 });
    if (!small && SITE[name]) fs.copyFileSync(path.join(dir, `${name}.jpg`), path.join(WEB, SITE[name]));
    await p.close();
  }),
);
await browser.close();

// 상징 파일. 밝은 바탕, 어두운 바탕, 주황 바탕
if (!small && !names.length)
  for (const [f, ring, cloth] of [["symbol", C.orange, C.ink], ["symbol-dark", C.orange, W], ["symbol-orange", W, C.ink]])
    fs.writeFileSync(path.join(OUT, `../${f}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-97 -100 194 196">${symbol(0, 0, 191, ring, cloth)}</svg>\n`);
