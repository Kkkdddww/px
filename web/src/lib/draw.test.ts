import { expect, it } from "vitest";
import { again, extent, lineUp, madeUp, place, readShape, ringPath, smooth, stroke, toShape, type Point } from "./draw";
import { cells, poster, POSTER, sticker, thumb, whoDrew, type Circle } from "./poster";

const clean = (d: string) => expect(d).toMatch(/^M[-0-9. ,CALZM]+Z$/);

it("숫자는 한 줄로 놓이고, 소수점은 점 하나다", () => {
  expect(lineUp("7.9")).toMatchObject({ from: 8, width: 112 + 20 + 52 + 112 - 8 });
  expect(lineUp("7.9").parts.map((p) => p.d === null)).toEqual([false, true, false]);
  expect(lineUp("0").width).toBe(112);
  // 시각의 쌍점은 점 두 개다
  expect(lineUp("9:0").width).toBe(112 + 20 + 26 + 20 + 112);
  expect(lineUp("9:0").parts.map((p) => p.dots.length)).toEqual([0, 2, 0]);
});

it("누르기만 해도 그려지는 원은 번호를 한 바퀴 넘게 감싼다", () => {
  for (let seed = 1; seed < 300; seed++) {
    const P = place(madeUp(seed), 50, 50, 40);
    const { w, h, mid } = extent(P);
    expect(Math.abs(mid[0] - 50) + Math.abs(mid[1] - 50)).toBeLessThan(14);
    expect(Math.min(w, h)).toBeGreaterThan(62);
    clean(stroke(P, 7));
    clean(stroke(again(P), 7));
  }
  expect(madeUp(12)).toEqual(madeUp(12));
  clean(ringPath(48, 46, 7, 3));
});

it("손으로 그은 점은 고르게 줄어들고, 저장했다가 꺼내면 같은 자리에 온다", () => {
  const drawn = Array.from({ length: 140 }, (_, i): Point => [100 + 45 * Math.cos(i / 21) + (i % 3), 80 + 38 * Math.sin(i / 21)]);
  const P = smooth(drawn);
  expect(P.length).toBe(35);
  const { shape, r } = toShape(P, 102, 84);
  place(shape, 102, 84, r).forEach(([x, y], i) => expect(Math.hypot(x - P[i][0], y - P[i][1])).toBeLessThan(0.1));
  // DB가 받는 모양이다: 지수 표기가 없고 6000자보다 짧다
  const text = JSON.stringify(shape).replaceAll(",", ", ");
  expect(text).toMatch(/^\[\[-?[0-9.]+, -?[0-9.]+\](, \[-?[0-9.]+, -?[0-9.]+\])*\]$/);
  expect(text.length).toBeLessThan(1500);
  expect(readShape(JSON.parse(JSON.stringify(shape)))).toEqual(shape);
});

it("모양이 이상한 원은 쓰지 않는다", () => {
  const ok = madeUp(3);
  for (const bad of [null, "x", {}, [], ok.slice(0, 4), [...ok, [1]], [...ok, [NaN, 1]], [...ok, ["1", 2]], [...ok, [900, 1]], Array(90).fill([0, 1])]) expect(readShape(bad)).toBeNull();
});

it("원픽 그림은 몇 번이든 그림 밖으로 나가지 않는다", () => {
  const circles: Circle[] = [...Array.from({ length: 11 }, (_, i) => ({ team: i % 2 ? 0 : 2, shape: madeUp(i + 5).map(([x, y]): Point => [x * 1.3 + 0.4, y * 1.2]) })), { team: null, shape: madeUp(4) }];
  for (let no = 1; no <= 12; no++) {
    const c = cells(no);
    expect(no).toBeLessThanOrEqual(c.count);
    const marks = poster({ team: 1, no, circles }, "5월 15일");
    for (const m of marks) {
      if (m.kind !== "fill" || !m.pen) continue;
      const xy = m.pen.d.match(/-?[\d.]+/g)!.map(Number);
      xy.forEach((v, i) => {
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(i % 2 ? 480 : POSTER.w);
      });
    }
    // 매니저의 두 바퀴는 맨 위에 그린다
    const pens = marks.filter((m) => m.kind === "fill" && m.pen);
    expect(pens.length).toBe(13);
    expect(pens.slice(-2).map((m) => m.color)).toEqual(["#F0434B", "#F0434B"]);
  }
  expect(thumb({ team: 0, no: 5, circles }).filter((m) => m.kind === "fill" && m.pen).length).toBe(4);
  expect(sticker({ team: 0, no: 5, circles }).length).toBeGreaterThan(10);
});

it("누가 그렸는지는 수로만 적는다", () => {
  const fan = { team: 0, shape: null };
  expect(whoDrew([fan, fan, fan, fan, { team: null, shape: null }])).toBe("상대 팀 네 명과 매니저가 그린 원이에요");
  expect(whoDrew([fan, fan, fan])).toBe("상대 팀 세 명이 그린 원이에요");
  expect(whoDrew(Array(12).fill(fan))).toBe("상대 팀 12명이 그린 원이에요");
});
