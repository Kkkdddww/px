// 인스타그램 릴스. 장면을 한 장씩 그려서 이어 붙인다. ffmpeg가 있어야 한다. node --no-warnings reel.mjs [이름]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { lineUp } from "../../web/src/lib/draw.ts";
import { VESTS } from "../../web/src/lib/vest.ts";
import { css, ease, M, say, seatX, STORY, title, W } from "./feed.mjs";
import { banner, C, chromium, digits, FONT, logo, loop, pen, rating } from "./kit.mjs";

const FPS = 30;
const clamp = (v) => Math.min(1, Math.max(0, v));
/** a초에서 b초 사이에 0에서 1로 */
const go = (t, a, b) => ease(clamp((t - a) / (b - a)));
/** 나타났다가 사라지는 글 */
const show = (t, a, b, html) => (t < a - 0.01 || t > b ? "" : `<div style="opacity:${Math.min(a ? go(t, a, a + 0.2) : 1, 1 - go(t, b - 0.14, b)).toFixed(3)}">${html}</div>`);
/** 동그라미를 그리는 중 */
const drawing = (line, k, color, w) => (k <= 0.02 ? "" : pen(line.slice(0, Math.max(8, Math.round(line.length * k))), color, w));

/** 마지막 장면. 주황 판이 아래에서 올라오고 2월의 2에 동그라미가 그려진다 */
function bye(t, from) {
  const up = go(t, from, from + 0.35);
  if (!up) return null;
  const y = (1 - up) * STORY;
  return {
    html: `<div style="transform:translateY(${y}px)">${title(300, "2월에 만나요", "알림은 프로필 링크에서 켤 수 있어요", C.ink, C.ink)}</div>`,
    svg: `<g transform="translate(0 ${y})"><rect width="${W}" height="${STORY}" fill="${C.orange}"/>${digits(2, 540, 920, 380, C.ink)}${drawing(loop(546, 920, 300, 300, -112, 380, { tilt: -7, seed: 4 }), go(t, from + 0.4, from + 0.95), "#fff", 28)}${logo(M, 1330, 240, C.ink, "#fff")}</g>`,
  };
}

// ───────────── 18명이 모이면 이렇게 돌아가요 ─────────────

/** 5분마다 누가 쉬는지. 앱의 규칙과 같다: 팀은 A-B, B-C, C-A 순서로 뛰고, 뛰는 팀은 번호 순서대로 한 명씩 쉰다 */
export const HALVES = Array.from({ length: 18 }, (_, k) => {
  const game = Math.floor(k / 2);
  const team = [2, 0, 1][game % 3];
  const done = (t) => Array.from({ length: k }, (_, i) => i).filter((i) => [2, 0, 1][Math.floor(i / 2) % 3] !== t).length;
  return { game: game + 1, team, off: [0, 1, 2].map((t) => (t === team ? 0 : (done(t) % 6) + 1)) };
});

function turns(t) {
  const [y0, h, d] = [600, 184, 92];
  const [B, D, E, F] = [2.1, 7.9, 13.3, 16.2];
  const step = (E - 0.35 - D) / 18;
  // 지금 어느 5분인지. 앞의 두 장면은 설명이라 첫 경기들만 천천히 보여 준다
  const slow = [[B + 0.35, 0, false], [B + 1.15, 2, false], [B + 1.85, 4, false], [B + 2.75, 0, true], [B + 4.3, 1, true]];
  const fast = t >= D;
  const at = fast ? Math.min(17, Math.floor((t - D) / step)) : slow.findLastIndex(([s]) => t >= s);
  const over = t >= E - 0.35;
  const state = (i) => (fast ? (over && i === 18 ? null : i < 0 ? null : { ...HALVES[i], one: true }) : i < 0 ? null : { ...HALVES[slow[i][1]], one: slow[i][2] });
  const now = over ? null : state(at);
  const was = over ? state(17) : at > 0 ? state(at - 1) : null;
  const since = over ? E - 0.35 : fast ? D + at * step : at >= 0 ? slow[at][0] : 0;
  const k = go(t, since, since + (fast ? 0.12 : 0.26));
  const mix = (f) => { const [a, b] = [was ? f(was) : 0, now ? f(now) : 0]; return a + (b - a) * k; };
  let bands = "";
  let nums = "";
  for (let team = 0; team < 3; team++) {
    const v = VESTS[team];
    const y = y0 + (team + 0.5) * h;
    const rest = mix((s) => +(s.team === team));
    if (team < 2) bands += `<rect y="${y0 + team * h}" width="${W}" height="${h + 1}" fill="${v.bg}" opacity="${(1 - 0.8 * rest).toFixed(3)}"/>`;
    for (let n = 1; n <= 6; n++) {
      const sit = mix((s) => +(s.one && s.off[team] === n));
      const wave = t < 1.7 ? Math.sin(clamp((t - 0.12 - (team * 6 + n - 1) * 0.052) / 0.34) * Math.PI) : 0;
      const ink = team === 1 && rest > 0.5 ? C.ink : v.ink;
      const played = fast ? HALVES.slice(0, over ? 18 : at).filter((s) => s.team !== team && s.off[team] !== n).length : 0;
      const ticks = fast ? Array.from({ length: 10 }, (_, i) => `<rect x="${seatX(n) - 58 + i * 12}" y="${y + 50}" width="9" height="14" fill="${ink}" opacity="${i < played ? 1 : 0.16}"/>`).join("") : "";
      const lift = go(t, D - 0.3, D);
      nums += `<g opacity="${(1 - 0.74 * Math.max(sit, team === 2 || rest ? rest * 0.9 : 0)).toFixed(3)}"><g transform="translate(${seatX(n)} ${(y - 14 * lift + sit * 12 - wave * 26).toFixed(1)}) scale(${(1 + wave * 0.12 - sit * 0.1).toFixed(3)})">${digits(n, 0, 0, d, ink)}</g></g>` + `<g opacity="${team < 2 || !rest ? 1 : 1 - 0.5 * rest}">${ticks}</g>`;
    }
  }
  const game = now?.game ?? 9;
  const count = t > B + 0.35 && t < E ? `<g opacity="${Math.min(go(t, B + 0.35, B + 0.6), 1 - go(t, E - 0.2, E))}">${digits(game, M, 1296, 150, C.ink, 0)}</g>` : "";
  const word = t > B + 0.35 && t < E ? say(M + (game === 1 ? 92 : 134), 1276, 72, 800, C.ink, "경기", `letter-spacing:-.045em;opacity:${Math.min(go(t, B + 0.35, B + 0.6), 1 - go(t, E - 0.2, E))}`) : "";
  const fifty = t >= E ? `<g opacity="${go(t, E, E + 0.2)}">${digits(50, 350, 1346, 200, C.ink)}</g>` + drawing(loop(354, 1346, 252, 164, -112, 380, { tilt: -6, seed: 7 }), go(t, E + 0.25, E + 0.8), C.orange, 22) : "";
  return {
    bg: "#fff",
    html:
      show(t, 0, B, title(300, "18명이 모이면<br>이렇게 돌아가요")) +
      show(t, B, B + 2.45, title(300, "두 팀이 뛰면<br>한 팀은 쉬어요")) +
      show(t, B + 2.45, D, title(300, "뛰는 팀에서도 5분마다<br>한 명씩 번갈아 쉬어요")) +
      show(t, D, E, title(300, "그렇게<br>아홉 경기를 하면")) +
      show(t, E, F + 0.3, title(300, "모두 똑같이<br>50분을 뛰어요") + say(622, 1364, 84, 800, C.ink, "분", "letter-spacing:-.045em")) +
      word,
    svg: bands + nums + count + fifty,
    top: bye(t, F),
  };
}

// ───────────── 골 하나가 기록이 되기까지 ─────────────

/** 툭 떨어졌다가 조금 되돌아오는 천. 0에서 1로 */
const fall = (t, a, d = 0.55) => { const k = clamp((t - a) / d) - 1; return 1 + 1.9 * k ** 3 + 0.9 * k ** 2; };
/** 단추가 눌렸다가 돌아오는 크기 */
const tap = (t, a) => 1 - 0.1 * Math.sin(clamp((t - a) / 0.26) * Math.PI);
const grown = (x, y, k, body) => `<g transform="translate(${x} ${y}) scale(${k.toFixed(4)}) translate(${-x} ${-y})">${body}</g>`;

function goal(t) {
  const [B, D, E, F, G, X] = [1.9, 4.9, 7.7, 10.3, 12.4, 15.2];
  const [w, h, gap, y0] = [200, 176, 18, 600];
  const key = (team, n) => [(team ? 578 : M) + ((n - 1) % 2) * (w + gap), y0 + Math.floor((n - 1) / 2) * (h + gap)];
  const [hit, three] = [B + 0.75, B + 1.75];
  // 매니저 화면: 번호 열두 개와 단추 세 개
  let pad = "";
  if (t < D + 0.6)
    for (let team = 0; team < 2; team++)
      for (let n = 1; n <= 6; n++) {
        const [x, y] = key(team, n);
        const me = !team && n === 4;
        const on = me && t > hit + 0.1;
        pad += grown(x + w / 2, y + h / 2, me ? tap(t, hit) : 1, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="46" fill="${VESTS[team].bg}"/>${digits(n, x + w / 2, y + h / 2, 118, VESTS[team].ink)}${on ? `<rect x="${x - 11}" y="${y - 11}" width="${w + 22}" height="${h + 22}" rx="57" fill="none" stroke="${C.ink}" stroke-width="8"/>` : ""}`);
      }
  const row = [["2점", M, 250], ["3점", 352, 250], ["굿플레이", 620, 376]];
  const words = row.map(([k, x, wide], i) => { const s = i === 1 ? tap(t, three) : 1; return t < D + 0.3 ? `<div class="a" style="left:${x}px;top:1206px;width:${wide}px;height:150px;border-radius:44px;text-align:center;line-height:146px;font-size:54px;font-weight:800;letter-spacing:-.045em;transform:scale(${s});background:${i === 1 && t > three + 0.06 ? C.ink : i < 2 ? "#F2F4F6" : "#FEF2EA"};color:${i === 1 && t > three + 0.06 ? "#fff" : i < 2 ? C.ink : C.deep}">${k}</div>` : ""; }).join("");
  // 누른 번호가 커져서 주황 판이 되고, 그 판이 오늘의 평점 배너로 줄어든다
  const s = 240 / 42;
  const up = 120;
  const long = (v) => up + (48 + (v - 5) * 24) * s;
  const mix = (a, b, k) => a + (b - a) * k;
  const [kx, ky] = key(0, 4);
  let sheet = "";
  const open = go(t, D, D + 0.42);
  const shut = go(t, E, E + 0.5);
  if (open && !shut) sheet = `<rect x="${mix(kx, 0, open)}" y="${mix(ky, 0, open)}" width="${mix(w, W, open)}" height="${mix(h, STORY, open)}" rx="${46 * (1 - open)}" fill="${C.orange}"/>`;
  const away = go(t, G, G + 0.4);
  if (shut && shut < 1) {
    const [x, wide, len] = [mix(0, 756, shut), mix(W, 240, shut), mix(STORY + 60, long(8.8), shut)];
    sheet = `<path fill="${C.orange}" d="M${x} -20H${x + wide}V${len}L${x + wide / 2} ${len - 10 * s * shut}L${x} ${len}Z"/>`;
  } else if (shut === 1 && away < 1) sheet = `<g transform="translate(0 ${-away * 1100})">${rating(8.8, 756, s, up, { last: true, ring: 3 })}</g>`;
  const olds = [[6.4, 84, F + 0.05, 0], [7.6, 420, F + 0.4, 5]].map(([v, x, at, ring]) => (t > at && away < 1 ? `<g transform="translate(0 ${(-(1 - fall(t, at)) * (long(v) + 40) - away * 1100).toFixed(1)})">${rating(v, x, s, up, { ring })}</g>` : "")).join("");
  const wide = 440;
  const big = t > G + 0.2 ? banner(5, (W - wide) / 2, -90 - (1 - fall(t, G + 0.2, 0.7)) * 1200, wide, 56) : "";
  // 득점
  const steps = [[0.45, 3], [0.95, 5], [1.3, 8], [1.6, 10], [1.85, 12], [2.05, 14]].filter(([a]) => t >= D + a);
  const [at, points] = steps.at(-1) ?? [0, 0];
  const pop = steps.length ? 1 + 0.07 * Math.sin(clamp((t - D - at) / 0.2) * Math.PI) : 1;
  const seen = steps.length ? 1 - go(t, E - 0.12, E + 0.06) : 0;
  const score = seen ? `<g opacity="${seen}">${grown(M, 1130, pop, digits(points, M, 920, 420, C.ink, 0))}</g>` : "";
  const pw = (lineUp(String(points)).width * 420) / 152 + 36;
  return {
    bg: "#fff",
    html:
      show(t, 0, B, title(300, "골 하나가<br>기록이 되기까지")) +
      show(t, B, D + 0.1, title(300, "매니저가<br>번호를 누르면")) +
      `<div style="opacity:${1 - go(t, D, D + 0.12)}">${words}</div>`,
    svg: `<g opacity="${1 - go(t, D + 0.3, D + 0.42)}">${pad}</g>`,
    top: {
      svg: sheet + olds + big + score,
      html:
        show(t, D + 0.35, E + 0.04, title(300, "득점이 되고", "숫자는 예시예요", C.ink, C.ink)) +
        (seen ? `<div style="opacity:${seen}">${say(M + pw, 1020, 96, 800, C.ink, "점", "letter-spacing:-.045em")}</div>` : "") +
        show(t, E + 0.4, F, title(1120, "그날의<br>평점이 되고", "숫자는 예시예요")) +
        show(t, F, G + 0.1, title(1120, "그렇게<br>세 번을 뛰면", "숫자는 예시예요")) +
        show(t, G + 0.5, X + 0.3, title(1170, "내 레벨이<br>천장에 걸려요", "기록과 매니저의 동그라미를 함께 봐요")),
    },
    over: bye(t, X),
  };
}

// ───────────── 찍기 ─────────────

const FILMS = { "0105": { seconds: 18.6, draw: turns, cover: 0 }, "0126": { seconds: 17.6, draw: goal, cover: 0 } };

async function film(file, { seconds, draw, cover }, dir) {
  const work = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "reel-"));
  const browser = await chromium.launch();
  const total = Math.round(seconds * FPS);
  const layer = ({ html, svg }) => `<svg width="${W}" height="${STORY}" viewBox="0 0 ${W} ${STORY}">${svg}</svg>${html}`;
  const page = async () => {
    const p = await browser.newPage({ viewport: { width: W, height: STORY } });
    await p.setContent(`<style>${FONT}*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${STORY}px;overflow:hidden}#pg,#pg>div{position:absolute;inset:0;overflow:hidden;font-family:P;font-weight:500;color:${C.ink};word-break:keep-all;-webkit-font-smoothing:antialiased}svg{position:absolute;inset:0;overflow:visible}.a{position:absolute;white-space:nowrap}${css}</style><div id="pg"></div><p style="font-weight:500;opacity:0">가<b style="font-weight:700">가</b><b style="font-weight:800">가</b></p>`);
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  const put = async (p, i, to, type) => {
    const f = draw(i / FPS);
    await p.evaluate(([bg, h]) => { const e = document.getElementById("pg"); e.style.background = bg; e.innerHTML = h; }, [f.bg, [f, f.top, f.over].map((l) => (l ? `<div>${layer(l)}</div>` : "")).join("")]);
    await p.screenshot({ path: to, type, ...(type === "jpeg" && { quality: 97 }) });
  };
  const hands = await Promise.all(Array.from({ length: 6 }, page));
  let next = 0;
  await Promise.all(hands.map(async (p) => { while (next < total) { const i = next++; await put(p, i, path.join(work, `${String(i).padStart(4, "0")}.jpg`), "jpeg"); } }));
  fs.mkdirSync(dir, { recursive: true });
  await put(hands[0], Math.round(cover * FPS), path.join(dir, `${file}-cover.png`), "png");
  await browser.close();
  const out = path.join(dir, `${file}.mp4`);
  await new Promise((ok, no) =>
    spawn("ffmpeg", ["-y", "-loglevel", "error", "-framerate", FPS, "-i", path.join(work, "%04d.jpg"), "-vf", "zscale=min=170m:rin=full:m=709:r=limited,format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-crf", "17", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", out].map(String), { stdio: "inherit" }).on("exit", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())),
  );
  fs.rmSync(work, { recursive: true });
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + "MB");
}
if (import.meta.filename === process.argv[1]) {
  const [only, dir = path.join(import.meta.dirname, "../insta")] = process.argv.slice(2);
  for (const [file, f] of Object.entries(FILMS)) if (!only || only === file) await film(file, f, dir);
}
