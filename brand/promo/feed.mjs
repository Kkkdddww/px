// 인스타그램 그림의 틀: 크기, 제목, 로고 줄, 세 팀 판. insta.mjs, pickup.mjs, reel.mjs가 같이 쓴다.
import { VESTS } from "../../web/src/lib/vest.ts";
import { C, digits, img, logo, loop, pen } from "./kit.mjs";

export const W = 1080;
export const M = 84;
export const FEED = 1350;
export const STORY = 1920;
export const TOP = 292; // 스토리에서 위쪽 단추에 가리지 않는 자리

// 숫자 바로 뒤에 한글이 오면 붙어 보여서 조금 띄운다
export const title = (y, text, sub = "", color = C.ink, subColor = C.t2) => `<div class="t" style="top:${y}px;color:${color}"><h1>${text.replace(/\d(?=[가-힣])/g, "<i>$&</i>")}</h1>${sub && `<p style="color:${subColor}">${sub}</p>`}</div>`;
export const say = (x, y, size, weight, color, text, more = "") => `<div class="a" style="left:${x}px;top:${y}px;font-size:${size}px;font-weight:${weight};color:${color};letter-spacing:-.03em;line-height:1.3;${more}">${text}</div>`;
/** 로고와 주소 한 줄 */
export const sign = (y, tap, dot, color) => ({
  svg: logo(M, y, 150, tap, dot),
  html: say(M, y + 6, 34, 500, color, "gotapin.kr", `width:${W - 2 * M}px;text-align:right;`),
});
export const photo = (file, x, y, w, filter = "none") => `<img src="${img(file)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;filter:${filter}">`;
export const shade = (css) => `<div style="position:absolute;inset:0;background:${css}"></div>`;

/** 세 팀 판에서 번호의 가로 자리. 양 끝이 글자 여백과 맞는다 */
export const seatX = (no) => 106 + (no - 1) * 170;
/**
 * 세 팀, 열여덟 자리. 주황과 검정은 화면 끝까지 칠하고 흰색은 바탕 그대로 둔다.
 * at(team, no)가 "seat"이면 번호 대신 빈 동그라미를, null이면 아무것도 그리지 않는다
 */
export function board(y0, h, d, at = () => "no") {
  const y = (t) => y0 + (t + 0.5) * h;
  const ring = (t, n) => pen(loop(seatX(n), y(t), d * 0.6, d * 0.63, -112 + ((n * 37 + t * 53) % 40), 374, { tilt: -8, seed: n + t * 6 }), ["#fff", C.orange, C.orange][t], d * 0.12);
  return (
    [C.orange, C.ink].map((c, t) => `<rect y="${y0 + t * h}" width="${W}" height="${h + 1}" fill="${c}"/>`).join("") +
    VESTS.slice(0, 3).map((v, t) => [1, 2, 3, 4, 5, 6].map((n) => ({ no: digits(n, seatX(n), y(t), d, v.ink), seat: ring(t, n) })[at(t, n)] ?? "").join("")).join("")
  );
}

export const css = `.t{position:absolute;left:${M}px;right:40px}h1{font-weight:800;font-size:84px;line-height:1.27;letter-spacing:-.045em}h1 i{font-style:normal;margin-right:.04em}.t p{margin-top:22px;font-size:40px;line-height:1.45;letter-spacing:-.03em}`;
export const ease = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
export const name = (files, pages) => pages.map((p, i) => ({ ...p, file: files[i] }));
