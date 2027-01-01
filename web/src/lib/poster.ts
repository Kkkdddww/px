// 원픽 그림. 매니저가 그린 원에 그날 받은 칭찬의 원이 겹쳐서 그 사람만의 그림이 된다.
// 조각(Mark)만 만들고, 화면(components/Poster.tsx)은 SVG로, 저장할 때는 canvas로 같은 조각을 그린다.
import { again, curve, lineUp, madeUp, place, stroke, type Point, type Shape } from "./draw";
import { LOGO_WORD } from "./logo";
import { countText } from "./match";
import { VESTS, type Vest } from "./vest";

/** 받은 원 하나. team은 칭찬한 사람의 팀이고, 매니저의 원은 null이다. 누가 그렸는지는 모른다 */
export interface Circle {
  team: number | null;
  shape: Shape | null;
}
export interface OnePick {
  team: number;
  no: number;
  circles: Circle[];
}

export type Mark =
  /** 안을 칠한다. pen이 있으면 손으로 그린 원이고, 그 가운뎃줄을 따라 차례대로 그려진다 */
  | { kind: "fill"; d: string; color: string; at?: [x: number, y: number, scale: number]; pen?: { d: string; width: number; order: number } }
  | { kind: "line"; d: string; color: string; at: [x: number, y: number, scale: number]; width: number }
  | { kind: "text"; text: string; x: number; y: number; size: number; bold: boolean; color: string };

/** 인스타 스토리와 같은 9:16 */
export const POSTER = { w: 360, h: 640 } as const;
/** 원이 하나씩 보이게 크기를 조금씩 다르게 한다 */
const SPREAD = [0, 0.12, -0.07, 0.2, 0.06, 0.26, -0.02, 0.16, 0.23, 0.1, 0.29, 0.03];

/** 숫자를 한 점을 가운데로 놓는다 */
function digit(no: number, cx: number, cy: number, height: number, color: string): Mark[] {
  const { from, width, parts } = lineUp(String(no));
  const s = height / 152;
  return parts.map(({ at, d }) => ({ kind: "line", d: d!, color, at: [cx + (at - from - width / 2) * s, cy - height / 2, s], width: 34 }));
}
/** 그림 밖으로 나가는 원만 딱 들어오게 줄인다 */
function tuck(P: Point[], cx: number, cy: number, room: number): Point[] {
  const k = Math.max(1, ...P.map(([x, y]) => Math.max(Math.abs(x - cx), Math.abs(y - cy)) / room));
  return P.map(([x, y]) => [cx + (x - cx) / k, cy + (y - cy) / k]);
}
/** on: 바탕이 되는 조끼, room: 가운데에서 끝까지 쓸 수 있는 거리. 매니저의 원은 두 바퀴이고 맨 위에 보인다 */
function rings(circles: Circle[], cx: number, cy: number, r: number, line: number, on: Vest, room = 999): Mark[] {
  const fans = circles.filter((c) => c.team !== null);
  return [...fans, ...circles.filter((c) => c.team === null)].flatMap(({ team, shape }, order) => {
    const boss = team === null;
    const P = tuck(place(shape ?? madeUp(order * 3 + 17), cx, cy, r * (boss ? 1.3 : 1 + SPREAD[order % SPREAD.length])), cx, cy, room);
    return (boss ? [P, again(P)] : [P]).map((loop, k): Mark => ({
      kind: "fill",
      d: stroke(loop, line),
      color: boss ? on.red : VESTS[team].pen,
      pen: { d: `M${curve(loop)}`, width: line * 2.4, order: order + k },
    }));
  });
}
const logo = (x: number, y: number, width: number, tap: string, dot: string): Mark[] =>
  [LOGO_WORD.ink, LOGO_WORD.orange].map((d, i) => ({ kind: "fill", d, color: i ? dot : tap, at: [x, y, width / LOGO_WORD.w] }));
const words = (x: number, y: number, size: number, text: string, color: string, bold = false): Mark => ({ kind: "text", text, x, y, size, bold, color });

/** "매니저가 그린 원이에요". 칭찬이 나온 다음 날에는 "매니저와 네 명이 그린 원이에요" */
export function whoDrew(circles: Circle[]): string {
  const fans = circles.filter((c) => c.team !== null).length;
  return `매니저${fans ? `와 ${countText(fans, "명")}이` : "가"} 그린 원이에요`;
}

/** 번호가 놓이는 칸. 보통 여섯이고, 팀이 더 크면 여덟이나 열둘로 나눈다 */
export function cells(no: number) {
  const [cols, rows] = no <= 6 ? [2, 3] : no <= 8 ? [2, 4] : [3, 4];
  const [w, h] = [cols === 2 ? 148 : 106, 426 / rows];
  const small = rows === 3 ? 1 : 0.74;
  const at = (n: number): Point => [180 + (((n - 1) % cols) - (cols - 1) / 2) * w, 35 + (Math.floor((n - 1) / cols) + 0.5) * h];
  return { count: cols * rows, at, digit: 98 * small, ring: 71 * small, line: rows === 3 ? 6.4 : 5.4, room: rows === 3 ? 96 : cols === 2 ? 78 : 64 };
}

/** 원픽 그림 한 장. day는 "5월 15일" */
export function poster({ team, no, circles }: OnePick, day: string): Mark[] {
  const v = VESTS[team];
  const c = cells(no);
  const [cx, cy] = c.at(no);
  return [
    { kind: "fill", d: "M0 0H360V640H0Z", color: v.bg },
    ...Array.from({ length: c.count }, (_, i) => i + 1).flatMap((n) => digit(n, ...c.at(n), c.digit, n === no ? v.ink : v.dim)),
    ...rings(circles, cx, cy, c.ring, c.line, v, c.room),
    words(28, 540, 44, "오늘의 원픽", v.ink, true),
    words(28, 570, 17, whoDrew(circles), v.text),
    words(28, 612, 15, day, v.text),
    ...logo(258, 590, 74, v.tap, v.dot),
  ];
}
/** 내 사진 위에 붙이는 원과 번호. 바탕이 없다 */
export function sticker({ no, circles }: OnePick): Mark[] {
  return [...digit(no, 180, 404, 118, "#FFFFFF"), ...rings(circles, 180, 404, 88, 7, VESTS[1], 172), words(28, 586, 34, "오늘의 원픽", "#FFFFFF", true), ...logo(258, 562, 74, "#FFFFFF", "#F08A4B")];
}
/** 그날 기록 옆에 놓는 작은 그림. 100×100 */
export function thumb({ team, no, circles }: OnePick): Mark[] {
  const boss = circles.filter((c) => c.team === null);
  const few = [...circles.filter((c) => c.team !== null).slice(0, 3 - boss.length), ...boss];
  return [{ kind: "fill", d: "M0 0H100V100H0Z", color: VESTS[team].bg }, ...digit(no, 50, 50, 36, VESTS[team].ink), ...rings(few, 50, 50, 32, 4.5, VESTS[team], 47)];
}
