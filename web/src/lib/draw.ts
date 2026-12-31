// 우리 숫자와 손으로 그린 원. 경로만 만들고, 화면(SVG)과 저장하는 그림(canvas)이 같은 것을 쓴다.

export type Point = [x: number, y: number];
/** 손으로 그린 원. 번호의 가운데가 0, 원의 반지름이 1이다. DB에도 이대로 넣는다 */
export type Shape = Point[];

// ───────────── 숫자 ─────────────

/** 로고처럼 굵기가 같은 획에 바깥 모서리만 둥글다. 높이 152, 획 34 안의 [너비, 경로] */
export const DIGIT: Record<string, [width: number, path: string]> = {
  0: [112, "M43 17H69A26 26 0 0 1 95 43V109A26 26 0 0 1 69 135H43A26 26 0 0 1 17 109V43A26 26 0 0 1 43 17Z"],
  1: [74, "M8 17H40V152"],
  2: [112, "M17 52V43A26 26 0 0 1 43 17H69A26 26 0 0 1 95 43V50A26 26 0 0 1 69 76H43A26 26 0 0 0 17 102V135H112"],
  3: [112, "M8 17H69A26 26 0 0 1 95 43V50A26 26 0 0 1 69 76H36M69 76A26 26 0 0 1 95 102V109A26 26 0 0 1 69 135H8"],
  4: [112, "M17 0V70A26 26 0 0 0 43 96H112M84 44V152"],
  5: [112, "M104 17H17V67H69A26 26 0 0 1 95 93V109A26 26 0 0 1 69 135H8"],
  6: [112, "M100 17H43A26 26 0 0 0 17 43V109A26 26 0 0 0 43 135H69A26 26 0 0 0 95 109V94A26 26 0 0 0 69 68H17"],
  7: [112, "M8 17H95V56A26 26 0 0 1 87 75L65 97A26 26 0 0 0 57 116V152"],
  8: [112, "M43 17H69A26 26 0 0 1 95 43V50A26 26 0 0 1 69 76H43A26 26 0 0 1 17 50V43A26 26 0 0 1 43 17ZM43 76H69A26 26 0 0 1 95 102V109A26 26 0 0 1 69 135H43A26 26 0 0 1 17 109V102A26 26 0 0 1 43 76Z"],
  9: [112, "M12 135H69A26 26 0 0 0 95 109V43A26 26 0 0 0 69 17H43A26 26 0 0 0 17 43V58A26 26 0 0 0 43 84H95"],
};

/** 숫자를 한 줄로 놓는다. 첫 숫자의 왼쪽 여백은 잘라서 글자 줄에 맞춘다. d가 null이면 점이고, dots가 그 [가로, 세로, 반지름]이다 */
export function lineUp(text: string) {
  const from = "137".includes(text[0]) ? 8 : 0;
  let x = 0;
  const parts = [...text].map((ch) => {
    const at = x;
    const [width, d] = ch === "." ? [32, null] : ch === ":" ? [26, null] : DIGIT[ch];
    const dots = ch === "." ? [[at + 16, 133, 19]] : ch === ":" ? [[at + 13, 49, 17], [at + 13, 106, 17]] : [];
    x += width + 20;
    return { at, d, dots };
  });
  return { from, width: x - 20 - from, parts };
}

// ───────────── 펜 ─────────────

const f1 = (v: number) => v.toFixed(1);
/** 점들을 부드럽게 잇는다. 앞에 M을 붙여서 쓴다 */
export function curve(P: Point[]): string {
  let d = `${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d;
}

/** 펜으로 그은 획의 바깥선. 처음은 조금 가늘고 끝으로 갈수록 빠진다. w는 굵기 */
export function stroke(P: Point[], w: number): string {
  const n = P.length;
  const left: Point[] = [];
  const back: Point[] = [];
  P.forEach(([x, y], i) => {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n - 1, i + 1)];
    const t = i / (n - 1);
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const h = (w * (0.78 + 0.22 * Math.min(1, t / 0.12)) * (1 - 0.55 * Math.max(0, (t - 0.8) / 0.2) ** 1.5) * (1 + 0.1 * Math.sin(t * 7))) / 2;
    left.push([x - (dy / l) * h, y + (dx / l) * h]);
    back.unshift([x + (dy / l) * h, y - (dx / l) * h]);
  });
  const cap = (p: Point, q: Point) => f1(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2 || 0.1);
  const end = cap(left[n - 1], back[0]);
  const start = cap(left[0], back[n - 1]);
  return `M${curve(left)}A${end} ${end} 0 0 0 ${f1(back[0][0])} ${f1(back[0][1])}L${curve(back)}A${start} ${start} 0 0 0 ${f1(left[0][0])} ${f1(left[0][1])}Z`;
}

/** 손으로 그린 것처럼 조금 흔들린 원. 씨앗이 같으면 늘 같은 모양이다. 번호를 누르기만 했을 때와 장식에 쓴다 */
export function madeUp(seed: number): Shape {
  let s = seed * 7919 + 13;
  const R = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0;
    return s / 4294967296;
  };
  R();
  R();
  R();
  const dir = R() < 0.72 ? -1 : 1;
  const from = -90 + (R() * 2 - 1) * 46;
  const sweep = 360 + 34 * (0.5 + R());
  const tilt = ((R() * 2 - 1) * 28 * Math.PI) / 180;
  const flat = 0.86 + R() * 0.12;
  const [p, q0] = [R() * 6.28, R() * 6.28];
  const [x0, y0] = [0.07 * (R() * 2 - 1), 0.07 * (R() * 2 - 1)];
  const grow = (R() * 2 - 1) * 0.05;
  const open = 0.05 + R() * 0.09;
  const shut = 0.03 + R() * 0.12;
  return Array.from({ length: 35 }, (_, i): Point => {
    const t = i / 34;
    const a = ((from + dir * sweep * t) * Math.PI) / 180;
    const q = 1 + 0.02 * Math.sin(2 * a + p) + 0.012 * Math.sin(3 * a + q0) + grow * (t - 0.5) * 2 + open * Math.max(0, 1 - t / 0.14) ** 2 + shut * Math.max(0, (t - 0.88) / 0.12) ** 2;
    const [x, y] = [q * Math.cos(a), q * flat * Math.sin(a)];
    return [x0 + x * Math.cos(tilt) - y * Math.sin(tilt), y0 + x * Math.sin(tilt) + y * Math.cos(tilt)];
  });
}

export const place = (P: Shape, cx: number, cy: number, r: number): Point[] => P.map(([x, y]) => [cx + x * r, cy + y * r]);

/** 매니저의 두 바퀴째. 그린 원을 조금만 돌리고 줄여서 바로 안쪽에 얹는다. 많이 돌리면 납작한 원끼리 엇갈려서 번호를 가린다 */
export function again(P: Point[]): Point[] {
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length;
  const cy = P.reduce((a, p) => a + p[1], 0) / P.length;
  const [c, s] = [0.9 * Math.cos(Math.PI / 10), 0.9 * Math.sin(Math.PI / 10)];
  return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

/** 너비 w, 높이 h를 꽉 채우는 원 하나 */
export const ringPath = (w: number, h: number, seed: number, line: number) =>
  stroke(madeUp(seed).map(([x, y]): Point => [w / 2 + x * (w / 2 - line / 2), h / 2 + y * (h / 2 - line / 2)]), line);

/** 손으로 그은 점들을 서른다섯 개까지 고르게 나누고 떨림을 줄인다 */
export function smooth(P: Point[]): Point[] {
  if (P.length < 4) return P;
  const far = [0];
  for (let i = 1; i < P.length; i++) far.push(far[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = far[far.length - 1];
  const n = Math.max(8, Math.min(35, Math.round(total / 9)));
  const out: Point[] = [];
  for (let k = 0, j = 0; k < n; k++) {
    const t = (total * k) / (n - 1);
    while (j < P.length - 2 && far[j + 1] < t) j++;
    const f = Math.min(1, Math.max(0, (t - far[j]) / (far[j + 1] - far[j] || 1)));
    out.push([P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f]);
  }
  return out.map((p, i) => (i && i < n - 1 ? [(out[i - 1][0] + p[0] * 2 + out[i + 1][0]) / 4, (out[i - 1][1] + p[1] * 2 + out[i + 1][1]) / 4] : p));
}

/** 그은 점들이 차지하는 너비와 높이, 그 가운데 */
export function extent(P: Point[]) {
  const [x, y] = [P.map((p) => p[0]), P.map((p) => p[1])];
  const [left, right, top, bottom] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
  return { w: right - left, h: bottom - top, mid: [(left + right) / 2, (top + bottom) / 2] as Point };
}

/** 화면에 그은 점들을 번호 가운데와 원의 크기에 맞춘 모양으로 바꾼다. 소수 셋째 자리까지만 남긴다 */
export function toShape(P: Point[], cx: number, cy: number): { shape: Shape; r: number } {
  const { w, h } = extent(P);
  const r = (w + h) / 4;
  const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
  return { shape: P.map(([x, y]) => [round((x - cx) / r), round((y - cy) / r)]), r };
}

/** 저장된 모양을 믿지 않고 읽는다. 점이 모자라거나 숫자가 아니면 null */
export function readShape(value: unknown): Shape | null {
  if (!Array.isArray(value) || value.length < 6 || value.length > 80) return null;
  const ok = value.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && Math.abs(v) <= 4));
  return ok ? (value as Shape) : null;
}
