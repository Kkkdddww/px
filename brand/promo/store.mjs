// 앱스토어와 구글 플레이에 올리는 화면 여섯 장. node store.mjs
import path from "node:path";
import { again, madeUp, place, stroke } from "../../web/src/lib/draw.ts";
import { VESTS } from "../../web/src/lib/vest.ts";
import { banner, bezier, C, digits, img, logo, loop, pen, shoot, thumb } from "./kit.mjs";

const W = 1320;
const M = 100;
const S = 3.2; // 앱의 1픽셀

const title = (y, text, sub = "", color = C.ink, subColor = C.t2) => `<div class="t" style="top:${y}px;color:${color}"><h1>${text}</h1>${sub && `<p style="color:${subColor}">${sub}</p>`}</div>`;
const say = (x, y, size, weight, color, text, more = "") => `<div class="a" style="left:${x}px;top:${y}px;font-size:${size}px;font-weight:${weight};color:${color};letter-spacing:-.03em;line-height:1.3;${more}">${text}</div>`;
const right = (y, size, color, text) => say(M, y, size, 500, color, text, `width:${W - 2 * M}px;text-align:right;`);
/** 앱 화면을 찍은 그림 */
const app = (file, x, y, s, width) => `<img src="${img(file)}" style="position:absolute;left:${x}px;top:${y}px;width:${width * s}px">`;
const note = (H, color = "#8B95A1") => say(M, H - 104, 30, 500, color, "화면 속 이름과 숫자는 예시예요");

/** 천장에 걸린 평점 배너. 앱의 my.module.css와 같은 모양이고, up만큼 위로 더 길다 */
function rating(value, x, s, up, { last = false, ring = 0 } = {}) {
  const [w, L] = [42 * s, up + Math.max(48, 48 + (value - 5) * 24) * s];
  const [cloth, ink] = last ? [C.orange, C.ink] : [C.ink, "#fff"];
  const y = L - (ring ? 40.5 : 32.5) * s;
  const v = (d) => (L - d * s).toFixed(1);
  return `<g transform="translate(${x})"><path fill="${cloth}" d="M0 -20H${w}V${L}L${w / 2} ${v(10)}L0 ${L}Z"/><path fill="#fff" d="M0 ${v(9.6)}L${w / 2} ${v(19.6)}L${w} ${v(9.6)}V${v(7)}L${w / 2} ${v(17)}L0 ${v(7)}Z"/>
    ${digits(value.toFixed(1), w / 2, y, 13 * s, ink)}${ring ? `<path fill="${last ? "#fff" : C.orange}" d="${stroke(place(madeUp(ring), w / 2, y, 17.4 * s), 2.6 * s)}"/>` : ""}</g>`;
}

/** 레벨 계단. 앱의 Stairs.tsx와 같은 규칙: 한 칸이 픽업 한 번, 주황색은 오늘 */
function stairs(y, s, P, next, low) {
  const [w, row] = [(W - 2 * M) / (P.length + 1), 17 * s];
  const [x, h] = [(i) => (M + i * w).toFixed(1), (p) => (y + (3 - p) * row).toFixed(1)];
  const n = P.length;
  const walked = P.map((p, i) => `${i ? `V${h(p)}` : `M${x(0)} ${h(p)}`}H${x(i + 1)}`).join("");
  return {
    svg: `<g fill="none" stroke-width="${4 * s}"><path d="M0 ${h(3)}H${W}M0 ${h(-3)}H${W}" stroke="${C.line}" stroke-width="${1.5 * s}"/><path d="M${x(n)} ${h(P[n - 1])}V${h(3)}H${x(n + 1)}" stroke="${C.rest}"/><path d="${walked}" stroke="${C.ink}"/>
      <path d="M${+x(n - 1) - 2 * s} ${h(P[n - 1])}H${+x(n) + 2 * s}" stroke="${C.orange}" stroke-width="${9 * s}"/></g>`,
    html: right(+h(3) - 25 * s, 13.5 * s, C.ink, `<b>${next}</b>`) + right(+h(-3) + 7 * s, 13.5 * s, C.sub, low),
  };
}

export function frames(H) {
  const tall = H > 2600;
  const y0 = tall ? 196 : 140;
  const list = tall ? 700 : 590; // 2번에서 날짜 줄이 시작하는 자리
  const seat = list + (425.8 - 298) * S; // "3자리 남음"의 가운데
  const F = [];

  // 1. 사진. 등번호에 그린 동그라미가 다음 장까지 이어진다
  {
    const k = tall ? 1.17 : 1.0;
    const [cx, r] = [tall ? 560 : 590, tall ? 345 : 300];
    const top = H - 2189 * k;
    const cy = top + 1461 * k;
    const ring = loop(cx, cy, r, r * 0.9, -122, 374, { tilt: -9 });
    const [e, d] = [ring.at(-1), ring.at(-3)];
    const l = Math.hypot(e[0] - d[0], e[1] - d[1]);
    const go = (n) => [e[0] + ((e[0] - d[0]) / l) * n, e[1] + ((e[1] - d[1]) / l) * n];
    const out = [W + 40, seat - 56];
    F.push({
      photo: true,
      bg: "#14181E",
      html: `<img src="${img("back.jpg")}" style="position:absolute;left:${cx - 2136 * k}px;top:${top}px;width:${3283 * k}px;filter:saturate(.74) brightness(.86) contrast(1.05)">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,#14181E ${top}px,#14181EF0 ${top + 230 * k}px,#14181EA6 ${top + 520 * k}px,#14181E30 ${top + 950 * k}px,#14181E00 ${top + 1250 * k}px),linear-gradient(0deg,#14181EB3 0,#14181E00 ${H * 0.16}px)"></div>
        ${title(tall ? 372 : 296, "농구 픽업게임,<br>이제 기록이 남아요", "", "#fff")}`,
      svg: logo(M, tall ? 206 : 144, 236, "#fff") + pen([...ring, ...bezier(e, go(330), [W - 330, seat - 30], out).slice(1)], C.orange, 25, { tail: false }),
    });
  }
  // 2. 신청
  {
    const ring = loop(437, seat, 156, 47, -82, 384, { tilt: -2, grow: 0.07, seed: 4 });
    F.push({
      bg: "#fff",
      html: `${title(y0, "혼자 와도<br>한 자리면 충분해요", "시간과 남은 자리를 보고 바로 신청해요")}${app("list.png", 0, list - (298 * S - 928), 1, W)}<div style="position:absolute;left:0;right:0;bottom:0;height:330px;background:linear-gradient(0deg,#fff 150px,#ffffff00)"></div>${note(H)}`,
      svg: pen([...bezier([-40, seat - 56], [140, seat - 58], [320, seat - 52], ring[0], 14).slice(0, -1), ...ring], C.orange, 25, { to: 10, head: false }),
    });
  }
  // 3. 매니저
  {
    const [s, h] = tall ? [S, 640] : [2.9, 574];
    const top = H - h * s;
    F.push({
      bg: C.ink,
      html: `${title(y0, "뛰기만 하세요,<br>득점은 매니저가 적어요", "골로 이어진 패스도, 몸 던진 공도 남아요", "#fff", "#C5CCD4")}<div style="position:absolute;inset:${top - 24}px 0 -80px;background:#fff;border-radius:72px"></div>${app(tall ? "live-tall.png" : "live-play.png", (W - 390 * s) / 2, top, s, 390)}`,
    });
  }
  // 4와 5. 천장에 배너가 걸려 있다
  const yh = tall ? 1236 : 930;
  const up = tall ? 330 : 90;
  {
    const [s, u] = [5.6, 3.6];
    const [a, b] = tall ? [1800, 2190] : [1440, 1800];
    F.push({
      bg: "#fff",
      html: `${title(yh, "끝나면<br>평점이 걸려요", "잘한 날일수록 길게 걸려요")}
        ${say(M, a, 13.5 * u, 500, C.sub, "이번 봄 평점")}${right(a + 60 * u - 13 * u, 15 * u, C.t2, "요즘 오르는 중이에요")}
        ${say(M, b, 13.5 * u, 500, C.sub, `5월 15일 토요일 저녁 7시, <b style="color:${C.deep}">원픽</b>`)}${say(M, b + 21 * u, 17 * u, 700, C.ink, "25점 <i></i>굿플레이 6번 <i></i>6승 2패")}${note(H)}`,
      svg: [[6.2], [7.7, { ring: 13 }], [5.9], [7.3], [7.9, { last: true, ring: 9 }]].map(([v, o], i) => rating(v, 1220 - 42 * s - (4 - i) * 280, s, up, o)).join("") + digits("6.9", M, a + 46 * u, 40 * u, C.ink, 0) + thumb(1220 - 52 * u, b - 3 * u, 52 * u),
    });
  }
  {
    const w = tall ? 540 : 440;
    const [a, u] = [tall ? 1800 : 1400, 3.6];
    const st = stairs(a + (tall ? 370 : 330), u, [0, 0, 1, 0, 1, 2], "스타터 1부", "스타터 3부");
    F.push({
      bg: "#fff",
      html: `${title(yh, "세 번 뛰면<br>내 레벨이 걸려요")}${say(M, a, 80, 800, C.ink, "스타터 1부까지 한 칸", "letter-spacing:-.045em;")}${say(M, a + 116, 48, 500, C.t2, "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요")}${st.html}${note(H)}`,
      svg: banner(4, (W - w) / 2, 0, w) + st.svg,
    });
  }
  // 6. 원픽
  {
    const [v, k] = [VESTS[0], 3.45];
    const [ox, oy] = [20, tall ? 760 : 560];
    const at = (n) => [ox + (180 + (((n - 1) % 2) - 0.5) * 148) * k, oy + (35 + (Math.floor((n - 1) / 2) + 0.5) * 142) * k];
    const [cx, cy] = at(4);
    const fans = [1, 2, 1, 2].map((t, i) => `<path d="${stroke(place(madeUp(i * 3 + 17), cx, cy, 71 * k * [1, 1.12, 0.93, 1.18][i]), 6.4 * k)}" fill="${VESTS[t].pen}"/>`).join("");
    const boss = place(madeUp(29), cx, cy, 71 * k * 1.26);
    F.push({
      bg: C.orange,
      html: title(y0, "상대 팀이 내 번호에<br>동그라미를 그려요", "다음엔 같은 팀으로 뛰고 싶은 사람, 원픽이에요", C.ink, C.ink),
      svg: [1, 2, 3, 4, 5, 6].map((n) => digits(n, ...at(n), 98 * k, n === 4 ? v.ink : v.dim)).join("") + fans + [boss, again(boss)].map((P) => `<path d="${stroke(P, 6.4 * k)}" fill="${v.red}"/>`).join("") + logo(M, H - (tall ? 230 : 180), 236, C.ink, "#fff"),
    });
  }
  return F.map((f, i) => ({ ...f, file: String(i + 1) }));
}

/** 구글 플레이의 가로 대표 그림. 글자는 거의 없이 사진과 동그라미만 */
function wide() {
  const [w, k] = [1024, 0.355];
  const [cx, cy] = [806, 326];
  const ring = loop(cx, cy, 102, 92, -122, 374, { tilt: -9 });
  const [e, d] = [ring.at(-1), ring.at(-3)];
  const l = Math.hypot(e[0] - d[0], e[1] - d[1]);
  const go = (n) => [e[0] + ((e[0] - d[0]) / l) * n, e[1] + ((e[1] - d[1]) / l) * n];
  return {
    file: "google-play-wide",
    photo: true,
    bg: "#14181E",
    html: `<img src="${img("back.jpg")}" style="position:absolute;left:${cx - 2136 * k}px;top:${cy - 1461 * k}px;width:${3283 * k}px;filter:saturate(.78) brightness(.9) contrast(1.05)">
      <div style="position:absolute;inset:0;background:linear-gradient(90deg,#14181E 0,#14181EF2 26%,#14181E66 46%,#14181E00 64%)"></div>${say(64, 262, 27, 500, "#fff", "기록이 남는 농구 픽업게임")}`,
    svg: logo(64, 148, 232, "#fff") + pen([...ring, ...bezier(e, go(80), [w - 60, 164], [w + 20, 128]).slice(1)], C.orange, 8.5, { tail: false }),
  };
}
const icon = (size) => ({ file: `icon-${size}`, bg: C.ink, svg: logo(0.11 * size, 0.5 * size - (0.78 * size * 198.8) / 509 / 2, 0.78 * size, "#fff") });

const css = `.t{position:absolute;left:${M}px;right:40px}h1{font-weight:800;font-size:108px;line-height:1.27;letter-spacing:-.045em}.t p{margin-top:26px;font-size:48px;line-height:1.45;letter-spacing:-.03em}i{display:inline-block;width:.6em}`;
export const draw = (w, h, dir) => shoot(frames((h * W) / w), { w, h, width: W, dir, css });

if (process.argv[1] === import.meta.filename) {
  const dir = process.argv[2] ?? path.join(import.meta.dirname, "../store");
  await Promise.all([draw(1320, 2868, `${dir}/iphone-6.9`), draw(1206, 2622, `${dir}/iphone-6.3`), draw(1080, 1920, `${dir}/google-play`)]);
  await shoot([wide()], { w: 1024, h: 500, width: 1024, dir });
  await Promise.all([1024, 512].map((s) => shoot([icon(s)], { w: s, h: s, width: s, dir })));
}
