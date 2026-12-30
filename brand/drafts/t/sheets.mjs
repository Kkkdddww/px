// 시안을 나란히 보여 주는 그림. make.py가 만든 svg를 읽는다: node --no-warnings sheets.mjs
import fs from "node:fs";
import path from "node:path";
import { LOGO_WORD } from "../../../web/src/lib/logo.ts";
import { C, FONT, chromium, img } from "../../promo/kit.mjs";

const HERE = import.meta.dirname;
const W = "#fff", PAPER = "#ECEFF2", EMPTY = "#D9DEE4";
const NUMBER = `@font-face{font-family:T;src:url(data:font/ttf;base64,${fs.readFileSync(path.join(HERE, "../../tapin-font.ttf")).toString("base64")})}`;
const MARK = Object.fromEntries(["1-swish", "1-swish-small", "2-hoop", "3-tapin", "4-sweep"].map((f) => [f, [...fs.readFileSync(path.join(HERE, `${f}.svg`), "utf8").matchAll(/ d="([^"]+)"/g)].map((m) => m[1])]));

const mark = (f, x, y, s, ink, point) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 1000 1000"><path d="${MARK[f][0]}" fill="${ink}"/><path d="${MARK[f][1]}" fill="${point}"/></svg>`;
const icon = (f, x, y, s, bg, ink, point) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.225}" fill="${bg}"/>${mark(f, x + s * 0.15, y + s * 0.15, s * 0.7, ink, point)}`;
const word = (x, y, h, ink) => `<svg x="${x}" y="${y}" width="${(h * LOGO_WORD.w) / LOGO_WORD.h}" height="${h}" viewBox="0 0 ${LOGO_WORD.w} ${LOGO_WORD.h}"><path d="${LOGO_WORD.ink}" fill="${ink}"/><path d="${LOGO_WORD.orange}" fill="${C.orange}"/></svg>`;
const text = (x, y, size, weight, fill, s, more = "") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${more}>${s}</text>`;

const DRAFTS = [
  ["1-swish", "1  스위시", "공이 막 들어가 네트가 출렁이는 순간", C.ink, W, C.orange, W],
  ["2-hoop", "2  골대", "백보드, 림, 네트를 쌓아 만든 T", PAPER, C.ink, C.orange, C.ink],
  ["3-tapin", "3  탭인", "림에 걸린 공, 톡 치면 들어가요", C.orange, C.ink, W, C.ink],
  ["4-sweep", "4  휘는 t", "기둥에 달린 림과 날리는 네트", W, C.ink, C.orange, C.ink],
];

const four = DRAFTS.map(([f, name, line, bg, ink, point, on], i) => `<svg x="${(i % 2) * 600}" y="${Math.floor(i / 2) * 760}" width="600" height="760"><rect width="600" height="760" fill="${bg}"/>${mark(f, 95, 80, 410, ink, point)}${text(48, 640, 36, 800, on, name)}${text(48, 688, 25, 500, on, line, 'opacity=".75"')}</svg>`).join("");

const used = `<rect width="1200" height="1520" fill="${W}"/>${DRAFTS.map(([f, name], i) => {
  const y = 40 + i * 370, small = f === "1-swish" ? "1-swish-small" : f;
  return `${i ? `<rect x="56" y="${y - 20}" width="1088" height="2" fill="${C.line}"/>` : ""}${text(56, y + 46, 30, 800, C.ink, name)}
    ${icon(f, 56, y + 80, 210, C.ink, W, C.orange)}${icon(f, 296, y + 80, 210, C.orange, C.ink, W)}
    ${[[556, 88], [664, 64], [748, 40], [808, 24]].map(([x, s]) => icon(small, x, y + 136 - s / 2, s, C.ink, W, C.orange)).join("")}
    ${mark(f, 549, y + 196, 100, C.ink, C.orange)}${word(668, y + 200, 92, C.ink)}
    <circle cx="1050" cy="${y + 185}" r="94" fill="${PAPER}"/>${mark(f, 988, y + 123, 124, C.ink, C.orange)}`;
}).join("")}`;

const scene = (f) => `<defs><clipPath id="top"><rect width="1200" height="760"/></clipPath><linearGradient id="fade"><stop offset=".25" stop-color="${C.ink}"/><stop offset=".5" stop-color="${C.ink}" stop-opacity=".7"/><stop offset="1" stop-color="${C.ink}" stop-opacity="0"/></linearGradient></defs>
  <g clip-path="url(#top)"><rect width="1200" height="760" fill="${C.ink}"/><image href="${img("layup.jpg")}" x="300" y="-160" width="900" height="1350" preserveAspectRatio="xMidYMin slice"/><rect width="1200" height="760" fill="url(#fade)"/>${mark(f, 33, 110, 400, W, C.orange)}${word(82, 580, 92, W)}</g>
  <svg y="760" width="600" height="760"><rect width="600" height="760" fill="${PAPER}"/>${Array.from({ length: 9 }, (_, n) => {
    const x = 62 + (n % 3) * 172, y = 96 + Math.floor(n / 3) * 206;
    return n === 4 ? icon(f, x, y, 132, C.ink, W, C.orange) + text(x + 66, y + 168, 22, 700, C.ink, "탭인", 'text-anchor="middle"') : `<rect x="${x}" y="${y}" width="132" height="132" rx="30" fill="${EMPTY}"/><rect x="${x + 34}" y="${y + 152}" width="64" height="12" rx="6" fill="${EMPTY}"/>`;
  }).join("")}</svg>
  <svg x="600" y="760" width="600" height="760"><rect width="600" height="760" fill="#E27A3A"/><path d="M96 0C104 130 66 220 -10 262V760H610V262C534 220 496 130 504 0Z" fill="${C.orange}"/><path d="M180 0C196 130 404 130 420 0Z" fill="${W}"/><path d="M200 0C216 104 384 104 400 0Z" fill="${C.ink}"/>${mark(f, 230, 158, 140, W, C.ink)}<text x="296" y="640" font-family="T" font-size="330" text-anchor="middle" fill="${C.ink}">7</text></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1520 }, deviceScaleFactor: 2 });
for (const [name, body] of [["sheet-1-four", four], ["sheet-2-used", used], ["sheet-3-swish", scene("1-swish")]]) {
  await page.setContent(`<style>${FONT}${NUMBER}*{margin:0}text{font-family:P;white-space:pre}text[font-family=T]{font-family:T}</style><svg width="1200" height="1520">${body}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  // 사진이 들어간 그림만 jpg로
  await page.screenshot(name === "sheet-3-swish" ? { path: path.join(HERE, `${name}.jpg`), type: "jpeg", quality: 90 } : { path: path.join(HERE, `${name}.png`) });
}
await browser.close();
