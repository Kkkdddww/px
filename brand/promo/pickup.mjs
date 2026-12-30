// 2027년 1월부터 3월까지 인스타그램에 올리는 그림. 파일 이름이 올리는 날짜다 (0112는 1월 12일). node --no-warnings pickup.mjs
// 화요일은 규칙과 자리(흰 판), 목요일은 사람(사진), 일요일은 질문과 결과(색 바탕)라서 프로필의 세로줄이 요일별로 맞는다.
import path from "node:path";
import { VESTS } from "../../web/src/lib/vest.ts";
import { board, css, FEED, M, name, photo, say, seatX, shade, sign, STORY, title, TOP, W } from "./feed.mjs";
import { banner, C, digits, loop, pen, rating, shoot } from "./kit.mjs";

/** 첫 픽업. 날짜, 시간, 체육관이 정해지면 여기만 고친다 */
export const PICKUP = { day: "2월 20일 토요일", time: "저녁 7시부터 9시까지", place: "체육관 이름", near: "가까운 역에서 걸어서 몇 분", fee: "12,000원", week: [["목", 18], ["금", 19], ["토", 20]] };

const H = FEED;
const plain = () => sign(H - 128, C.ink, C.orange, C.sub);
const onInk = () => sign(H - 128, "#fff", C.orange, "#fff");
const onOrange = () => sign(H - 128, C.ink, "#fff", C.ink);
/** 큰 한글을 가운데에. 동그라미 안에 넣는 말 */
const big = (y, size, color, text) => `<div class="a" style="left:0;width:${W}px;top:${y - size * 0.66}px;text-align:center;font-size:${size}px;line-height:1.3;font-weight:800;letter-spacing:-.05em;color:${color}">${text}</div>`;
/** 손으로 그은 체크 표시 */
const tick = (x, y, s, color, w) => pen([[x, y], [x + 0.3 * s, y + 0.36 * s], [x + 0.42 * s, y + 0.5 * s], [x + 0.62 * s, y + 0.16 * s], [x + 1.02 * s, y - 0.4 * s]], color, w);

// ───────────── 일요일: 질문 ─────────────

const ask = ({ bg, ring, ink, head, sub = "", unit = "", draw = "", line, by }) => ({ bg, html: title(104, head, sub, ink, bg === C.ink ? "#C5CCD4" : ink) + (unit && say(796, 936, 100, 800, ink, unit, "letter-spacing:-.045em")) + by.html, svg: draw + pen(line, ring, 24) + by.svg });
const points = () =>
  ask({ bg: C.orange, ring: "#fff", ink: C.ink, head: "지난번 농구에서<br>몇 점 넣었어요?", unit: "점", by: onOrange(), line: loop(430, 830, 326, 246, -112, 380, { tilt: -7, seed: 6 }) });
const alone = () =>
  ask({ bg: C.ink, ring: C.orange, ink: "#fff", head: "농구하러 혼자 갈 때<br>뭐가 제일 걱정돼요?", by: onInk(), draw: digits(1, 540, 800, 330, "#fff"), line: loop(546, 800, 262, 292, -112, 380, { tilt: -4, seed: 3 }) });
const last = () => ask({ bg: C.ink, ring: C.orange, ink: "#fff", head: "마지막으로 농구한 게<br>언제예요?", unit: "일 전", by: onInk(), line: loop(422, 830, 318, 250, -112, 380, { tilt: -9, seed: 8 }) });
const friend = () =>
  ask({
    bg: C.ink, ring: C.orange, ink: "#fff", head: "같이 뛸 친구<br>한 명만 불러 주세요", sub: "친구가 알림을 켜면 2,000원 쿠폰을 드려요", by: onInk(),
    draw: `<path d="M196 836h176M284 748v176" stroke="#fff" stroke-width="62"/>` + digits(1, 700, 836, 290, "#fff"), line: loop(706, 836, 226, 244, -112, 380, { tilt: -4, seed: 11 }),
  });
const money = () => {
  const [y, h] = [830, 178];
  const s = h / 152;
  const comma = (x) => `<path d="M${x} ${y + h / 2 - 36 * s}h${36 * s}v${28 * s}q0 ${24 * s} ${-24 * s} ${40 * s}l${-12 * s} ${-12 * s}q${10 * s} ${-10 * s} ${10 * s} ${-20 * s}h${-10 * s}z" fill="${C.ink}"/>`;
  return ask({ bg: C.orange, ring: "#fff", ink: C.ink, head: "세뱃돈에서 이만큼만<br>남겨 두세요", sub: "2월 첫 픽업의 한 자리예요", by: onOrange(), draw: digits(12, 172, y, h, C.ink, 0) + comma(418) + digits("000", 486, y, h, C.ink, 0), line: loop(540, y + 6, 462, 236, -116, 382, { tilt: -4, seed: 2 }) });
};

// ───────────── 화요일: 처음 오는 사람 안내 ─────────────

function first() {
  const F = [];
  const one = plain();
  F.push({ bg: "#fff", html: title(104, "픽업 처음인데<br>가도 될까요?") + big(800, 330, C.ink, "네") + one.html, svg: pen(loop(540, 800, 306, 290, -112, 382, { tilt: -7, seed: 2 }), C.orange, 26) + one.svg });
  F.push({ bg: "#fff", html: title(104, "혼자 와도<br>팀이 생겨요", "여섯 명씩 세 팀으로 나눠 드려요"), svg: board(596, 214, 104) + pen(loop(seatX(3), 596 + 1.5 * 214, 86, 88, -112, 380, { tilt: -8, seed: 5 }), C.orange, 18) });
  {
    // 주황 3번이 뛰는 때. 아홉 경기를 5분씩 나눠서 열여덟 칸이고, 칠한 칸이 열 개다
    const on = [1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1];
    const w = (W - 2 * M - 8 * 18) / 18;
    const x = (i) => M + i * (w + 4) + Math.floor(i / 2) * 9;
    F.push({
      bg: "#fff",
      html: title(104, "모두 똑같이<br>50분을 뛰어요", "5분마다 한 명씩 번갈아 쉬어요") + say(812, 800, 96, 800, C.ink, "분", "letter-spacing:-.045em") + say(M, 1236, 26, 500, "#8B95A1", "3번 조끼의 두 시간이에요. 칠한 칸이 뛰는 때예요"),
      svg: digits(50, 440, 750, 280, C.ink) + pen(loop(446, 750, 330, 224, -112, 380, { tilt: -6, seed: 7 }), C.orange, 24) + on.map((v, i) => `<rect x="${x(i)}" y="1064" width="${w}" height="120" fill="${v ? C.orange : C.line}"/>`).join(""),
    });
  }
  {
    const [w, up] = [220, 60];
    const x = (i) => M + i * ((W - 2 * M - w) / 2);
    const h = ((157 + up) * w) / 82;
    F.push({
      bg: "#fff",
      html: title(1000, "실력은<br>골고루 나눠요", "레벨이 비슷한 세 명은 서로 다른 팀이 돼요"),
      svg: [0, 1, 2].map((i) => banner(4, x(i), 0, w, up)).join("") + [C.orange, C.ink, "#fff"].map((c, i) => `<rect x="${x(i)}" y="${h + 60}" width="${w}" height="${w}" rx="52" fill="${c}"${i === 2 ? ` stroke="${C.rest}" stroke-width="4"` : ""}/>${digits([2, 5, 4][i], x(i) + w / 2, h + 60 + w / 2, 112, VESTS[i].ink)}`).join(""),
    });
  }
  F.push({
    bg: "#fff",
    html: title(104, "챙길 것은<br>두 가지예요") + say(330, 566, 108, 800, C.ink, "실내 농구화", "letter-spacing:-.05em") + say(330, 836, 108, 800, C.ink, "마실 물", "letter-spacing:-.05em") + say(M, 1184, 40, 500, C.t2, "조끼와 공은 탭인이 챙겨요"),
    svg: tick(M + 6, 640, 150, C.orange, 26) + tick(M + 6, 910, 150, C.orange, 26),
  });
  {
    const rows = [["12분", "출석하고 조끼 입고 몸풀기"], ["98분", "10분 경기 아홉 번"], ["10분", "원픽 뽑고 사진 찍기"]];
    const [y0, k] = [470, 6.1];
    let y = y0;
    const bars = rows.map(([m, t], i) => {
      const h = parseInt(m) * k;
      const at = y;
      y += h + 8;
      const mid = at + h / 2;
      const body = i === 1 ? Array.from({ length: 9 }, (_, g) => `<rect x="${M}" y="${at + g * 11 * k}" width="150" height="${10 * k}" fill="${C.orange}"/>`).join("") : `<rect x="${M}" y="${at}" width="150" height="${h}" fill="${C.ink}"/>`;
      return { svg: body, html: say(290, mid - 58, 56, 800, C.ink, m, "letter-spacing:-.045em") + say(290, mid + 14, 40, 500, C.t2, t) };
    });
    F.push({ bg: "#fff", html: title(104, "2시간은<br>이렇게 지나가요") + bars.map((b) => b.html).join(""), svg: bars.map((b) => b.svg).join("") });
  }
  {
    const s = sign(142, "#fff", C.orange, "#fff");
    F.push({
      photo: true, bg: "#0B1534",
      html: photo("vests.jpg", 0, -122, W) + shade("linear-gradient(180deg,#0B1534 272px,#0B1534C0 312px,#0B15344D 367px,#0B153400 432px)") + title(104, "2월에 만나요", "저장해 두고 첫날 꺼내 보세요", "#fff", "#D3DAEA") + s.html,
      svg: pen(loop(574, 1108, 206, 196, -118, 378, { tilt: -10, seed: 4 }), "#fff", 22),
    });
  }
  return F;
}

// ───────────── 화요일: 자리 ─────────────

/** 어느 자리가 비어 있는지. 사람이 차는 순서는 뒤죽박죽이 자연스럽다 */
const ORDER = [3, 10, 14, 6, 0, 17, 8, 12, 5, 15, 2, 9, 11, 4, 16, 7, 1, 13];
const free = (left) => (t, n) => (ORDER.indexOf(t * 6 + n - 1) < 18 - left ? "no" : "seat");
/** 남은 자리. 빈 동그라미가 비어 있는 자리다 */
function seats(left, h = FEED) {
  const story = h === STORY;
  const s = sign(story ? TOP : h - 128, C.ink, C.orange, C.sub);
  const [y0, r, d] = story ? [860, 236, 112] : [560, 214, 104];
  const [head, sub] = left === 18 ? ["열여덟 자리를<br>열었어요", "동그라미 하나가 내 자리예요"] : left ? [`${left}자리<br>남았어요`, "동그라미가 빈자리예요"] : ["열여덟 자리가<br>모두 찼어요", "자리가 나면 스토리에 바로 올릴게요"];
  return { bg: "#fff", html: title(story ? 392 : 104, head, sub) + s.html, svg: board(y0, r, d, free(left)) + s.svg };
}

/** 모집을 여는 날 */
function open() {
  const p = PICKUP;
  const row = (y, k, v, more = "") => say(M, y, 36, 500, C.sub, k) + say(M, y + 46, 62, 800, C.ink, v, "letter-spacing:-.045em") + (more && say(M, y + 134, 36, 500, C.t2, more));
  const col = (i) => 220 + i * 320;
  return [
    seats(18),
    { bg: "#fff", html: title(104, "첫 픽업이에요") + row(330, "언제", p.day, p.time) + row(570, "어디서", p.place, p.near) + row(810, "누가", "18명, 세 팀", "모든 레벨. 모두 똑같이 50분을 뛰어요") + row(1050, "참가비", p.fee, "체육관과 매니저에 써요"), svg: "" },
    {
      bg: "#fff",
      html: title(104, "이틀 전에<br>열지 말지 정해요", "10명이 모이면 꼭 열려요") + p.week.map(([d], i) => say(col(i) - 100, 926, 44, 500, C.t2, d, "width:200px;text-align:center")).join("") + say(M, 1090, 40, 500, C.t2, "이틀 전까지 취소하거나<br>픽업이 안 열리면 전액 돌려드려요", "line-height:1.5"),
      svg: p.week.map(([, n], i) => digits(n, col(i), 760, 150, i === 1 ? C.rest : C.ink)).join("") + pen(loop(col(0), 760, 142, 132, -112, 380, { tilt: -7, seed: 5 }), C.orange, 20),
    },
    (() => {
      const p = ask({ bg: C.ink, ring: C.orange, ink: "#fff", head: "신청은<br>프로필 링크에서", sub: "gotapin.kr에서 한 자리만 골라 주세요", by: onInk(), line: loop(540, 830, 278, 250, -112, 380, { tilt: -7, seed: 5 }) });
      return { ...p, html: p.html + big(830, 118, "#fff", "내 자리") };
    })(),
  ];
}

// ───────────── 스토리와 결과 ─────────────

const sure = () => {
  const s = sign(TOP, C.ink, "#fff", C.ink);
  return { bg: C.orange, html: title(392, "이번 픽업<br>확정됐어요", "이제 꼭 열려요. 체육관에서 만나요", C.ink, C.ink) + s.html, svg: tick(250, 1110, 560, "#fff", 92) + s.svg };
};
/** 픽업이 끝난 다음 날. 숫자는 그날 기록으로 바꾼다 */
export const RESULT = { head: "첫 픽업에서<br>남은 기록", goals: 124, good: 57, team: 1, no: 4, sample: true };
function result(r = RESULT) {
  const s = onOrange();
  const x = 610;
  return {
    bg: C.orange,
    html: title(104, r.head, r.sample ? "숫자는 예시예요" : "", C.ink, C.ink) + [["골", 510], ["굿플레이", 700], ["원픽", 966]].map(([t, y]) => say(M, y - 38, 56, 700, C.ink, t)).join("") + s.html,
    svg: digits(r.goals, x, 510, 130, C.ink, 0) + digits(r.good, x, 700, 130, C.ink, 0) + `<rect x="${x}" y="866" width="200" height="200" rx="46" fill="${VESTS[r.team].bg}"/>` + digits(r.no, x + 100, 966, 104, VESTS[r.team].ink) + pen(loop(x + 100, 966, 154, 148, -112, 380, { tilt: -7, seed: 9 }), "#fff", 20) + s.svg,
  };
}

/** 하이라이트 표지. 가운데 둥근 자리만 보인다 */
const covers = () => [
  { bg: C.orange, svg: digits(1, 540, 960, 250, C.ink) },
  { bg: "#fff", svg: [C.orange, C.ink].map((c, i) => `<rect y="${660 + i * 200}" width="${W}" height="200" fill="${c}"/>`).join("") + `<rect width="${W}" height="660" fill="${C.orange}"/><rect y="1059" width="${W}" height="2" fill="${C.line}"/>` },
  { bg: "#fff", svg: `<g transform="translate(0 560)">${rating(8.8, 540 - 21 * 5.4, 5.4, 60, {})}</g>` },
  { bg: C.ink, svg: pen(loop(540, 960, 190, 184, -112, 380, { tilt: -7, seed: 5 }), C.orange, 34) },
];

const dir = process.argv[2] ?? path.join(import.meta.dirname, "../insta");
if (import.meta.filename === process.argv[1]) {
  const feed = { w: W, h: H, width: W, css };
  const story = { w: W, h: STORY, width: W, css };
  const all = Array.from({ length: 19 }, (_, i) => 18 - i);
  await Promise.all([
    shoot(name(["0110", "0117", "0131", "0207", "0214", "0221"], [points(), alone(), last(), money(), friend(), result()]), { ...feed, dir }),
    shoot(name(["1", "2", "3", "4", "5", "6", "7"], first()), { ...feed, dir: `${dir}/0112` }),
    shoot(name(["1", "2", "3", "4"], open()), { ...feed, dir: `${dir}/0210` }),
    shoot(name(["1", "2", "3", "4"], covers()), { ...story, dir: `${dir}/highlight` }),
    shoot(name(["sure"], [sure()]), { ...story, dir: `${dir}/story` }),
  ]);
  await shoot(name(all.map(String), all.map((n) => seats(n))), { ...feed, dir: `${dir}/seats` });
  await shoot(name(all.map(String), all.map((n) => seats(n, STORY))), { ...story, dir: `${dir}/seats/story` });
}
