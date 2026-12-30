// 1번 시안(1, 2)과 그 변주 여섯 개(3, 4)를 설명하는 그림 네 장. 모양은 make.mjs와 vary.mjs 것을 그대로 쓴다: node --no-warnings sheets.mjs
import fs from "node:fs";
import path from "node:path";
import { LOGO_WORD } from "../../../web/src/lib/logo.ts";
import { C, FONT, chromium } from "../../promo/kit.mjs";
import { CELL, GAP, TILT, five } from "./make.mjs";
import { PLAIN, SIX, SIZE, TAP_ONLY } from "./vary.mjs";

const HERE = import.meta.dirname, PAPER = "#ECEFF2", GRID = "#C3CAD2";
const rad = (TILT * Math.PI) / 180, k = Math.tan(rad);

const mark = (size, ink = C.ink, point = C.orange) =>
  `<svg width="${size}" height="${size}" viewBox="${(five.w - five.h) / 2} 0 ${five.h} ${five.h}" style="display:block"><path d="${five.ink}" fill="${ink}"/><path d="${five.point}" fill="${point}"/></svg>`;

// 큰 그림: 칸의 경계를 길게 늘인 줄, 각도, 틈
const line = (a, b) => `M${five.at(...a).join(" ")}L${five.at(...b).join(" ")}`;
const OUT = 150, right = 3 * CELL + GAP, bottom = 3 * CELL;
const grid = [0, CELL, 2 * CELL, 2 * CELL + GAP, right].map((x) => line([x, -OUT], [x, bottom + OUT])).join("")
  + [0, CELL, 2 * CELL, bottom].map((y) => line([-OUT, y], [right + OUT, y])).join("");
const inner = line([CELL, 0], [CELL, CELL]) + line([CELL, CELL], [2 * CELL, CELL]) + line([CELL, 2 * CELL], [2 * CELL, 2 * CELL]);
const [qx, qy] = five.at(right, bottom + OUT), [gx, gy] = five.at(2 * CELL + GAP / 2, bottom + OUT);
const gap = ((GAP * (1 - k * k) * Math.cos(rad)) / five.h * 100).toFixed(1); // 긴 변에 견준 틈
const note = `<g fill="none" stroke="${C.deep}" stroke-width="4.2"><path d="M${qx} ${qy}v-410" stroke-dasharray="13 11"/><path d="M${qx} ${qy - 300}A300 300 0 0 1 ${qx + 300 * Math.sin(rad)} ${qy - 300 * Math.cos(rad)}"/></g>
  <g font-family="P" font-weight="800" font-size="50" fill="${C.deep}"><text x="${qx + 95}" y="${qy - 280}">${TILT}°</text><text x="${gx}" y="${gy + 70}" text-anchor="middle" style="word-spacing:14px">틈 ${gap}%</text></g>`;
const big = `<svg width="1080" height="800" viewBox="0 0 1080 800" style="display:block"><g transform="translate(${540 - five.w * 0.285} ${392 - five.h * 0.285}) scale(.57)">
  <path d="${grid}" stroke="${GRID}" stroke-width="3.4" fill="none"/><path d="${five.ink}" fill="${C.ink}"/><path d="${five.point}" fill="${C.orange}"/>
  <path d="${inner}" stroke="#fff" stroke-opacity=".28" stroke-width="3.4" fill="none"/>${note}</g></svg>`;

// 만드는 법: 칸 다섯 개, 기울이기, 합치기
const CELLS = [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], colour = (i) => (i === 2 ? C.orange : C.ink);
const upright = `<svg width="250" height="230">${CELLS.map(([x, y], i) => `<rect x="${20 + x * 70}" y="${8 + y * 70}" width="62" height="62" fill="${colour(i)}"/>`).join("")}<text x="191" y="50" text-anchor="middle" font-family="P" font-weight="800" font-size="30" fill="${C.ink}">나</text></svg>`;
const leaned = `<svg width="250" height="230"><g transform="translate(-6 0)">${CELLS.map(([x, y], i) => {
  const [a, b] = [x * 70, y * 70], put = ([p, q]) => `${p + (210 - q) * k + 2} ${(q + (210 - p) * k) * 0.86 + 2}`;
  return `<path d="M${[[a, b], [a + 62, b], [a + 62, b + 62], [a, b + 62]].map(put).join("L")}Z" fill="${colour(i)}"/>`;
}).join("")}</g></svg>`;
const NUMBERS = [["2", "조각", "셋까지"], ["22%", "굵기", "9% 넘게"], [`${gap}%`, "틈", "4.3% 안팎"], [`${TILT}°`, "기울기", "오른쪽"], ["94점", "작게 써도", "브랜드는 87"]];

const FIVE = `<style>.top{background:${PAPER};padding:72px 60px 0}.tag{font-size:28px;font-weight:800;color:${C.deep};margin-bottom:12px}.w{padding:64px 60px 72px}.s{display:grid;grid-template-columns:repeat(3,1fr);margin-top:36px;text-align:center}.s svg{margin:0 auto}.s p{font-size:26px;font-weight:700;margin-top:22px;line-height:1.45}.n{display:flex;justify-content:space-between;margin-top:34px}.n b{display:block;font-size:50px;font-weight:800}.n span{display:block;font-size:25px;font-weight:700;margin-top:4px}.n i{display:block;font-style:normal;font-size:23px;font-weight:500;color:${C.sub};margin-top:6px}</style>
<div class="top"><div class="tag">추천 1번</div><h1>다섯 칸,<br>그중 한 칸이 나</h1><div class="sub">농구는 코트에 다섯 명이 서요. 네 칸은 모인 사람,<br>주황 한 칸은 지금 들어오는 나예요.</div></div><div style="background:${PAPER}">${big}</div>
<div class="w"><h2>만드는 법</h2><div class="s"><div>${upright}<p>똑같은 칸 다섯으로<br>T를 만들고</p></div><div>${leaned}<p>한 각도(${TILT}°)로<br>앞으로, 위로 기울이고</p></div><div><div style="height:230px;display:grid;place-items:center">${mark(222)}</div><p>모인 넷은 한 덩어리로<br>한 자리만 주황으로</p></div></div>
<h2 style="margin-top:72px">공식으로 재 보면</h2><div class="n">${NUMBERS.map(([a, b, c]) => `<div><b>${a}</b><span>${b}</span><i>${c}</i></div>`).join("")}</div></div>`;

// 쓰임: 유니폼, 아이콘, 글씨 옆, 작은 크기, 열여덟 자리
const word = (w) => `<svg width="${w}" height="${(w * LOGO_WORD.h) / LOGO_WORD.w}" viewBox="0 0 ${LOGO_WORD.w} ${LOGO_WORD.h}" style="display:block"><path d="${LOGO_WORD.ink}" fill="${C.ink}"/><path d="${LOGO_WORD.orange}" fill="${C.orange}"/></svg>`;
const seat = 86, space = 15, across = 6 * seat + 5 * space, down = 3 * seat + 2 * space;
const seats = `<svg width="${across + down * k}" height="${down + across * k}" style="display:block">${[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => {
  const [x, y] = [c * (seat + space), r * (seat + space)], put = ([a, b]) => `${a + (down - b) * k} ${b + (across - a) * k}`;
  return `<path d="M${[[x, y], [x + seat, y], [x + seat, y + seat], [x, y + seat]].map(put).join("L")}Z" fill="${c === 5 && r === 0 ? C.orange : "#fff"}"/>`;
})).join("")}</svg>`;
const photo = (file) => `data:image/webp;base64,${fs.readFileSync(path.join(HERE, file)).toString("base64")}`;
const icon = (bg, ink, point) => `<div class="i" style="background:${bg}">${mark(124, ink, point)}</div>`;

const USED = `<style>.h{position:relative;height:1120px;background:${PAPER};overflow:hidden}.h img{position:absolute;left:36px;top:26px;width:1130px}.h h1{position:absolute;left:60px;top:72px}.w{padding:70px 60px}.a{display:flex;gap:40px;margin-top:40px}.i{width:220px;height:220px;border-radius:50px;display:grid;place-items:center}.l{display:flex;align-items:center;gap:38px;margin-top:48px}.z{display:flex;align-items:center;gap:36px;margin-left:auto}.q{background:${C.ink};color:#fff;padding:78px 0 84px;display:flex;flex-direction:column;align-items:center;text-align:center}.q p{font-size:66px;font-weight:800;line-height:1.2;margin-top:64px}.q small{font-size:26px;font-weight:500;color:#9AA4AF;margin-top:18px}</style>
<div class="h"><img src="${photo("jersey.webp")}"><h1>이렇게<br>쓰여요</h1></div>
<div class="w"><h2>앱 아이콘과 프로필</h2><div class="a">${icon(C.ink, "#fff", C.orange)}${icon(PAPER, C.ink, C.orange)}<div class="i" style="border-radius:50%;background:${C.ink}">${mark(112, "#fff", C.orange)}</div></div>
<h2 style="margin-top:86px">글씨 옆에서, 아주 작게도</h2><div class="l">${mark(128)}${word(326)}<div class="z">${[64, 44, 28, 18].map((size) => mark(size, C.ink, C.ink)).join("")}</div></div></div>
<div class="q">${seats}<p>한 자리 남았어요</p><small>모집 글 예시. 18자리를 로고의 칸으로 보여 줘요</small></div>`;

// 변주 여섯 개를 나란히
const vary = (m, size, ink = C.ink, point = C.orange) =>
  `<svg width="${size}" height="${size}" viewBox="${(SIZE.w - SIZE.h) / 2} 0 ${SIZE.h} ${SIZE.h}" style="display:block"><path d="${m.ink}" fill="${ink}"/><path d="${m.point}" fill="${point}"/></svg>`;
const NAMES = [
  ["톡", "주황이 톡 누르고 들어온<br>자국이에요. 이름 그대로 탭인"], ["딱", "톡을 각지게 만들었어요.<br>주황이 딱 끼워져요"],
  ["깎기", "안쪽 모서리와 주황을<br>같은 각으로 깎았어요"], ["날", "3번에서 발끝까지 깎아<br>더 날카로워요"],
  ["돛", "발끝과 주황이 같은 곡선이라<br>글씨 로고와 잘 어울려요"], ["공", "주황이 꼬리를 달고<br>공처럼 날아 들어와요"],
], MARKS = Object.values(SIX), TAP = SIX["1-tap"];

const SHEET_SIX = `<style>body{padding:72px 60px 76px}.b{display:flex;align-items:center;gap:34px;margin-top:40px;padding:26px 0;border-top:2px solid ${C.line};border-bottom:2px solid ${C.line}}.b p{font-size:27px;font-weight:500;color:${C.t2};line-height:1.5}.b b{color:${C.ink};font-weight:800}.g{display:grid;grid-template-columns:1fr 1fr;column-gap:40px;row-gap:78px;margin-top:70px}.g>div{display:flex;flex-direction:column;align-items:center;text-align:center;position:relative}.g h2{margin-top:36px}.g em{font-style:normal;color:${C.sub};margin-right:12px}.g p{font-size:26px;font-weight:500;color:${C.t2};line-height:1.5;margin-top:10px}.r{position:absolute;left:0;top:-14px;font-size:24px;font-weight:800;color:#fff;background:${C.ink};border-radius:30px;padding:8px 20px 9px}.i{display:flex;justify-content:space-between;margin-top:34px}.i div{text-align:center;font-size:25px;font-weight:700;color:${C.t2}}.i span{display:grid;place-items:center;width:144px;height:144px;border-radius:33px;background:${C.ink};margin-bottom:14px}</style>
<h1>틀은 그대로,<br>검정과 주황만 살짝</h1><div class="b">${vary(PLAIN, 104)}<p><b>지금 모양.</b> 다섯 칸, ${TILT}° 기울기, 틈은 여섯 개 모두<br>이것과 똑같아요. 모서리와 만나는 선만 바꿨어요</p></div>
<div class="g">${NAMES.map(([name, note], i) => `<div>${i ? "" : `<span class="r">추천</span>`}${vary(MARKS[i], 316)}<h2><em>${i + 1}</em>${name}</h2><p>${note}</p></div>`).join("")}</div>
<h2 style="margin-top:96px">앱 아이콘으로 놓으면</h2><div class="i">${MARKS.map((m, i) => `<div><span>${vary(m, 84, "#fff")}</span>${i + 1}</div>`).join("")}</div>`;

// 추천하는 변주, 톡
const { x: cx, y: cy, r, R } = TAP.circles;
const circles = `<svg width="1080" height="700" style="display:block"><g transform="translate(480 350) scale(.6) translate(${-SIZE.w / 2} ${-SIZE.h / 2})"><path d="${TAP.ink}" fill="${C.ink}"/><path d="${TAP.point}" fill="${C.orange}"/>
  <g fill="none" stroke="${C.deep}" stroke-width="3.4" stroke-dasharray="13 11"><circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${R}"/></g><circle cx="${cx}" cy="${cy}" r="9" fill="${C.deep}"/>
  <text x="${cx}" y="${cy + R + 78}" text-anchor="middle" font-family="P" font-weight="800" font-size="46" fill="${C.deep}">중심이 같은 원 두 개</text></g></svg>`;
const STEPS = [[PLAIN, "다섯 칸 T는<br>그대로 두고"], [TAP_ONLY, "만나는 선을<br>원으로 바꾸고"], [TAP, "안쪽 모서리도<br>둥글게"]];

const SHEET_TAP = `<style>.h{position:relative;height:1060px;background:${PAPER};overflow:hidden}.h img{position:absolute;left:36px;top:6px;width:1100px}.h h1{position:absolute;left:60px;top:72px}.w{padding:0 60px 72px}.p{font-size:27px;font-weight:500;color:${C.t2};line-height:1.55;margin-top:14px}.s{display:grid;grid-template-columns:repeat(3,1fr);text-align:center}.s svg{margin:0 auto}.s p{font-size:26px;font-weight:700;margin-top:26px;line-height:1.45}.a{display:flex;align-items:center;gap:36px;margin-top:44px}.i{width:200px;height:200px;border-radius:46px;display:grid;place-items:center;flex:none}.l{display:flex;align-items:center;gap:34px;margin-top:56px}.z{display:flex;align-items:center;gap:34px;margin-left:auto}</style>
<div class="h"><img src="${photo("jersey-tap.webp")}"><h1>톡,<br>이름 그대로</h1></div>
<div style="padding:72px 60px 0"><h2>주황이 톡 누르고 들어온 자국</h2><div class="p">탭인은 공을 톡 건드려 넣는 슛이에요. 주황은 둥글게 나오고,<br>검정은 같은 중심의 원으로 딱 그만큼 들어가요.</div></div>${circles}
<div class="w"><div class="s">${STEPS.map(([m, note]) => `<div>${vary(m, 230)}<p>${note}</p></div>`).join("")}</div>
<h2 style="margin-top:92px">쓰는 모습</h2><div class="a"><div class="i" style="background:${C.ink}">${vary(TAP, 116, "#fff")}</div><div class="i" style="background:${PAPER}">${vary(TAP, 116)}</div><div class="i" style="background:${C.ink};border-radius:50%">${vary(TAP, 104, "#fff")}</div><div class="z">${[64, 44, 28, 18].map((size) => vary(TAP, size, C.ink, C.ink)).join("")}</div></div><div class="l">${vary(TAP, 150)}${word(384)}</div></div>`;

const CSS = `${FONT}*{margin:0;box-sizing:border-box}body{font-family:P;width:1080px;background:#fff;color:${C.ink};letter-spacing:-.02em;word-break:keep-all}h1{font-size:58px;font-weight:800;line-height:1.22}h2{font-size:38px;font-weight:800}.sub{font-size:29px;font-weight:500;color:${C.t2};margin-top:20px;line-height:1.5}`;
const browser = await chromium.launch();
for (const [name, html, more] of [["sheet-1-five.png", FIVE, {}], ["sheet-2-used.jpg", USED, { type: "jpeg", quality: 88 }], ["sheet-3-six.png", SHEET_SIX, {}], ["sheet-4-tap.jpg", SHEET_TAP, { type: "jpeg", quality: 90 }]]) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 2 });
  await page.setContent(`<meta charset="utf8"><style>${CSS}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(HERE, name), fullPage: true, ...more });
}
await browser.close();
