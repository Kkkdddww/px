import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { gapText, ordinal, shade, shortName, VIEWS, type Shapes } from "./people";
import { REGIONS } from "./regions";

it("모든 시도와 동네에 지도 모양이 하나씩 있다", () => {
  VIEWS.forEach((view, i) => {
    const map = JSON.parse(readFileSync(`public/map/${i}.json`, "utf8")) as Shapes;
    const names = i ? REGIONS[view].map(([n]) => n) : VIEWS.slice(1);
    expect(map.areas.map((a) => a.n).sort()).toEqual([...names].sort());
    for (const a of map.areas) expect(a.d, a.n).toMatch(/^M.+Z$/);
  });
});
it("필요한 포지션을 한마디로 말한다", () => {
  const c = (PG: number, SG: number, SF: number, PF: number, C: number) => gapText({ PG, SG, SF, PF, C });
  expect([c(2, 2, 2, 1, 0), c(1, 0, 0, 0, 0), c(3, 2, 2, 2, 1), c(1, 1, 1, 1, 1), c(0, 0, 0, 0, 0), c(2, 2, 1, 1, 2)]).toEqual([
    "센터가 아직 없어요", "빈자리가 네 곳 있어요", "센터가 가장 적어요", null, null, null,
  ]);
});
it("이름과 순서, 색", () => {
  expect(["노원구", "중구", "영등포구", "세종시", "서울"].map(shortName)).toEqual(["노원", "중구", "영등포", "세종", "서울"]);
  expect([1, 2, 10, 11].map(ordinal)).toEqual(["첫 번째", "두 번째", "열 번째", "11번째"]);
  expect([0, 1, 5, 14, 15].map((n) => shade(n, "서울"))).toEqual([0, 1, 2, 3, 4]);
  expect(shade(15, "전국")).toBe(2);
});
