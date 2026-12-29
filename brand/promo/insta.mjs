// 인스타그램에 올리는 그림. 게시물마다 손으로 그린 동그라미가 하나씩 있다. node insta.mjs
import path from "node:path";
import { again, madeUp, place, stroke } from "../../web/src/lib/draw.ts";
import { VESTS } from "../../web/src/lib/vest.ts";
import { banner, bezier, C, digits, img, logo, loop, pen, rating, shoot } from "./kit.mjs";

const W = 1080;
const M = 84;
const FEED = 1350;
const STORY = 1920;
const TOP = 292; // 스토리에서 위쪽 단추에 가리지 않는 자리

// 숫자 바로 뒤에 한글이 오면 붙어 보여서 조금 띄운다
const title = (y, text, sub = "", color = C.ink, subColor = C.t2) => `<div class="t" style="top:${y}px;color:${color}"><h1>${text.replace(/\d(?=[가-힣])/g, "<i>$&</i>")}</h1>${sub && `<p style="color:${subColor}">${sub}</p>`}</div>`;
const say = (x, y, size, weight, color, text, more = "") => `<div class="a" style="left:${x}px;top:${y}px;font-size:${size}px;font-weight:${weight};color:${color};letter-spacing:-.03em;line-height:1.3;${more}">${text}</div>`;
/** 로고와 주소 한 줄 */
const sign = (y, tap, dot, color) => ({
  svg: logo(M, y, 150, tap, dot),
  html: say(M, y + 6, 34, 500, color, "gotapin.kr", `width:${W - 2 * M}px;text-align:right;`),
});
const photo = (file, x, y, w, filter = "none") => `<img src="${img(file)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;filter:${filter}">`;
const shade = (css) => `<div style="position:absolute;inset:0;background:${css}"></div>`;

// ───────────── 게시물 ─────────────

/** 새해 인사 */
function year(H) {
  const story = H === STORY;
  const y = story ? 1090 : 800;
  const s = sign(story ? TOP : H - 128, C.ink, "#fff", C.ink);
  return {
    bg: C.orange,
    html: title(story ? 392 : 104, "올해 등번호는<br>27번이에요", "새해 복 많이 받으세요", C.ink, C.ink) + s.html,
    svg: digits("27", W / 2, y, 330, C.ink) + pen(loop(W / 2, y, 372, 268, -112, 380, { tilt: -7, seed: 2 }), "#fff", 24) + s.svg,
  };
}

/** 원픽. 사진 속 등번호에 동그라미 */
function pick(H) {
  const story = H === STORY;
  const k = story ? 0.8 : 0.67;
  const [cx, cy] = story ? [690, 1400] : [716, 1006];
  const top = cy - 1461 * k;
  const s = sign(story ? TOP : H - 128, "#fff", C.orange, "#fff");
  return {
    photo: true,
    bg: "#14181E",
    html: `${photo("back.jpg", cx - 2136 * k, top, 3283 * k, "saturate(.74) brightness(.86) contrast(1.05)")}
      ${shade(`linear-gradient(180deg,#14181E ${Math.max(0, top)}px,#14181EF0 ${top + 300 * k}px,#14181EA0 ${top + 560 * k}px,#14181E26 ${top + 950 * k}px,#14181E00 ${top + 1250 * k}px),linear-gradient(0deg,#14181E ${story ? 0 : 40}px,#14181EB3 150px,#14181E00 330px)`)}
      ${title(story ? 392 : 104, "오늘 처음 본 사람이<br>동그라미를 그려 줘요", "다음엔 같은 팀으로 뛰고 싶다는 뜻이에요", "#fff", "#D9DEE4")}${s.html}`,
    svg: pen(loop(cx, cy, 292 * k, 262 * k, -122, 374, { tilt: -9 }), C.orange, 21) + s.svg,
  };
}

/** 레벨 배너. 가운데 하나는 아직 비어 있다 */
function levels(H) {
  const [w, gap, up] = [164, 23, 118];
  const x = (i) => M + i * (w + gap);
  const h = ((157 + up) * w) / 82;
  const v = (d) => h - (d * w) / 82;
  const s = sign(H - 128, C.ink, C.orange, C.sub);
  const [cx, cy] = [x(2) + w / 2, v(78)];
  return {
    bg: "#fff",
    html: title(h + 190, "내 배너는<br>어디쯤일까요", "세 번 뛰면 레벨이 나와요") + s.html,
    svg:
      [1, 3, , 7, 9].map((n, i) => banner(n, x(i), 0, w, up)).join("") +
      `<path fill="#E9EDF1" d="M${x(2)} 0h${w}V${h}L${cx} ${v(18)}L${x(2)} ${h}Z"/>` +
      pen(loop(cx, cy, 60, 68, -112, 380, { tilt: -6, seed: 3 }), C.orange, 16) +
      s.svg,
  };
}

/** 세 팀, 열여덟 자리. 하나가 비어 있다 */
function seat(H) {
  const story = H === STORY;
  const [y0, h, d] = story ? [860, 236, 112] : [560, 214, 104];
  const x = (n) => 106 + (n - 1) * 170; // 양 끝이 글자 여백과 맞는다
  const y = (t) => y0 + (t + 0.5) * h;
  const s = sign(story ? TOP : H - 128, C.ink, C.orange, C.sub);
  return {
    bg: "#fff",
    html: title(story ? 392 : 104, "혼자 와도<br>내 자리가 있어요", "세 팀으로 나눠서 돌아가며 5대5로 뛰어요") + s.html,
    svg:
      [C.orange, C.ink].map((c, t) => `<rect y="${y0 + t * h}" width="${W}" height="${h + 1}" fill="${c}"/>`).join("") +
      VESTS.slice(0, 3).map((v, t) => [1, 2, 3, 4, 5, 6].map((n) => (t || n !== 4 ? digits(n, x(n), y(t), d, v.ink) : "")).join("")).join("") +
      pen(loop(x(4), y(0), 74, 78, -112, 380, { tilt: -8, seed: 5 }), "#fff", 18) +
      s.svg,
  };
}

/** 2월. 우리 조끼의 1, 2, 3이 1월, 2월, 3월이다. 스토리는 제목 아래가 링크 스티커 자리 */
function feb(H, sub = "1월 알림, 2월 테스트 픽업, 3월 정식 오픈") {
  const story = H === STORY;
  const [y, top, dark] = story ? [392, 164, 500] : [104, -122, 272];
  const s = sign(story ? TOP : y + 38, "#fff", C.orange, "#fff");
  return {
    photo: true,
    bg: "#0B1534",
    html: `${photo("vests.jpg", 0, top, W)}${shade(`linear-gradient(180deg,#0B1534 ${dark}px,#0B1534C0 ${dark + 40}px,#0B15344D ${dark + 95}px,#0B153400 ${dark + 160}px)`)}
      ${title(y, "2월에 만나요", story ? "" : sub, "#fff", "#D3DAEA")}${s.html}`,
    svg: pen(loop(574, top + 1230, 206, 196, -118, 378, { tilt: -10, seed: 4 }), "#fff", 22) + (story ? s.svg : ""),
  };
}

// ───────────── 넘겨 보는 게시물 ─────────────

function swipe() {
  const H = FEED;
  const [zx, zy, out] = [610, 850, 420]; // 동그라미의 가운데, 다음 장으로 넘어가는 높이
  const ring = loop(zx, zy, 196, 262, -116, 372, { tilt: 5, seed: 1, grow: 0.03 });
  const leave = () => {
    const [e, d] = [ring.at(-1), ring.at(-12)];
    const l = Math.hypot(e[0] - d[0], e[1] - d[1]);
    return [...ring, ...bezier(e, [e[0] + ((e[0] - d[0]) / l) * 190, e[1] + ((e[1] - d[1]) / l) * 190], [W - 190, out + 74], [W + 40, out - 14]).slice(1)];
  };
  const F = [];
  // 1. 0
  F.push({ bg: C.ink, html: title(104, "농구 10년,<br>남은 기록은", "", "#fff") + say(866, 1010, 84, 800, "#fff", "개", "letter-spacing:-.045em;"), svg: pen(leave(), C.orange, (t) => 32 - 22 * ease((t - 0.72) / 0.16), { tail: false }) + logo(M, H - 128, 150, "#fff") });
  // 2. 매니저가 적는다
  {
    const [cx, cy, r] = [M + 160, 640, 200];
    const line = loop(cx + 26, cy + 2, 226, 180, -100, 384, { tilt: -11, seed: 4, grow: 0.12 });
    const [[x, y], [nx, ny]] = line;
    const back = 150 / Math.hypot(nx - x, ny - y);
    F.push({
      bg: "#fff",
      html: title(104, "이제 매니저가<br>경기마다 적어요") + say(570, cy + 28, 60, 700, C.ink, "득점") + say(570, cy + 378, 60, 700, C.ink, "굿플레이") + say(M, 1168, 40, 500, C.t2, "골로 이어진 패스도, 몸 던진 공도 남아요") + say(M, 1236, 26, 500, "#8B95A1", "숫자는 예시예요"),
      svg: digits("25", M, cy, r, C.ink, 0) + digits("6", M, cy + 350, r, C.ink, 0) + pen([...bezier([-40, out - 14], [40, out - 30], [x - (nx - x) * back, y - (ny - y) * back], [x, y]).slice(0, -1), ...line], C.orange, (t) => 10 + 16 * ease((t - 0.08) / 0.2), { head: false }),
    });
  }
  // 3. 평점
  {
    const s = 3.75;
    F.push({
      bg: "#fff",
      html: title(770, "끝나면<br>평점이 걸려요", "잘한 날일수록 길게 걸려요") + say(M, 1236, 26, 500, "#8B95A1", "숫자는 예시예요"),
      svg: [[6.2], [7.7], [5.9], [7.3], [7.9, { last: true, ring: 9 }]].map(([v, o], i) => rating(v, M + i * ((W - 2 * M - 42 * s) / 4), s, 110, o)).join(""),
    });
  }
  // 4. 레벨. 앱의 레벨 화면에 있는 계단이 배너 쪽으로 올라간다
  F.push({
    bg: "#fff",
    html: title(104, "세 번 뛰면<br>내 레벨이 걸려요", "잘한 날은 한 칸 오르고<br>아쉬운 날은 한 칸 내려가요"),
    svg: `<g fill="none" stroke-width="18"><path stroke="${C.ink}" d="M-20 1254H166V1136H332V1254H498V1136H664V1018H${W - M - 292}"/><path stroke="${C.orange}" stroke-width="36" d="M${W - M - 300} 1018H1100"/></g>` + banner(4, W - M - 300, 0, 300, 76),
  });
  // 5. 0이 있던 자리에 내 번호
  {
    const v = VESTS[0];
    const at = (n) => [zx + (((n - 1) % 2) - 1) * 480, zy + (Math.floor((n - 1) / 2) - 1) * 470];
    const R = 238;
    const fans = [
      [madeUp(20), 1, 1.06],
      [madeUp(23), 1, 0.92],
    ].map(([P, t, z]) => `<path d="${stroke(place(P, zx, zy, R * z), 22)}" fill="${VESTS[t].pen}"/>`).join("");
    const boss = place(madeUp(29), zx, zy, R * 1.24);
    F.push({
      bg: C.orange,
      html: title(104, "0이었던 자리에<br>내 번호가 남아요", "상대 팀이 그려 주는 원픽이에요", C.ink, C.ink),
      svg: [3, 4, 5, 6].map((n) => digits(n, ...at(n), 300, n === 4 ? v.ink : v.dim)).join("") + fans + pen(ring, "#fff", 24) + [boss, again(boss)].map((P) => `<path d="${stroke(P, 22)}" fill="${v.red}"/>`).join(""),
    });
  }
  // 6. 2월
  F.push(feb(H, "알림을 켜 두면 픽업이 열릴 때 문자로 알려 드려요"));
  return F;
}

// ───────────── 스토리 ─────────────

/** 질문 스티커를 붙일 자리를 비워 둔다 */
const ask = () => {
  const s = sign(TOP, "#fff", C.orange, "#fff");
  return { bg: C.ink, html: title(392, "지난번 농구에서<br>몇 점 넣었어요?", "", "#fff") + say(M, 1300, 40, 500, "#C5CCD4", "기억이 안 나면<br>이제 매니저가 적어 드릴게요", "line-height:1.45;") + s.html, svg: pen(loop(W / 2, 950, 400, 232, -112, 380, { tilt: -5, seed: 2 }), C.orange, 24) + s.svg };
};

const css = `.t{position:absolute;left:${M}px;right:40px}h1{font-weight:800;font-size:84px;line-height:1.27;letter-spacing:-.045em}h1 i{font-style:normal;margin-right:.04em}.t p{margin-top:22px;font-size:40px;line-height:1.45;letter-spacing:-.03em}`;
const ease = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const name = (files, pages) => pages.map((p, i) => ({ ...p, file: files[i] }));

const dir = process.argv[2] ?? path.join(import.meta.dirname, "../insta");
await Promise.all([
  shoot(name(["1-year", "3-levels", "4-pick", "5-seat", "6-feb"], [year, levels, pick, seat, feb].map((f) => f(FEED))), { w: W, h: FEED, width: W, dir, css }),
  shoot(name(["1", "2", "3", "4", "5", "6"], swipe()), { w: W, h: FEED, width: W, dir: `${dir}/2-swipe`, css }),
  shoot(name(["1-year", "2-ask", "3-pick", "4-seat", "5-feb"], [year(STORY), ask(), pick(STORY), seat(STORY), feb(STORY)]), { w: W, h: STORY, width: W, dir: `${dir}/story`, css }),
]);
