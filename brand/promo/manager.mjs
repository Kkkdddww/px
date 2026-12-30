// 매니저가 픽업 날 들고 가는 종이 한 장. 5대5와 3대3이 따로 있다. A4 세로, 그림과 PDF. node --no-warnings manager.mjs
import fs from "node:fs";
import path from "node:path";
import { VESTS } from "../../web/src/lib/vest.ts";
import { C, chromium, digits, FONT, logo } from "./kit.mjs";
import { HALVES } from "./reel.mjs";

const [W, H, M] = [794, 1123, 52];
/** 경기가 시작하는 때. 준비에 12분, 한 경기에 사이 1분까지 each분 */
const at = (g, each) => `${Math.floor((12 + g * each) / 60)}:${String((12 + g * each) % 60).padStart(2, "0")}`;
/** 3대3의 열두 경기. web/src/lib/manager.ts의 turn과 같은 순서 */
const GAMES3 = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [0, 3], [1, 2], [1, 3], [0, 2], [0, 1], [2, 3]].map(([a, b]) => ({ a, b }));

const steps = [
  ["30분 전", "준비", "조끼를 색깔별로 1번부터 6번까지 놓고, 공과 호루라기를 챙겨요. 기록지 링크는 시작 3시간 전부터 열려요.", ""],
  ["0:00", "출석", "온 사람을 누르고 <b>조끼 나누기</b>. 이름을 부르며 조끼를 주고, 대답은 맨 아래에 표시해요.", "어떻게 알고 오셨어요?"],
  ["0:08", "설명", "세 팀을 한자리에 모아 1분만 말해요.", "두 팀이 뛰고 한 팀은 쉬어요. 10분씩 아홉 번이에요. 뛰는 팀에서도 5분마다 한 명씩 쉬어서, 모두 똑같이 50분을 뛰어요. 파울은 스스로 손을 들어 주세요."],
  ["0:12", "경기", "번호를 누르고 <b>2점</b>이나 <b>3점</b>. 굿플레이는 한 경기에 세 번에서 여섯 번. 시계가 5:00이 되면 교체해요.", "5분이요. 1번 들어오고 2번 쉬어요."],
  ["경기 사이", "동그라미", "모르는 골을 물어보고, 더 잘 뛴 한 명에게 동그라미. 1분 안에 다음 경기를 시작해요.", ""],
  ["1:50", "끝", "오늘의 한 명을 고르고 <b>원픽 뽑기 열기</b>. 뽑는 QR을 보여 주고, 단체 사진은 뒷모습으로 찍어요.", "내일 이 시간까지 원픽을 뽑아 주세요. 다음 픽업은 오신 분께 먼저 알려 드려요."],
];
const cases = [
  ["덜 왔어요", "15명이면 아직 세 팀이에요. 14명이 되면 앱이 두 팀으로 나눠요. 그때도 5분마다 번호 순서대로 쉬어요."],
  ["다섯 명인 팀이에요", "그 팀은 아무도 안 쉬고 10분을 다 뛰어요."],
  ["늦게 왔어요", "경기 사이에 <b>다음은</b>을 누르고 이름을 골라요."],
  ["번호를 못 봤어요", "<b>번호 모름</b>을 누르고 경기 사이에 물어봐요."],
  ["다쳤어요", "시계를 눌러 멈추고 먼저 살펴봐요. 머리를 부딪혔으면 그날은 그만 뛰어요. 크게 다쳤으면 바로 119."],
  ["거칠어졌어요", "한 번은 따로 말하고, 또 그러면 그날은 쉬게 해요."],
  ["늦어졌어요", "아홉 번째 경기를 줄여요. 앞 경기 시간은 줄이지 않아요."],
  ["매니저도 뛰나요", "아니요. 두 시간 내내 보고 적어요."],
];

/** 누가 쉬는지. 한 칸이 5분이고, 빈 곳은 팀이 쉬는 때다 */
function rests(x0, y0, w, h) {
  const [label, gap] = [46, 5];
  const col = (w - label + gap) / 9;
  const x = (k) => x0 + label + Math.floor(k / 2) * col + (k % 2) * ((col - gap) / 2);
  const cells = VESTS.slice(0, 3).map((v, t) =>
    HALVES.map((s, k) => {
      if (s.team === t) return "";
      const [cw, y] = [(col - gap) / 2, y0 + 44 + t * (h + 5)];
      const wide = k % 2 ? "" : `<rect x="${x(k)}" y="${y}" width="${cw * 2}" height="${h}" rx="9" fill="${v.bg}"${t === 2 ? ` stroke="${C.ink}" stroke-width="1.4"` : ""}/><path d="M${x(k) + cw} ${y + 11}V${y + h - 11}" stroke="${v.ink}" stroke-opacity=".3" stroke-width="1.2"/>`;
      return wide + digits(s.off[t], x(k) + cw / 2, y + h / 2, 17, v.ink);
    }).join(""),
  );
  const heads = Array.from({ length: 9 }, (_, g) => digits(g + 1, x(g * 2) + (col - gap) / 2, y0 + 9, 15, C.ink)).join("");
  const text = Array.from({ length: 9 }, (_, g) => `<div class="a c" style="left:${x(g * 2)}px;top:${y0 + 20}px;width:${col - gap}px">${at(g, 11)}</div>`).join("") + VESTS.slice(0, 3).map((v, t) => `<div class="a n" style="left:${x0}px;top:${y0 + 44 + t * (h + 5) + h / 2 - 10}px">${v.name ?? ["주황", "검정", "흰색"][t]}</div>`).join("");
  return { svg: heads + cells.join(""), html: text };
}

/** 3대3에서 누가 뛰는지. 색이 칠해진 칸에 그 팀이 뛴다 */
function plays(x0, y0, w, h) {
  const [label, gap] = [46, 5];
  const col = (w - label + gap) / 12;
  const x = (g) => x0 + label + g * col;
  const y = (t) => y0 + 44 + t * (h + 5);
  const svg = GAMES3.map(({ a, b }, g) => digits(g + 1, x(g) + (col - gap) / 2, y0 + 9, 15, C.ink) + [a, b].map((t) => `<rect x="${x(g)}" y="${y(t)}" width="${col - gap}" height="${h}" rx="9" fill="${VESTS[t].bg}"${t === 2 ? ` stroke="${C.ink}" stroke-width="1.4"` : ""}/>`).join("")).join("");
  const html = GAMES3.map((_, g) => `<div class="a c" style="left:${x(g)}px;top:${y0 + 20}px;width:${col - gap}px">${at(g, 8)}</div>`).join("") + ["주황", "검정", "흰색", "파랑"].map((n, t) => `<div class="a n" style="left:${x0}px;top:${y(t) + h / 2 - 10}px">${n}</div>`).join("");
  return { svg, html };
}

const steps3 = [
  ["30분 전", "준비", "네 가지 색 조끼를 1번부터 3번까지 놓고, 공과 호루라기를 챙겨요. 기록지 링크는 시작 3시간 전부터 열려요.", ""],
  steps[1],
  ["0:08", "설명", "네 팀을 한자리에 모아 1분만 말해요.", "세 명이 한 팀이에요. 7분씩 열두 번, 네 팀이 서로 두 번씩 만나요. 뛸 때는 교체 없이 다 뛰어서, 모두 42분을 뛰어요. 골을 넣으면 공은 상대에게 가고, 3점선 밖에서 다시 시작해요."],
  ["0:12", "경기", "번호를 누르고 <b>2점</b>이나 <b>3점</b>. 굿플레이는 한 경기에 두 번에서 네 번. 다음에 뛸 두 팀을 미리 불러요.", "2분 남았어요. 다음은 흰색이랑 파랑이에요."],
  ["경기 사이", "동그라미", "모르는 골을 물어보고, 처음 여섯 번은 더 잘 뛴 한 명에게 동그라미. 1분 안에 다음 경기를 시작해요.", ""],
  ["1:47", ...steps[5].slice(1)],
];
const cases3 = [
  ["덜 왔어요", "9명에서 11명이면 앱이 세 팀으로 나누고 아홉 경기만 해요. 조끼는 세 가지 색만 써요."],
  ["네 명인 팀이에요", "시계가 3:30이 되면 한 명을 바꿔요. 번호 순서대로 쉬어요."],
  ...cases.slice(2, 6),
  ["늦어졌어요", "마지막 두 경기를 같이 줄여요. 그래야 네 팀이 뛴 횟수가 같아요."],
  cases[7],
];

const SHEETS = [
  { file: "manager-a4", title: "매니저 한 장", steps, cases, who: "누가 쉬나요", hint: "한 칸이 5분이에요. 적힌 번호가 쉬고 나머지 다섯 명이 뛰어요. 빈 곳은 팀이 쉬는 때예요.", table: rests(M, 566, W - 2 * M, 38) },
  { file: "manager-3x3-a4", title: "매니저 한 장, 3대3", steps: steps3, cases: cases3, who: "누가 뛰나요", hint: "한 칸이 한 경기예요. 색이 있는 두 팀이 뛰고, 빈 곳은 쉬는 때예요.", table: plays(M, 566, W - 2 * M, 27) },
];
const top = 118;
const sheet = ({ title, steps, cases, who, hint, table }) => `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${title}</title><style>${FONT}@page{size:A4;margin:0}*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px}
body{position:relative;overflow:hidden;background:#fff;color:${C.ink};font:500 13.2px/1.5 P;letter-spacing:-.02em;word-break:keep-all;-webkit-font-smoothing:antialiased}svg{position:absolute;inset:0}
h1{position:absolute;left:${M}px;top:38px;font:800 32px/1.2 P;letter-spacing:-.045em}h2{font:800 17px/1.3 P;letter-spacing:-.04em}b{font-weight:800}.a{position:absolute;white-space:nowrap}
.steps{position:absolute;left:${M}px;right:${M}px;top:${top}px}.s{display:grid;grid-template-columns:72px 62px 1fr;column-gap:8px;padding:10px 0;border-top:1px solid ${C.line};align-items:baseline}.s:first-child{border-top:0;padding-top:0}
.w{font-weight:700;color:${C.sub}}.k{font:800 15px/1.4 P;letter-spacing:-.04em}.q{margin-top:3px;font-weight:700;color:${C.deep}}
.c{text-align:center;font-size:10.5px;color:${C.sub}}.n{font-weight:700;font-size:13px}
.x{position:absolute;left:${M}px;right:${M}px;top:782px;display:grid;grid-template-columns:1fr 1fr;gap:8px 30px}.x p{color:${C.t2}}.x b{color:${C.ink}}.x strong{display:block;font-weight:800;font-size:14px}.f{position:absolute;left:${M}px;right:${M}px;top:1058px;display:flex;gap:18px;font-weight:700}.f i{flex:1;border-bottom:1.4px solid ${C.ink};margin-left:-10px}</style>
<body><h1>${title}</h1><div class="a" style="left:${M}px;top:80px;font-size:14.5px;color:${C.t2}">두 시간 동안 이 종이와 기록지 링크만 있으면 돼요. 주황 글씨는 크게 말해요.</div>
<div class="steps">${steps.map(([w, k, d, q]) => `<div class="s"><div class="w">${w}</div><div class="k">${k}</div><div>${d}${q && `<div class="q">“${q}”</div>`}</div></div>`).join("")}</div>
<h2 class="a" style="left:${M}px;top:506px">${who}</h2><div class="a" style="left:${M}px;top:531px;color:${C.t2}">${hint}</div>${table.html}
<h2 class="a" style="left:${M}px;top:752px">이럴 땐</h2><div class="x">${cases.map(([k, d]) => `<p><strong style="color:${C.ink}">${k}</strong>${d}</p>`).join("")}</div>
<div class="f"><span style="color:${C.sub}">어떻게 오셨나요</span>${["인스타", "농구 카페", "친구", "그 밖"].map((k) => `<span>${k}</span><i></i>`).join("")}</div>
<svg width="${W}" height="${H}">${logo(W - M - 74, 46, 74, C.ink)}${table.svg}</svg></body></html>`;

const dir = process.argv[2] ?? path.join(import.meta.dirname, "../manager");
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
for (const x of SHEETS) {
  await p.setContent(sheet(x));
  await p.evaluate(() => document.fonts.ready);
  const low = await p.evaluate(() => [".steps", ".x"].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().bottom)));
  console.log(x.title, "시간표 끝", low[0], "/ 494, 마지막 줄 끝", low[1], "/ 1044");
  await p.screenshot({ path: path.join(dir, `${x.file}.png`) });
  await p.pdf({ path: path.join(dir, `${x.file}.pdf`), width: "210mm", height: "297mm", printBackground: true });
}
await browser.close();
